"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Receipt,
  Download,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  RotateCcw,
  CalendarDays,
  ChevronLeft,
  Loader2,
  Users,
  Share2,
  Pencil,
  Check,
  AlertCircle,
} from "lucide-react";
import { EventoCinta, MovimientoCaja, SnapshotTicket, Usuario } from "./types";
import {
  getHistoricoTurnos,
  getResumenPorPersona,
  ResumenTurnoHistorico,
  ResumenPersonaItem,
} from "@/actions/turno-actions";
import {
  getCintaTestigoTurno,
  EditarMovimientoInput,
  TipoMovimientoCaja,
} from "@/actions/movimiento-actions";
import { formatearResumenWhatsApp } from "@/utils/whatsapp-summary";

const OPCIONES_TIPO_MOV: { value: TipoMovimientoCaja; label: string; grupo: "INGRESO" | "EGRESO" }[] = [
  { value: "INGRESO_INSUMOS", label: "Aporte p/ Insumos (+)", grupo: "INGRESO" },
  { value: "INGRESO_CAMBIO", label: "Ingreso Cambio (+)", grupo: "INGRESO" },
  { value: "INGRESO_OTRO", label: "Otro Ingreso (+)", grupo: "INGRESO" },
  { value: "GASTO_INSUMOS", label: "Mercado / Insumos (−)", grupo: "EGRESO" },
  { value: "PAGO_PERSONAL", label: "Personal / Proveedor (−)", grupo: "EGRESO" },
  { value: "GASTO_SERVICIOS", label: "Servicios / Operativo (−)", grupo: "EGRESO" },
  { value: "RETIRO_BOVEDA", label: "Retiro Dueña / Pers. (−)", grupo: "EGRESO" },
];

interface CintaTestigoModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventos: EventoCinta[];
  turnoCerrado?: boolean;
  usuarios?: Usuario[];
  onSolicitarAnulacion?: (ticket: { nroTicket: number; ventaId: string; total: number }) => void;
  onEditarMovimiento?: (input: EditarMovimientoInput) => Promise<{ success: boolean; error?: string }>;
}

