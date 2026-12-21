"use client";

import React, { useState, useMemo } from "react";
import { X, Receipt, Download, Search, ArrowUpRight, RotateCcw } from "lucide-react";
import { EventoCinta, SnapshotTicket } from "./types";

interface CintaTestigoModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventos: EventoCinta[];
  onSolicitarAnulacion?: (ticket: { nroTicket: number; ventaId: string; total: number }) => void;
}

export function CintaTestigoModal({
  isOpen,
  onClose,
  eventos,
  onSolicitarAnulacion,
}: CintaTestigoModalProps) {
  const [filtro, setFiltro] = useState<"TODO" | "EFECTIVO" | "QR" | "SALIDAS">("TODO");
  const [busqueda, setBusqueda] = useState("");

  const eventosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return eventos.filter((ev) => {
      if (filtro === "EFECTIVO") {
        const match =
          (ev.tipoEvento === "VENTA" && (ev.data.metodoPago === "EFECTIVO" || ev.data.montoEfectivo > 0)) ||
          (ev.tipoEvento === "MOVIMIENTO" && ev.data.bolsillo === "EFECTIVO_CAJON");
        if (!match) return false;
      } else if (filtro === "QR") {
        const match =
          (ev.tipoEvento === "VENTA" && (ev.data.metodoPago === "QR" || ev.data.montoQr > 0)) ||
          (ev.tipoEvento === "MOVIMIENTO" && ev.data.bolsillo === "QR_BANCO");
        if (!match) return false;
      } else if (filtro === "SALIDAS") {
        if (ev.tipoEvento !== "MOVIMIENTO") return false;
      }

      if (!q) return true;
      if (ev.tipoEvento === "VENTA") {
        const ticketMatch = `#${ev.data.nroTicket}`.includes(q) || String(ev.data.nroTicket) === q;
        const snapMatch = (ev.data.snapshotTicketJson || "").toLowerCase().includes(q);
        return ticketMatch || snapMatch;
      }
      return (
        (ev.data.motivo || "").toLowerCase().includes(q) ||
        (ev.data.notaOpcional || "").toLowerCase().includes(q)
      );
    });
  }, [eventos, filtro, busqueda]);

  const resumen = useMemo(() => {
    let ventasTotal = 0;
    let ventasCount = 0;
    let salidasTotal = 0;
    for (const ev of eventosFiltrados) {
      if (ev.tipoEvento === "VENTA") {
        ventasTotal += ev.data.totalFinal || 0;
        ventasCount += 1;
      } else if (ev.data.tipo !== "INGRESO_CAMBIO") {
        salidasTotal += ev.data.monto || 0;
      }
    }
    return { ventasTotal, ventasCount, salidasTotal };
  }, [eventosFiltrados]);

  if (!isOpen) return null;

  const handleExportarCSV = () => {
    const escapeCsv = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const headers = "Tipo,Referencia,FechaHora,TotalBs,MetodoOBolsillo,Detalle\n";
    const rows = eventos.map((ev) => {
      if (ev.tipoEvento === "VENTA") {
        const v = ev.data;
        let snap: SnapshotTicket | null = null;
        try {
          snap = JSON.parse(v.snapshotTicketJson) as SnapshotTicket;
        } catch {}
        const itemsTxt = (snap?.items || [])
          .map((i) => `${i.nombre} (Bs. ${i.totalItem})`)
          .join(" + ");
        return [
          "VENTA",
          `#${v.nroTicket}`,
          escapeCsv(v.fechaHora),
          v.totalFinal,
          v.metodoPago,
          escapeCsv(itemsTxt),
        ].join(",");
      } else {
        const m = ev.data;
        return [
          m.tipo === "INGRESO_CAMBIO" ? "INGRESO" : "SALIDA",
          escapeCsv(m.tipo),
          escapeCsv(m.fechaHora),
          m.monto,
          m.bolsillo,
          escapeCsv(`${m.motivo} (Receptor: ${m.receptorNombre || "Personal"})`),
        ].join(",");
      }
    });

    const blob = new Blob([headers + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cinta_testigo_eben_ezer_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 select-none"
    >
      <div className="bg-[#131720] border border-[#252B3B] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Encabezado */}
        <div className="h-12 px-4 bg-[#0E1117] border-b border-[#252B3B] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-400" strokeWidth={2} />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EAF2]">
              Historial del Turno
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportarCSV}
              className="h-8 px-2.5 rounded-lg bg-[#1A1F2B] border border-[#252B3B] hover:bg-[#222838] text-[#E6EAF2] font-medium text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-[#8B95A9] hover:text-[#E6EAF2] p-1 rounded-lg hover:bg-[#1A1F2B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra de Filtros y Buscador */}
        <div className="px-4 py-2.5 bg-[#0E1117] border-b border-[#252B3B] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: "TODO" as const, label: "Todo" },
              { id: "EFECTIVO" as const, label: "Efectivo" },
              { id: "QR" as const, label: "QR / Banco" },
              { id: "SALIDAS" as const, label: "Movimientos" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltro(f.id)}
                className={`h-7 px-2.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                  filtro === f.id
                    ? "bg-[#242B3D] border-[#3B4661] text-[#E6EAF2] font-semibold"
                    : "bg-[#1A1F2B] border-[#252B3B] text-[#8B95A9] hover:text-[#E6EAF2]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 text-[#5D667A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="#ticket o plato..."
              className="w-full h-7 pl-8 pr-2.5 bg-[#131720] border border-[#252B3B] rounded-lg text-xs text-[#E6EAF2] placeholder-[#5D667A] focus:outline-none focus:border-[#3B4661]"
            />
          </div>
        </div>

        {/* Resumen del filtro */}
        <div className="px-4 py-2 bg-[#131720] border-b border-[#252B3B] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#8B95A9] shrink-0">
          <span>
            {resumen.ventasCount} ventas ·{" "}
            <strong className="text-emerald-300">Bs. {resumen.ventasTotal.toFixed(2)}</strong>
          </span>
          {resumen.salidasTotal > 0 && (
            <span>
              Salidas: <strong className="text-rose-400">-Bs. {resumen.salidasTotal.toFixed(2)}</strong>
            </span>
          )}
        </div>

        {/* Lista Cronológica */}
        <div className="p-3.5 overflow-y-auto space-y-2.5 flex-1 bg-[#0E1117]">
          {eventosFiltrados.length === 0 ? (
            <div className="py-16 text-center text-[#5D667A]">
              <Receipt className="w-8 h-8 mx-auto text-[#252B3B] mb-2" strokeWidth={1.5} />
              <p className="text-xs font-medium text-[#8B95A9]">Sin registros en esta vista</p>
            </div>
          ) : (
            eventosFiltrados.map((ev, idx) => {
              if (ev.tipoEvento === "VENTA") {
                const v = ev.data;
                let snap: SnapshotTicket | null = null;
                try {
                  snap = JSON.parse(v.snapshotTicketJson) as SnapshotTicket;
                } catch {}

                return (
                  <div
                    key={`v-${v.id || idx}`}
                    className="bg-[#161B25] border border-[#252B3B] rounded-xl p-3 font-mono text-xs text-[#E6EAF2]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-dashed border-[#252B3B]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#E6EAF2]">Ticket #{v.nroTicket}</span>
                        {snap?.modalidad === "PARA_LLEVAR" && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            LLEVAR
                          </span>
                        )}
                        {snap?.clienteNombre && (
                          <span className="text-[11px] text-sky-300 font-sans font-medium">
                            · {snap.clienteNombre}
                          </span>
                        )}
                        <span className="text-[11px] text-[#5D667A] tabular-nums">
                          {v.fechaHora ? new Date(v.fechaHora).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            v.metodoPago === "EFECTIVO"
                              ? "bg-emerald-500/12 text-emerald-300 border-emerald-500/30"
                              : v.metodoPago === "QR"
                              ? "bg-sky-500/12 text-sky-300 border-sky-500/30"
                              : "bg-amber-500/12 text-amber-300 border-amber-500/30"
                          }`}
                        >
                          {v.metodoPago}
                        </span>
                        {onSolicitarAnulacion && (
                          <button
                            type="button"
                            onClick={() =>
                              onSolicitarAnulacion({
                                nroTicket: v.nroTicket,
                                ventaId: v.id,
                                total: v.totalFinal,
                              })
                            }
                            title="Anular esta venta (requiere PIN Admin)"
                            className="text-[10px] font-sans text-[#8B95A9] hover:text-rose-400 flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-rose-500/10 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Anular</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      {snap?.items?.map((it, i) => (
                        <div key={i} className="flex justify-between items-start gap-2">
                          <div className="text-[#C5CBD6]">
                            <span>{it.nombre}</span>
                            {it.nota && (
                              <span className="text-[10px] text-sky-300 ml-1.5">
                                ({it.nota})
                              </span>
                            )}
                            {it.extrasFijos?.map((ef, j) => (
                              <span key={j} className="text-[10px] text-emerald-400 ml-1.5">
                                +{ef.nombre}
                              </span>
                            ))}
                            {it.extrasLibres?.map((el, k) => (
                              <span key={k} className="text-[10px] text-amber-400 ml-1.5">
                                +{el.nota || "Extra"}
                              </span>
                            ))}
                          </div>
                          <span className="tabular-nums text-[#E6EAF2] shrink-0">
                            Bs. {it.totalItem.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-[#252B3B] pt-2 mt-2 flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[10px] text-[#8B95A9]">
                        {v.metodoPago === "EFECTIVO" && v.vueltoEntregado > 0
                          ? `Recibido Bs. ${v.efectivoRecibido?.toFixed(2)} · Vuelto Bs. ${v.vueltoEntregado?.toFixed(2)}`
                          : v.metodoPago === "MIXTO"
                          ? `Efec. Bs. ${v.montoEfectivo?.toFixed(2)} · QR Bs. ${v.montoQr?.toFixed(2)}`
                          : v.cajeraNombre || "Caja"}
                      </span>
                      <span className="font-bold text-sm text-[#E6EAF2]">
                        Bs. {v.totalFinal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              } else {
                const m = ev.data;
                const esIngreso = m.tipo === "INGRESO_CAMBIO";
                return (
                  <div
                    key={`m-${m.id || idx}`}
                    className={`bg-[#161B25] border border-[#252B3B] border-l-[3px] ${
                      esIngreso ? "border-l-emerald-400" : "border-l-rose-400"
                    } rounded-xl p-3 font-mono text-xs flex items-start justify-between gap-3`}
                  >
                    <div className="flex items-start gap-2">
                      <ArrowUpRight
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          esIngreso ? "text-emerald-400" : "text-rose-400"
                        }`}
                      />
                      <div>
                        <div className="font-semibold text-[#E6EAF2] text-xs">
                          {esIngreso ? "INGRESO" : "SALIDA"}: {m.motivo}
                        </div>
                        <div className="text-[11px] text-[#8B95A9] mt-0.5">
                          {m.bolsillo === "EFECTIVO_CAJON" ? "Efectivo" : "QR / Banco"} ·{" "}
                          {m.receptorNombre || "Personal"} ·{" "}
                          {m.fechaHora ? new Date(m.fechaHora).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                        </div>
                        {m.notaOpcional && (
                          <div className="text-[11px] text-[#5D667A] italic mt-0.5">
                            &ldquo;{m.notaOpcional}&rdquo;
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          esIngreso ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {esIngreso ? "+" : "-"}Bs. {m.monto.toFixed(2)}
                      </div>
                      <span className="text-[10px] text-[#5D667A]">
                        {m.estadoRendicion === "PENDIENTE_COMPROBANTE"
                          ? "Falta foto"
                          : m.estadoRendicion === "RESPALDADO"
                          ? "Respaldado"
                          : "Sin recibo"}
                      </span>
                    </div>
                  </div>
                );
              }
            })
          )}
        </div>
      </div>
    </div>
  );
}
