"use server";

import { db, client } from "@/db";
import { movimientosCaja, usuarios, ventas } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { despacharTestigoAsync } from "@/services/testigo-webhook";

export type TipoMovimientoCaja =
  | "INGRESO_INSUMOS"
  | "INGRESO_CAMBIO"
  | "INGRESO_OTRO"
  | "GASTO_INSUMOS"
  | "PAGO_PERSONAL"
  | "GASTO_SERVICIOS"
  | "RETIRO_BOVEDA";

export interface RegistrarSalidaInput {
  turnoId: string;
  registradoPorId: string;
  tipo: TipoMovimientoCaja;
  bolsillo: "EFECTIVO_CAJON" | "QR_BANCO";
  monto: number;
  motivo: string;
  notaOpcional?: string;
  receptorId?: string;
  pinReceptor?: string;
}

export async function registrarSalidaDinero(input: RegistrarSalidaInput) {
  try {
    if (input.monto <= 0) {
      return { success: false, error: "El monto debe ser mayor a 0 Bs." };
    }

    let receptorNombre = "Personal";

    // Validar PIN de 4 dígitos del receptor
    if (input.receptorId && input.pinReceptor) {
      const receptor = (
        await db.select().from(usuarios).where(eq(usuarios.id, input.receptorId)).limit(1)
      )[0];

      if (!receptor || receptor.pin4Digitos !== input.pinReceptor) {
        return { success: false, error: "El PIN ingresado no coincide con el receptor seleccionado." };
      }
      receptorNombre = receptor.nombre;
    }

    const estadoRendicion =
      input.tipo === "GASTO_INSUMOS" || input.tipo === "GASTO_SERVICIOS"
        ? "PENDIENTE_COMPROBANTE"
        : "NO_APLICA";

    const movimientoId = crypto.randomUUID();
    const signo = input.tipo.startsWith("INGRESO_") ? 1 : -1;
    const deltaEf = input.bolsillo === "EFECTIVO_CAJON" ? signo * input.monto : 0;
    const deltaQr = input.bolsillo === "QR_BANCO" ? signo * input.monto : 0;

    await client.batch(
      [
        {
          sql: `INSERT INTO movimientos_caja (
                  id, turno_id, tipo, bolsillo, monto, motivo, nota_opcional,
                  registrado_por_id, receptor_id, estado_rendicion
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            movimientoId,
            input.turnoId,
            input.tipo,
            input.bolsillo,
            input.monto,
            input.motivo,
            input.notaOpcional || null,
            input.registradoPorId,
            input.receptorId || null,
            estadoRendicion,
          ],
        },
        {
          sql: `UPDATE turnos_caja
                SET saldo_efectivo_esperado = saldo_efectivo_esperado + ?,
                    saldo_qr_acumulado = saldo_qr_acumulado + ?
                WHERE id = ?`,
          args: [deltaEf, deltaQr, input.turnoId],
        },
      ],
      "write"
    );

    despacharTestigoAsync("SALIDA", {
      monto: input.monto,
      bolsillo: input.bolsillo,
      tipo: input.tipo,
      motivo: input.motivo,
      receptorNombre,
      notaOpcional: input.notaOpcional,
    });

    revalidatePath("/");
    return { success: true, movimientoId };
  } catch (err: unknown) {
    console.error("Error al registrar salida de dinero:", err);
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}

// Cargar Foto Comprobante de Rendición
export async function adjuntarComprobanteFoto(movimientoId: string, fotoBase64: string) {
  try {
    await db
      .update(movimientosCaja)
      .set({
        comprobanteFotoUrl: fotoBase64,
        estadoRendicion: "RESPALDADO",
      })
      .where(eq(movimientosCaja.id, movimientoId));

    revalidatePath("/");
    return { success: true, message: "Foto del recibo guardada correctamente." };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}

// Obtener Cinta Testigo Intercalada Cronológicamente
export async function getCintaTestigoTurno(turnoId: string) {
  try {
    const [allVentas, allMovimientos, allUsers] = await Promise.all([
      db.select().from(ventas).where(eq(ventas.turnoId, turnoId)).orderBy(desc(ventas.fechaHora)),
      db.select().from(movimientosCaja).where(eq(movimientosCaja.turnoId, turnoId)).orderBy(desc(movimientosCaja.fechaHora)),
      db.select().from(usuarios),
    ]);

    const userMap = new Map(allUsers.map((u) => [u.id, u.nombre]));

    const eventos = [
      ...allVentas.map((v) => ({
        tipoEvento: "VENTA" as const,
        data: {
          ...v,
          cajeraNombre: userMap.get(v.cajeraId) || "Cajera",
        },
        timestamp: v.fechaHora,
      })),
      ...allMovimientos.map((m) => ({
        tipoEvento: "MOVIMIENTO" as const,
        data: {
          ...m,
          registradoPorNombre: userMap.get(m.registradoPorId) || "Cajera",
          receptorNombre: m.receptorId ? userMap.get(m.receptorId) : undefined,
        },
        timestamp: m.fechaHora,
      })),
    ].sort((a, b) => new Date(b.timestamp || "").getTime() - new Date(a.timestamp || "").getTime());

    return { success: true, eventos };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}
