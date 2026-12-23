"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  Trash2,
  Check,
  QrCode,
  RotateCcw,
  Banknote,
  Scale,
  Receipt,
  Minus,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  PauseCircle,
  Store,
  ShoppingBag,
  Truck,
  HandCoins,
} from "lucide-react";
import {
  ModalidadTicket,
  TicketLine,
  UltimoTicketResumen,
  getLineTotal,
  getLineUnitExtras,
  getLineUnitTotal,
} from "./types";
import { DELIVERY_DEFAULT_FEE } from "@/utils/pos-constants";

interface TicketCobroPanelProps {
  lines: TicketLine[];
  selectedLineId: string | null;
  modalidad: ModalidadTicket;
  costoDelivery: number;
  clienteNombre: string;
  disabled?: boolean;
  onChangeModalidad: (m: ModalidadTicket) => void;
  onChangeCostoDelivery: (monto: number) => void;
  onChangeClienteNombre: (name: string) => void;
  onSelectLine: (lineId: string) => void;
  onUpdateQty: (lineId: string, delta: number) => void;
  onRemoveLine: (lineId: string) => void;
  onClearLineNota: (lineId: string) => void;
  onRemoveExtraFijo: (lineId: string, extraIndex: number) => void;
  onRemoveExtraLibre: (lineId: string, extraIndex: number) => void;
  onParkTicket: () => void;
  onDejarFiado: () => Promise<boolean>;
  onLimpiarTicket: () => void;
  onProcesarVenta: (datosPago: {
    metodoPago: "EFECTIVO" | "QR" | "MIXTO";
    montoEfectivo: number;
    montoQr: number;
    efectivoRecibido: number;
    vueltoEntregado: number;
  }) => Promise<boolean>;
  isProcessing: boolean;
  ultimoTicketGenerado: UltimoTicketResumen | null;
  showPostSaleBanner: boolean;
  onDismissPostSaleBanner: () => void;
  onOpenAnularUltimo: () => void;
  onOpenQrCobro: (opts: {
    monto: number;
    canConfirm: boolean;
    onConfirm: () => Promise<void>;
  }) => void;
  modalAbierto: boolean;
}

