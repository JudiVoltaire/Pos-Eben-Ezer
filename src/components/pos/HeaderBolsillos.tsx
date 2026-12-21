"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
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
} from "lucide-react";
import { ParkedTicket, getLineTotal } from "./types";

interface HeaderBolsillosProps {
  saldoEfectivo: number;
  saldoQr: number;
  pendientesCount: number;
  cajeraNombre: string;
  turnoCerrado?: boolean;
  soundEnabled: boolean;
  parkedTickets: ParkedTicket[];
  onToggleSound: () => void;
  onResumeParked: (parkedId: string) => void;
  onDeleteParked: (parkedId: string) => void;
  onOpenSalida: () => void;
  onOpenCintaTestigo: () => void;
  onOpenPendientes: () => void;
  onOpenCierreCiego: () => void;
}

export function HeaderBolsillos({
  saldoEfectivo,
  saldoQr,
  pendientesCount,
  cajeraNombre,
  turnoCerrado = false,
  soundEnabled,
  parkedTickets,
  onToggleSound,
  onResumeParked,
  onDeleteParked,
  onOpenSalida,
  onOpenCintaTestigo,
  onOpenPendientes,
  onOpenCierreCiego,
}: HeaderBolsillosProps) {
  const [saldosVisibles, setSaldosVisibles] = useState(false);
  const [isParkedOpen, setIsParkedOpen] = useState(false);

  return (
    <header className="h-12 px-3.5 bg-[#0E1117] border-b border-[#252B3B] flex items-center justify-between gap-2.5 select-none shrink-0 z-30 relative">
      {/* 1. Identidad Café Bistró & Estado de Turno */}
      <div className="flex items-center gap-2 min-w-0">
        <div
          className={`w-2 h-2 rounded-full shrink-0 ${
            turnoCerrado
              ? "bg-amber-400 shadow-[0_0_8px_#F59E0B]"
              : "bg-emerald-400 shadow-[0_0_8px_#10B981]"
          }`}
        />
        <span className="text-sm font-semibold tracking-tight text-[#E6EAF2] whitespace-nowrap">
          Eben Ezer
        </span>
        <span className="hidden xl:inline-block text-[10px] font-medium uppercase tracking-wider text-amber-300/90 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded">
          Bistró
        </span>
        <span className="hidden sm:inline-flex items-center text-[11px] text-[#8B95A9] bg-[#151922] border border-[#252B3B] px-2 py-0.5 rounded-md truncate max-w-[140px]">
          {cajeraNombre}
        </span>
        {turnoCerrado && (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
            Cerrado
          </span>
        )}
      </div>

      {/* 2. Dos Bolsillos Digitales con Toggle de Privacidad */}
      <div className="flex items-center gap-1.5 bg-[#131720] border border-[#252B3B] rounded-lg px-2.5 py-1">
        <div className="flex items-center gap-1.5 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9]">
            Efectivo
          </span>
          <span className="text-xs font-bold font-mono tabular-nums text-[#E6EAF2] min-w-[66px] text-right">
            {saldosVisibles ? `Bs. ${saldoEfectivo.toFixed(2)}` : "Bs. ••••"}
          </span>
        </div>

        <div className="h-4 w-[1px] bg-[#252B3B]" />

        <div className="flex items-center gap-1.5 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9]">
            QR
          </span>
          <span className="text-xs font-bold font-mono tabular-nums text-[#E6EAF2] min-w-[62px] text-right">
            {saldosVisibles ? `Bs. ${saldoQr.toFixed(2)}` : "Bs. ••••"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSaldosVisibles((v) => !v)}
          title={saldosVisibles ? "Ocultar saldos en mostrador" : "Mostrar saldos de caja"}
          className="ml-0.5 p-1 rounded text-[#5D667A] hover:text-[#E6EAF2] hover:bg-[#1A1F2B] transition-colors cursor-pointer"
        >
          {saldosVisibles ? (
            <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} />
          ) : (
            <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {/* 3. Herramientas Operativas + Sonido + En Espera */}
      <div className="flex items-center gap-1.5">
        {/* Pedidos en espera (estilo Supermercado) */}
        {parkedTickets.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsParkedOpen((o) => !o)}
              className="h-8 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-xs font-semibold text-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Espera</span>
              <span className="h-4 min-w-[16px] px-1 rounded-full bg-amber-400 text-[#0E1117] text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                {parkedTickets.length}
              </span>
            </button>

            {isParkedOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-[#131720] border border-[#252B3B] rounded-xl shadow-2xl p-2 space-y-1.5 z-50">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9] flex justify-between">
                  <span>Pedidos en Espera</span>
                  <span>1 toque para retomar</span>
                </div>
                {parkedTickets.map((pk) => {
                  const total = pk.lines.reduce((s, l) => s + getLineTotal(l), 0);
                  const count = pk.lines.reduce((s, l) => s + l.cantidad, 0);
                  return (
                    <div
                      key={pk.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#1A1F2B] border border-[#252B3B] hover:border-amber-500/40"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onResumeParked(pk.id);
                          setIsParkedOpen(false);
                        }}
                        className="flex-1 text-left cursor-pointer min-w-0"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E6EAF2] truncate">
                          <Play className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="truncate">{pk.label}</span>
                        </div>
                        <div className="text-[10px] font-mono text-[#8B95A9] tabular-nums mt-0.5">
                          {count} uds. · Bs. {total.toFixed(2)} ·{" "}
                          {pk.modalidad === "PARA_LLEVAR" ? "Llevar" : "Local"}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteParked(pk.id)}
                        title="Descartar pedido en espera"
                        className="p-1.5 rounded text-[#5D667A] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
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
          className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
            soundEnabled
              ? "bg-[#1A1F2B] border-[#252B3B] text-emerald-400 hover:bg-[#222838]"
              : "bg-[#131720] border-[#252B3B] text-[#5D667A] hover:text-[#8B95A9]"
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
          onClick={onOpenSalida}
          disabled={turnoCerrado}
          className="h-8 px-2.5 rounded-lg bg-[#1A1F2B] hover:bg-[#222838] border border-[#252B3B] hover:border-[#323A4F] disabled:opacity-40 text-xs font-medium text-[#E6EAF2] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowUpRight className="w-3.5 h-3.5 text-rose-400" strokeWidth={2} />
          <span className="hidden md:inline">Salida</span>
        </button>

        <button
          type="button"
          onClick={onOpenCintaTestigo}
          title="Historial de ventas y movimientos (F4)"
          className="h-8 px-2.5 rounded-lg bg-[#1A1F2B] hover:bg-[#222838] border border-[#252B3B] hover:border-[#323A4F] text-xs font-medium text-[#E6EAF2] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Receipt className="w-3.5 h-3.5 text-[#8B95A9]" strokeWidth={1.75} />
          <span className="hidden md:inline">Historial</span>
          <kbd className="hidden xl:inline-block text-[9px] font-mono text-[#5D667A] bg-[#131720] px-1 rounded border border-[#252B3B]">
            F4
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenPendientes}
          title="Fotos de recibos pendientes"
          className={`h-8 px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            pendientesCount > 0
              ? "bg-rose-500/10 border-rose-500/35 text-rose-300 hover:bg-rose-500/15"
              : "bg-[#1A1F2B] hover:bg-[#222838] border-[#252B3B] hover:border-[#323A4F] text-[#8B95A9] hover:text-[#E6EAF2]"
          }`}
        >
          <Camera
            className={`w-3.5 h-3.5 ${pendientesCount > 0 ? "text-rose-400" : "text-[#8B95A9]"}`}
            strokeWidth={1.75}
          />
          <span className="hidden lg:inline">Recibos</span>
          {pendientesCount > 0 && (
            <span className="h-4 min-w-[16px] px-1 rounded-full bg-rose-500 text-[#0E1117] text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
              {pendientesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCierreCiego}
          className="h-8 px-2.5 rounded-lg bg-[#1A1F2B] hover:bg-[#222838] border border-[#252B3B] hover:border-amber-500/40 text-xs font-medium text-[#E6EAF2] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5 text-amber-400" strokeWidth={1.75} />
          <span className="hidden sm:inline">{turnoCerrado ? "Abrir Turno" : "Cierre Z"}</span>
        </button>
      </div>
    </header>
  );
}
