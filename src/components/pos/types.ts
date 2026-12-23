import { ItemVentaInput } from "@/actions/venta-actions";
import { ModalidadTicket } from "@/utils/pos-constants";

export type { ModalidadTicket };

export interface Producto {
  id: string;
  categoriaId: string;
  codigoCorto: string;
  nombre: string;
  precioBase: number;
  esFavoritoFlash: boolean;
  activo: boolean;
}

export interface Categoria {
  id: string;
  nombre: string;
  colorSemantica: string;
  icono: string;
  orden: number;
}

export interface ToppingFijo {
  id: string;
  nombre: string;
  precio: number;
  activo: boolean;
}

export interface Usuario {
  id: string;
  nombre: string;
  rol: "ADMIN" | "CAJERA" | "LOGISTICA";
  pin4Digitos: string;
}

export interface TurnoCaja {
  id: string;
  fechaApertura: string | null;
  fechaCierre: string | null;
  cajeraId: string;
  fondoInicialEfectivo: number;
  saldoEfectivoEsperado: number;
  saldoQrAcumulado: number;
  efectivoContadoCiego: number | null;
  diferenciaEfectivo: number | null;
  estado: "ABIERTO" | "CERRADO";
}

export interface MovimientoCaja {
  id: string;
  turnoId?: string;
  fechaHora: string | null;
  tipo: string;
  bolsillo: string;
  monto: number;
  motivo: string;
  notaOpcional?: string | null;
  registradoPorId?: string;
  receptorId?: string | null;
  comprobanteFotoUrl?: string | null;
  estadoRendicion: string;
  registradoPorNombre?: string;
  receptorNombre?: string;
}

export interface VentaRegistro {
  id: string;
  turnoId: string;
  nroTicket: number;
  fechaHora: string | null;
  cajeraId: string;
  cajeraNombre?: string;
  metodoPago: "EFECTIVO" | "QR" | "MIXTO";
  montoEfectivo: number;
  montoQr: number;
  efectivoRecibido: number;
  vueltoEntregado: number;
  subtotalBase: number;
  totalExtras: number;
  totalFinal: number;
  snapshotTicketJson: string;
}

export interface SnapshotTicket {
  modalidad?: ModalidadTicket;
  costoDelivery?: number;
  clienteNombre?: string;
  items?: ItemVentaInput[];
}

export type EventoCinta =
  | { tipoEvento: "VENTA"; data: VentaRegistro; timestamp: string | null }
  | { tipoEvento: "MOVIMIENTO"; data: MovimientoCaja; timestamp: string | null };

export interface ExtraFijoItem {
  id: string;
  nombre: string;
  precio: number;
}

export interface ExtraLibreItem {
  monto: number;
  nota?: string;
}

export interface TicketLine {
  lineId: string;
  productoId: string;
  nombre: string;
  precioBase: number;
  cantidad: number;
  nota?: string;
  extrasFijos: ExtraFijoItem[];
  extrasLibres: ExtraLibreItem[];
}

export interface ParkedTicket {
  id: string;
  label: string;
  createdAt: string;
  modalidad: ModalidadTicket;
  costoDelivery?: number;
  clienteNombre: string;
  lines: TicketLine[];
}

export interface UltimoTicketResumen {
  nroTicket: number;
  ventaId: string;
  total: number;
  metodoPago: "EFECTIVO" | "QR" | "MIXTO";
  montoEfectivo: number;
  montoQr: number;
  vueltoEntregado: number;
}

export function getLineUnitExtras(line: TicketLine): number {
  const fijos = line.extrasFijos.reduce((s, e) => s + e.precio, 0);
  const libres = line.extrasLibres.reduce((s, e) => s + e.monto, 0);
  return fijos + libres;
}

export function getLineUnitTotal(line: TicketLine): number {
  return line.precioBase + getLineUnitExtras(line);
}

export function getLineTotal(line: TicketLine): number {
  return getLineUnitTotal(line) * line.cantidad;
}

export function expandLinesToItems(lines: TicketLine[]): ItemVentaInput[] {
  const items: ItemVentaInput[] = [];
  for (const line of lines) {
    const totalItem = getLineUnitTotal(line);
    for (let i = 0; i < line.cantidad; i++) {
      items.push({
        productoId: line.productoId,
        nombre: line.nombre,
        precioBase: line.precioBase,
        nota: line.nota?.trim() || undefined,
        extrasFijos: line.extrasFijos.map((e) => ({ ...e })),
        extrasLibres: line.extrasLibres.map((e) => ({ ...e })),
        totalItem,
      });
    }
  }
  return items;
}

/**
 * Interpreta entrada tipo supermercado: "3*05", "3x05", "#05" o texto libre.
 */
export function parseSupermarketQuery(raw: string): { qty: number; search: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2})\s*[*xX]\s*(.*)$/);
  if (match) {
    const parsedQty = Math.min(99, Math.max(1, parseInt(match[1], 10)));
    return { qty: parsedQty, search: match[2].trim().toLowerCase() };
  }
  return { qty: 1, search: trimmed.toLowerCase() };
}
