"use server";

import { db, client } from "@/db";
import { ventas, productos, usuarios } from "@/db/schema";
import { eq, sql, and, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { despacharTestigoAsync } from "@/services/testigo-webhook";
import { ModalidadTicket, isEspecialCategoria } from "@/utils/pos-constants";

export interface ItemVentaInput {
  productoId: string;
  nombre: string;
  precioBase: number;
  nota?: string;
  extrasFijos: { id: string; nombre: string; precio: number }[];
  extrasLibres: { monto: number; nota?: string }[];
  totalItem: number;
}

export interface RegistrarVentaPayload {
  turnoId: string;
  cajeraId: string;
  metodoPago: "EFECTIVO" | "QR" | "MIXTO";
  montoEfectivo: number;
  montoQr: number;
  efectivoRecibido: number;
  vueltoEntregado: number;
  modalidad?: ModalidadTicket;
  costoDelivery?: number;
  clienteNombre?: string;
  items: ItemVentaInput[];
}

export async function registrarVentaFlash(payload: RegistrarVentaPayload) {
  try {
    if (!payload.items || payload.items.length === 0) {
      return { success: false, error: "El ticket está vacío." };
    }

    // 1. REGLA DE SEGURIDAD ESTRICTA:
    // Validar únicamente los productos solicitados (eficiencia en Turso) y prohibir precios <= 0 o rebajas no autorizadas
    const uniqueIds = Array.from(new Set(payload.items.map((it) => it.productoId)));
    const productosDb = await db
      .select()
      .from(productos)
      .where(inArray(productos.id, uniqueIds));
    const prodMap = new Map(productosDb.map((p) => [p.id, p]));

    let subtotalBaseCalculado = 0;
    let totalExtrasCalculado = 0;

    for (const it of payload.items) {
      const prodOriginal = prodMap.get(it.productoId);
      if (!prodOriginal || !prodOriginal.activo) {
        return { success: false, error: `El producto ${it.nombre} no está activo en la carta.` };
      }

      const esEspecial = isEspecialCategoria(prodOriginal.categoriaId);

      if (esEspecial) {
        if (!Number.isFinite(it.precioBase) || it.precioBase <= 0) {
          return {
            success: false,
            error: `Ingresa un precio válido mayor a Bs. 0 para "${prodOriginal.nombre}".`,
          };
        }
        subtotalBaseCalculado += +Number(it.precioBase).toFixed(2);
      } else {
        if (prodOriginal.precioBase <= 0) {
          return {
            success: false,
            error: `Define primero el precio de "${prodOriginal.nombre}" en Carta / Precios.`,
          };
        }

        // Prohibido vender por debajo del precio base oficial
        if (it.precioBase < prodOriginal.precioBase) {
          return {
            success: false,
            error: `El precio base de ${it.nombre} no puede ser menor a Bs. ${prodOriginal.precioBase}.`,
          };
        }

        subtotalBaseCalculado += prodOriginal.precioBase;
      }

      // Validar que los extras sean únicamente valores positivos
      for (const ef of it.extrasFijos) {
        if (ef.precio <= 0) {
          return { success: false, error: "Los adicionales deben ser montos positivos." };
        }
        totalExtrasCalculado += ef.precio;
      }

      for (const el of it.extrasLibres) {
        if (el.monto <= 0) {
          return { success: false, error: "El extra libre de cocina debe ser un monto mayor a 0 Bs." };
        }
        totalExtrasCalculado += el.monto;
      }
    }

    const modalidadFinal: ModalidadTicket = payload.modalidad || "LOCAL";
    let costoDeliveryCalculado = 0;
    if (modalidadFinal === "DELIVERY") {
      const fee = Number(payload.costoDelivery ?? 0);
      if (!Number.isFinite(fee) || fee < 0) {
        return { success: false, error: "El costo de delivery no puede ser negativo." };
      }
      costoDeliveryCalculado = +fee.toFixed(2);
    }

    const totalFinalCalculado = +(
      subtotalBaseCalculado +
      totalExtrasCalculado +
      costoDeliveryCalculado
    ).toFixed(2);

    // 2. Obtener correlativo de ticket diario para el turno
    const conteo = await db
      .select({ count: sql<number>`count(*)` })
      .from(ventas)
      .where(eq(ventas.turnoId, payload.turnoId));

    const nroTicket = (conteo[0]?.count || 0) + 1;
    const ventaId = crypto.randomUUID();

    const snapshot = {
      nroTicket,
      fechaHora: new Date().toISOString(),
      cajeraId: payload.cajeraId,
      metodoPago: payload.metodoPago,
      montoEfectivo: payload.montoEfectivo,
      montoQr: payload.montoQr,
      efectivoRecibido: payload.efectivoRecibido,
      vueltoEntregado: payload.vueltoEntregado,
      modalidad: modalidadFinal,
      costoDelivery: costoDeliveryCalculado,
      clienteNombre: payload.clienteNombre?.trim() || undefined,
      subtotalBase: subtotalBaseCalculado,
      totalExtras: totalExtrasCalculado,
      totalFinal: totalFinalCalculado,
      items: payload.items,
    };

    // 3. Inserción atómica y actualización de los dos bolsillos en un solo round-trip a Turso
    await client.batch(
      [
        {
          sql: `INSERT INTO ventas (
                  id, turno_id, nro_ticket, cajera_id, metodo_pago,
                  monto_efectivo, monto_qr, efectivo_recibido, vuelto_entregado,
                  subtotal_base, total_extras, total_final, snapshot_ticket_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            ventaId,
            payload.turnoId,
            nroTicket,
            payload.cajeraId,
            payload.metodoPago,
            payload.montoEfectivo,
            payload.montoQr,
            payload.efectivoRecibido,
            payload.vueltoEntregado,
            subtotalBaseCalculado,
            totalExtrasCalculado,
            totalFinalCalculado,
            JSON.stringify(snapshot),
          ],
        },
        {
          sql: `UPDATE turnos_caja
                SET saldo_efectivo_esperado = saldo_efectivo_esperado + ?,
                    saldo_qr_acumulado = saldo_qr_acumulado + ?
                WHERE id = ?`,
          args: [payload.montoEfectivo, payload.montoQr, payload.turnoId],
        },
      ],
      "write"
    );

    // 4. Despacho asíncrono no bloqueante de auditoría
    despacharTestigoAsync("VENTA", {
      nroTicket,
      totalFinal: totalFinalCalculado,
      metodoPago: payload.metodoPago,
      montoEfectivo: payload.montoEfectivo,
      montoQr: payload.montoQr,
      items: payload.items,
    });

    revalidatePath("/");
    return {
      success: true,
      nroTicket,
      ventaId,
      totalFinal: totalFinalCalculado,
    };
  } catch (err: unknown) {
    console.error("Error al registrar venta flash:", err);
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}

// Anular Venta con PIN de Administrador
export async function anularVenta(ventaId: string, pinAdmin: string) {
  try {
    const adminValido = await db
      .select()
      .from(usuarios)
      .where(and(eq(usuarios.rol, "ADMIN"), eq(usuarios.pin4Digitos, pinAdmin)));

    if (adminValido.length === 0) {
      return { success: false, error: "El PIN de Administrador es incorrecto." };
    }

    const venta = (await db.select().from(ventas).where(eq(ventas.id, ventaId)).limit(1))[0];
    if (!venta) return { success: false, error: "No se encontró la venta especificada." };

    await client.batch(
      [
        {
          sql: `UPDATE turnos_caja
                SET saldo_efectivo_esperado = saldo_efectivo_esperado - ?,
                    saldo_qr_acumulado = saldo_qr_acumulado - ?
                WHERE id = ?`,
          args: [venta.montoEfectivo, venta.montoQr, venta.turnoId],
        },
        {
          sql: `DELETE FROM ventas WHERE id = ?`,
          args: [ventaId],
        },
      ],
      "write"
    );

    despacharTestigoAsync("ANULACION", {
      nroTicket: venta.nroTicket,
      totalFinal: venta.totalFinal,
    });

    revalidatePath("/");
    return {
      success: true,
      message: `Venta #${venta.nroTicket} anulada correctamente.`,
      montoEfectivo: venta.montoEfectivo,
      montoQr: venta.montoQr,
    };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error desconocido" };
  }
}
