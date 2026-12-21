interface TestigoVentaData {
  nroTicket: number;
  totalFinal?: number;
  metodoPago: string;
  montoEfectivo?: number;
  montoQr?: number;
  items?: { nombre: string }[];
}

interface TestigoSalidaData {
  monto?: number;
  bolsillo: string;
  motivo: string;
  tipo: string;
  receptorNombre?: string;
  notaOpcional?: string;
}

interface TestigoAnulacionData {
  nroTicket: number;
  totalFinal?: number;
}

interface TestigoCierreZData {
  saldoEfectivoEsperado?: number;
  efectivoContadoCiego?: number;
  diferenciaEfectivo?: number;
  saldoQrAcumulado?: number;
  totalVentasRealizadas?: number;
}

type TestigoPayload =
  | { tipo: "VENTA"; data: TestigoVentaData }
  | { tipo: "SALIDA"; data: TestigoSalidaData }
  | { tipo: "ANULACION"; data: TestigoAnulacionData }
  | { tipo: "CIERRE_Z"; data: TestigoCierreZData };

// Servicio de Auditoría Externa Asíncrono (Telegram / Webhook)
export async function despacharTestigoAsync(
  tipo: TestigoPayload["tipo"],
  data: TestigoVentaData | TestigoSalidaData | TestigoAnulacionData | TestigoCierreZData
) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return;
  }

  let mensaje = "";
  const ahora = new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });

  if (tipo === "VENTA") {
    const d = data as TestigoVentaData;
    mensaje =
      `[VENTA #${d.nroTicket}] [${ahora}]\n` +
      `*Total:* Bs. ${d.totalFinal?.toFixed(2)}\n` +
      `*Método:* ${d.metodoPago} (Efectivo: Bs. ${d.montoEfectivo?.toFixed(2)} | QR: Bs. ${d.montoQr?.toFixed(2)})\n` +
      `*Ítems:* ${(d.items || []).map((i) => i.nombre).join(", ")}`;
  } else if (tipo === "SALIDA") {
    const d = data as TestigoSalidaData;
    mensaje =
      `[SALIDA DE CAJA] [${ahora}]\n` +
      `*Monto:* Bs. ${d.monto?.toFixed(2)} (${d.bolsillo})\n` +
      `*Motivo:* ${d.motivo} (${d.tipo})\n` +
      `*Receptor:* ${d.receptorNombre || "Personal"} (Firmado con PIN)\n` +
      (d.notaOpcional ? `*Nota:* "${d.notaOpcional}"` : "");
  } else if (tipo === "ANULACION") {
    const d = data as TestigoAnulacionData;
    mensaje =
      `[VENTA ANULADA #${d.nroTicket}] [${ahora}]\n` +
      `*Monto Revertido:* Bs. ${d.totalFinal?.toFixed(2)}\n` +
      `*Autorizado por:* Administrador (PIN verificado)`;
  } else if (tipo === "CIERRE_Z") {
    const d = data as TestigoCierreZData;
    mensaje =
      `[REPORTE Z - CIERRE DE TURNO] [${ahora}]\n` +
      `*Esperado en Cajón:* Bs. ${d.saldoEfectivoEsperado?.toFixed(2)}\n` +
      `*Contado Físico:* Bs. ${d.efectivoContadoCiego?.toFixed(2)}\n` +
      `*Diferencia:* Bs. ${d.diferenciaEfectivo?.toFixed(2)}\n` +
      `*Total QR Acumulado:* Bs. ${d.saldoQrAcumulado?.toFixed(2)}\n` +
      `*Total Ventas:* ${d.totalVentasRealizadas}`;
  }

  try {
    fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: mensaje,
        parse_mode: "Markdown",
      }),
    }).catch(() => {});
  } catch {
    // Falla silenciosa para no interrumpir el flujo transaccional
  }
}