export function TicketCobroPanel({
  lines,
  selectedLineId,
  modalidad,
  costoDelivery,
  clienteNombre,
  disabled = false,
  onChangeModalidad,
  onChangeCostoDelivery,
  onChangeClienteNombre,
  onSelectLine,
  onUpdateQty,
  onRemoveLine,
  onClearLineNota,
  onRemoveExtraFijo,
  onRemoveExtraLibre,
  onParkTicket,
  onDejarFiado,
  onLimpiarTicket,
  onProcesarVenta,
  isProcessing,
  ultimoTicketGenerado,
  showPostSaleBanner,
  onDismissPostSaleBanner,
  onOpenAnularUltimo,
  onOpenQrCobro,
  modalAbierto,
}: TicketCobroPanelProps) {
  const [metodoPago, setMetodoPago] = useState<"EFECTIVO" | "QR" | "MIXTO">("EFECTIVO");
  const [efectivoRecibidoStr, setEfectivoRecibidoStr] = useState<string>("");
  const [montoQrMixtoStr, setMontoQrMixtoStr] = useState<string>("");

  const totalUnidades = lines.reduce((acc, l) => acc + l.cantidad, 0);
  const subtotalBase = lines.reduce((acc, l) => acc + l.precioBase * l.cantidad, 0);
  const totalExtras = lines.reduce(
    (acc, l) => acc + getLineUnitExtras(l) * l.cantidad,
    0
  );
  const deliveryFee =
    modalidad === "DELIVERY" && lines.length > 0
      ? Math.max(0, +(Number(costoDelivery) || 0).toFixed(2))
      : 0;
  const totalFinal = +(subtotalBase + totalExtras + deliveryFee).toFixed(2);

  const qrMixtoVal =
    metodoPago === "MIXTO"
      ? Math.min(totalFinal, Math.max(0, parseFloat(montoQrMixtoStr) || 0))
      : 0;

  const saldoEfectivoRequerido =
    metodoPago === "MIXTO"
      ? Math.max(0, +(totalFinal - qrMixtoVal).toFixed(2))
      : totalFinal;

  const tieneMontoIngresado = efectivoRecibidoStr.trim() !== "";
  const efectivoIngresado = tieneMontoIngresado ? parseFloat(efectivoRecibidoStr) : saldoEfectivoRequerido;
  const efectivoValidoNum = !isNaN(efectivoIngresado) && efectivoIngresado >= 0;

  const efectivoInsuficiente =
    (metodoPago === "EFECTIVO" || metodoPago === "MIXTO") &&
    tieneMontoIngresado &&
    (!efectivoValidoNum || efectivoIngresado < saldoEfectivoRequerido);

  const mixtoInvalido =
    metodoPago === "MIXTO" && (qrMixtoVal <= 0 || qrMixtoVal >= totalFinal);

  const vuelto =
    !efectivoInsuficiente && efectivoValidoNum
      ? Math.max(0, +(efectivoIngresado - saldoEfectivoRequerido).toFixed(2))
      : 0;

  const puedeCobrar =
    !disabled &&
    lines.length > 0 &&
    !isProcessing &&
    !efectivoInsuficiente &&
    !mixtoInvalido;

  const generarBilletesRapidos = (requerido: number) => {
    if (requerido <= 0) return [];
    const cortes = [10, 20, 50, 100, 200];
    const sugeridos: number[] = [];

    const prox10 = Math.ceil(requerido / 10) * 10;
    if (prox10 > requerido && !cortes.includes(prox10)) {
      sugeridos.push(prox10);
    }

    for (const c of cortes) {
      if (c > requerido && !sugeridos.includes(c)) {
        sugeridos.push(c);
      }
    }
    return sugeridos.slice(0, 4);
  };

  const billetesSugeridos = generarBilletesRapidos(saldoEfectivoRequerido);

  const handleCambiarMetodo = (nuevo: "EFECTIVO" | "QR" | "MIXTO") => {
    setMetodoPago(nuevo);
    setEfectivoRecibidoStr("");
    if (nuevo !== "MIXTO") {
      setMontoQrMixtoStr("");
    }
  };

  const handleConfirmarCobro = useCallback(async () => {
    if (!puedeCobrar) return;

    let montoEfectivo = 0;
    let montoQr = 0;
    let rec = 0;
    let vuel = 0;

    if (metodoPago === "EFECTIVO") {
      montoEfectivo = totalFinal;
      rec = tieneMontoIngresado ? efectivoIngresado : totalFinal;
      vuel = +(rec - totalFinal).toFixed(2);
    } else if (metodoPago === "QR") {
      montoQr = totalFinal;
      rec = 0;
      vuel = 0;
    } else {
      montoQr = qrMixtoVal;
      montoEfectivo = +(totalFinal - qrMixtoVal).toFixed(2);
      rec = tieneMontoIngresado ? efectivoIngresado : montoEfectivo;
      vuel = +(rec - montoEfectivo).toFixed(2);
    }

    const ok = await onProcesarVenta({
      metodoPago,
      montoEfectivo,
      montoQr,
      efectivoRecibido: rec,
      vueltoEntregado: vuel,
    });

    if (ok) {
      setEfectivoRecibidoStr("");
      setMontoQrMixtoStr("");
    }
  }, [
    puedeCobrar,
    metodoPago,
    totalFinal,
    tieneMontoIngresado,
    efectivoIngresado,
    qrMixtoVal,
    onProcesarVenta,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F2" && !modalAbierto && puedeCobrar) {
        e.preventDefault();
        handleConfirmarCobro();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalAbierto, puedeCobrar, handleConfirmarCobro]);

  const getCheckoutLabel = () => {
    if (isProcessing) return "REGISTRANDO...";
    if (lines.length === 0) return "AGREGA PRODUCTOS";
    if (metodoPago === "QR") return `CONFIRMAR QR · BS. ${totalFinal.toFixed(2)}`;
    if (metodoPago === "MIXTO") return `COBRAR MIXTO · BS. ${totalFinal.toFixed(2)}`;
    if (!tieneMontoIngresado || vuelto === 0) {
      return `COBRAR EXACTO · BS. ${totalFinal.toFixed(2)}`;
    }
    return `COBRAR · VUELTO BS. ${vuelto.toFixed(2)}`;
  };

  return (
    <aside className="w-full md:w-[350px] lg:w-[400px] xl:w-[430px] bg-white border-t md:border-t-0 md:border-l border-slate-300 flex flex-col md:h-full select-none shrink-0 shadow-[-2px_0_8px_rgba(15,23,42,0.04)]">
      {/* 1. CABECERA DEL TICKET */}
      <div className="h-11 px-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Ticket en Curso
          </span>
          {totalUnidades > 0 && (
            <span className="text-[11px] font-mono font-bold text-slate-800 bg-slate-200 px-2 py-0.5 rounded tabular-nums">
              {totalUnidades} {totalUnidades === 1 ? "ud." : "uds."}
            </span>
          )}
        </div>

        {lines.length > 0 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void onDejarFiado()}
              title="Registrar ticket como fiado / por cobrar"
              className="text-[11px] text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-300 px-2 py-1 rounded transition-colors cursor-pointer flex items-center gap-1 font-semibold"
            >
              <HandCoins className="w-3.5 h-3.5 text-sky-700" strokeWidth={2} />
              <span>Fiado</span>
            </button>
            <button
              type="button"
              onClick={onParkTicket}
              title="Poner pedido en espera para atender al siguiente (F6)"
              className="text-[11px] text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-2 py-1 rounded transition-colors cursor-pointer flex items-center gap-1 font-semibold"
            >
              <PauseCircle className="w-3.5 h-3.5 text-amber-600" strokeWidth={2} />
              <span>Espera</span>
              <kbd className="hidden xl:inline text-[9px] font-mono text-amber-700">F6</kbd>
            </button>
            <button
              type="button"
              onClick={onLimpiarTicket}
              className="text-[11px] text-slate-500 hover:text-rose-700 font-semibold hover:bg-rose-50 px-2 py-1 rounded transition-colors cursor-pointer flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Vaciar</span>
            </button>
          </div>
        )}
      </div>

      {/* 1B. BARRA BISTRÓ: LOCAL / LLEVAR / DELIVERY + NOMBRE EN VASO */}
      {lines.length > 0 && (
        <div className="px-3.5 py-1.5 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-white p-0.5 rounded-md border border-slate-300 shrink-0">
            <button
              type="button"
              onClick={() => onChangeModalidad("LOCAL")}
              className={`h-6 px-2 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                modalidad === "LOCAL"
                  ? "bg-[#162032] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Store className="w-3 h-3" />
              <span>Local</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeModalidad("PARA_LLEVAR")}
              className={`h-6 px-2 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                modalidad === "PARA_LLEVAR"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ShoppingBag className="w-3 h-3" />
              <span>Llevar</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeModalidad("DELIVERY")}
              className={`h-6 px-2 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                modalidad === "DELIVERY"
                  ? "bg-indigo-700 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Truck className="w-3 h-3" />
              <span>Delivery</span>
            </button>
          </div>

          <input
            type="text"
            value={clienteNombre}
            onChange={(e) => onChangeClienteNombre(e.target.value)}
            placeholder="Cliente / Vaso (opcional)"
            maxLength={28}
            className="flex-1 h-7 bg-white border border-slate-300 focus:border-sky-600 rounded-md px-2.5 text-[11px] text-slate-900 placeholder-slate-400 focus:outline-none min-w-[115px]"
          />
        </div>
      )}

      {/* 1C. CABECERA DE COLUMNAS DE CINTA REGISTRADORA */}
      {lines.length > 0 && (
        <div className="px-3.5 py-1.5 bg-slate-100 border-b border-slate-200 grid grid-cols-[78px_1fr_84px] text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
          <span>Cant</span>
          <span>Descripción</span>
          <span className="text-right pr-6">Importe</span>
        </div>
      )}

      {/* 2. CINTA REGISTRADORA COMERCIAL O BANNER POST-VENTA */}
      <div className="flex-1 min-h-[160px] overflow-y-auto divide-y divide-slate-200 bg-white">
        {lines.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-5 text-center bg-slate-50/40">
            {showPostSaleBanner && ultimoTicketGenerado ? (
              <div className="w-full max-w-[330px] rounded-xl bg-white border-2 border-emerald-500 p-4 text-left space-y-3 shadow-md animate-pos-modal">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        Ticket #{ultimoTicketGenerado.nroTicket} cobrado
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 tabular-nums">
                        Total Bs. {ultimoTicketGenerado.total.toFixed(2)} · {ultimoTicketGenerado.metodoPago}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissPostSaleBanner}
                    className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {ultimoTicketGenerado.vueltoEntregado > 0 && (
                  <div className="rounded-lg bg-[#162032] border border-slate-800 px-3 py-2.5 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Entregar Vuelto
                    </span>
                    <span className="text-xl font-bold font-mono tabular-nums text-emerald-400">
                      Bs. {ultimoTicketGenerado.vueltoEntregado.toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-[11px]">
                  <span className="text-slate-500">Caja lista para siguiente venta</span>
                  <button
                    type="button"
                    onClick={onOpenAnularUltimo}
                    className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Anular</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-slate-400">
                <Receipt className="w-9 h-9 mx-auto text-slate-300 mb-2" strokeWidth={1.5} />
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Caja Lista
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Toca productos o ingresa PLU (ej. <span className="font-mono font-semibold text-slate-700">3*05</span>)
                </p>
              </div>
            )}
          </div>
        ) : (
          lines.map((line, index) => {
            const isSelected = selectedLineId === line.lineId;
            const lineTotal = getLineTotal(line);
            const unitTotal = getLineUnitTotal(line);

            return (
              <div
                key={line.lineId}
                onClick={() => onSelectLine(line.lineId)}
                className={`py-2.5 px-3.5 transition-colors cursor-pointer relative animate-pos-line ${
                  isSelected
                    ? "bg-sky-50 border-l-[3px] border-l-sky-600"
                    : index % 2 === 1
                    ? "bg-slate-50/70 hover:bg-slate-100/70 border-l-[3px] border-l-transparent"
                    : "bg-white hover:bg-slate-50 border-l-[3px] border-l-transparent"
                }`}
              >
                <div className="grid grid-cols-[78px_1fr_auto] items-center gap-2">
                  {/* Stepper de cantidad */}
                  <div
                    className="flex items-center gap-0.5 bg-slate-100 border border-slate-300 rounded-md p-0.5 w-fit"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.lineId, -1)}
                      className="w-5 h-6 rounded flex items-center justify-center text-slate-600 hover:text-rose-700 hover:bg-white cursor-pointer transition-colors"
                    >
                      <Minus className="w-3 h-3" strokeWidth={2.5} />
                    </button>
                    <span className="w-5 text-center text-xs font-mono font-bold text-slate-900 tabular-nums">
                      {line.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.lineId, 1)}
                      className="w-5 h-6 rounded flex items-center justify-center text-slate-600 hover:text-emerald-700 hover:bg-white cursor-pointer transition-colors"
                    >
                      <Plus className="w-3 h-3" strokeWidth={2.5} />
                    </button>
                  </div>

                  {/* Descripción */}
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-slate-900 leading-snug truncate">
                      {line.nombre}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 tabular-nums">
                      {line.cantidad > 1
                        ? `Bs. ${unitTotal.toFixed(2)} c/u`
                        : `Bs. ${line.precioBase.toFixed(2)}`}
                    </div>
                  </div>

                  {/* Subtotal + borrar */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-bold text-xs font-mono tabular-nums text-slate-900">
                      Bs. {lineTotal.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveLine(line.lineId);
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {(line.nota || line.extrasFijos.length > 0 || line.extrasLibres.length > 0) && (
                  <div
                    className="mt-1.5 flex flex-wrap gap-1 pl-[84px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {line.nota && (
                      <button
                        type="button"
                        onClick={() => onClearLineNota(line.lineId)}
                        title="Tocar para quitar nota"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-100 border border-sky-300 text-[10px] font-semibold text-sky-900 hover:bg-rose-100 hover:border-rose-300 hover:text-rose-900 transition-colors cursor-pointer"
                      >
                        <span>{line.nota}</span>
                        <X className="w-2.5 h-2.5 opacity-75" />
                      </button>
                    )}
                    {line.extrasFijos.map((ef, i) => (
                      <button
                        key={`ef-${i}`}
                        type="button"
                        onClick={() => onRemoveExtraFijo(line.lineId, i)}
                        title="Tocar para quitar extra"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-300 text-[10px] font-semibold text-emerald-900 hover:bg-rose-100 hover:border-rose-300 hover:text-rose-900 transition-colors cursor-pointer"
                      >
                        <span>
                          + {ef.nombre} (+{ef.precio.toFixed(0)})
                        </span>
                        <X className="w-2.5 h-2.5 opacity-75" />
                      </button>
                    ))}
                    {line.extrasLibres.map((el, i) => (
                      <button
                        key={`el-${i}`}
                        type="button"
                        onClick={() => onRemoveExtraLibre(line.lineId, i)}
                        title="Tocar para quitar extra"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10px] font-semibold text-amber-900 hover:bg-rose-100 hover:border-rose-300 hover:text-rose-900 transition-colors cursor-pointer"
                      >
                        <span>
                          + {el.nota || "Extra"} (+{el.monto.toFixed(0)})
                        </span>
                        <X className="w-2.5 h-2.5 opacity-75" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Línea automática de Delivery (base Bs. 3.00 editable) */}
        {lines.length > 0 && modalidad === "DELIVERY" && (
          <div className="py-2.5 px-3.5 bg-indigo-50/80 border-l-[3px] border-l-indigo-600 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-md bg-indigo-100 border border-indigo-300 flex items-center justify-center shrink-0">
                <Truck className="w-3.5 h-3.5 text-indigo-700" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs text-indigo-950">Delivery</div>
                <div className="text-[10px] text-indigo-700 font-medium">
                  Base Bs. {DELIVERY_DEFAULT_FEE.toFixed(2)} · Editable
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[11px] font-mono font-semibold text-indigo-700">Bs.</span>
              <input
                type="number"
                min="0"
                step="0.5"
                aria-label="Costo de delivery en bolivianos"
                value={costoDelivery}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onChangeCostoDelivery(isNaN(val) || val < 0 ? 0 : val);
                }}
                className="w-20 h-8 bg-white border border-indigo-300 focus:border-indigo-600 rounded-md px-2 text-right text-xs font-mono font-bold tabular-nums text-indigo-950 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* 3. VISOR DIGITAL DE CAJA + CONSOLA DE COBRO */}
      <div className="bg-slate-50 border-t-2 border-slate-300 p-2.5 space-y-2 shrink-0">
        {/* Visor Digital de Registradora */}
        <div className="bg-[#162032] text-white rounded-lg px-3 py-2 flex items-center justify-between border border-slate-800 shadow-inner">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Total a Pagar
            </span>
            {totalExtras > 0 || deliveryFee > 0 ? (
              <span className="text-[10px] font-mono text-slate-300 tabular-nums">
                Base {subtotalBase.toFixed(2)}
                {totalExtras > 0 ? ` + Extras ${totalExtras.toFixed(2)}` : ""}
                {deliveryFee > 0 ? ` + Delivery ${deliveryFee.toFixed(2)}` : ""}
              </span>
            ) : (
              <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                MONEDA: BOLIVIANOS
              </span>
            )}
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-emerald-400 tracking-tight">
            <span className="text-sm font-normal text-slate-400 mr-1">Bs.</span>
            {totalFinal.toFixed(2)}
          </div>
        </div>

        {/* Método de Pago */}
        <div className="bg-slate-200/80 p-1 rounded-lg border border-slate-300 grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => handleCambiarMetodo("EFECTIVO")}
            className={`h-8 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              metodoPago === "EFECTIVO"
                ? "bg-white text-slate-900 border border-slate-300 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Banknote className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2} />
            <span>Efectivo</span>
          </button>

          <button
            type="button"
            onClick={() => handleCambiarMetodo("QR")}
            className={`h-8 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              metodoPago === "QR"
                ? "bg-white text-slate-900 border border-slate-300 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <QrCode className="w-3.5 h-3.5 text-sky-600" strokeWidth={2} />
            <span>Banco / QR</span>
          </button>

          <button
            type="button"
            onClick={() => handleCambiarMetodo("MIXTO")}
            className={`h-8 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              metodoPago === "MIXTO"
                ? "bg-white text-slate-900 border border-slate-300 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-amber-600" strokeWidth={2} />
            <span>Mixto</span>
          </button>
        </div>

        {/* Panel Efectivo */}
        {metodoPago === "EFECTIVO" && lines.length > 0 && (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setEfectivoRecibidoStr("")}
                className={`h-8 px-2.5 rounded-md font-mono text-xs font-bold transition-colors cursor-pointer border shrink-0 ${
                  !tieneMontoIngresado
                    ? "bg-emerald-600 border-emerald-700 text-white"
                    : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Exacto
              </button>
              <div className="grid grid-cols-4 gap-1.5 flex-1">
                {billetesSugeridos.map((monto) => (
                  <button
                    key={monto}
                    type="button"
                    onClick={() => setEfectivoRecibidoStr(monto.toString())}
                    className={`h-8 rounded-md font-mono text-xs font-bold transition-colors cursor-pointer border tabular-nums ${
                      tieneMontoIngresado && efectivoIngresado === monto
                        ? "bg-emerald-600 border-emerald-700 text-white"
                        : "bg-white border-slate-300 text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {monto}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`h-12 px-3 rounded-lg border flex items-center justify-between gap-2 ${
                efectivoInsuficiente
                  ? "bg-rose-50 border-rose-400"
                  : vuelto > 0
                  ? "bg-emerald-50 border-emerald-500"
                  : "bg-white border-slate-300"
              }`}
            >
              <div className="min-w-0">
                {efectivoInsuficiente ? (
                  <div className="flex items-center gap-1.5 text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold font-mono tabular-nums">
                      Faltan Bs. {(saldoEfectivoRequerido - (efectivoValidoNum ? efectivoIngresado : 0)).toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block leading-none mb-0.5">
                      Vuelto a Entregar
                    </span>
                    <span className="text-lg font-bold font-mono tabular-nums text-emerald-800 leading-none">
                      Bs. {vuelto.toFixed(2)}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-medium text-slate-500">Recibido:</span>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder={totalFinal.toFixed(0)}
                    value={efectivoRecibidoStr}
                    onChange={(e) => setEfectivoRecibidoStr(e.target.value)}
                    className="w-24 h-8 bg-slate-50 border border-slate-300 focus:border-emerald-600 text-slate-900 placeholder-slate-400 text-sm rounded-md pl-2.5 pr-6 text-right font-mono font-bold focus:outline-none tabular-nums"
                  />
                  {tieneMontoIngresado && (
                    <button
                      type="button"
                      onClick={() => setEfectivoRecibidoStr("")}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Panel QR */}
        {metodoPago === "QR" && lines.length > 0 && (
          <div className="p-2 rounded-lg bg-sky-50 border border-sky-300 flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() =>
                onOpenQrCobro({
                  monto: totalFinal,
                  canConfirm: puedeCobrar,
                  onConfirm: handleConfirmarCobro,
                })
              }
              title="Ampliar QR oficial para el cliente"
              className="flex items-center gap-2.5 text-left group cursor-pointer min-w-0 flex-1"
            >
              <div className="w-10 h-10 rounded-md bg-white border border-sky-300 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs group-hover:border-sky-600 transition-colors">
                <Image
                  src="/qr-cobro-ebenezer.jpg"
                  alt="QR Cobro Eben Ezer"
                  width={40}
                  height={40}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-sky-900 group-hover:text-sky-700 truncate">
                  Mostrar QR de Cobro
                </div>
                <div className="text-[10px] text-sky-700 truncate">
                  Banco Ganadero · Toca para ampliar
                </div>
              </div>
            </button>
            <div className="text-right shrink-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 block leading-none">
                Monto QR
              </span>
              <span className="text-base font-bold font-mono tabular-nums text-sky-900">
                Bs. {totalFinal.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        {/* Panel Mixto */}
        {metodoPago === "MIXTO" && lines.length > 0 && (
          <div className="space-y-2 bg-white p-2.5 rounded-lg border border-slate-300 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-slate-600">Parte por QR:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onOpenQrCobro({
                      monto: qrMixtoVal > 0 ? qrMixtoVal : totalFinal,
                      canConfirm: puedeCobrar,
                      onConfirm: handleConfirmarCobro,
                    })
                  }
                  title="Mostrar QR oficial de la dueña"
                  className="h-7 px-2 rounded bg-sky-700 hover:bg-sky-600 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <QrCode className="w-3 h-3" />
                  <span>Ver QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMontoQrMixtoStr((totalFinal / 2).toFixed(2))}
                  className="h-7 px-2 rounded bg-sky-50 border border-sky-300 text-[11px] font-mono font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                >
                  50%
                </button>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="0.00"
                  value={montoQrMixtoStr}
                  onChange={(e) => setMontoQrMixtoStr(e.target.value)}
                  className="w-24 h-7 bg-slate-50 border border-slate-300 focus:border-sky-600 text-sky-900 font-mono tabular-nums text-xs rounded-md px-2 text-right font-bold focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200">
              <div>
                <span className="text-slate-600 block">Restante en Efectivo:</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  Bs. {saldoEfectivoRequerido.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Recibe:</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder={saldoEfectivoRequerido.toFixed(0)}
                  value={efectivoRecibidoStr}
                  onChange={(e) => setEfectivoRecibidoStr(e.target.value)}
                  className="w-20 h-7 bg-slate-50 border border-slate-300 focus:border-emerald-600 text-slate-900 font-mono tabular-nums text-xs rounded-md px-2 text-right font-bold focus:outline-none"
                />
              </div>
            </div>

            {(mixtoInvalido || efectivoInsuficiente || vuelto > 0) && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-[11px] font-mono">
                {mixtoInvalido ? (
                  <span className="text-amber-700 font-sans font-semibold">
                    El monto QR debe ser mayor a 0 y menor al total
                  </span>
                ) : efectivoInsuficiente ? (
                  <span className="text-rose-700 font-bold">
                    Faltan Bs. {(saldoEfectivoRequerido - (efectivoValidoNum ? efectivoIngresado : 0)).toFixed(2)} en efectivo
                  </span>
                ) : (
                  <>
                    <span className="text-emerald-700 font-sans font-bold">Vuelto:</span>
                    <span className="text-emerald-800 font-bold">Bs. {vuelto.toFixed(2)}</span>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tecla Maestra de Cobro (sin transición de color para respuesta instantánea) */}
        <button
          type="button"
          disabled={!puedeCobrar}
          onClick={handleConfirmarCobro}
          className={`w-full h-12 rounded-lg font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-transform active:translate-y-[1px] cursor-pointer shadow-sm ${
            !puedeCobrar
              ? "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300 shadow-none"
              : metodoPago === "QR"
              ? "bg-sky-700 hover:bg-sky-600 text-white"
              : "bg-emerald-600 hover:bg-emerald-500 text-white"
          }`}
        >
          <Check className="w-4 h-4" strokeWidth={2.5} />
          <span>{getCheckoutLabel()}</span>
          {puedeCobrar && (
            <kbd className="hidden xl:inline-block ml-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/20 text-white">
              F2
            </kbd>
          )}
        </button>

        {ultimoTicketGenerado && !(lines.length === 0 && showPostSaleBanner) && (
          <div className="flex items-center justify-between text-[11px] pt-0.5 px-0.5">
            <span className="text-slate-500 font-mono tabular-nums">
              Último: #{ultimoTicketGenerado.nroTicket} · Bs. {ultimoTicketGenerado.total.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={onOpenAnularUltimo}
              className="text-slate-600 hover:text-rose-700 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-rose-600" strokeWidth={1.75} />
              <span>Anular último</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
