"use client";

import React, { useState, useEffect, useCallback } from "react";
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
} from "lucide-react";
import {
  TicketLine,
  UltimoTicketResumen,
  getLineTotal,
  getLineUnitExtras,
  getLineUnitTotal,
} from "./types";

interface TicketCobroPanelProps {
  lines: TicketLine[];
  selectedLineId: string | null;
  disabled?: boolean;
  onSelectLine: (lineId: string) => void;
  onUpdateQty: (lineId: string, delta: number) => void;
  onRemoveLine: (lineId: string) => void;
  onRemoveExtraFijo: (lineId: string, extraIndex: number) => void;
  onRemoveExtraLibre: (lineId: string, extraIndex: number) => void;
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
  modalAbierto: boolean;
}

export function TicketCobroPanel({
  lines,
  selectedLineId,
  disabled = false,
  onSelectLine,
  onUpdateQty,
  onRemoveLine,
  onRemoveExtraFijo,
  onRemoveExtraLibre,
  onLimpiarTicket,
  onProcesarVenta,
  isProcessing,
  ultimoTicketGenerado,
  showPostSaleBanner,
  onDismissPostSaleBanner,
  onOpenAnularUltimo,
  modalAbierto,
}: TicketCobroPanelProps) {
  const [metodoPago, setMetodoPago] = useState<"EFECTIVO" | "QR" | "MIXTO">("EFECTIVO");
  const [efectivoRecibidoStr, setEfectivoRecibidoStr] = useState<string>("");
  const [montoQrMixtoStr, setMontoQrMixtoStr] = useState<string>("");

  // Totales tabulares
  const totalUnidades = lines.reduce((acc, l) => acc + l.cantidad, 0);
  const subtotalBase = lines.reduce((acc, l) => acc + l.precioBase * l.cantidad, 0);
  const totalExtras = lines.reduce(
    (acc, l) => acc + getLineUnitExtras(l) * l.cantidad,
    0
  );
  const totalFinal = subtotalBase + totalExtras;

  // Cálculo de montos para EFECTIVO y MIXTO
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

  // Cortes inteligentes para Bolivia (sin duplicar exacto)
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

  // Atajo F2 para cobrar instantáneamente sin soltar teclado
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
    <aside className="w-full lg:w-[400px] xl:w-[420px] bg-[#131720] border-t lg:border-t-0 lg:border-l border-[#252B3B] flex flex-col h-[52vh] lg:h-full select-none shrink-0">
      {/* 1. CABECERA DEL TICKET */}
      <div className="h-11 px-4 bg-[#0E1117] border-b border-[#252B3B] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B95A9]">
            Pedido Actual
          </span>
          {totalUnidades > 0 && (
            <span className="text-[11px] font-mono font-bold text-[#E6EAF2] bg-[#1A1F2B] px-2 py-0.5 rounded-md border border-[#252B3B] tabular-nums">
              {totalUnidades} {totalUnidades === 1 ? "ud." : "uds."}
            </span>
          )}
        </div>

        {lines.length > 0 && (
          <button
            type="button"
            onClick={onLimpiarTicket}
            className="text-[11px] text-[#8B95A9] hover:text-rose-400 font-medium hover:bg-rose-500/10 px-2 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Vaciar</span>
          </button>
        )}
      </div>

      {/* 2. LISTA AGRUPADA DEL TICKET O BANNER POST-VENTA */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#1E2433] bg-[#131720]">
        {lines.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-5 text-center">
            {showPostSaleBanner && ultimoTicketGenerado ? (
              <div className="w-full max-w-[320px] rounded-xl bg-[#161E29] border border-emerald-500/35 p-4 text-left space-y-3 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-[#E6EAF2]">
                        Ticket #{ultimoTicketGenerado.nroTicket} cobrado
                      </div>
                      <div className="text-[11px] font-mono text-[#8B95A9] tabular-nums">
                        Total Bs. {ultimoTicketGenerado.total.toFixed(2)} · {ultimoTicketGenerado.metodoPago}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissPostSaleBanner}
                    className="text-[#5D667A] hover:text-[#E6EAF2] p-0.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {ultimoTicketGenerado.vueltoEntregado > 0 && (
                  <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-3 py-2.5 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Entregar Vuelto
                    </span>
                    <span className="text-xl font-bold font-mono tabular-nums text-emerald-300">
                      Bs. {ultimoTicketGenerado.vueltoEntregado.toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-[#252B3B] text-[11px]">
                  <span className="text-[#5D667A]">Listo para el siguiente pedido</span>
                  <button
                    type="button"
                    onClick={onOpenAnularUltimo}
                    className="text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Anular</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-[#5D667A]">
                <Receipt className="w-8 h-8 mx-auto text-[#252B3B] mb-2" strokeWidth={1.5} />
                <p className="text-xs font-medium text-[#8B95A9]">Pedido vacío</p>
                <p className="text-[11px] text-[#5D667A] mt-0.5">
                  Toca un producto de la izquierda para iniciar
                </p>
              </div>
            )}
          </div>
        ) : (
          lines.map((line) => {
            const isSelected = selectedLineId === line.lineId;
            const lineTotal = getLineTotal(line);
            const unitTotal = getLineUnitTotal(line);

            return (
              <div
                key={line.lineId}
                onClick={() => onSelectLine(line.lineId)}
                className={`py-2.5 px-3.5 transition-colors cursor-pointer relative ${
                  isSelected
                    ? "bg-[#1C2332] border-l-[3px] border-l-emerald-400"
                    : "hover:bg-[#181D29] border-l-[3px] border-l-transparent"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  {/* Stepper táctil - cantidad + */}
                  <div
                    className="flex items-center gap-1 bg-[#0E1117] border border-[#252B3B] rounded-lg p-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.lineId, -1)}
                      className="w-6 h-6 rounded flex items-center justify-center text-[#8B95A9] hover:text-rose-400 hover:bg-[#1A1F2B] cursor-pointer transition-colors"
                    >
                      <Minus className="w-3 h-3" strokeWidth={2.25} />
                    </button>
                    <span className="w-5 text-center text-xs font-mono font-bold text-[#E6EAF2] tabular-nums">
                      {line.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.lineId, 1)}
                      className="w-6 h-6 rounded flex items-center justify-center text-[#8B95A9] hover:text-emerald-400 hover:bg-[#1A1F2B] cursor-pointer transition-colors"
                    >
                      <Plus className="w-3 h-3" strokeWidth={2.25} />
                    </button>
                  </div>

                  {/* Nombre y precio unitario */}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-xs text-[#E6EAF2] leading-snug truncate">
                      {line.nombre}
                    </div>
                    <div className="text-[10px] font-mono text-[#5D667A] tabular-nums">
                      {line.cantidad > 1
                        ? `Bs. ${unitTotal.toFixed(2)} c/u`
                        : `Base Bs. ${line.precioBase.toFixed(2)}`}
                    </div>
                  </div>

                  {/* Subtotal línea + eliminar */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-xs font-mono tabular-nums text-[#E6EAF2]">
                      Bs. {lineTotal.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveLine(line.lineId);
                      }}
                      className="text-[#5D667A] hover:text-rose-400 p-1 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {/* Pills removibles de extras en 1 toque */}
                {(line.extrasFijos.length > 0 || line.extrasLibres.length > 0) && (
                  <div
                    className="mt-2 flex flex-wrap gap-1 pl-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {line.extrasFijos.map((ef, i) => (
                      <button
                        key={`ef-${i}`}
                        type="button"
                        onClick={() => onRemoveExtraFijo(line.lineId, i)}
                        title="Tocar para quitar extra"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/30 text-[10px] text-emerald-300 hover:bg-rose-500/15 hover:border-rose-500/35 hover:text-rose-300 transition-colors cursor-pointer"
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
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-[10px] text-amber-300 hover:bg-rose-500/15 hover:border-rose-500/35 hover:text-rose-300 transition-colors cursor-pointer"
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
      </div>

      {/* 3. CONSOLA DE COBRO */}
      <div className="bg-[#0E1117] border-t border-[#252B3B] p-3.5 space-y-2.5 shrink-0">
        {/* Total Principal */}
        <div className="flex items-baseline justify-between px-1">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9] block">
              Total a Cobrar
            </span>
            {totalExtras > 0 && (
              <span className="text-[10px] font-mono text-[#5D667A] tabular-nums">
                Base {subtotalBase.toFixed(2)} + Extras {totalExtras.toFixed(2)}
              </span>
            )}
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-[#E6EAF2] tracking-tight">
            <span className="text-sm font-normal text-[#8B95A9] mr-1">Bs.</span>
            {totalFinal.toFixed(2)}
          </div>
        </div>

        {/* Selector Segmentado de Método de Pago */}
        <div className="bg-[#131720] p-1 rounded-xl border border-[#252B3B] grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => handleCambiarMetodo("EFECTIVO")}
            className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              metodoPago === "EFECTIVO"
                ? "bg-[#1F2635] text-[#E6EAF2] border border-[#323A4F]"
                : "text-[#8B95A9] hover:text-[#E6EAF2]"
            }`}
          >
            <Banknote className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
            <span>Efectivo</span>
          </button>

          <button
            type="button"
            onClick={() => handleCambiarMetodo("QR")}
            className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              metodoPago === "QR"
                ? "bg-[#1F2635] text-[#E6EAF2] border border-[#323A4F]"
                : "text-[#8B95A9] hover:text-[#E6EAF2]"
            }`}
          >
            <QrCode className="w-3.5 h-3.5 text-sky-400" strokeWidth={1.75} />
            <span>Banco / QR</span>
          </button>

          <button
            type="button"
            onClick={() => handleCambiarMetodo("MIXTO")}
            className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              metodoPago === "MIXTO"
                ? "bg-[#1F2635] text-[#E6EAF2] border border-[#323A4F]"
                : "text-[#8B95A9] hover:text-[#E6EAF2]"
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-amber-400" strokeWidth={1.75} />
            <span>Mixto</span>
          </button>
        </div>

        {/* Panel Efectivo */}
        {metodoPago === "EFECTIVO" && lines.length > 0 && (
          <div className="space-y-2">
            {/* Botón Exacto + Cortes Bolivianos */}
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setEfectivoRecibidoStr("")}
                className={`h-8 px-2.5 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer border shrink-0 ${
                  !tieneMontoIngresado
                    ? "bg-emerald-500/20 border-emerald-500/60 text-emerald-300"
                    : "bg-[#161B25] border-[#252B3B] text-[#8B95A9] hover:text-[#E6EAF2]"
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
                    className={`h-8 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer border tabular-nums ${
                      tieneMontoIngresado && efectivoIngresado === monto
                        ? "bg-emerald-500/20 border-emerald-500/60 text-emerald-300"
                        : "bg-[#161B25] border-[#252B3B] text-[#C5CBD6] hover:bg-[#1D2331]"
                    }`}
                  >
                    {monto}
                  </button>
                ))}
              </div>
            </div>

            {/* Recibido & Vuelto */}
            <div
              className={`h-12 px-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                efectivoInsuficiente
                  ? "bg-rose-500/10 border-rose-500/40"
                  : vuelto > 0
                  ? "bg-emerald-500/10 border-emerald-500/35"
                  : "bg-[#131720] border-[#252B3B]"
              }`}
            >
              <div className="min-w-0">
                {efectivoInsuficiente ? (
                  <div className="flex items-center gap-1.5 text-rose-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold font-mono tabular-nums">
                      Faltan Bs. {(saldoEfectivoRequerido - (efectivoValidoNum ? efectivoIngresado : 0)).toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 block leading-none mb-0.5">
                      Vuelto
                    </span>
                    <span className="text-lg font-bold font-mono tabular-nums text-emerald-300 leading-none">
                      Bs. {vuelto.toFixed(2)}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] text-[#5D667A]">Recibido:</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder={totalFinal.toFixed(0)}
                  value={efectivoRecibidoStr}
                  onChange={(e) => setEfectivoRecibidoStr(e.target.value)}
                  className="w-24 h-8 bg-[#0E1117] border border-[#252B3B] focus:border-emerald-500/60 text-[#E6EAF2] placeholder-[#5D667A] text-sm rounded-lg px-2.5 text-right font-mono font-bold focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {/* Panel QR */}
        {metodoPago === "QR" && lines.length > 0 && (
          <div className="h-12 px-3 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-sky-400 shrink-0" strokeWidth={1.75} />
              <span className="text-xs text-[#C5CBD6]">Verificar abono QR en app</span>
            </div>
            <span className="text-base font-bold font-mono tabular-nums text-sky-300">
              Bs. {totalFinal.toFixed(2)}
            </span>
          </div>
        )}

        {/* Panel Mixto (con cálculo completo de vuelto en efectivo) */}
        {metodoPago === "MIXTO" && lines.length > 0 && (
          <div className="space-y-2 bg-[#131720] p-2.5 rounded-xl border border-[#252B3B] text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#8B95A9]">Parte por QR:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMontoQrMixtoStr((totalFinal / 2).toFixed(2))}
                  className="h-7 px-2 rounded bg-[#1A1F2B] border border-[#252B3B] text-[11px] font-mono text-sky-300 hover:bg-[#222838] cursor-pointer"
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
                  className="w-24 h-7 bg-[#0E1117] border border-[#252B3B] focus:border-sky-500/60 text-sky-300 font-mono tabular-nums text-xs rounded-lg px-2 text-right font-bold focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#252B3B]">
              <div>
                <span className="text-[#8B95A9] block">Restante en Efectivo:</span>
                <span className="font-mono tabular-nums font-bold text-[#E6EAF2]">
                  Bs. {saldoEfectivoRequerido.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#5D667A]">Recibe:</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder={saldoEfectivoRequerido.toFixed(0)}
                  value={efectivoRecibidoStr}
                  onChange={(e) => setEfectivoRecibidoStr(e.target.value)}
                  className="w-20 h-7 bg-[#0E1117] border border-[#252B3B] focus:border-emerald-500/60 text-[#E6EAF2] font-mono tabular-nums text-xs rounded-lg px-2 text-right font-bold focus:outline-none"
                />
              </div>
            </div>

            {(mixtoInvalido || efectivoInsuficiente || vuelto > 0) && (
              <div className="flex items-center justify-between pt-1 border-t border-[#252B3B] text-[11px] font-mono">
                {mixtoInvalido ? (
                  <span className="text-amber-400">
                    El monto QR debe ser mayor a 0 y menor al total
                  </span>
                ) : efectivoInsuficiente ? (
                  <span className="text-rose-400">
                    Faltan Bs. {(saldoEfectivoRequerido - (efectivoValidoNum ? efectivoIngresado : 0)).toFixed(2)} en efectivo
                  </span>
                ) : (
                  <>
                    <span className="text-emerald-400 font-sans font-semibold">Vuelto:</span>
                    <span className="text-emerald-300 font-bold">Bs. {vuelto.toFixed(2)}</span>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Botón Maestro de Cobro */}
        <button
          type="button"
          disabled={!puedeCobrar}
          onClick={handleConfirmarCobro}
          className={`w-full h-12 rounded-xl font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer ${
            !puedeCobrar
              ? "bg-[#1A1F2B] text-[#5D667A] cursor-not-allowed border border-[#252B3B]"
              : metodoPago === "QR"
              ? "bg-sky-500 hover:bg-sky-400 text-[#0E1117] shadow-lg shadow-sky-500/15"
              : "bg-emerald-500 hover:bg-emerald-400 text-[#0E1117] shadow-lg shadow-emerald-500/15"
          }`}
        >
          <Check className="w-4 h-4" strokeWidth={2.5} />
          <span>{getCheckoutLabel()}</span>
          {puedeCobrar && (
            <kbd className="hidden xl:inline-block ml-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/20 text-[#0E1117]">
              F2
            </kbd>
          )}
        </button>

        {/* Acceso discreto a anulación del último ticket si no está visible el banner */}
        {ultimoTicketGenerado && !(lines.length === 0 && showPostSaleBanner) && (
          <div className="flex items-center justify-between text-[11px] pt-0.5 px-0.5">
            <span className="text-[#5D667A] font-mono tabular-nums">
              Último: #{ultimoTicketGenerado.nroTicket} · Bs. {ultimoTicketGenerado.total.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={onOpenAnularUltimo}
              className="text-[#8B95A9] hover:text-rose-400 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-rose-400" strokeWidth={1.75} />
              <span>Anular último</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
