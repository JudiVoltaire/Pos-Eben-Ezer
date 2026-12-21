"use client";

import React, { useState } from "react";
import { X, Lock, Check, ShieldCheck, Printer } from "lucide-react";
import { MovimientoCaja } from "./types";

export interface ReporteZ {
  turnoId: string;
  fechaApertura: string | null;
  fechaCierre: string;
  fondoInicialEfectivo: number;
  saldoEfectivoEsperado: number;
  efectivoContadoCiego: number;
  diferenciaEfectivo: number;
  saldoQrAcumulado: number;
  totalVentasRealizadas: number;
  totalPlatosBase: number;
  totalExtras: number;
  totalRecaudadoGeneral: number;
  top5Productos: { nombre: string; cantidad: number; total: number }[];
  movimientos: MovimientoCaja[];
}

interface CierreCajaModalProps {
  isOpen: boolean;
  onClose: () => void;
  turnoCerrado: boolean;
  onEjecutarCierre: (montoContado: number) => Promise<ReporteZ | null>;
  onIniciarNuevoTurno: (fondoInicial: number) => Promise<void>;
}

export function CierreCajaModal({
  isOpen,
  onClose,
  turnoCerrado,
  onEjecutarCierre,
  onIniciarNuevoTurno,
}: CierreCajaModalProps) {
  const [montoContadoStr, setMontoContadoStr] = useState("");
  const [reporteZ, setReporteZ] = useState<ReporteZ | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [nuevoFondoStr, setNuevoFondoStr] = useState("200");

  if (!isOpen) return null;

  const handleCerrar = async () => {
    const contado = parseFloat(montoContadoStr);
    if (isNaN(contado) || contado < 0) return;

    setIsClosing(true);
    const resultado = await onEjecutarCierre(contado);
    setIsClosing(false);

    if (resultado) {
      setReporteZ(resultado);
    }
  };

  const handleNuevoTurno = async () => {
    const f = parseFloat(nuevoFondoStr);
    const fondoValido = isNaN(f) || f < 0 ? 200 : f;
    setIsOpening(true);
    await onIniciarNuevoTurno(fondoValido);
    setIsOpening(false);
    setReporteZ(null);
    setMontoContadoStr("");
    onClose();
  };

  const mostrarAperturaDirecta = turnoCerrado && !reporteZ;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 select-none"
    >
      <div className="bg-[#131720] border border-[#252B3B] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="h-12 px-4 bg-[#0E1117] border-b border-[#252B3B] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400" strokeWidth={2} />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EAF2]">
              {reporteZ
                ? "Reporte Oficial Z"
                : mostrarAperturaDirecta
                ? "Abrir Nuevo Turno"
                : "Cierre de Caja · Arqueo Ciego"}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {reporteZ && (
              <button
                type="button"
                onClick={() => window.print()}
                className="h-7 px-2.5 rounded-lg bg-[#1A1F2B] hover:bg-[#222838] border border-[#252B3B] text-[11px] font-medium text-[#E6EAF2] flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-[#8B95A9] hover:text-[#E6EAF2] p-1 rounded-lg hover:bg-[#1A1F2B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto space-y-3.5 flex-1 bg-[#0E1117]">
          {mostrarAperturaDirecta ? (
            <div className="bg-[#161B25] p-4 rounded-xl border border-[#252B3B] space-y-3">
              <p className="text-xs text-[#8B95A9]">
                El turno anterior ya fue cerrado. Ingresa el fondo inicial en efectivo del cajón para habilitar las ventas.
              </p>
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9] block mb-1.5">
                  Fondo Inicial en Efectivo (Bs.)
                </label>
                <input
                  type="number"
                  min="0"
                  value={nuevoFondoStr}
                  onChange={(e) => setNuevoFondoStr(e.target.value)}
                  className="w-full h-11 bg-[#0E1117] border border-[#252B3B] focus:border-emerald-500/60 text-emerald-300 text-xl font-bold font-mono rounded-xl px-4 text-center tabular-nums focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={isOpening}
                onClick={handleNuevoTurno}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-[#0E1117] font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer"
              >
                {isOpening ? "Abriendo turno..." : "Abrir Nuevo Turno"}
              </button>
            </div>
          ) : !reporteZ ? (
            <div className="space-y-3.5">
              <div className="bg-[#161B25] border border-[#252B3B] rounded-xl p-3.5 text-xs">
                <div className="font-semibold text-amber-400 flex items-center gap-1.5 mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Conteo Ciego de Efectivo</span>
                </div>
                <p className="text-[#8B95A9] text-[11px] leading-relaxed">
                  El saldo esperado permanece oculto hasta confirmar el conteo real del cajón.
                </p>
              </div>

              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9] block mb-1.5">
                  Total Efectivo Contado (Bs.)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="0.00"
                  value={montoContadoStr}
                  onChange={(e) => setMontoContadoStr(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && montoContadoStr) {
                      e.preventDefault();
                      handleCerrar();
                    }
                  }}
                  className="w-full h-12 bg-[#131720] border border-[#252B3B] focus:border-emerald-500/60 text-emerald-300 text-2xl font-bold font-mono rounded-xl px-4 text-center focus:outline-none tabular-nums"
                />
              </div>

              <button
                type="button"
                disabled={isClosing || !montoContadoStr}
                onClick={handleCerrar}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-[#0E1117] font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" strokeWidth={2.25} />
                <span>{isClosing ? "Calculando cierre..." : "Confirmar Conteo y Generar Z"}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 font-mono text-xs">
              <div className="bg-[#161B25] border border-[#252B3B] text-[#E6EAF2] rounded-xl p-4">
                <div className="text-center pb-2.5 mb-2.5 border-b border-dashed border-[#252B3B]">
                  <h4 className="font-bold text-xs">EBEN EZER POS — REPORTE Z</h4>
                  <p className="text-[10px] text-[#8B95A9] mt-0.5 tabular-nums">
                    {new Date(reporteZ.fechaCierre).toLocaleString()}
                  </p>
                </div>

                <div className="space-y-1 pb-2.5 mb-2.5 border-b border-dashed border-[#252B3B] tabular-nums text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-[#8B95A9]">Fondo Inicial:</span>
                    <span>Bs. {reporteZ.fondoInicialEfectivo.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B95A9]">Efectivo Esperado:</span>
                    <span>Bs. {reporteZ.saldoEfectivoEsperado.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-xs pt-0.5">
                    <span>Efectivo Contado:</span>
                    <span className="text-emerald-300">Bs. {reporteZ.efectivoContadoCiego.toFixed(2)}</span>
                  </div>

                  <div
                    className={`flex justify-between font-bold text-[11px] p-2 rounded-lg mt-1.5 border ${
                      Math.abs(reporteZ.diferenciaEfectivo) < 0.01
                        ? "bg-emerald-500/12 text-emerald-300 border-emerald-500/30"
                        : reporteZ.diferenciaEfectivo > 0
                        ? "bg-sky-500/12 text-sky-300 border-sky-500/30"
                        : "bg-rose-500/12 text-rose-300 border-rose-500/30"
                    }`}
                  >
                    <span>
                      {Math.abs(reporteZ.diferenciaEfectivo) < 0.01
                        ? "Cuadre Exacto"
                        : reporteZ.diferenciaEfectivo > 0
                        ? "Sobrante"
                        : "Faltante"}
                    </span>
                    <span>
                      {reporteZ.diferenciaEfectivo > 0 ? "+" : ""}Bs.{" "}
                      {reporteZ.diferenciaEfectivo.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 pb-2.5 mb-2.5 border-b border-dashed border-[#252B3B] tabular-nums text-[11px]">
                  <div className="flex justify-between text-sky-300">
                    <span>Total Banco / QR:</span>
                    <span className="font-semibold">Bs. {reporteZ.saldoQrAcumulado.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-xs text-[#E6EAF2] pt-1">
                    <span>TOTAL VENDIDO ({reporteZ.totalVentasRealizadas} tickets):</span>
                    <span>Bs. {reporteZ.totalRecaudadoGeneral.toFixed(2)}</span>
                  </div>
                </div>

                <div className="space-y-0.5 pb-2.5 mb-2.5 border-b border-dashed border-[#252B3B] text-[11px] tabular-nums">
                  <div className="flex justify-between text-[#8B95A9]">
                    <span>Platos Base:</span>
                    <span>Bs. {reporteZ.totalPlatosBase.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Extras y Adicionales:</span>
                    <span>+Bs. {reporteZ.totalExtras.toFixed(2)}</span>
                  </div>
                </div>

                {reporteZ.top5Productos.length > 0 && (
                  <div>
                    <div className="font-semibold text-[#8B95A9] mb-1 text-[10px] uppercase tracking-wider">
                      Top 5 Platos
                    </div>
                    <div className="space-y-0.5 text-[11px] tabular-nums">
                      {reporteZ.top5Productos.map((p, i) => (
                        <div key={i} className="flex justify-between text-[#8B95A9]">
                          <span>
                            {i + 1}. {p.nombre} (×{p.cantidad})
                          </span>
                          <span className="text-[#E6EAF2]">Bs. {p.total.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-[#161B25] p-3 rounded-xl border border-[#252B3B] space-y-2 font-sans">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9] block">
                  Fondo Inicial para Siguiente Turno (Bs.)
                </span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    value={nuevoFondoStr}
                    onChange={(e) => setNuevoFondoStr(e.target.value)}
                    className="w-24 h-9 bg-[#0E1117] border border-[#252B3B] text-[#E6EAF2] font-bold font-mono text-xs px-2.5 rounded-lg text-center tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isOpening}
                    onClick={handleNuevoTurno}
                    className="flex-1 h-9 bg-emerald-500 hover:bg-emerald-400 text-[#0E1117] font-bold text-xs uppercase tracking-wider rounded-lg cursor-pointer"
                  >
                    {isOpening ? "Abriendo..." : "Abrir Siguiente Turno"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
