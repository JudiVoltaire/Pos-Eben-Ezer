"use client";

import React, { useState } from "react";
import { X, Lock, Check, ShieldCheck, Printer, Share2 } from "lucide-react";
import { MovimientoCaja } from "./types";
import { formatearResumenWhatsApp } from "@/utils/whatsapp-summary";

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
  totalVentasEfectivo?: number;
  totalVentasQr?: number;
  totalIngresosInsumos?: number;
  totalIngresosCambio?: number;
  totalIngresosOtros?: number;
  totalMercado?: number;
  totalPersonal?: number;
  totalServicios?: number;
  totalRetiroDuena?: number;
  saldoFondoInsumos?: number;
  totalPlatosBase: number;
  totalExtras: number;
  totalDelivery?: number;
  totalRecaudadoGeneral: number;
  top5Productos: { nombre: string; cantidad: number; total: number }[];
  movimientos: MovimientoCaja[];
}

interface CierreCajaModalProps {
  isOpen: boolean;
  onClose: () => void;
  turnoCerrado: boolean;
  onEjecutarCierre: (montoContado: number) => Promise<ReporteZ | null>;
  onIniciarNuevoTurno: (fondoInicialEfectivo: number, fondoInicialQr: number) => Promise<void>;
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
  const [copiadoWa, setCopiadoWa] = useState(false);
  const [nuevoFondoStr, setNuevoFondoStr] = useState("200");
  const [nuevoFondoQrStr, setNuevoFondoQrStr] = useState("0");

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
    const fondoValido = isNaN(f) || f < 0 ? 0 : +f.toFixed(2);
    const fq = parseFloat(nuevoFondoQrStr);
    const fondoQrValido = isNaN(fq) || fq < 0 ? 0 : +fq.toFixed(2);
    setIsOpening(true);
    await onIniciarNuevoTurno(fondoValido, fondoQrValido);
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
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div className="bg-white border border-slate-300 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-pos-modal">
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              {reporteZ
                ? "Reporte Oficial Z"
                : mostrarAperturaDirecta
                ? "Abrir Nuevo Turno"
                : "Cierre de Caja · Arqueo Ciego"}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {reporteZ && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const txt = formatearResumenWhatsApp({
                      titulo: "Cierre Z",
                      fecha: new Date(reporteZ.fechaCierre).toLocaleDateString("es-BO"),
                      fondoInicial: reporteZ.fondoInicialEfectivo,
                      ventasEf: reporteZ.totalVentasEfectivo ?? 0,
                      ventasQr: reporteZ.totalVentasQr ?? 0,
                      totalVentas: reporteZ.totalRecaudadoGeneral,
                      totalDelivery: reporteZ.totalDelivery || 0,
                      ingresosExtra:
                        (reporteZ.totalIngresosInsumos || 0) +
                        (reporteZ.totalIngresosCambio || 0) +
                        (reporteZ.totalIngresosOtros || 0),
                      aportesInsumos: reporteZ.totalIngresosInsumos || 0,
                      mercado: reporteZ.totalMercado || 0,
                      personal: reporteZ.totalPersonal || 0,
                      servicios: reporteZ.totalServicios || 0,
                      retiroDuena: reporteZ.totalRetiroDuena || 0,
                      saldoFondoInsumos: reporteZ.saldoFondoInsumos || 0,
                      saldoEfectivoEsperado: reporteZ.saldoEfectivoEsperado,
                      efectivoContado: reporteZ.efectivoContadoCiego,
                      diferencia: reporteZ.diferenciaEfectivo,
                    });
                    void navigator.clipboard.writeText(txt).then(() => {
                      setCopiadoWa(true);
                      setTimeout(() => setCopiadoWa(false), 2000);
                    });
                  }}
                  className="h-7 px-2.5 rounded-md bg-emerald-700 hover:bg-emerald-600 border border-emerald-500 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiadoWa ? "¡Copiado!" : "WhatsApp"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-7 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Imprimir</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto space-y-3.5 flex-1 bg-slate-100">
          {mostrarAperturaDirecta ? (
            <div className="bg-white p-4 rounded-lg border border-slate-300 space-y-3">
              <p className="text-xs text-slate-600">
                El turno anterior ya fue cerrado. Ingresa el saldo inicial en <strong>Efectivo</strong> y <strong>Banco / QR</strong> (ej. para dar cambio por QR).
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                    Efectivo Inicial (Bs.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={nuevoFondoStr}
                    onChange={(e) => setNuevoFondoStr(e.target.value)}
                    className="w-full h-11 bg-slate-50 border border-slate-300 focus:border-emerald-600 text-emerald-800 text-xl font-bold font-mono rounded-lg px-3 text-center tabular-nums focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                    Banco / QR Inicial (Bs.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={nuevoFondoQrStr}
                    onChange={(e) => setNuevoFondoQrStr(e.target.value)}
                    className="w-full h-11 bg-slate-50 border border-slate-300 focus:border-sky-600 text-sky-800 text-xl font-bold font-mono rounded-lg px-3 text-center tabular-nums focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={isOpening}
                onClick={handleNuevoTurno}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider rounded-lg cursor-pointer"
              >
                {isOpening ? "Abriendo turno..." : "Abrir Nuevo Turno"}
              </button>
            </div>
          ) : !reporteZ ? (
            <div className="space-y-3.5">
              <div className="bg-white border border-slate-300 rounded-lg p-3.5 text-xs">
                <div className="font-bold text-amber-700 flex items-center gap-1.5 mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Conteo Ciego de Efectivo</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  El saldo esperado permanece oculto hasta confirmar el conteo real del cajón.
                </p>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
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
                  className="w-full h-12 bg-white border border-slate-300 focus:border-emerald-600 text-slate-900 text-2xl font-bold font-mono rounded-lg px-4 text-center focus:outline-none tabular-nums"
                />
              </div>

              <button
                type="button"
                disabled={isClosing || !montoContadoStr}
                onClick={handleCerrar}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" strokeWidth={2.25} />
                <span>{isClosing ? "Calculando cierre..." : "Confirmar Conteo y Generar Z"}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 font-mono text-xs">
              <div className="bg-white border border-slate-300 text-slate-900 rounded-lg p-4 shadow-xs">
                <div className="text-center pb-2.5 mb-2.5 border-b border-dashed border-slate-300">
                  <h4 className="font-bold text-xs">EBEN EZER POS — REPORTE Z</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                    {new Date(reporteZ.fechaCierre).toLocaleString()}
                  </p>
                </div>

                <div className="space-y-1 pb-2.5 mb-2.5 border-b border-dashed border-slate-300 tabular-nums text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Fondo Inicial:</span>
                    <span>Bs. {reporteZ.fondoInicialEfectivo.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Efectivo Esperado:</span>
                    <span>Bs. {reporteZ.saldoEfectivoEsperado.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-xs pt-0.5">
                    <span>Efectivo Contado:</span>
                    <span className="text-emerald-700">Bs. {reporteZ.efectivoContadoCiego.toFixed(2)}</span>
                  </div>

                  <div
                    className={`flex justify-between font-bold text-[11px] p-2 rounded-md mt-1.5 border ${
                      Math.abs(reporteZ.diferenciaEfectivo) < 0.01
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : reporteZ.diferenciaEfectivo > 0
                        ? "bg-sky-50 text-sky-800 border-sky-300"
                        : "bg-rose-50 text-rose-800 border-rose-300"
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

                <div className="space-y-1 pb-2.5 mb-2.5 border-b border-dashed border-slate-300 tabular-nums text-[11px]">
                  <div className="flex justify-between text-sky-800">
                    <span>Total Banco / QR:</span>
                    <span className="font-bold">Bs. {reporteZ.saldoQrAcumulado.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-xs text-slate-900 pt-1">
                    <span>TOTAL VENDIDO ({reporteZ.totalVentasRealizadas} tickets):</span>
                    <span>Bs. {reporteZ.totalRecaudadoGeneral.toFixed(2)}</span>
                  </div>
                  {(reporteZ.totalIngresosInsumos || 0) +
                    (reporteZ.totalIngresosCambio || 0) +
                    (reporteZ.totalIngresosOtros || 0) >
                    0 && (
                    <div className="pt-1.5 mt-1 border-t border-dotted border-slate-300 space-y-0.5 text-emerald-800">
                      {(reporteZ.totalIngresosInsumos || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>+ Aportes p/ Insumos:</span>
                          <span>+Bs. {(reporteZ.totalIngresosInsumos || 0).toFixed(2)}</span>
                        </div>
                      )}
                      {(reporteZ.totalIngresosCambio || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>+ Ingreso Cambio:</span>
                          <span>+Bs. {(reporteZ.totalIngresosCambio || 0).toFixed(2)}</span>
                        </div>
                      )}
                      {(reporteZ.totalIngresosOtros || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>+ Otros Ingresos:</span>
                          <span>+Bs. {(reporteZ.totalIngresosOtros || 0).toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {(reporteZ.totalMercado || 0) +
                    (reporteZ.totalPersonal || 0) +
                    (reporteZ.totalServicios || 0) +
                    (reporteZ.totalRetiroDuena || 0) >
                    0 && (
                    <div className="pt-1.5 mt-1 border-t border-dotted border-slate-300 space-y-0.5 text-rose-800">
                      {(reporteZ.totalMercado || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>− Mercado / Insumos:</span>
                          <span>−Bs. {(reporteZ.totalMercado || 0).toFixed(2)}</span>
                        </div>
                      )}
                      {(reporteZ.totalPersonal || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>− Personal / Proveedores:</span>
                          <span>−Bs. {(reporteZ.totalPersonal || 0).toFixed(2)}</span>
                        </div>
                      )}
                      {(reporteZ.totalServicios || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>− Servicios / Operativo:</span>
                          <span>−Bs. {(reporteZ.totalServicios || 0).toFixed(2)}</span>
                        </div>
                      )}
                      {(reporteZ.totalRetiroDuena || 0) > 0 && (
                        <div className="flex justify-between text-violet-800">
                          <span>− Retiro Dueña / Pers.:</span>
                          <span>−Bs. {(reporteZ.totalRetiroDuena || 0).toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {(reporteZ.totalIngresosInsumos || 0) > 0 && (
                    <div className="flex justify-between font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded px-2 py-1 mt-1.5">
                      <span>Saldo Fondo Insumos:</span>
                      <span>Bs. {(reporteZ.saldoFondoInsumos || 0).toFixed(2)}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-0.5 pb-2.5 mb-2.5 border-b border-dashed border-slate-300 text-[11px] tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Platos Base:</span>
                    <span>Bs. {reporteZ.totalPlatosBase.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Extras y Adicionales:</span>
                    <span>+Bs. {reporteZ.totalExtras.toFixed(2)}</span>
                  </div>
                  {(reporteZ.totalDelivery || 0) > 0 && (
                    <div className="flex justify-between text-indigo-700 font-semibold">
                      <span>Incluye Delivery:</span>
                      <span>Bs. {(reporteZ.totalDelivery || 0).toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {reporteZ.top5Productos.length > 0 && (
                  <div>
                    <div className="font-bold text-slate-600 mb-1 text-[10px] uppercase tracking-wider">
                      Top 5 Platos
                    </div>
                    <div className="space-y-0.5 text-[11px] tabular-nums">
                      {reporteZ.top5Productos.map((p, i) => (
                        <div key={i} className="flex justify-between text-slate-600">
                          <span>
                            {i + 1}. {p.nombre} (×{p.cantidad})
                          </span>
                          <span className="font-semibold text-slate-900">Bs. {p.total.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-300 space-y-2 font-sans">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Saldo Inicial para Siguiente Turno (Bs.)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">Efectivo</label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={nuevoFondoStr}
                      onChange={(e) => setNuevoFondoStr(e.target.value)}
                      className="w-full h-9 bg-slate-50 border border-slate-300 focus:border-emerald-600 text-emerald-800 font-bold font-mono text-xs px-2.5 rounded-md text-center tabular-nums focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">Banco / QR</label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={nuevoFondoQrStr}
                      onChange={(e) => setNuevoFondoQrStr(e.target.value)}
                      className="w-full h-9 bg-slate-50 border border-slate-300 focus:border-sky-600 text-sky-800 font-bold font-mono text-xs px-2.5 rounded-md text-center tabular-nums focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isOpening}
                  onClick={handleNuevoTurno}
                  className="w-full h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-md cursor-pointer"
                >
                  {isOpening ? "Abriendo..." : "Abrir Siguiente Turno"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
