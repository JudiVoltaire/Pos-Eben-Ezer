"use server";

import { db, client } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { turnosCaja, usuarios, categorias, productos, toppingsFijos, ventas, movimientosCaja } from "@/db/schema";
import { eq, desc, and, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { despacharTestigoAsync } from "@/services/testigo-webhook";

const PASSWORD_REINICIO = "24102006";

// 1. Obtener Turno Activo y Estado Completo de Caja
export async function getTurnoActivo() {
  try {
    await ensureDatabaseReady();

    const turnos = await db
      .select()
      .from(turnosCaja)
      .where(eq(turnosCaja.estado, "ABIERTO"))
      .orderBy(desc(turnosCaja.fechaApertura))
      .limit(1);

    let turno = turnos[0] || null;

    // Si no hay turno abierto, inicializar uno con fondo de Bs. 200 para Laura
    if (!turno) {
      const allUsers = await db.select().from(usuarios);
      const cajera = allUsers.find((u) => u.rol === "CAJERA") || allUsers[0];

      const nuevoId = crypto.randomUUID();
      await db.insert(turnosCaja).values({
        id: nuevoId,
        cajeraId: cajera?.id || "u-cajera",
        fondoInicialEfectivo: 200,
        saldoEfectivoEsperado: 200,
        saldoQrAcumulado: 0,
        estado: "ABIERTO",
      });

      turno = (
        await db.select().from(turnosCaja).where(eq(turnosCaja.id, nuevoId)).limit(1)
      )[0];
    }

    const [cats, prods, toppings, users, pendientesRendir, ultimasVentas] = await Promise.all([
      db.select().from(categorias).orderBy(asc(categorias.orden)),
      db.select().from(productos).where(eq(productos.activo, true)).orderBy(asc(productos.codigoCorto)),
      db.select().from(toppingsFijos).where(eq(toppingsFijos.activo, true)).orderBy(asc(toppingsFijos.nombre)),
      db.select().from(usuarios).where(eq(usuarios.activo, true)),
      db
        .select()
        .from(movimientosCaja)
        .where(
          and(
            eq(movimientosCaja.turnoId, turno.id),
            eq(movimientosCaja.estadoRendicion, "PENDIENTE_COMPROBANTE")
          )
        ),
      db
        .select()
        .from(ventas)
        .where(eq(ventas.turnoId, turno.id))
        .orderBy(desc(ventas.fechaHora))
        .limit(10),
    ]);

    return {
      success: true,
      turno,
      categorias: cats,
      productos: prods,
      toppingsFijos: toppings,
      usuarios: users,
      pendientesRendir,
      ultimasVentas,
    };
  } catch (err: unknown) {
    console.error("Error al obtener turno activo:", err);
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}

// 2. Apertura de Nuevo Turno con Fondo Inicial en Efectivo y Banco / QR
export async function abrirTurno(
  cajeraId: string,
  fondoInicialEfectivo: number,
  fondoInicialQr = 0
) {
  try {
    const ef = Math.max(0, +Number(fondoInicialEfectivo || 0).toFixed(2));
    const qr = Math.max(0, +Number(fondoInicialQr || 0).toFixed(2));
    const nuevoTurnoId = crypto.randomUUID();
    await db.insert(turnosCaja).values({
      id: nuevoTurnoId,
      cajeraId,
      fondoInicialEfectivo: ef,
      saldoEfectivoEsperado: ef,
      saldoQrAcumulado: qr,
      estado: "ABIERTO",
    });

    revalidatePath("/");
    return { success: true, nuevoTurnoId };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}

// 3. Arqueo Ciego y Reporte Z de Fin de Turno
export async function cerrarTurnoCaja(turnoId: string, efectivoContadoCiego: number) {
  try {
    const turno = (await db.select().from(turnosCaja).where(eq(turnosCaja.id, turnoId)).limit(1))[0];
    if (!turno) return { success: false, error: "No se encontró el turno de caja." };

    const diferencia = efectivoContadoCiego - turno.saldoEfectivoEsperado;

    await db
      .update(turnosCaja)
      .set({
        efectivoContadoCiego,
        diferenciaEfectivo: diferencia,
        fechaCierre: new Date().toISOString(),
        estado: "CERRADO",
      })
      .where(eq(turnosCaja.id, turnoId));

    const [allVentas, allMovimientos] = await Promise.all([
      db.select().from(ventas).where(eq(ventas.turnoId, turnoId)),
      db.select().from(movimientosCaja).where(eq(movimientosCaja.turnoId, turnoId)),
    ]);

    let totalPlatosBase = 0;
    let totalExtras = 0;
    let totalVentasEfectivo = 0;
    let totalVentasQr = 0;
    const conteo: Record<string, { nombre: string; cantidad: number; total: number }> = {};

    for (const v of allVentas) {
      totalPlatosBase += v.subtotalBase;
      totalExtras += v.totalExtras;
      totalVentasEfectivo += v.montoEfectivo;
      totalVentasQr += v.montoQr;

      try {
        const snap = JSON.parse(v.snapshotTicketJson);
        for (const it of snap.items || []) {
          if (!conteo[it.nombre]) {
            conteo[it.nombre] = { nombre: it.nombre, cantidad: 0, total: 0 };
          }
          conteo[it.nombre].cantidad += 1;
          conteo[it.nombre].total += it.totalItem;
        }
      } catch {}
    }

    let totalIngresosInsumos = 0;
    let totalIngresosCambio = 0;
    let totalIngresosOtros = 0;
    let totalMercado = 0;
    let totalPersonal = 0;
    let totalServicios = 0;
    let totalRetiroDuena = 0;

    for (const m of allMovimientos) {
      switch (m.tipo) {
        case "INGRESO_INSUMOS":
          totalIngresosInsumos += m.monto;
          break;
        case "INGRESO_CAMBIO":
          totalIngresosCambio += m.monto;
          break;
        case "INGRESO_OTRO":
          totalIngresosOtros += m.monto;
          break;
        case "GASTO_INSUMOS":
          totalMercado += m.monto;
          break;
        case "PAGO_PERSONAL":
          totalPersonal += m.monto;
          break;
        case "GASTO_SERVICIOS":
          totalServicios += m.monto;
          break;
        case "RETIRO_BOVEDA":
          totalRetiroDuena += m.monto;
          break;
      }
    }

    const top5 = Object.values(conteo)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);

    const reporteZ = {
      turnoId,
      fechaApertura: turno.fechaApertura,
      fechaCierre: new Date().toISOString(),
      fondoInicialEfectivo: turno.fondoInicialEfectivo,
      saldoEfectivoEsperado: turno.saldoEfectivoEsperado,
      efectivoContadoCiego,
      diferenciaEfectivo: diferencia,
      saldoQrAcumulado: turno.saldoQrAcumulado,
      totalVentasRealizadas: allVentas.length,
      totalVentasEfectivo,
      totalVentasQr,
      totalIngresosInsumos,
      totalIngresosCambio,
      totalIngresosOtros,
      totalMercado,
      totalPersonal,
      totalServicios,
      totalRetiroDuena,
      saldoFondoInsumos: +(totalIngresosInsumos - totalMercado).toFixed(2),
      totalPlatosBase,
      totalExtras,
      totalRecaudadoGeneral: allVentas.reduce((sum, v) => sum + v.totalFinal, 0),
      top5Productos: top5,
      movimientos: allMovimientos,
    };

    despacharTestigoAsync("CIERRE_Z", reporteZ);

    revalidatePath("/");
    return { success: true, reporteZ };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}

// 4. Reinicio del Sistema (fase de pruebas): borra ventas, movimientos y turnos; deja todo en Bs. 0 conservando menú y usuarios
export async function reiniciarSistemaPrueba(password: string) {
  if (typeof password !== "string" || password !== PASSWORD_REINICIO) {
    return { success: false, error: "Contraseña incorrecta." };
  }

  try {
    await ensureDatabaseReady();

    const allUsers = await db.select().from(usuarios);
    const cajera = allUsers.find((u) => u.rol === "CAJERA") || allUsers[0];
    const cajeraId = cajera?.id || "u-cajera";
    const nuevoTurnoId = crypto.randomUUID();

    await client.batch(
      [
        { sql: `DELETE FROM movimientos_caja`, args: [] },
        { sql: `DELETE FROM ventas`, args: [] },
        { sql: `DELETE FROM turnos_caja`, args: [] },
        {
          sql: `INSERT INTO turnos_caja (id, cajera_id, fondo_inicial_efectivo, saldo_efectivo_esperado, saldo_qr_acumulado, estado)
                VALUES (?, ?, 0, 0, 0, 'ABIERTO')`,
          args: [nuevoTurnoId, cajeraId],
        },
      ],
      "write"
    );

    const turno = (
      await db.select().from(turnosCaja).where(eq(turnosCaja.id, nuevoTurnoId)).limit(1)
    )[0];

    revalidatePath("/");
    return { success: true, turno };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "No se pudo reiniciar el sistema.",
    };
  }
}
