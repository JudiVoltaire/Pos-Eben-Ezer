"use client";

import React, { useState } from "react";
import { PlusCircle, Sparkles, Scissors, X } from "lucide-react";
import { TicketLine, ToppingFijo } from "./types";

interface BarraExtrasProps {
  toppingsFijos: ToppingFijo[];
  selectedLine: TicketLine | null;
  onAddToppingFijo: (top: ToppingFijo) => void;
  onAddExtraLibre: (monto: number, nota?: string) => void;
  onSplitOneUnit: () => void;
  onClearSelection: () => void;
}

export function BarraExtras({
  toppingsFijos,
  selectedLine,
  onAddToppingFijo,
  onAddExtraLibre,
  onSplitOneUnit,
  onClearSelection,
}: BarraExtrasProps) {
  const [notaLibre, setNotaLibre] = useState("");
  const [montoCustom, setMontoCustom] = useState("");

  const handleSumar = (monto: number) => {
    if (monto <= 0 || !selectedLine) return;
    const notaFinal = notaLibre.trim() || "Extra de Cocina";
    onAddExtraLibre(monto, notaFinal);
    setNotaLibre("");
    setMontoCustom("");
  };

  // Cuando no hay ítem seleccionado, mantener la barra minimalista para liberar altura al catálogo
  if (!selectedLine) {
    return (
      <div className="h-9 px-3.5 bg-[#131720] border-t border-[#252B3B] flex items-center justify-between text-[11px] text-[#5D667A] shrink-0 select-none">
        <div className="flex items-center gap-2">
          <PlusCircle className="w-3.5 h-3.5 text-[#3B4661]" strokeWidth={1.75} />
          <span>Toca cualquier plato del menú o del ticket para agregar toppings o extras</span>
        </div>
        <span className="hidden md:inline font-mono text-[10px] text-[#5D667A]">
          Atajos: / Buscar · F2 Cobrar · F4 Historial
        </span>
      </div>
    );
  }

  return (
    <div className="bg-[#131720] border-t border-[#252B3B] p-3 space-y-2.5 select-none shrink-0">
      {/* Cabecera contextual del plato editado */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B95A9] truncate">
            Extras para:{" "}
            <span className="text-emerald-300 normal-case font-bold">
              {selectedLine.cantidad > 1 ? `${selectedLine.cantidad}× ` : ""}
              {selectedLine.nombre}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedLine.cantidad > 1 && (
            <button
              type="button"
              onClick={onSplitOneUnit}
              title="Separar 1 unidad para personalizarla aparte"
              className="h-6 px-2 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-medium text-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Scissors className="w-3 h-3" />
              <span>Solo 1 ud.</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClearSelection}
            title="Ocultar extras"
            className="h-6 w-6 rounded bg-[#1A1F2B] hover:bg-[#222838] text-[#8B95A9] hover:text-[#E6EAF2] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Toppings Fijos (1 toque) */}
      <div className="flex flex-wrap gap-1.5">
        {toppingsFijos.map((top) => (
          <button
            key={top.id}
            type="button"
            onClick={() => onAddToppingFijo(top)}
            className="h-8 px-2.5 rounded-lg bg-[#1A1F2B] border border-[#252B3B] hover:border-emerald-500/50 hover:bg-[#222838] active:scale-[0.98] text-xs font-medium text-[#E6EAF2] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>+ {top.nombre}</span>
            <span className="font-mono text-[11px] font-semibold text-emerald-400 tabular-nums">
              +{top.precio.toFixed(0)}
            </span>
          </button>
        ))}
      </div>

      {/* Extra Libre de Cocina */}
      <div className="pt-2 border-t border-[#252B3B] flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#8B95A9] shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" strokeWidth={1.75} />
          <span>Cocina:</span>
        </div>

        <div className="flex items-center gap-1 bg-[#0E1117] p-0.5 rounded-lg border border-[#252B3B]">
          {[2, 5, 10].map((monto) => (
            <button
              key={monto}
              type="button"
              onClick={() => handleSumar(monto)}
              className="h-7 px-2.5 rounded-md text-xs font-mono font-semibold text-[#E6EAF2] hover:bg-[#1A1F2B] hover:text-amber-300 active:scale-[0.97] transition-all cursor-pointer tabular-nums"
            >
              +Bs.{monto}
            </button>
          ))}
        </div>

        <div className="flex-1 flex items-center gap-1.5 min-w-[210px]">
          <input
            type="text"
            placeholder="Nota (ej. Sin arroz, extra salsa...)"
            value={notaLibre}
            onChange={(e) => setNotaLibre(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && parseFloat(montoCustom) > 0) {
                e.preventDefault();
                handleSumar(parseFloat(montoCustom));
              }
            }}
            className="h-8 bg-[#0E1117] border border-[#252B3B] focus:border-[#3B4661] rounded-lg px-2.5 text-xs text-[#E6EAF2] placeholder-[#5D667A] flex-1 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="Bs."
            value={montoCustom}
            onChange={(e) => setMontoCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && parseFloat(montoCustom) > 0) {
                e.preventDefault();
                handleSumar(parseFloat(montoCustom));
              }
            }}
            className="h-8 w-16 bg-[#0E1117] border border-[#252B3B] focus:border-amber-500/60 text-amber-300 font-mono tabular-nums text-xs font-semibold rounded-lg px-2 text-center focus:outline-none"
          />
          <button
            type="button"
            disabled={!montoCustom || parseFloat(montoCustom) <= 0}
            onClick={() => handleSumar(parseFloat(montoCustom) || 0)}
            className="h-8 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-semibold text-amber-300 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            + Sumar
          </button>
        </div>
      </div>
    </div>
  );
}
