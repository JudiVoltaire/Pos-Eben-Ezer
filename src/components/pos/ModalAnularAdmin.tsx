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
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 select-none"
    >
      <div className="bg-[#131720] border border-[#252B3B] rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col">
        <div className="h-12 px-4 bg-[#0E1117] border-b border-[#252B3B] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" strokeWidth={2} />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EAF2]">
              Anular Ticket #{ticket.nroTicket}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#8B95A9] hover:text-[#E6EAF2] p-1 rounded-lg hover:bg-[#1A1F2B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="bg-[#1A1F2B] border border-[#252B3B] border-l-[3px] border-l-rose-400 rounded-xl p-3 text-center">
            <p className="text-xs text-[#E6EAF2]">
              Se revertirá la venta #{ticket.nroTicket} por{" "}
              <strong className="text-rose-400 font-bold font-mono tabular-nums">
                Bs. {ticket.total.toFixed(2)}
              </strong>
            </p>
            <p className="text-[11px] text-[#8B95A9] mt-1">
              El monto será descontado automáticamente de su bolsillo correspondiente.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B95A9]">
                PIN de Administrador
              </span>
              <div className="flex gap-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3 h-3 rounded-full border transition-colors ${
                      pinAdmin.length > idx
                        ? "bg-rose-400 border-rose-400"
                        : "border-[#252B3B] bg-[#1A1F2B]"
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
                  className="h-10 bg-[#1A1F2B] hover:bg-[#222838] active:scale-[0.97] text-[#E6EAF2] text-base font-bold font-mono rounded-lg border border-[#252B3B] cursor-pointer tabular-nums"
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinAdmin((prev) => prev.slice(0, -1))}
                className="h-10 bg-[#1A1F2B] hover:bg-rose-500/15 text-rose-400 flex items-center justify-center rounded-lg border border-[#252B3B] cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleKeyPress("0")}
                className="h-10 bg-[#1A1F2B] hover:bg-[#222838] active:scale-[0.97] text-[#E6EAF2] text-base font-bold font-mono rounded-lg border border-[#252B3B] cursor-pointer tabular-nums"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleAnular}
                disabled={pinAdmin.length !== 4 || isSubmitting}
                className="h-10 bg-rose-500 hover:bg-rose-400 disabled:opacity-35 text-[#0E1117] font-bold text-xs uppercase tracking-wider rounded-lg cursor-pointer flex items-center justify-center"
              >
                {isSubmitting ? "..." : "Anular"}
              </button>
            </div>

            {errorMessage && (
              <p className="text-xs font-medium text-rose-400 text-center mt-2.5">
                {errorMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
