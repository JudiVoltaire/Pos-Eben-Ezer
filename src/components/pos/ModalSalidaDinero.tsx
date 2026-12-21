"use client";

import React, { useState } from "react";
import { X, Banknote, QrCode, Check, Delete, ArrowUpRight } from "lucide-react";
import { RegistrarSalidaInput } from "@/actions/movimiento-actions";
import { Usuario } from "./types";

interface ModalSalidaDineroProps {
  isOpen: boolean;
  onClose: () => void;
  turnoId: string;
  cajeraId: string;
  usuarios: Usuario[];
  onConfirmarSalida: (data: RegistrarSalidaInput) => Promise<boolean>;
}

export function ModalSalidaDinero({
  isOpen,
  onClose,
  turnoId,
  cajeraId,
  usuarios,
  onConfirmarSalida,
}: ModalSalidaDineroProps) {
  const [bolsillo, setBolsillo] = useState<"EFECTIVO_CAJON" | "QR_BANCO">("EFECTIVO_CAJON");
  const [tipo, setTipo] = useState<"GASTO_INSUMOS" | "RETIRO_BOVEDA" | "INGRESO_CAMBIO">("GASTO_INSUMOS");
  const [montoStr, setMontoStr] = useState("");
  const [motivo, setMotivo] = useState("Compra de Insumos / Mercado");
  const [notaOpcional, setNotaOpcional] = useState("");
  const [receptorId, setReceptorId] = useState<string>(
    usuarios.find((u) => u.rol === "LOGISTICA")?.id || usuarios[0]?.id || ""
  );
  const [pinReceptor, setPinReceptor] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen) return null;

  const motivos = [
    { label: "Compra Insumos", tipo: "GASTO_INSUMOS" as const, mot: "Compra de Insumos / Mercado" },
    { label: "Gas / Servicios", tipo: "GASTO_INSUMOS" as const, mot: "Compra Garrafa Gas / Servicios" },
    { label: "Retiro a Bóveda", tipo: "RETIRO_BOVEDA" as const, mot: "Retiro de Seguridad a Bóveda" },
    { label: "Ingreso Cambio", tipo: "INGRESO_CAMBIO" as const, mot: "Ingreso de Monedas / Cambio" },
  ];

  const handleKey = (n: string) => {
    if (pinReceptor.length < 4) {
      setPinReceptor((prev) => prev + n);
      setErrorMessage("");
    }
  };

  const handleBackspace = () => {
    setPinReceptor((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async () => {
    const monto = parseFloat(montoStr) || 0;
    if (monto <= 0) {
      setErrorMessage("Ingresa un monto mayor a 0 Bs.");
      return;
    }
    if (pinReceptor.length !== 4) {
      setErrorMessage("Falta el PIN de 4 dígitos de quien recibe.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const ok = await onConfirmarSalida({
      turnoId,
      registradoPorId: cajeraId,
      tipo,
      bolsillo,
      monto,
      motivo,
      notaOpcional: notaOpcional.trim() || undefined,
      receptorId,
      pinReceptor,
    });

    setIsSubmitting(false);

    if (ok) {
      setMontoStr("");
      setPinReceptor("");
      setNotaOpcional("");
      onClose();
    } else {
      setErrorMessage("El PIN no coincide con el receptor seleccionado.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div className="bg-white border border-slate-300 rounded-xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-pos-modal">
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-rose-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Movimiento de Caja (Salida / Cambio)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto bg-slate-50">
          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                1. Bolsillo
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBolsillo("EFECTIVO_CAJON")}
                  className={`h-9 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    bolsillo === "EFECTIVO_CAJON"
                      ? "bg-emerald-50 border-emerald-600 text-emerald-800"
                      : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5" />
                  <span>Efectivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBolsillo("QR_BANCO")}
                  className={`h-9 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    bolsillo === "QR_BANCO"
                      ? "bg-sky-50 border-sky-600 text-sky-800"
                      : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Banco / QR</span>
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                2. Motivo
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {motivos.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setTipo(m.tipo);
                      setMotivo(m.mot);
                    }}
                    className={`h-8 px-2.5 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer truncate ${
                      motivo === m.mot
                        ? "bg-[#162032] border-[#162032] text-white"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Monto (Bs.)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="0.00"
                  value={montoStr}
                  onChange={(e) => setMontoStr(e.target.value)}
                  className="w-full h-10 bg-white border border-slate-300 focus:border-sky-600 text-slate-900 text-base font-bold font-mono rounded-lg px-3 text-center focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Receptor
                </label>
                <select
                  value={receptorId}
                  onChange={(e) => setReceptorId(e.target.value)}
                  className="w-full h-10 bg-white border border-slate-300 focus:border-sky-600 text-slate-900 text-xs font-semibold rounded-lg px-2 focus:outline-none"
                >
                  {usuarios.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Observación (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. Verduras, gas, cambio..."
                value={notaOpcional}
                onChange={(e) => setNotaOpcional(e.target.value)}
                className="w-full h-9 bg-white border border-slate-300 focus:border-sky-600 text-slate-900 placeholder-slate-400 text-xs rounded-lg px-2.5 focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-lg border border-slate-300 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                3. Firma PIN (4 dígitos)
              </span>
              <div className="flex gap-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3 h-3 rounded-full border transition-colors ${
                      pinReceptor.length > idx
                        ? "bg-rose-600 border-rose-600"
                        : "border-slate-300 bg-slate-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 max-w-[230px] mx-auto w-full">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleKey(n.toString())}
                  className="h-10 bg-slate-100 hover:bg-slate-200 active:translate-y-[1px] text-slate-900 font-bold text-base font-mono rounded-lg border border-slate-300 transition-colors cursor-pointer tabular-nums"
                >
                  {n}
                </button>
              ))}
              <div />
              <button
                type="button"
                onClick={() => handleKey("0")}
                className="h-10 bg-slate-100 hover:bg-slate-200 active:translate-y-[1px] text-slate-900 font-bold text-base font-mono rounded-lg border border-slate-300 transition-colors cursor-pointer tabular-nums"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="h-10 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 transition-colors cursor-pointer flex items-center justify-center"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>

            <div className="min-h-[20px] mt-2 text-center">
              {errorMessage && (
                <p className="text-[11px] font-semibold text-rose-600">{errorMessage}</p>
              )}
            </div>
          </div>
        </div>

        <div className="p-3 bg-white border-t border-slate-200 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isSubmitting || pinReceptor.length !== 4 || !montoStr}
            onClick={handleSubmit}
            className="flex-[2] h-10 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" strokeWidth={2.25} />
            <span>{isSubmitting ? "Registrando..." : "Confirmar Movimiento"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
