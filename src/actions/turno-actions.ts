"use server";

import { db, client } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { turnosCaja, usuarios, categorias, productos, toppingsFijos, ventas, movimientosCaja, fiados } from "@/db/schema";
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

    const [cats, prods, toppings, users, pendientesRendir, ultimasVentas, fiadosPend] = await Promise.all([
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
      db.select({ id: fiados.id }).from(fiados).where(eq(fiados.estado, "PENDIENTE")),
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
      fiadosPendientesCount: fiadosPend.length,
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
    let totalDelivery = 0;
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
        if (snap.costoDelivery && Number(snap.costoDelivery) > 0) {
          totalDelivery += Number(snap.costoDelivery);
        }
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
      totalDelivery: +totalDelivery.toFixed(2),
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
        { sql: `DELETE FROM movimientos_caja WHERE id NOT LIKE 'hist-%'`, args: [] },
        { sql: `DELETE FROM ventas WHERE id NOT LIKE 'hist-%'`, args: [] },
        { sql: `DELETE FROM turnos_caja WHERE id NOT LIKE 'hist-%'`, args: [] },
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

export interface ResumenTurnoHistorico {
  turnoId: string;
  fecha: string;
  ventasEf: number;
  ventasQr: number;
  totalVentas: number;
  totalIngresosExtra: number;
  totalMercado: number;
  totalPersonal: number;
  totalServicios: number;
  totalRetiroDuena: number;
  totalEgresos: number;
  neto: number;
}

// 5. Obtener histórico de turnos cerrados (incluye Diciembre 2026)
export async function getHistoricoTurnos(): Promise<{
  success: boolean;
  turnos?: ResumenTurnoHistorico[];
  error?: string;
}> {
  try {
    await ensureDatabaseReady();

    const [cerrados, allVentas, allMovs] = await Promise.all([
      db
        .select()
        .from(turnosCaja)
        .where(eq(turnosCaja.estado, "CERRADO"))
        .orderBy(desc(turnosCaja.fechaApertura)),
      db.select().from(ventas),
      db.select().from(movimientosCaja),
    ]);

    const ventasPorTurno = new Map<string, { ef: number; qr: number }>();
    for (const v of allVentas) {
      const cur = ventasPorTurno.get(v.turnoId) || { ef: 0, qr: 0 };
      cur.ef += v.montoEfectivo;
      cur.qr += v.montoQr;
      ventasPorTurno.set(v.turnoId, cur);
    }

    const movsPorTurno = new Map<
      string,
      { ing: number; mercado: number; personal: number; servicios: number; retiro: number }
    >();
    for (const m of allMovs) {
      const cur = movsPorTurno.get(m.turnoId) || {
        ing: 0,
        mercado: 0,
        personal: 0,
        servicios: 0,
        retiro: 0,
      };
      if (m.tipo.startsWith("INGRESO_")) cur.ing += m.monto;
      else if (m.tipo === "GASTO_INSUMOS") cur.mercado += m.monto;
      else if (m.tipo === "PAGO_PERSONAL") cur.personal += m.monto;
      else if (m.tipo === "GASTO_SERVICIOS") cur.servicios += m.monto;
      else if (m.tipo === "RETIRO_BOVEDA") cur.retiro += m.monto;
      movsPorTurno.set(m.turnoId, cur);
    }

    const resumen: ResumenTurnoHistorico[] = cerrados.map((t) => {
      const v = ventasPorTurno.get(t.id) || { ef: 0, qr: 0 };
      const m = movsPorTurno.get(t.id) || {
        ing: 0,
        mercado: 0,
        personal: 0,
        servicios: 0,
        retiro: 0,
      };
      const totalVentas = +(v.ef + v.qr).toFixed(2);
      const totalEgresos = +(m.mercado + m.personal + m.servicios + m.retiro).toFixed(2);
      return {
        turnoId: t.id,
        fecha: (t.fechaApertura || "").slice(0, 10),
        ventasEf: +v.ef.toFixed(2),
        ventasQr: +v.qr.toFixed(2),
        totalVentas,
        totalIngresosExtra: +m.ing.toFixed(2),
        totalMercado: +m.mercado.toFixed(2),
        totalPersonal: +m.personal.toFixed(2),
        totalServicios: +m.servicios.toFixed(2),
        totalRetiroDuena: +m.retiro.toFixed(2),
        totalEgresos,
        neto: +(totalVentas + m.ing - totalEgresos).toFixed(2),
      };
    });

    return { success: true, turnos: resumen };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error al cargar el histórico.",
    };
  }
}

export interface ResumenPersonaItem {
  persona: string;
  total: number;
  efectivo: number;
  qr: number;
  cantidad: number;
  detalles: { fecha: string; motivo: string; monto: number; bolsillo: string }[];
}

// 6. Resumen por Persona / Proveedor (neutral: no asume salario si no dice adelanto/a cuenta/saldo)
export async function getResumenPorPersona(): Promise<{
  success: boolean;
  personas?: ResumenPersonaItem[];
  error?: string;
}> {
  try {
    await ensureDatabaseReady();
    const movs = await db
      .select()
      .from(movimientosCaja)
      .orderBy(desc(movimientosCaja.fechaHora));

    const map = new Map<string, ResumenPersonaItem>();

    const detectarPersona = (motivo: string): string | null => {
      const m = motivo.toLowerCase();
      if (m.includes("mirna")) return "Mirna (Dueña)";
      if (m.includes("juan de dios")) return "Juan de Dios";
      if (m.includes("juan diego")) return "Juan Diego";
      if (m.includes("talyta") || m.includes("tali")) return "Talyta (Cajera)";
      if (m.includes("keny")) return "Keny";
      if (m.includes("norma")) return "Norma";
      if (m.includes("leydi")) return "Leydi";
      if (m.includes("sergio")) return "Sergio";
      if (m.includes("venito") || m.includes("verito")) return "Venito / Verito";
      if (m.includes("vanes")) return "Vanes";
      if (motivo.includes(" - ")) {
        return motivo.split(" - ").slice(1).join(" - ").trim() || null;
      }
      return null;
    };

    for (const mov of movs) {
      if (mov.tipo !== "PAGO_PERSONAL" && mov.tipo !== "RETIRO_BOVEDA") continue;
      const persona = detectarPersona(mov.motivo);
      if (!persona) continue;

      const cur = map.get(persona) || {
        persona,
        total: 0,
        efectivo: 0,
        qr: 0,
        cantidad: 0,
        detalles: [],
      };
      cur.total = +(cur.total + mov.monto).toFixed(2);
      if (mov.bolsillo === "EFECTIVO_CAJON") cur.efectivo = +(cur.efectivo + mov.monto).toFixed(2);
      else cur.qr = +(cur.qr + mov.monto).toFixed(2);
      cur.cantidad += 1;
      cur.detalles.push({
        fecha: (mov.fechaHora || "").slice(0, 10),
        motivo: mov.motivo,
        monto: mov.monto,
        bolsillo: mov.bolsillo === "EFECTIVO_CAJON" ? "EF" : "QR",
      });
      map.set(persona, cur);
    }

    const personas = Array.from(map.values()).sort((a, b) => b.total - a.total);
    return { success: true, personas };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error al calcular resumen por persona.",
    };
  }
}
