"use client";

import React, { useState } from "react";
import { X, RotateCcw, AlertTriangle, CheckCircle2, ShieldAlert, Loader2 } from "lucide-react";

interface ModalReinicioSistemaProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmarReinicio: (password: string) => Promise<{ success: boolean; error?: string }>;
}

export function ModalReinicioSistema({
  isOpen,
  onClose,
  onConfirmarReinicio,
}: ModalReinicioSistemaProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [done, setDone] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setIsResetting(true);
    setError(null);

    const res = await onConfirmarReinicio(password);
    setIsResetting(false);

    if (res.success) {
      setDone(true);
      setPassword("");
      setTimeout(() => {
        setDone(false);
        onClose();
      }, 850);
    } else {
      setError(res.error || "Contraseña incorrecta.");
      setPassword("");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reiniciar sistema a cero"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-300 rounded-xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col animate-pos-modal"
      >
        {/* Header */}
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-rose-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Reiniciar Sistema a 0 (Pruebas)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {done ? (
          <div className="p-8 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto animate-pos-pop" />
            <p className="text-sm font-bold text-slate-900">Sistema reiniciado a Bs. 0.00</p>
            <p className="text-xs text-slate-500">
              Menú completo de Cafetería y Almuerzos intacto. Listo para iniciar operaciones.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Se pondrán los valores operativos en cero:</p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-rose-800">
                  <li>Borra todas las ventas y movimientos de prueba.</li>
                  <li>Reinicia efectivo y QR a <strong>Bs. 0.00</strong> (ticket vuelve a #1).</li>
                  <li>Limpia tickets en espera del navegador.</li>
                </ul>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
              <span className="font-bold">Se conserva intacto:</span> todo el menú de{" "}
              <strong>Cafetería</strong> y <strong>Almuerzos</strong> con sus precios actuales, los
              extras, usuarios, el QR oficial y el histórico cerrado de diciembre.
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                Contraseña de confirmación
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Ingresa la contraseña"
                className="w-full h-10 px-3 bg-slate-50 border border-slate-300 focus:border-rose-600 rounded-lg text-sm font-mono tracking-widest text-slate-900 focus:outline-none"
              />
              {error && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 pt-0.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isResetting || !password}
                className="flex-1 h-10 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-colors"
              >
                {isResetting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
                <span>{isResetting ? "Reiniciando..." : "Confirmar Reinicio a 0"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
