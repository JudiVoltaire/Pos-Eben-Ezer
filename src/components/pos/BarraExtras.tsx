"use client";

import React, { useState } from "react";
import { PlusCircle, Sparkles, Scissors, X, Coffee } from "lucide-react";
import { TicketLine, ToppingFijo } from "./types";

interface BarraExtrasProps {
  toppingsFijos: ToppingFijo[];
  selectedLine: TicketLine | null;
  onSetLineNota: (nota: string | undefined) => void;
  onAddToppingFijo: (top: ToppingFijo) => void;
  onAddExtraLibre: (monto: number, nota?: string) => void;
  onSplitOneUnit: () => void;
  onClearSelection: () => void;
  onOpenCartaExtras: () => void;
}

const BISTRO_PREP_TAGS = [
  "Para llevar",
  "Sin azúcar",
  "Con hielo",
  "Tibio",
  "Sin cebolla",
];

export function BarraExtras({
  toppingsFijos,
  selectedLine,
  onSetLineNota,
  onAddToppingFijo,
  onAddExtraLibre,
  onSplitOneUnit,
  onClearSelection,
  onOpenCartaExtras,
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

  if (!selectedLine) {
    return (
      <div className="h-9 px-3.5 bg-slate-200/80 border-t border-slate-300 flex items-center justify-between text-[11px] text-slate-600 shrink-0 select-none">
        <div className="flex items-center gap-2">
          <PlusCircle className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} />
          <span>Toca una línea del ticket para notas de bistró o adicionales</span>
        </div>
        <span className="hidden md:inline font-mono text-[10px] text-slate-500 font-medium">
          / PLU · F2 Cobrar · F4 Historial · F6 Espera · F8 Almuerzos
        </span>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 border-t-2 border-slate-300 p-3 space-y-2 select-none shrink-0 shadow-[0_-2px_8px_rgba(15,23,42,0.05)] animate-pos-drawer">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 truncate">
            Modificando:{" "}
            <span className="text-sky-800 normal-case font-bold">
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
              className="h-6 px-2 rounded bg-amber-100 hover:bg-amber-200 border border-amber-400 text-[11px] font-semibold text-amber-900 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Scissors className="w-3 h-3" />
              <span>Solo 1 ud.</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClearSelection}
            title="Ocultar modificadores"
            className="h-6 w-6 rounded bg-white hover:bg-slate-200 border border-slate-300 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Notas rápidas Bistró (sin costo) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mr-0.5">
          <Coffee className="w-3 h-3 text-amber-700" />
          Prep:
        </span>
        {BISTRO_PREP_TAGS.map((tag) => {
          const activa = selectedLine.nota === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onSetLineNota(activa ? undefined : tag)}
              className={`h-6 px-2.5 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                activa
                  ? "bg-sky-700 border-sky-800 text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {/* Toppings Fijos */}
      <div className="flex flex-wrap gap-1.5">
        {toppingsFijos.map((top) => (
          <button
            key={top.id}
            type="button"
            onClick={() => (top.precio > 0 ? onAddToppingFijo(top) : onOpenCartaExtras())}
            className={`h-7 px-2.5 rounded-md border text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              top.precio > 0
                ? "bg-white border-slate-300 hover:border-emerald-600 hover:bg-emerald-50 text-slate-800"
                : "bg-amber-50 border-amber-300 hover:border-amber-500 text-amber-900"
            }`}
          >
            <span>+ {top.nombre}</span>
            {top.precio > 0 ? (
              <span className="font-mono text-[11px] font-bold text-emerald-700 tabular-nums">
                +Bs.{top.precio.toFixed(0)}
              </span>
            ) : (
              <span className="text-[10px] font-bold text-amber-800">Definir Bs.</span>
            )}
          </button>
        ))}
      </div>

      {/* Extra Libre de Cocina */}
      <div className="pt-1.5 border-t border-slate-200 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-600 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" strokeWidth={1.75} />
          <span>Cocina:</span>
        </div>

        <div className="flex items-center gap-1 bg-white p-0.5 rounded-md border border-slate-300">
          {[2, 5, 10].map((monto) => (
            <button
              key={monto}
              type="button"
              onClick={() => handleSumar(monto)}
              className="h-7 px-2.5 rounded text-xs font-mono font-bold text-slate-800 hover:bg-amber-100 hover:text-amber-900 transition-colors cursor-pointer tabular-nums"
            >
              +Bs.{monto}
            </button>
          ))}
        </div>

        <div className="flex-1 flex items-center gap-1.5 min-w-[210px]">
          <input
            type="text"
            placeholder="Nota extra (ej. Presa extra, leche almendra...)"
            value={notaLibre}
            onChange={(e) => setNotaLibre(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && parseFloat(montoCustom) > 0) {
                e.preventDefault();
                handleSumar(parseFloat(montoCustom));
              }
            }}
            className="h-7 bg-white border border-slate-300 focus:border-sky-600 rounded-md px-2.5 text-xs text-slate-900 placeholder-slate-400 flex-1 focus:outline-none"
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
            className="h-7 w-16 bg-white border border-slate-300 focus:border-amber-600 text-amber-800 font-mono tabular-nums text-xs font-bold rounded-md px-2 text-center focus:outline-none"
          />
          <button
            type="button"
            disabled={!montoCustom || parseFloat(montoCustom) <= 0}
            onClick={() => handleSumar(parseFloat(montoCustom) || 0)}
            className="h-7 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            + Sumar
          </button>
        </div>
      </div>
    </div>
  );
}
