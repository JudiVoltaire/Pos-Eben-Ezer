"use server";

import { db, client } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { fiados, ventas } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ItemVentaInput } from "./venta-actions";
import { ModalidadTicket } from "@/utils/pos-constants";

export interface RegistrarFiadoInput {
  turnoId: string;
  clienteNombre: string;
  items: ItemVentaInput[];
  modalidad?: ModalidadTicket;
  costoDelivery?: number;
}

interface FiadoDetalleParsed {
  items: ItemVentaInput[];
  modalidad: ModalidadTicket;
  costoDelivery: number;
}

function parseFiadoDetalle(detalleJson: string): FiadoDetalleParsed {
  try {
    const parsed = JSON.parse(detalleJson);
    if (Array.isArray(parsed)) {
      return { items: parsed as ItemVentaInput[], modalidad: "LOCAL", costoDelivery: 0 };
    }
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.items)) {
      const modalidad: ModalidadTicket =
        parsed.modalidad === "DELIVERY" || parsed.modalidad === "PARA_LLEVAR"
          ? parsed.modalidad
          : "LOCAL";
      const costoDelivery =
        modalidad === "DELIVERY" ? Math.max(0, +(Number(parsed.costoDelivery) || 0).toFixed(2)) : 0;
      return {
        items: parsed.items as ItemVentaInput[],
        modalidad,
        costoDelivery,
      };
    }
  } catch {}
  return { items: [], modalidad: "LOCAL", costoDelivery: 0 };
}

export interface FiadoRegistro {
  id: string;
  turnoId: string;
  fechaHora: string | null;
  clienteNombre: string;
  monto: number;
  detalleJson: string;
  estado: "PENDIENTE" | "PAGADO";
  fechaPago: string | null;
  metodoPago: "EFECTIVO" | "QR" | null;
  turnoPagoId: string | null;
}

export async function registrarFiado(input: RegistrarFiadoInput) {
  try {
    await ensureDatabaseReady();
    const cliente = input.clienteNombre.trim();
    if (!cliente) {
      return { success: false, error: "Escribe el nombre del cliente para dejar el fiado." };
    }
    if (!input.items || input.items.length === 0) {
      return { success: false, error: "El ticket está vacío." };
    }

    const modalidadFinal: ModalidadTicket = input.modalidad || "LOCAL";
    const costoDelivery =
      modalidadFinal === "DELIVERY"
        ? Math.max(0, +(Number(input.costoDelivery) || 0).toFixed(2))
        : 0;

    const montoItems = input.items.reduce((s, it) => s + (it.totalItem || 0), 0);
    const monto = +(montoItems + costoDelivery).toFixed(2);
    if (monto <= 0) {
      return { success: false, error: "El monto debe ser mayor a Bs. 0." };
    }

    const detallePayload = JSON.stringify({
      items: input.items,
      modalidad: modalidadFinal,
      costoDelivery,
    });

    const id = crypto.randomUUID();
    await db.insert(fiados).values({
      id,
      turnoId: input.turnoId,
      clienteNombre: cliente,
      monto,
      detalleJson: detallePayload,
      estado: "PENDIENTE",
    });

    revalidatePath("/");
    return { success: true, id, monto };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "No se pudo registrar el fiado.",
    };
  }
}

export async function obtenerFiados(): Promise<{
  success: boolean;
  fiados?: FiadoRegistro[];
  error?: string;
}> {
  try {
    await ensureDatabaseReady();
    const rows = await db
      .select()
      .from(fiados)
      .orderBy(desc(fiados.fechaHora))
      .limit(100);

    return { success: true, fiados: rows as FiadoRegistro[] };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "No se pudieron cargar los fiados.",
    };
  }
}

export async function cobrarFiado(
  fiadoId: string,
  turnoActualId: string,
  cajeraId: string,
  metodoPago: "EFECTIVO" | "QR"
) {
  try {
    await ensureDatabaseReady();
    const row = (await db.select().from(fiados).where(eq(fiados.id, fiadoId)).limit(1))[0];
    if (!row || row.estado === "PAGADO") {
      return { success: false, error: "Este fiado ya fue cobrado o no existe." };
    }

    const conteo = await db
      .select({ count: sql<number>`count(*)` })
      .from(ventas)
      .where(eq(ventas.turnoId, turnoActualId));
    const nroTicket = (conteo[0]?.count || 0) + 1;
    const ventaId = crypto.randomUUID();
    const montoEf = metodoPago === "EFECTIVO" ? row.monto : 0;
    const montoQr = metodoPago === "QR" ? row.monto : 0;

    const detalle = parseFiadoDetalle(row.detalleJson);
    const subtotalSinDelivery = Math.max(0, +(row.monto - detalle.costoDelivery).toFixed(2));

    const snapshot = JSON.stringify({
      nroTicket,
      fechaHora: new Date().toISOString(),
      cajeraId,
      metodoPago,
      montoEfectivo: montoEf,
      montoQr,
      efectivoRecibido: montoEf,
      vueltoEntregado: 0,
      modalidad: detalle.modalidad,
      costoDelivery: detalle.costoDelivery,
      clienteNombre: `Cobro fiado: ${row.clienteNombre}`,
      subtotalBase: subtotalSinDelivery,
      totalExtras: 0,
      totalFinal: row.monto,
      items: detalle.items,
    });

    await client.batch(
      [
        {
          sql: `UPDATE fiados
                SET estado = 'PAGADO', fecha_pago = ?, metodo_pago = ?, turno_pago_id = ?
                WHERE id = ? AND estado = 'PENDIENTE'`,
          args: [new Date().toISOString(), metodoPago, turnoActualId, fiadoId],
        },
        {
          sql: `INSERT INTO ventas (
                  id, turno_id, nro_ticket, cajera_id, metodo_pago,
                  monto_efectivo, monto_qr, efectivo_recibido, vuelto_entregado,
                  subtotal_base, total_extras, total_final, snapshot_ticket_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?, ?)`,
          args: [
            ventaId,
            turnoActualId,
            nroTicket,
            cajeraId,
            metodoPago,
            montoEf,
            montoQr,
            montoEf,
            subtotalSinDelivery,
            row.monto,
            snapshot,
          ],
        },
        {
          sql: `UPDATE turnos_caja
                SET saldo_efectivo_esperado = saldo_efectivo_esperado + ?,
                    saldo_qr_acumulado = saldo_qr_acumulado + ?
                WHERE id = ?`,
          args: [montoEf, montoQr, turnoActualId],
        },
      ],
      "write"
    );

    revalidatePath("/");
    return {
      success: true,
      monto: row.monto,
      montoEfectivo: montoEf,
      montoQr,
      nroTicket,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "No se pudo cobrar el fiado.",
    };
  }
}

export async function eliminarFiado(fiadoId: string) {
  try {
    await ensureDatabaseReady();
    await db.delete(fiados).where(eq(fiados.id, fiadoId));
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "No se pudo eliminar el fiado.",
    };
  }
}
