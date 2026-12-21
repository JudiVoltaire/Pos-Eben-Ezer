"use client";

import React, { useState, useEffect, useCallback } from "react";
import { X, Delete, ShieldAlert } from "lucide-react";

interface TicketAAnular {
  nroTicket: number;
  ventaId: string;
  total: number;
}

interface ModalAnularAdminProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketAAnular | null;
  onConfirmarAnulacion: (ventaId: string, pinAdmin: string) => Promise<boolean>;
}

export function ModalAnularAdmin({
  isOpen,
  onClose,
  ticket,
  onConfirmarAnulacion,
}: ModalAnularAdminProps) {
  const [pinAdmin, setPinAdmin] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleAnular = useCallback(async () => {
    if (!ticket) return;
    if (pinAdmin.length !== 4) {
      setErrorMessage("Ingresa los 4 dígitos del PIN de Administrador.");
      return;
    }

    setIsSubmitting(true);
    const ok = await onConfirmarAnulacion(ticket.ventaId, pinAdmin);
    setIsSubmitting(false);

    if (ok) {
      setPinAdmin("");
      onClose();
    } else {
      setErrorMessage("PIN de Administrador incorrecto.");
    }
  }, [ticket, pinAdmin, onConfirmarAnulacion, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        setPinAdmin((prev) => (prev.length < 4 ? prev + e.key : prev));
        setErrorMessage("");
      } else if (e.key === "Backspace") {
        setPinAdmin((prev) => prev.slice(0, -1));
      } else if (e.key === "Enter" && pinAdmin.length === 4) {
        e.preventDefault();
        handleAnular();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, pinAdmin.length, handleAnular]);

  if (!isOpen || !ticket) return null;

  const handleKeyPress = (num: string) => {
    if (pinAdmin.length < 4) {
      setPinAdmin((prev) => prev + num);
      setErrorMessage("");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div className="bg-white border border-slate-300 rounded-xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col animate-pos-modal">
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Anular Ticket #{ticket.nroTicket}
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

        <div className="p-4 space-y-4 bg-slate-50">
          <div className="bg-white border border-slate-300 border-l-4 border-l-rose-600 rounded-lg p-3 text-center">
            <p className="text-xs text-slate-900">
              Se revertirá la venta #{ticket.nroTicket} por{" "}
              <strong className="text-rose-700 font-bold font-mono tabular-nums">
                Bs. {ticket.total.toFixed(2)}
              </strong>
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              El monto será descontado automáticamente de su bolsillo correspondiente.
            </p>
          </div>

          <div className="bg-white p-3.5 rounded-lg border border-slate-300">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                PIN de Administrador
              </span>
              <div className="flex gap-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3 h-3 rounded-full border transition-colors ${
                      pinAdmin.length > idx
                        ? "bg-rose-600 border-rose-600"
                        : "border-slate-300 bg-slate-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 max-w-[240px] mx-auto">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleKeyPress(n)}
                  className="h-10 bg-slate-100 hover:bg-slate-200 active:translate-y-[1px] text-slate-900 text-base font-bold font-mono rounded-lg border border-slate-300 cursor-pointer tabular-nums"
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinAdmin((prev) => prev.slice(0, -1))}
                className="h-10 bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center rounded-lg border border-rose-200 cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleKeyPress("0")}
                className="h-10 bg-slate-100 hover:bg-slate-200 active:translate-y-[1px] text-slate-900 text-base font-bold font-mono rounded-lg border border-slate-300 cursor-pointer tabular-nums"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleAnular}
                disabled={pinAdmin.length !== 4 || isSubmitting}
                className="h-10 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider rounded-lg cursor-pointer flex items-center justify-center"
              >
                {isSubmitting ? "..." : "Anular"}
              </button>
            </div>

            {errorMessage && (
              <p className="text-xs font-semibold text-rose-600 text-center mt-2.5">
                {errorMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
