"use client";

import React, { useEffect, useState, useMemo } from "react";
import { X, HandCoins, Banknote, QrCode, Trash2, CheckCircle2, Loader2, Search } from "lucide-react";
import { obtenerFiados, cobrarFiado, eliminarFiado, FiadoRegistro } from "@/actions/fiado-actions";
import { ItemVentaInput } from "@/actions/venta-actions";

interface ModalFiadosProps {
  isOpen: boolean;
  onClose: () => void;
  turnoId: string;
  cajeraId: string;
  onFiadoCobrado: (res: {
    monto: number;
    montoEfectivo: number;
    montoQr: number;
    nroTicket: number;
  }) => void;
  onPendientesCountChange: (count: number) => void;
}

export function ModalFiados({
  isOpen,
  onClose,
  turnoId,
  cajeraId,
  onFiadoCobrado,
  onPendientesCountChange,
}: ModalFiadosProps) {
  const [lista, setLista] = useState<FiadoRegistro[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [vista, setVista] = useState<"PENDIENTE" | "PAGADO">("PENDIENTE");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    obtenerFiados().then((res) => {
      if (!active) return;
      if (res.success && res.fiados) {
        setLista(res.fiados);
        onPendientesCountChange(res.fiados.filter((f) => f.estado === "PENDIENTE").length);
      } else {
        setError(res.error || "No se pudieron cargar los fiados.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isOpen, onPendientesCountChange]);

  const filtrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lista.filter((f) => {
      if (f.estado !== vista) return false;
      if (!q) return true;
      return f.clienteNombre.toLowerCase().includes(q) || f.detalleJson.toLowerCase().includes(q);
    });
  }, [lista, vista, search]);

  const totalPendiente = useMemo(
    () =>
      lista
        .filter((f) => f.estado === "PENDIENTE")
        .reduce((s, f) => s + f.monto, 0),
    [lista]
  );

  if (!isOpen) return null;

  const handleCobrar = async (fiado: FiadoRegistro, metodo: "EFECTIVO" | "QR") => {
    setProcessingId(fiado.id);
    setError(null);
    const res = await cobrarFiado(fiado.id, turnoId, cajeraId, metodo);
    setProcessingId(null);

    if (res.success && typeof res.monto === "number" && res.nroTicket) {
      const next = lista.map((f) =>
        f.id === fiado.id
          ? { ...f, estado: "PAGADO" as const, metodoPago: metodo, fechaPago: new Date().toISOString() }
          : f
      );
      setLista(next);
      onPendientesCountChange(next.filter((f) => f.estado === "PENDIENTE").length);
      onFiadoCobrado({
        monto: res.monto,
        montoEfectivo: res.montoEfectivo || 0,
        montoQr: res.montoQr || 0,
        nroTicket: res.nroTicket,
      });
    } else {
      setError(res.error || "Error al cobrar el fiado.");
    }
  };

  const handleEliminar = async (id: string) => {
    setProcessingId(id);
    const res = await eliminarFiado(id);
    setProcessingId(null);
    if (res.success) {
      const next = lista.filter((f) => f.id !== id);
      setLista(next);
      onPendientesCountChange(next.filter((f) => f.estado === "PENDIENTE").length);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fiados y cuentas por cobrar"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-300 rounded-xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-pos-modal"
      >
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <HandCoins className="w-4 h-4 text-amber-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Fiados / Cuentas por Cobrar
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

        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVista("PENDIENTE")}
              className={`h-7 px-3 rounded-md text-xs font-bold border cursor-pointer ${
                vista === "PENDIENTE"
                  ? "bg-amber-500 border-amber-600 text-slate-950"
                  : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Pendientes ({lista.filter((f) => f.estado === "PENDIENTE").length})
            </button>
            <button
              type="button"
              onClick={() => setVista("PAGADO")}
              className={`h-7 px-3 rounded-md text-xs font-bold border cursor-pointer ${
                vista === "PAGADO"
                  ? "bg-emerald-600 border-emerald-700 text-white"
                  : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Cobrados
            </button>
          </div>

          <div className="relative w-full sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente..."
              className="w-full h-7 pl-8 pr-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        {totalPendiente > 0 && vista === "PENDIENTE" && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center justify-between text-xs font-mono shrink-0">
            <span className="font-sans font-semibold text-amber-900">
              Total pendiente por cobrar (no entra al cajón hasta pagar):
            </span>
            <span className="font-bold text-amber-900 tabular-nums">
              Bs. {totalPendiente.toFixed(2)}
            </span>
          </div>
        )}

        <div className="p-3.5 overflow-y-auto space-y-2.5 flex-1 bg-slate-100">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-300 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
              <span className="text-xs">Cargando fiados...</span>
            </div>
          ) : filtrados.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2" strokeWidth={1.5} />
              <p className="text-xs font-semibold text-slate-600">
                {vista === "PENDIENTE" ? "No hay fiados pendientes" : "Sin fiados cobrados aún"}
              </p>
            </div>
          ) : (
            filtrados.map((f) => {
              let items: ItemVentaInput[] = [];
              let modalidadFiado: string = "LOCAL";
              let costoDeliveryFiado = 0;
              try {
                const parsed = JSON.parse(f.detalleJson);
                if (Array.isArray(parsed)) {
                  items = parsed as ItemVentaInput[];
                } else if (parsed && Array.isArray(parsed.items)) {
                  items = parsed.items as ItemVentaInput[];
                  modalidadFiado = parsed.modalidad || "LOCAL";
                  costoDeliveryFiado = Number(parsed.costoDelivery) || 0;
                }
              } catch {}
              const resumenItems = [
                ...items.map((i) => i.nombre),
                ...(costoDeliveryFiado > 0 ? [`Delivery (Bs. ${costoDeliveryFiado.toFixed(2)})`] : []),
              ].join(", ");

              return (
                <div
                  key={f.id}
                  className="bg-white border border-slate-300 rounded-lg p-3 space-y-2 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {f.clienteNombre}
                        </span>
                        {modalidadFiado === "DELIVERY" && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-300">
                            DELIVERY
                          </span>
                        )}
                        {modalidadFiado === "PARA_LLEVAR" && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                            LLEVAR
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {resumenItems || "Consumo en caja"}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        {f.fechaHora ? new Date(f.fechaHora).toLocaleString("es-BO") : ""}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                        Bs. {f.monto.toFixed(2)}
                      </div>
                      {f.estado === "PAGADO" && f.metodoPago && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Cobrado · {f.metodoPago}
                        </span>
                      )}
                    </div>
                  </div>

                  {f.estado === "PENDIENTE" && (
                    <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        disabled={processingId === f.id}
                        onClick={() => void handleCobrar(f, "EFECTIVO")}
                        className="flex-1 h-8 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>Cobrar Efectivo</span>
                      </button>
                      <button
                        type="button"
                        disabled={processingId === f.id}
                        onClick={() => void handleCobrar(f, "QR")}
                        className="flex-1 h-8 rounded-md bg-sky-700 hover:bg-sky-600 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Cobrar QR</span>
                      </button>
                      <button
                        type="button"
                        disabled={processingId === f.id}
                        onClick={() => void handleEliminar(f.id)}
                        title="Eliminar fiado"
                        className="h-8 w-8 rounded-md border border-slate-300 text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
