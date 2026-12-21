"use client";

import React, { useState, useRef } from "react";
import { X, Camera, Check } from "lucide-react";

interface MovimientoPendiente {
  id: string;
  fechaHora: string | null;
  tipo: string;
  bolsillo: string;
  monto: number;
  motivo: string;
  notaOpcional?: string | null;
  estadoRendicion: string;
}

interface ModalRendicionFotoProps {
  isOpen: boolean;
  onClose: () => void;
  pendientes: MovimientoPendiente[];
  onGuardarFoto: (movimientoId: string, base64: string) => Promise<boolean>;
}

export function ModalRendicionFoto({
  isOpen,
  onClose,
  pendientes,
  onGuardarFoto,
}: ModalRendicionFotoProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmar = async () => {
    if (!selectedId || !preview) return;
    setIsSaving(true);
    const ok = await onGuardarFoto(selectedId, preview);
    setIsSaving(false);
    if (ok) {
      setSelectedId(null);
      setPreview(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 select-none"
    >
      <div className="bg-[#131720] border border-[#252B3B] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="h-12 px-4 bg-[#0E1117] border-b border-[#252B3B] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-rose-400" strokeWidth={2} />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EAF2]">
              Comprobantes Pendientes
            </h3>
            {pendientes.length > 0 && (
              <span className="bg-rose-500/15 text-rose-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-rose-500/30 tabular-nums">
                {pendientes.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#8B95A9] hover:text-[#E6EAF2] p-1 rounded-lg hover:bg-[#1A1F2B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFile}
          className="hidden"
        />

        <div className="p-4 overflow-y-auto space-y-2.5 flex-1 bg-[#0E1117]">
          {pendientes.length === 0 ? (
            <div className="py-12 text-center">
              <Check className="w-8 h-8 mx-auto text-emerald-400 mb-2" />
              <p className="text-xs font-semibold text-[#E6EAF2]">Todo respaldado</p>
              <p className="text-[11px] text-[#8B95A9] mt-0.5">
                No hay gastos pendientes de foto en este turno.
              </p>
            </div>
          ) : (
            pendientes.map((mov) => {
              const isSelected = selectedId === mov.id;
              return (
                <div
                  key={mov.id}
                  className={`p-3 rounded-xl border transition-colors ${
                    isSelected
                      ? "bg-[#1C2332] border-amber-500/50"
                      : "bg-[#161B25] border-[#252B3B]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-xs text-[#E6EAF2]">{mov.motivo}</div>
                      <div className="text-[11px] text-[#8B95A9] mt-0.5 tabular-nums">
                        {mov.bolsillo === "EFECTIVO_CAJON" ? "Efectivo" : "Banco / QR"} ·{" "}
                        {mov.fechaHora ? new Date(mov.fechaHora).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                      </div>
                      {mov.notaOpcional && (
                        <p className="text-[11px] text-[#5D667A] italic mt-0.5">
                          &ldquo;{mov.notaOpcional}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold font-mono text-rose-400 tabular-nums">
                        Bs. {mov.monto.toFixed(2)}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(mov.id);
                          setPreview(null);
                          fileInputRef.current?.click();
                        }}
                        className="mt-1.5 h-7 px-2.5 rounded-lg bg-[#1A1F2B] hover:bg-[#222838] border border-[#252B3B] text-[#E6EAF2] text-xs font-medium cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Camera className="w-3 h-3 text-amber-400" />
                        <span>Subir Foto</span>
                      </button>
                    </div>
                  </div>

                  {isSelected && preview && (
                    <div className="mt-3 pt-3 border-t border-[#252B3B] flex flex-col items-center">
                      <div className="w-full max-h-40 rounded-lg overflow-hidden border border-[#252B3B] mb-2 bg-[#0E1117]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preview} alt="Recibo" className="w-full h-40 object-contain" />
                      </div>
                      <div className="flex gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => setPreview(null)}
                          className="flex-1 h-8 bg-[#1A1F2B] hover:bg-[#222838] text-[#C5CBD6] text-xs font-medium rounded-lg border border-[#252B3B] cursor-pointer"
                        >
                          Cambiar
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleConfirmar}
                          className="flex-[2] h-8 bg-emerald-500 hover:bg-emerald-400 text-[#0E1117] text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={2.25} />
                          <span>{isSaving ? "Guardando..." : "Guardar Foto"}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
