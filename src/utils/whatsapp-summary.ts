export interface WhatsAppResumenInput {
  titulo: string;
  fecha: string;
  fondoInicial?: number;
  ventasEf: number;
  ventasQr: number;
  totalVentas: number;
  totalDelivery?: number;
  ingresosExtra?: number;
  aportesInsumos?: number;
  mercado?: number;
  personal?: number;
  servicios?: number;
  retiroDuena?: number;
  saldoEfectivoEsperado?: number;
  efectivoContado?: number;
  diferencia?: number;
  saldoFondoInsumos?: number;
}

export function formatearResumenWhatsApp(d: WhatsAppResumenInput): string {
  const lines: string[] = [];
  lines.push(`*POS EBEN EZER — ${d.titulo}*`);
  lines.push(`Fecha: ${d.fecha}`);
  lines.push(`────────────────`);
  if (typeof d.fondoInicial === "number") {
    lines.push(`Fondo inicial EF: Bs. ${d.fondoInicial.toFixed(2)}`);
  }
  lines.push(`*Ventas:* Bs. ${d.totalVentas.toFixed(2)}`);
  lines.push(`  • Efectivo: Bs. ${d.ventasEf.toFixed(2)}`);
  lines.push(`  • Banco / QR: Bs. ${d.ventasQr.toFixed(2)}`);
  if ((d.totalDelivery || 0) > 0) {
    lines.push(`  • Incluye Delivery: Bs. ${(d.totalDelivery || 0).toFixed(2)}`);
  }

  if ((d.ingresosExtra || 0) > 0) {
    lines.push(`+ Ingresos extra: Bs. ${(d.ingresosExtra || 0).toFixed(2)}`);
  }

  const totalEgresos =
    (d.mercado || 0) + (d.personal || 0) + (d.servicios || 0) + (d.retiroDuena || 0);
  if (totalEgresos > 0) {
    lines.push(`────────────────`);
    lines.push(`*Egresos:* Bs. ${totalEgresos.toFixed(2)}`);
    if ((d.mercado || 0) > 0) lines.push(`  • Mercado / Insumos: Bs. ${(d.mercado || 0).toFixed(2)}`);
    if ((d.personal || 0) > 0) lines.push(`  • Personal / Prov.: Bs. ${(d.personal || 0).toFixed(2)}`);
    if ((d.servicios || 0) > 0) lines.push(`  • Servicios / Oper.: Bs. ${(d.servicios || 0).toFixed(2)}`);
    if ((d.retiroDuena || 0) > 0) lines.push(`  • Retiro Dueña / Pers.: Bs. ${(d.retiroDuena || 0).toFixed(2)}`);
  }

  if ((d.aportesInsumos || 0) > 0) {
    lines.push(`Saldo Fondo Insumos: Bs. ${(d.saldoFondoInsumos ?? 0).toFixed(2)}`);
  }

  lines.push(`────────────────`);
  if (typeof d.saldoEfectivoEsperado === "number") {
    lines.push(`EF esperado cajón: Bs. ${d.saldoEfectivoEsperado.toFixed(2)}`);
  }
  if (typeof d.efectivoContado === "number") {
    lines.push(`EF contado: Bs. ${d.efectivoContado.toFixed(2)}`);
  }
  if (typeof d.diferencia === "number") {
    const label =
      Math.abs(d.diferencia) < 0.01
        ? "Cuadre exacto"
        : d.diferencia > 0
        ? `Sobrante +Bs. ${d.diferencia.toFixed(2)}`
        : `Faltante Bs. ${d.diferencia.toFixed(2)}`;
    lines.push(`Resultado: ${label}`);
  }

  return lines.join("\n");
}
