"use client";

import React, { useState, useEffect } from "react";
import {
  Receipt,
  Camera,
  Lock,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  PauseCircle,
  Play,
  Trash2,
  QrCode,
  BookOpen,
  RotateCcw,
  ArrowLeftRight,
  HandCoins,
} from "lucide-react";
import { ParkedTicket, getLineTotal } from "./types";

interface HeaderBolsillosProps {
  saldoEfectivo: number;
  saldoQr: number;
  pendientesCount: number;
  fiadosCount: number;
  sinPrecioCount: number;
  cajeraNombre: string;
  turnoCerrado?: boolean;
  soundEnabled: boolean;
  parkedTickets: ParkedTicket[];
  onToggleSound: () => void;
  onResumeParked: (parkedId: string) => void;
  onDeleteParked: (parkedId: string) => void;
  onOpenSalida: () => void;
  onOpenQrCobro: () => void;
  onOpenGestionCarta: () => void;
  onOpenCintaTestigo: () => void;
  onOpenFiados: () => void;
  onOpenPendientes: () => void;
  onOpenCierreCiego: () => void;
  onOpenReinicio: () => void;
}

export function HeaderBolsillos({
  saldoEfectivo,
  saldoQr,
  pendientesCount,
  fiadosCount,
  sinPrecioCount,
  cajeraNombre,
  turnoCerrado = false,
  soundEnabled,
  parkedTickets,
  onToggleSound,
  onResumeParked,
  onDeleteParked,
  onOpenSalida,
  onOpenQrCobro,
  onOpenGestionCarta,
  onOpenCintaTestigo,
  onOpenFiados,
  onOpenPendientes,
  onOpenCierreCiego,
  onOpenReinicio,
}: HeaderBolsillosProps) {
  const [saldosVisibles, setSaldosVisibles] = useState(false);
  const [isParkedOpen, setIsParkedOpen] = useState(false);
  const [horaActual, setHoraActual] = useState<string>("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setHoraActual(
        now.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })
      );
    };
    const timer0 = setTimeout(updateClock, 0);
    const interval = setInterval(updateClock, 30000);
    return () => {
      clearTimeout(timer0);
      clearInterval(interval);
    };
  }, []);

  return (
    <header className="h-12 px-3.5 bg-[#162032] text-white border-b border-slate-800 flex items-center justify-between gap-2.5 select-none shrink-0 z-30 relative shadow-sm">
      {/* 1. Identidad de Caja Comercial & Operador */}
      <div className="flex items-center gap-2 min-w-0">
        <div
          className={`w-2 h-2 rounded-full shrink-0 ${
            turnoCerrado
              ? "bg-amber-400 shadow-[0_0_6px_#F59E0B]"
              : "bg-emerald-400 shadow-[0_0_6px_#34D399]"
          }`}
        />
        <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
          EBEN EZER
        </span>
        <span className="hidden xl:inline-block text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-300 bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded whitespace-nowrap">
          CAJA 01 · BISTRÓ
        </span>
        <span className="hidden lg:inline-flex items-center text-[11px] font-medium text-slate-200 bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded truncate max-w-[140px] shrink-0">
          {cajeraNombre}
        </span>
        {horaActual && (
          <span className="hidden 2xl:inline-block text-[11px] font-mono text-slate-400 tabular-nums">
            {horaActual}
          </span>
        )}
        {turnoCerrado && (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500 text-slate-950">
            Cerrado
          </span>
        )}
      </div>

      {/* 2. Bolsillos de Tesorería con Privacidad en Mostrador */}
      <div className="flex items-center gap-1.5 bg-[#0F172A] border border-slate-700 rounded-md px-2.5 py-1">
        <div className="flex items-center gap-1.5 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Efectivo
          </span>
          <span className="text-xs font-bold font-mono tabular-nums text-emerald-300 min-w-[66px] text-right">
            {saldosVisibles ? `Bs. ${saldoEfectivo.toFixed(2)}` : "Bs. ••••"}
          </span>
        </div>

        <div className="h-4 w-[1px] bg-slate-700" />

        <div className="flex items-center gap-1.5 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            QR
          </span>
          <span className="text-xs font-bold font-mono tabular-nums text-sky-300 min-w-[62px] text-right">
            {saldosVisibles ? `Bs. ${saldoQr.toFixed(2)}` : "Bs. ••••"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSaldosVisibles((v) => !v)}
          title={saldosVisibles ? "Ocultar saldos en mostrador" : "Mostrar saldos de caja"}
          className="ml-0.5 p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {saldosVisibles ? (
            <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} />
          ) : (
            <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {/* 3. Barra de Acciones Operativas */}
      <div className="flex items-center gap-1.5">
        {parkedTickets.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsParkedOpen((o) => !o)}
              className="h-8 px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Espera</span>
              <span className="h-4 min-w-[16px] px-1 rounded-full bg-slate-950 text-amber-400 text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                {parkedTickets.length}
              </span>
            </button>

            {isParkedOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white text-slate-900 border border-slate-300 rounded-lg shadow-xl p-2 space-y-1.5 z-50 animate-pos-modal">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex justify-between border-b border-slate-200">
                  <span>Pedidos en Espera</span>
                  <span>1 toque para retomar</span>
                </div>
                {parkedTickets.map((pk) => {
                  const deliveryPk = pk.modalidad === "DELIVERY" ? pk.costoDelivery || 0 : 0;
                  const total =
                    pk.lines.reduce((s, l) => s + getLineTotal(l), 0) + deliveryPk;
                  const count = pk.lines.reduce((s, l) => s + l.cantidad, 0);
                  const modLabel =
                    pk.modalidad === "DELIVERY"
                      ? "Delivery"
                      : pk.modalidad === "PARA_LLEVAR"
                      ? "Llevar"
                      : "Local";
                  return (
                    <div
                      key={pk.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-md bg-slate-50 border border-slate-200 hover:border-sky-500"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onResumeParked(pk.id);
                          setIsParkedOpen(false);
                        }}
                        className="flex-1 text-left cursor-pointer min-w-0"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 truncate">
                          <Play className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span className="truncate">{pk.label}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-600 tabular-nums mt-0.5">
                          {count} uds. · Bs. {total.toFixed(2)} · {modLabel}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteParked(pk.id)}
                        title="Descartar pedido en espera"
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          title={soundEnabled ? "Silenciar sonido de caja" : "Activar sonido de caja"}
          className={`h-8 w-8 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
            soundEnabled
              ? "bg-slate-800 border-slate-700 text-emerald-400 hover:bg-slate-700"
              : "bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300"
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} />
          ) : (
            <VolumeX className="w-3.5 h-3.5" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenGestionCarta}
          title="Editar carta del menú y precios en Turso"
          className={`h-8 px-2.5 rounded-md border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            sinPrecioCount > 0
              ? "bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/60 text-amber-200"
              : "bg-slate-800 hover:bg-slate-700 border-slate-700 hover:border-emerald-400/60 text-slate-100"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" strokeWidth={2} />
          <span className="hidden lg:inline">Carta</span>
          {sinPrecioCount > 0 && (
            <span className="h-4 min-w-[16px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
              {sinPrecioCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenQrCobro}
          title="Mostrar QR de cobro de la dueña"
          className="h-8 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-sky-400/60 text-xs font-medium text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <QrCode className="w-3.5 h-3.5 text-sky-400 shrink-0" strokeWidth={2} />
          <span className="hidden lg:inline">QR Cobro</span>
        </button>

        <button
          type="button"
          onClick={onOpenSalida}
          disabled={turnoCerrado}
          title="Registrar ingresos y egresos de caja"
          className="h-8 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-amber-400/60 disabled:opacity-40 text-xs font-medium text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" strokeWidth={2} />
          <span className="hidden md:inline">Caja ±</span>
        </button>

        <button
          type="button"
          onClick={onOpenCintaTestigo}
          title="Historial de ventas y movimientos (F4)"
          className="h-8 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Receipt className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.75} />
          <span className="hidden md:inline">Historial</span>
          <kbd className="hidden xl:inline-block text-[9px] font-mono text-slate-400 bg-slate-900 px-1 rounded border border-slate-700">
            F4
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenFiados}
          title="Fiados y cuentas por cobrar"
          className={`h-8 px-2 rounded-md border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
            fiadosCount > 0
              ? "bg-amber-500/20 border-amber-400/70 text-amber-200 hover:bg-amber-500/30"
              : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
          }`}
        >
          <HandCoins className="w-3.5 h-3.5 text-amber-400 shrink-0" strokeWidth={1.75} />
          <span className="hidden xl:inline">Fiados</span>
          {fiadosCount > 0 && (
            <span className="h-4 min-w-[16px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
              {fiadosCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenPendientes}
          title="Fotos de recibos pendientes"
          className={`h-8 px-2.5 rounded-md border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            pendientesCount > 0
              ? "bg-rose-600 border-rose-500 text-white hover:bg-rose-500"
              : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
          }`}
        >
          <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span className="hidden lg:inline">Recibos</span>
          {pendientesCount > 0 && (
            <span className="h-4 min-w-[16px] px-1 rounded-full bg-white text-rose-700 text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
              {pendientesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCierreCiego}
          className="h-8 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-amber-400/60 text-xs font-medium text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" strokeWidth={1.75} />
          <span className="hidden sm:inline">{turnoCerrado ? "Abrir Turno" : "Cierre Z"}</span>
        </button>

        <button
          type="button"
          onClick={onOpenReinicio}
          title="Reiniciar sistema a Bs. 0.00 (fase de pruebas)"
          className="h-8 px-2 rounded-md bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/80 text-xs font-medium text-rose-200 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5 text-rose-400 shrink-0" strokeWidth={2} />
          <span className="hidden xl:inline">Reiniciar</span>
        </button>
      </div>
    </header>
  );
}
