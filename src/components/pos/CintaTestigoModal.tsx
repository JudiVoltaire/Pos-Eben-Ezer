"use client";

import React, { useState, useMemo } from "react";
import { X, Receipt, Download, Search, ArrowUpRight, ArrowDownLeft, RotateCcw } from "lucide-react";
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
  const [filtro, setFiltro] = useState<
    "TODO" | "INGRESOS" | "MERCADO" | "PERSONAL" | "SERVICIOS" | "RETIRO" | "EFECTIVO" | "QR"
  >("TODO");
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
      } else if (filtro === "INGRESOS") {
        if (ev.tipoEvento !== "MOVIMIENTO" || !ev.data.tipo.startsWith("INGRESO_")) return false;
      } else if (filtro === "MERCADO") {
        if (ev.tipoEvento !== "MOVIMIENTO" || ev.data.tipo !== "GASTO_INSUMOS") return false;
      } else if (filtro === "PERSONAL") {
        if (ev.tipoEvento !== "MOVIMIENTO" || ev.data.tipo !== "PAGO_PERSONAL") return false;
      } else if (filtro === "SERVICIOS") {
        if (ev.tipoEvento !== "MOVIMIENTO" || ev.data.tipo !== "GASTO_SERVICIOS") return false;
      } else if (filtro === "RETIRO") {
        if (ev.tipoEvento !== "MOVIMIENTO" || ev.data.tipo !== "RETIRO_BOVEDA") return false;
      }

      if (!q) return true;
      if (ev.tipoEvento === "VENTA") {
        const ticketMatch = `#${ev.data.nroTicket}`.includes(q) || String(ev.data.nroTicket) === q;
        const snapMatch = (ev.data.snapshotTicketJson || "").toLowerCase().includes(q);
        return ticketMatch || snapMatch;
      }
      return (
        (ev.data.motivo || "").toLowerCase().includes(q) ||
        (ev.data.notaOpcional || "").toLowerCase().includes(q) ||
        (ev.data.receptorNombre || "").toLowerCase().includes(q)
      );
    });
  }, [eventos, filtro, busqueda]);

  const resumen = useMemo(() => {
    let ventasTotal = 0;
    let ventasCount = 0;
    let ingresosExtra = 0;
    let aportesInsumos = 0;
    let mercadoTotal = 0;
    let personalTotal = 0;
    let serviciosTotal = 0;
    let retiroTotal = 0;

    for (const ev of eventos) {
      if (ev.tipoEvento === "VENTA") {
        ventasTotal += ev.data.totalFinal || 0;
        ventasCount += 1;
      } else {
        const m = ev.data;
        if (m.tipo === "INGRESO_INSUMOS") {
          ingresosExtra += m.monto || 0;
          aportesInsumos += m.monto || 0;
        } else if (m.tipo.startsWith("INGRESO_")) {
          ingresosExtra += m.monto || 0;
        } else if (m.tipo === "GASTO_INSUMOS") {
          mercadoTotal += m.monto || 0;
        } else if (m.tipo === "PAGO_PERSONAL") {
          personalTotal += m.monto || 0;
        } else if (m.tipo === "GASTO_SERVICIOS") {
          serviciosTotal += m.monto || 0;
        } else if (m.tipo === "RETIRO_BOVEDA") {
          retiroTotal += m.monto || 0;
        }
      }
    }
    const egresosNegocio = mercadoTotal + personalTotal + serviciosTotal;
    const saldoInsumos = +(aportesInsumos - mercadoTotal).toFixed(2);
    return {
      ventasTotal,
      ventasCount,
      ingresosExtra,
      aportesInsumos,
      mercadoTotal,
      personalTotal,
      serviciosTotal,
      retiroTotal,
      egresosNegocio,
      saldoInsumos,
    };
  }, [eventos]);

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
        const esIngreso = m.tipo.startsWith("INGRESO_");
        return [
          esIngreso ? "INGRESO" : "EGRESO",
          escapeCsv(m.tipo),
          escapeCsv(m.fechaHora),
          esIngreso ? m.monto : -m.monto,
          m.bolsillo,
          escapeCsv(`${m.motivo}${m.notaOpcional ? ` - ${m.notaOpcional}` : ""} (Resp: ${m.receptorNombre || "Personal"})`),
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
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div className="bg-white border border-slate-300 rounded-xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-pos-modal">
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Cinta Testigo e Historial del Turno
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportarCSV}
              className="h-8 px-2.5 rounded-md bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: "TODO" as const, label: "Todo" },
              { id: "INGRESOS" as const, label: "+ Ingresos" },
              { id: "MERCADO" as const, label: "Mercado" },
              { id: "PERSONAL" as const, label: "Personal" },
              { id: "SERVICIOS" as const, label: "Servicios" },
              { id: "RETIRO" as const, label: "Retiro Dueña" },
              { id: "EFECTIVO" as const, label: "Efectivo" },
              { id: "QR" as const, label: "QR" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltro(f.id)}
                className={`h-7 px-2 rounded-md text-[11px] font-semibold cursor-pointer border transition-colors ${
                  filtro === f.id
                    ? "bg-[#162032] border-[#162032] text-white"
                    : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="#ticket, persona..."
              className="w-full h-7 pl-8 pr-2.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-slate-700 shrink-0">
          <span>
            Ventas ({resumen.ventasCount}):{" "}
            <strong className="text-emerald-700">Bs. {resumen.ventasTotal.toFixed(2)}</strong>
          </span>
          {resumen.ingresosExtra > 0 && (
            <span>
              + Ing. Extra: <strong className="text-emerald-700">+Bs. {resumen.ingresosExtra.toFixed(2)}</strong>
            </span>
          )}
          {resumen.mercadoTotal > 0 && (
            <span>
              Mercado: <strong className="text-amber-800">-Bs. {resumen.mercadoTotal.toFixed(2)}</strong>
            </span>
          )}
          {(resumen.personalTotal + resumen.serviciosTotal) > 0 && (
            <span>
              Pers./Serv.:{" "}
              <strong className="text-rose-700">
                -Bs. {(resumen.personalTotal + resumen.serviciosTotal).toFixed(2)}
              </strong>
            </span>
          )}
          {resumen.retiroTotal > 0 && (
            <span>
              Retiro Dueña: <strong className="text-violet-700">-Bs. {resumen.retiroTotal.toFixed(2)}</strong>
            </span>
          )}
          {resumen.aportesInsumos > 0 && (
            <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-900 font-bold">
              Fondo Insumos: Bs. {resumen.saldoInsumos.toFixed(2)}
            </span>
          )}
        </div>

        {/* Cinta térmica papel comercial */}
        <div className="p-3.5 overflow-y-auto space-y-2.5 flex-1 bg-slate-200/70">
          {eventosFiltrados.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <Receipt className="w-8 h-8 mx-auto text-slate-400 mb-2" strokeWidth={1.5} />
              <p className="text-xs font-semibold text-slate-600">Sin registros en esta vista</p>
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
                    className="bg-white border border-slate-300 rounded-lg p-3 font-mono text-xs text-slate-900 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-dashed border-slate-300">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900">Ticket #{v.nroTicket}</span>
                        {snap?.modalidad === "PARA_LLEVAR" && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                            LLEVAR
                          </span>
                        )}
                        {snap?.clienteNombre && (
                          <span className="text-[11px] text-sky-800 font-sans font-semibold">
                            · {snap.clienteNombre}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {v.fechaHora ? new Date(v.fechaHora).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            v.metodoPago === "EFECTIVO"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : v.metodoPago === "QR"
                              ? "bg-sky-50 text-sky-800 border-sky-300"
                              : "bg-amber-50 text-amber-800 border-amber-300"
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
                            className="text-[10px] font-sans font-semibold text-slate-500 hover:text-rose-700 flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-rose-50 cursor-pointer transition-colors"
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
                          <div className="text-slate-700">
                            <span>{it.nombre}</span>
                            {it.nota && (
                              <span className="text-[10px] text-sky-700 ml-1.5 font-semibold">
                                ({it.nota})
                              </span>
                            )}
                            {it.extrasFijos?.map((ef, j) => (
                              <span key={j} className="text-[10px] text-emerald-700 ml-1.5">
                                +{ef.nombre}
                              </span>
                            ))}
                            {it.extrasLibres?.map((el, k) => (
                              <span key={k} className="text-[10px] text-amber-700 ml-1.5">
                                +{el.nota || "Extra"}
                              </span>
                            ))}
                          </div>
                          <span className="tabular-nums font-semibold text-slate-900 shrink-0">
                            Bs. {it.totalItem.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-200 pt-2 mt-2 flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[10px] text-slate-500">
                        {v.metodoPago === "EFECTIVO" && v.vueltoEntregado > 0
                          ? `Recibido Bs. ${v.efectivoRecibido?.toFixed(2)} · Vuelto Bs. ${v.vueltoEntregado?.toFixed(2)}`
                          : v.metodoPago === "MIXTO"
                          ? `Efec. Bs. ${v.montoEfectivo?.toFixed(2)} · QR Bs. ${v.montoQr?.toFixed(2)}`
                          : v.cajeraNombre || "Caja"}
                      </span>
                      <span className="font-bold text-sm text-slate-900">
                        Bs. {v.totalFinal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              } else {
                const m = ev.data;
                const esIngreso = m.tipo.startsWith("INGRESO_");
                const etiqueta =
                  m.tipo === "INGRESO_INSUMOS"
                    ? "APORTE INSUMOS"
                    : m.tipo === "INGRESO_CAMBIO"
                    ? "INGRESO CAMBIO"
                    : m.tipo === "INGRESO_OTRO"
                    ? "INGRESO"
                    : m.tipo === "GASTO_INSUMOS"
                    ? "MERCADO"
                    : m.tipo === "PAGO_PERSONAL"
                    ? "PERSONAL / PROV."
                    : m.tipo === "GASTO_SERVICIOS"
                    ? "SERVICIOS"
                    : "RETIRO DUEÑA";
                const borderClass = esIngreso
                  ? "border-l-emerald-600"
                  : m.tipo === "GASTO_INSUMOS"
                  ? "border-l-amber-500"
                  : m.tipo === "RETIRO_BOVEDA"
                  ? "border-l-violet-600"
                  : "border-l-rose-600";

                return (
                  <div
                    key={`m-${m.id || idx}`}
                    className={`bg-white border border-slate-300 border-l-4 ${borderClass} rounded-lg p-3 font-mono text-xs flex items-start justify-between gap-3 shadow-xs`}
                  >
                    <div className="flex items-start gap-2">
                      {esIngreso ? (
                        <ArrowDownLeft className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                      ) : (
                        <ArrowUpRight
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            m.tipo === "RETIRO_BOVEDA"
                              ? "text-violet-600"
                              : m.tipo === "GASTO_INSUMOS"
                              ? "text-amber-600"
                              : "text-rose-600"
                          }`}
                        />
                      )}
                      <div>
                        <div className="font-bold text-slate-900 text-xs">
                          <span className="text-[10px] mr-1.5 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700">
                            {etiqueta}
                          </span>
                          {m.motivo}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {m.bolsillo === "EFECTIVO_CAJON" ? "Efectivo" : "QR / Banco"} ·{" "}
                          {m.receptorNombre || "Personal"} ·{" "}
                          {m.fechaHora ? new Date(m.fechaHora).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                        </div>
                        {m.notaOpcional && (
                          <div className="text-[11px] text-slate-500 italic mt-0.5">
                            &ldquo;{m.notaOpcional}&rdquo;
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          esIngreso ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {esIngreso ? "+" : "-"}Bs. {m.monto.toFixed(2)}
                      </div>
                      <span className="text-[10px] text-slate-500">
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
