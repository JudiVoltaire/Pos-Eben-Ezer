"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { X, QrCode, Check, ShieldCheck } from "lucide-react";

interface ModalQrCobroProps {
  isOpen: boolean;
  onClose: () => void;
  montoACobrar?: number;
  clienteNombre?: string;
  canConfirm?: boolean;
  isProcessing?: boolean;
  onConfirmarCobro?: () => Promise<void>;
}

export function ModalQrCobro({
  isOpen,
  onClose,
  montoACobrar = 0,
  clienteNombre,
  canConfirm = false,
  isProcessing = false,
  onConfirmarCobro,
}: ModalQrCobroProps) {
  useEffect(() => {
    if (!isOpen || !canConfirm || !onConfirmarCobro) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F2" && !isProcessing) {
        e.preventDefault();
        void onConfirmarCobro();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, canConfirm, isProcessing, onConfirmarCobro]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="QR de Cobro Eben Ezer"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-300 rounded-xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-pos-modal"
      >
        {/* Cabecera */}
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-sky-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              QR Oficial de Cobro · Eben Ezer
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

        {/* Monto a transferir si hay ticket */}
        {montoACobrar > 0 && (
          <div className="px-4 py-2.5 bg-sky-50 border-b border-sky-200 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800 block">
                Monto a Transferir por QR
              </span>
              {clienteNombre && (
                <span className="text-[11px] font-semibold text-slate-600 truncate block">
                  Cliente: {clienteNombre}
                </span>
              )}
            </div>
            <span className="text-2xl font-bold font-mono tabular-nums text-sky-900 shrink-0">
              Bs. {montoACobrar.toFixed(2)}
            </span>
          </div>
        )}

        {/* Imagen oficial del QR de la dueña */}
        <div className="p-4 bg-slate-100 flex-1 overflow-y-auto flex flex-col items-center justify-center">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-center">
            <Image
              src="/qr-cobro-ebenezer.jpg"
              alt="QR Banco Ganadero Yolo Pago - Mirna Teresa Guerrero Perez - Consumo Eben Ezer"
              width={720}
              height={1069}
              priority
              className="w-auto max-h-[54vh] object-contain rounded-md"
            />
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-600 font-medium text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Banco Ganadero · Mirna Teresa Guerrero Perez · Cta. 74662934
            </span>
          </div>
        </div>

        {/* Acciones */}
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
          >
            Cerrar (Esc)
          </button>

          {canConfirm && onConfirmarCobro && (
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void onConfirmarCobro()}
              className="flex-1 h-10 px-4 rounded-lg bg-sky-700 hover:bg-sky-600 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-colors"
            >
              <Check className="w-4 h-4" strokeWidth={2.5} />
              <span>
                {isProcessing ? "Registrando..." : "Confirmar Abono QR (F2)"}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