export function CintaTestigoModal({
  isOpen,
  onClose,
  eventos,
  turnoCerrado = false,
  usuarios = [],
  onSolicitarAnulacion,
  onEditarMovimiento,
}: CintaTestigoModalProps) {
  const [vista, setVista] = useState<"ACTUAL" | "HISTORICO" | "PERSONAS">("ACTUAL");
  const [historico, setHistorico] = useState<ResumenTurnoHistorico[]>([]);
  const [personas, setPersonas] = useState<ResumenPersonaItem[]>([]);
  const [personaExpandida, setPersonaExpandida] = useState<string | null>(null);
  const [copiadoWa, setCopiadoWa] = useState(false);
  const [loadingHist, setLoadingHist] = useState(false);
  const [diaHistActivo, setDiaHistActivo] = useState<{ fecha: string; eventos: EventoCinta[] } | null>(null);
  const [filtro, setFiltro] = useState<
    "TODO" | "INGRESOS" | "MERCADO" | "PERSONAL" | "SERVICIOS" | "RETIRO" | "EFECTIVO" | "QR"
  >("TODO");
  const [busqueda, setBusqueda] = useState("");
  const [movEditando, setMovEditando] = useState<MovimientoCaja | null>(null);
  const [editTipo, setEditTipo] = useState<TipoMovimientoCaja>("GASTO_INSUMOS");
  const [editBolsillo, setEditBolsillo] = useState<"EFECTIVO_CAJON" | "QR_BANCO">("EFECTIVO_CAJON");
  const [editMontoStr, setEditMontoStr] = useState("");
  const [editMotivo, setEditMotivo] = useState("");
  const [editNota, setEditNota] = useState("");
  const [editReceptorId, setEditReceptorId] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const abrirEditorMov = (m: MovimientoCaja) => {
    setMovEditando(m);
    setEditTipo(m.tipo as TipoMovimientoCaja);
    setEditBolsillo(m.bolsillo === "QR_BANCO" ? "QR_BANCO" : "EFECTIVO_CAJON");
    setEditMontoStr(String(m.monto));
    setEditMotivo(m.motivo);
    setEditNota(m.notaOpcional || "");
    setEditReceptorId(m.receptorId || "");
    setEditError(null);
  };

  const handleGuardarEdicionMov = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movEditando || !onEditarMovimiento) return;
    const montoNum = parseFloat(editMontoStr.replace(",", "."));
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      setEditError("Ingresa un monto mayor a Bs. 0.");
      return;
    }
    if (!editMotivo.trim()) {
      setEditError("El motivo no puede estar vacío.");
      return;
    }
    setEditSaving(true);
    setEditError(null);
    const res = await onEditarMovimiento({
      movimientoId: movEditando.id,
      tipo: editTipo,
      bolsillo: editBolsillo,
      monto: +montoNum.toFixed(2),
      motivo: editMotivo.trim(),
      notaOpcional: editNota.trim() || undefined,
      receptorId: editReceptorId || null,
    });
    setEditSaving(false);
    if (res.success) {
      setMovEditando(null);
    } else {
      setEditError(res.error || "No se pudo guardar el cambio.");
    }
  };

  const eventosFuente = diaHistActivo ? diaHistActivo.eventos : eventos;

  const abrirVistaHistorico = async () => {
    setVista("HISTORICO");
    setDiaHistActivo(null);
    if (historico.length === 0) {
      setLoadingHist(true);
      const res = await getHistoricoTurnos();
      if (res.success && res.turnos) {
        setHistorico(res.turnos);
      }
      setLoadingHist(false);
    }
  };

  const abrirVistaPersonas = async () => {
    setVista("PERSONAS");
    setDiaHistActivo(null);
    if (personas.length === 0) {
      setLoadingHist(true);
      const res = await getResumenPorPersona();
      if (res.success && res.personas) {
        setPersonas(res.personas);
      }
      setLoadingHist(false);
    }
  };

  const abrirDiaHistorico = async (turnoId: string, fecha: string) => {
    setLoadingHist(true);
    const res = await getCintaTestigoTurno(turnoId);
    if (res.success && res.eventos) {
      setDiaHistActivo({ fecha, eventos: res.eventos });
    }
    setLoadingHist(false);
  };

  const totalesHistorico = useMemo(() => {
    return historico.reduce(
      (acc, t) => ({
        ventasEf: acc.ventasEf + t.ventasEf,
        ventasQr: acc.ventasQr + t.ventasQr,
        totalVentas: acc.totalVentas + t.totalVentas,
        mercado: acc.mercado + t.totalMercado,
        personal: acc.personal + t.totalPersonal,
        servicios: acc.servicios + t.totalServicios,
        retiro: acc.retiro + t.totalRetiroDuena,
        egresos: acc.egresos + t.totalEgresos,
      }),
      {
        ventasEf: 0,
        ventasQr: 0,
        totalVentas: 0,
        mercado: 0,
        personal: 0,
        servicios: 0,
        retiro: 0,
        egresos: 0,
      }
    );
  }, [historico]);

  const eventosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return eventosFuente.filter((ev) => {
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
  }, [eventosFuente, filtro, busqueda]);

  const resumen = useMemo(() => {
    let ventasTotal = 0;
    let ventasCount = 0;
    let deliveryTotal = 0;
    let ingresosExtra = 0;
    let aportesInsumos = 0;
    let mercadoTotal = 0;
    let personalTotal = 0;
    let serviciosTotal = 0;
    let retiroTotal = 0;

    for (const ev of eventosFuente) {
      if (ev.tipoEvento === "VENTA") {
        ventasTotal += ev.data.totalFinal || 0;
        ventasCount += 1;
        try {
          const snap = JSON.parse(ev.data.snapshotTicketJson) as SnapshotTicket;
          if (snap?.costoDelivery && snap.costoDelivery > 0) {
            deliveryTotal += snap.costoDelivery;
          }
        } catch {}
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
      deliveryTotal: +deliveryTotal.toFixed(2),
      ingresosExtra,
      aportesInsumos,
      mercadoTotal,
      personalTotal,
      serviciosTotal,
      retiroTotal,
      egresosNegocio,
      saldoInsumos,
    };
  }, [eventosFuente]);

  if (!isOpen) return null;

  const handleCopiarWhatsApp = () => {
    let ventasEf = 0;
    let ventasQr = 0;
    for (const ev of eventosFuente) {
      if (ev.tipoEvento === "VENTA") {
        ventasEf += ev.data.montoEfectivo || 0;
        ventasQr += ev.data.montoQr || 0;
      }
    }
    const txt = formatearResumenWhatsApp({
      titulo: diaHistActivo ? `Resumen Histórico` : "Resumen del Turno",
      fecha: diaHistActivo ? diaHistActivo.fecha : new Date().toLocaleDateString("es-BO"),
      ventasEf,
      ventasQr,
      totalVentas: resumen.ventasTotal,
      totalDelivery: resumen.deliveryTotal,
      ingresosExtra: resumen.ingresosExtra,
      aportesInsumos: resumen.aportesInsumos,
      mercado: resumen.mercadoTotal,
      personal: resumen.personalTotal,
      servicios: resumen.serviciosTotal,
      retiroDuena: resumen.retiroTotal,
      saldoFondoInsumos: resumen.saldoInsumos,
    });
    void navigator.clipboard.writeText(txt).then(() => {
      setCopiadoWa(true);
      setTimeout(() => setCopiadoWa(false), 2000);
    });
  };

  const handleExportarCSV = () => {
    const escapeCsv = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const headers = "Tipo,Referencia,FechaHora,TotalBs,MetodoOBolsillo,Detalle\n";
    const rows = eventosFuente.map((ev) => {
      if (ev.tipoEvento === "VENTA") {
        const v = ev.data;
        let snap: SnapshotTicket | null = null;
        try {
          snap = JSON.parse(v.snapshotTicketJson) as SnapshotTicket;
        } catch {}
        const itemsList = (snap?.items || []).map((i) => `${i.nombre} (Bs. ${i.totalItem})`);
        if ((snap?.costoDelivery || 0) > 0) {
          itemsList.push(`Delivery (Bs. ${snap?.costoDelivery})`);
        }
        const itemsTxt = itemsList.join(" + ");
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
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Receipt className="w-4 h-4 text-amber-400 shrink-0" strokeWidth={2} />
            <div className="flex items-center bg-slate-900/70 p-0.5 rounded-md border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setVista("ACTUAL");
                  setDiaHistActivo(null);
                }}
                className={`h-7 px-2.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                  vista === "ACTUAL"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Turno Actual
              </button>
              <button
                type="button"
                onClick={() => void abrirVistaHistorico()}
                className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  vista === "HISTORICO"
                    ? "bg-sky-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <CalendarDays className="w-3 h-3" />
                <span>Histórico</span>
              </button>
              <button
                type="button"
                onClick={() => void abrirVistaPersonas()}
                className={`h-7 px-2.5 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  vista === "PERSONAS"
                    ? "bg-violet-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Users className="w-3 h-3" />
                <span className="hidden sm:inline">Por Persona</span>
              </button>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {vista !== "PERSONAS" && !(vista === "HISTORICO" && !diaHistActivo) && (
              <button
                type="button"
                onClick={handleCopiarWhatsApp}
                title="Copiar resumen para WhatsApp"
                className="h-8 px-2.5 rounded-md bg-emerald-700 border border-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{copiadoWa ? "¡Copiado!" : "WhatsApp"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportarCSV}
              className="h-8 px-2.5 rounded-md bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">CSV</span>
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

        {vista === "PERSONAS" ? (
          <div className="p-3.5 overflow-y-auto space-y-2 flex-1 bg-slate-200/70">
            <div className="text-[11px] text-slate-600 bg-white border border-slate-300 rounded-lg px-3 py-2">
              <strong className="text-slate-900">Nota:</strong> Incluye pagos, adelantos, almuerzos y retiros anotados con nombre en el cuaderno y el sistema (no asume que todo sea sueldo).
            </div>
            {loadingHist ? (
              <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-violet-600" />
                <span className="text-xs font-medium">Agrupando registros por persona...</span>
              </div>
            ) : personas.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-500">
                No hay movimientos asignados a personas.
              </div>
            ) : (
              personas.map((p) => {
                const abierta = personaExpandida === p.persona;
                return (
                  <div
                    key={p.persona}
                    className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => setPersonaExpandida(abierta ? null : p.persona)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer text-left"
                    >
                      <div>
                        <div className="font-bold text-xs text-slate-900">{p.persona}</div>
                        <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                          {p.cantidad} {p.cantidad === 1 ? "registro" : "registros"} · EF Bs.{" "}
                          {p.efectivo.toFixed(0)} · QR Bs. {p.qr.toFixed(0)}
                        </div>
                      </div>
                      <div className="text-sm font-bold font-mono tabular-nums text-rose-700 shrink-0">
                        Bs. {p.total.toFixed(2)}
                      </div>
                    </button>
                    {abierta && (
                      <div className="px-3.5 pb-2.5 pt-1 border-t border-slate-200 bg-slate-50 space-y-1">
                        {p.detalles.map((d, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between text-[11px] font-mono text-slate-700 gap-2"
                          >
                            <span className="truncate">
                              <span className="text-slate-400 mr-1.5">{d.fecha}</span>
                              {d.motivo} ({d.bolsillo})
                            </span>
                            <span className="font-bold shrink-0 tabular-nums">
                              Bs. {d.monto.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : vista === "HISTORICO" && !diaHistActivo ? (
          <>
            <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-slate-700 shrink-0">
              <span>
                Días: <strong>{historico.length}</strong>
              </span>
              <span>
                Ventas:{" "}
                <strong className="text-emerald-700">
                  Bs. {totalesHistorico.totalVentas.toFixed(2)}
                </strong>{" "}
                <span className="text-slate-500">
                  (EF {totalesHistorico.ventasEf.toFixed(0)} · QR {totalesHistorico.ventasQr.toFixed(0)})
                </span>
              </span>
              <span>
                Mercado:{" "}
                <strong className="text-amber-800">
                  −Bs. {totalesHistorico.mercado.toFixed(2)}
                </strong>
              </span>
              <span>
                Pers./Serv.:{" "}
                <strong className="text-rose-700">
                  −Bs. {(totalesHistorico.personal + totalesHistorico.servicios).toFixed(2)}
                </strong>
              </span>
              <span>
                Mirna:{" "}
                <strong className="text-violet-700">
                  −Bs. {totalesHistorico.retiro.toFixed(2)}
                </strong>
              </span>
            </div>

            <div className="p-3.5 overflow-y-auto space-y-2 flex-1 bg-slate-200/70">
              {loadingHist ? (
                <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
                  <span className="text-xs font-medium">Cargando histórico desde Turso...</span>
                </div>
              ) : historico.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-500">
                  No hay turnos cerrados todavía.
                </div>
              ) : (
                historico.map((t) => (
                  <button
                    key={t.turnoId}
                    type="button"
                    onClick={() => void abrirDiaHistorico(t.turnoId, t.fecha)}
                    className="w-full text-left bg-white hover:bg-sky-50/70 border border-slate-300 hover:border-sky-500 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 transition-colors cursor-pointer shadow-2xs"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900 font-mono">{t.fecha}</div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                        EF Bs. {t.ventasEf.toFixed(0)} · QR Bs. {t.ventasQr.toFixed(0)} · Merc. Bs.{" "}
                        {t.totalMercado.toFixed(0)}
                        {t.totalPersonal > 0 ? ` · Pers. ${t.totalPersonal.toFixed(0)}` : ""}
                        {t.totalServicios > 0 ? ` · Serv. ${t.totalServicios.toFixed(0)}` : ""}
                        {t.totalRetiroDuena > 0 ? ` · Mirna ${t.totalRetiroDuena.toFixed(0)}` : ""}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-xs font-bold text-emerald-700">
                        +Bs. {t.totalVentas.toFixed(2)}
                      </div>
                      <div className="text-[11px] font-bold text-rose-700">
                        −Bs. {t.totalEgresos.toFixed(2)}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        ) : (
        <>
        {diaHistActivo && (
          <div className="px-4 py-2 bg-sky-50 border-b border-sky-200 flex items-center justify-between text-xs shrink-0">
            <button
              type="button"
              onClick={() => setDiaHistActivo(null)}
              className="font-bold text-sky-800 hover:text-sky-600 flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Volver al Histórico</span>
            </button>
            <span className="font-mono font-bold text-slate-700">
              Día cerrado: {diaHistActivo.fecha}
            </span>
          </div>
        )}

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
                        {snap?.modalidad === "DELIVERY" && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-300">
                            DELIVERY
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
                        {onSolicitarAnulacion && !diaHistActivo && (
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
                      {(snap?.costoDelivery || 0) > 0 && (
                        <div className="flex justify-between items-center gap-2 text-indigo-800 font-semibold pt-0.5">
                          <span>+ Delivery</span>
                          <span className="tabular-nums shrink-0">
                            Bs. {(snap?.costoDelivery || 0).toFixed(2)}
                          </span>
                        </div>
                      )}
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

                    <div className="text-right shrink-0 flex flex-col items-end gap-1">
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          esIngreso ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {esIngreso ? "+" : "-"}Bs. {m.monto.toFixed(2)}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500">
                          {m.estadoRendicion === "PENDIENTE_COMPROBANTE"
                            ? "Falta foto"
                            : m.estadoRendicion === "RESPALDADO"
                            ? "Respaldado"
                            : "Sin recibo"}
                        </span>
                        {onEditarMovimiento && !diaHistActivo && !turnoCerrado && (
                          <button
                            type="button"
                            onClick={() => abrirEditorMov(m)}
                            title="Editar movimiento del día"
                            className="text-[10px] font-sans font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-sky-200 bg-sky-50 hover:bg-sky-100 cursor-pointer transition-colors"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                            <span>Editar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }
            })
          )}
        </div>
        </>
        )}
      </div>

      {/* Sub-modal: Editor de movimiento del día (solo caja abierta) */}
      {movEditando && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Editar movimiento de caja"
          onClick={() => !editSaving && setMovEditando(null)}
          className="fixed inset-0 z-[60] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 animate-pos-backdrop"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleGuardarEdicionMov}
            className="bg-white border border-slate-300 rounded-xl w-full max-w-md shadow-2xl overflow-hidden animate-pos-modal"
          >
            <div className="h-11 px-4 bg-[#162032] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-sky-400" strokeWidth={2} />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Editar Movimiento del Día
                </h4>
              </div>
              <button
                type="button"
                disabled={editSaving}
                onClick={() => setMovEditando(null)}
                className="text-slate-300 hover:text-white p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Tipo de Movimiento
                </label>
                <select
                  value={editTipo}
                  onChange={(e) => setEditTipo(e.target.value as TipoMovimientoCaja)}
                  className="w-full h-9 px-2.5 bg-slate-50 border border-slate-300 focus:border-sky-600 rounded-md text-xs font-semibold text-slate-900 focus:outline-none"
                >
                  {OPCIONES_TIPO_MOV.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Bolsillo
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-md border border-slate-300">
                    <button
                      type="button"
                      onClick={() => setEditBolsillo("EFECTIVO_CAJON")}
                      className={`h-8 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        editBolsillo === "EFECTIVO_CAJON"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-600 hover:bg-white"
                      }`}
                    >
                      Efectivo
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditBolsillo("QR_BANCO")}
                      className={`h-8 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        editBolsillo === "QR_BANCO"
                          ? "bg-sky-700 text-white"
                          : "text-slate-600 hover:bg-white"
                      }`}
                    >
                      QR / Banco
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Monto (Bs.)
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    required
                    value={editMontoStr}
                    onChange={(e) => {
                      setEditMontoStr(e.target.value);
                      setEditError(null);
                    }}
                    className="w-full h-9 px-2.5 bg-slate-50 border border-slate-300 focus:border-sky-600 rounded-md text-right font-mono font-bold text-sm tabular-nums text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Motivo / Descripción
                </label>
                <input
                  type="text"
                  required
                  value={editMotivo}
                  onChange={(e) => {
                    setEditMotivo(e.target.value);
                    setEditError(null);
                  }}
                  className="w-full h-9 px-2.5 bg-slate-50 border border-slate-300 focus:border-sky-600 rounded-md text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Persona / Receptor
                  </label>
                  <select
                    value={editReceptorId}
                    onChange={(e) => setEditReceptorId(e.target.value)}
                    className="w-full h-9 px-2 bg-slate-50 border border-slate-300 focus:border-sky-600 rounded-md text-xs text-slate-900 focus:outline-none"
                  >
                    <option value="">Sin especificar</option>
                    {usuarios.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Nota opcional
                  </label>
                  <input
                    type="text"
                    value={editNota}
                    onChange={(e) => setEditNota(e.target.value)}
                    placeholder="Detalle adicional..."
                    className="w-full h-9 px-2.5 bg-slate-50 border border-slate-300 focus:border-sky-600 rounded-md text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* Resumen automático del ajuste en caja */}
              {(() => {
                const montoParsed = parseFloat(editMontoStr.replace(",", "."));
                if (!Number.isFinite(montoParsed) || montoParsed <= 0) return null;
                const oldSign = movEditando.tipo.startsWith("INGRESO_") ? 1 : -1;
                const oldEf = movEditando.bolsillo === "EFECTIVO_CAJON" ? oldSign * movEditando.monto : 0;
                const oldQr = movEditando.bolsillo === "QR_BANCO" ? oldSign * movEditando.monto : 0;
                const newSign = editTipo.startsWith("INGRESO_") ? 1 : -1;
                const newEf = editBolsillo === "EFECTIVO_CAJON" ? newSign * montoParsed : 0;
                const newQr = editBolsillo === "QR_BANCO" ? newSign * montoParsed : 0;
                const netEf = +(newEf - oldEf).toFixed(2);
                const netQr = +(newQr - oldQr).toFixed(2);
                if (netEf === 0 && netQr === 0) return null;
                return (
                  <div className="p-2 rounded-md bg-sky-50 border border-sky-200 text-[11px] font-mono text-sky-900 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-sans font-semibold">Ajuste automático en caja:</span>
                    <span className="font-bold tabular-nums">
                      {netEf !== 0 && `EF ${netEf > 0 ? "+" : ""}Bs. ${netEf.toFixed(2)}`}
                      {netEf !== 0 && netQr !== 0 && " · "}
                      {netQr !== 0 && `QR ${netQr > 0 ? "+" : ""}Bs. ${netQr.toFixed(2)}`}
                    </span>
                  </div>
                );
              })()}

              {editError && (
                <div className="p-2 rounded-md bg-rose-50 border border-rose-300 text-rose-800 text-[11px] font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={() => setMovEditando(null)}
                  className="flex-1 h-9 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="flex-1 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {editSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>{editSaving ? "Guardando..." : "Guardar"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
