"use client";

import React, { useState, useEffect, useCallback } from "react";
import { HeaderBolsillos } from "./HeaderBolsillos";
import { CatalogoFlash } from "./CatalogoFlash";
import { TicketCobroPanel } from "./TicketCobroPanel";
import { ModalSalidaDinero } from "./ModalSalidaDinero";
import { ModalRendicionFoto } from "./ModalRendicionFoto";
import { CintaTestigoModal } from "./CintaTestigoModal";
import { CierreCajaModal } from "./CierreCajaModal";
import { ModalAnularAdmin } from "./ModalAnularAdmin";
import {
  Categoria,
  EventoCinta,
  MovimientoCaja,
  Producto,
  TicketLine,
  ToppingFijo,
  TurnoCaja,
  UltimoTicketResumen,
  Usuario,
  VentaRegistro,
  expandLinesToItems,
} from "./types";

import { abrirTurno, cerrarTurnoCaja } from "@/actions/turno-actions";
import { registrarVentaFlash, anularVenta } from "@/actions/venta-actions";
import {
  registrarSalidaDinero,
  adjuntarComprobanteFoto,
  getCintaTestigoTurno,
  RegistrarSalidaInput,
} from "@/actions/movimiento-actions";
import { AlertTriangle, Lock } from "lucide-react";

interface PosLayoutProps {
  initialData: {
    turno: TurnoCaja;
    categorias: Categoria[];
    productos: Producto[];
    toppingsFijos: ToppingFijo[];
    usuarios: Usuario[];
    pendientesRendir: MovimientoCaja[];
    ultimasVentas: VentaRegistro[];
  };
}

export function PosLayout({ initialData }: PosLayoutProps) {
  const [turno, setTurno] = useState<TurnoCaja>(initialData.turno);
  const [pendientes, setPendientes] = useState<MovimientoCaja[]>(initialData.pendientesRendir || []);

  // Líneas agrupadas del pedido actual
  const [ticketLines, setTicketLines] = useState<TicketLine[]>([]);
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [isProcessingSale, setIsProcessingSale] = useState(false);

  // Toast de error no intrusivo (nunca fallar en silencio)
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Último ticket y banner post-venta (vuelto persistente)
  const ultimaVentaInicial = initialData.ultimasVentas?.[0];
  const [ultimoTicket, setUltimoTicket] = useState<UltimoTicketResumen | null>(
    ultimaVentaInicial
      ? {
          nroTicket: ultimaVentaInicial.nroTicket,
          ventaId: ultimaVentaInicial.id,
          total: ultimaVentaInicial.totalFinal,
          metodoPago: ultimaVentaInicial.metodoPago,
          montoEfectivo: ultimaVentaInicial.montoEfectivo,
          montoQr: ultimaVentaInicial.montoQr,
          vueltoEntregado: ultimaVentaInicial.vueltoEntregado,
        }
      : null
  );
  const [showPostSaleBanner, setShowPostSaleBanner] = useState(false);

  // Modales
  const [isSalidaOpen, setIsSalidaOpen] = useState(false);
  const [isPendientesOpen, setIsPendientesOpen] = useState(false);
  const [isCintaTestigoOpen, setIsCintaTestigoOpen] = useState(false);
  const [isCierreCiegoOpen, setIsCierreCiegoOpen] = useState(false);
  const [ticketAAnular, setTicketAAnular] = useState<{
    nroTicket: number;
    ventaId: string;
    total: number;
  } | null>(null);

  const [eventosCinta, setEventosCinta] = useState<EventoCinta[]>([]);

  const modalAbierto =
    isSalidaOpen ||
    isPendientesOpen ||
    isCintaTestigoOpen ||
    isCierreCiegoOpen ||
    ticketAAnular !== null;

  const turnoCerrado = turno?.estado === "CERRADO";

  const showError = useCallback((msg: string) => {
    setErrorBanner(msg);
    setTimeout(() => {
      setErrorBanner((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const handleOpenCintaTestigo = useCallback(async () => {
    setIsCintaTestigoOpen(true);
    if (turno) {
      const res = await getCintaTestigoTurno(turno.id);
      if (res.success && res.eventos) {
        setEventosCinta(res.eventos);
      }
    }
  }, [turno]);

  // Atajos globales: F4 (Historial) y Esc (cerrar modal o deseleccionar)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F4") {
        e.preventDefault();
        handleOpenCintaTestigo();
      } else if (e.key === "Escape") {
        if (ticketAAnular) setTicketAAnular(null);
        else if (isSalidaOpen) setIsSalidaOpen(false);
        else if (isPendientesOpen) setIsPendientesOpen(false);
        else if (isCintaTestigoOpen) setIsCintaTestigoOpen(false);
        else if (isCierreCiegoOpen) setIsCierreCiegoOpen(false);
        else setSelectedLineId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    ticketAAnular,
    isSalidaOpen,
    isPendientesOpen,
    isCintaTestigoOpen,
    isCierreCiegoOpen,
    handleOpenCintaTestigo,
  ]);

  // 1. Agregar producto agrupando ítems simples sin extras para evitar ruido visual
  const handleSelectProducto = (prod: Producto) => {
    if (turnoCerrado) return;
    setShowPostSaleBanner(false);

    setTicketLines((prev) => {
      const plainIdx = prev.findIndex(
        (l) =>
          l.productoId === prod.id &&
          l.extrasFijos.length === 0 &&
          l.extrasLibres.length === 0
      );

      if (plainIdx >= 0) {
        const next = [...prev];
        const updated = { ...next[plainIdx], cantidad: next[plainIdx].cantidad + 1 };
        next[plainIdx] = updated;
        setSelectedLineId(updated.lineId);
        return next;
      }

      const newLine: TicketLine = {
        lineId: crypto.randomUUID(),
        productoId: prod.id,
        nombre: prod.nombre,
        precioBase: prod.precioBase,
        cantidad: 1,
        extrasFijos: [],
        extrasLibres: [],
      };
      setSelectedLineId(newLine.lineId);
      return [...prev, newLine];
    });
  };

  // 2. Actualizar cantidad de línea
  const handleUpdateQty = (lineId: string, delta: number) => {
    setTicketLines((prev) => {
      const next = prev
        .map((l) => (l.lineId === lineId ? { ...l, cantidad: l.cantidad + delta } : l))
        .filter((l) => l.cantidad > 0);
      if (!next.some((l) => l.lineId === selectedLineId)) {
        setSelectedLineId(next.length > 0 ? next[next.length - 1].lineId : null);
      }
      return next;
    });
  };

  // 3. Separar 1 unidad para personalizar extras individualmente
  const handleSplitOneUnit = () => {
    if (!selectedLineId) return;
    setTicketLines((prev) => {
      const idx = prev.findIndex((l) => l.lineId === selectedLineId);
      if (idx < 0 || prev[idx].cantidad <= 1) return prev;

      const original = prev[idx];
      const reduced: TicketLine = { ...original, cantidad: original.cantidad - 1 };
      const single: TicketLine = {
        lineId: crypto.randomUUID(),
        productoId: original.productoId,
        nombre: original.nombre,
        precioBase: original.precioBase,
        cantidad: 1,
        extrasFijos: original.extrasFijos.map((e) => ({ ...e })),
        extrasLibres: original.extrasLibres.map((e) => ({ ...e })),
      };

      const next = [...prev];
      next.splice(idx, 1, reduced, single);
      setSelectedLineId(single.lineId);
      return next;
    });
  };

  // 4. Agregar / Quitar extras
  const handleAddToppingFijo = (top: ToppingFijo) => {
    const targetId = selectedLineId || ticketLines[ticketLines.length - 1]?.lineId;
    if (!targetId) return;

    setTicketLines((prev) =>
      prev.map((l) =>
        l.lineId === targetId
          ? { ...l, extrasFijos: [...l.extrasFijos, { id: top.id, nombre: top.nombre, precio: top.precio }] }
          : l
      )
    );
  };

  const handleAddExtraLibre = (monto: number, nota?: string) => {
    const targetId = selectedLineId || ticketLines[ticketLines.length - 1]?.lineId;
    if (!targetId || monto <= 0) return;

    setTicketLines((prev) =>
      prev.map((l) =>
        l.lineId === targetId
          ? { ...l, extrasLibres: [...l.extrasLibres, { monto, nota }] }
          : l
      )
    );
  };

  const handleRemoveExtraFijo = (lineId: string, extraIndex: number) => {
    setTicketLines((prev) =>
      prev.map((l) =>
        l.lineId === lineId
          ? { ...l, extrasFijos: l.extrasFijos.filter((_, idx) => idx !== extraIndex) }
          : l
      )
    );
  };

  const handleRemoveExtraLibre = (lineId: string, extraIndex: number) => {
    setTicketLines((prev) =>
      prev.map((l) =>
        l.lineId === lineId
          ? { ...l, extrasLibres: l.extrasLibres.filter((_, idx) => idx !== extraIndex) }
          : l
      )
    );
  };

  const handleRemoveLine = (lineId: string) => {
    setTicketLines((prev) => {
      const next = prev.filter((l) => l.lineId !== lineId);
      if (selectedLineId === lineId) {
        setSelectedLineId(next.length > 0 ? next[next.length - 1].lineId : null);
      }
      return next;
    });
  };

  const handleLimpiarTicket = () => {
    setTicketLines([]);
    setSelectedLineId(null);
  };

  // 5. Cobro Flash
  const handleProcesarVenta = async (datosPago: {
    metodoPago: "EFECTIVO" | "QR" | "MIXTO";
    montoEfectivo: number;
    montoQr: number;
    efectivoRecibido: number;
    vueltoEntregado: number;
  }): Promise<boolean> => {
    if (ticketLines.length === 0 || !turno || turnoCerrado) return false;
    setIsProcessingSale(true);

    const items = expandLinesToItems(ticketLines);
    const res = await registrarVentaFlash({
      turnoId: turno.id,
      cajeraId: turno.cajeraId,
      metodoPago: datosPago.metodoPago,
      montoEfectivo: datosPago.montoEfectivo,
      montoQr: datosPago.montoQr,
      efectivoRecibido: datosPago.efectivoRecibido,
      vueltoEntregado: datosPago.vueltoEntregado,
      items,
    });

    setIsProcessingSale(false);

    if (res.success && res.nroTicket && res.ventaId) {
      setTurno((prev) => ({
        ...prev,
        saldoEfectivoEsperado: +(prev.saldoEfectivoEsperado + datosPago.montoEfectivo).toFixed(2),
        saldoQrAcumulado: +(prev.saldoQrAcumulado + datosPago.montoQr).toFixed(2),
      }));

      setUltimoTicket({
        nroTicket: res.nroTicket,
        ventaId: res.ventaId,
        total: res.totalFinal || 0,
        metodoPago: datosPago.metodoPago,
        montoEfectivo: datosPago.montoEfectivo,
        montoQr: datosPago.montoQr,
        vueltoEntregado: datosPago.vueltoEntregado,
      });
      setShowPostSaleBanner(true);
      setTicketLines([]);
      setSelectedLineId(null);
      return true;
    }

    showError(res.error || "No se pudo registrar la venta. Intenta nuevamente.");
    return false;
  };

  // 6. Salidas / Movimientos
  const handleConfirmarSalida = async (data: RegistrarSalidaInput): Promise<boolean> => {
    const res = await registrarSalidaDinero(data);
    if (res.success && res.movimientoId) {
      setTurno((prev) => {
        let ef = prev.saldoEfectivoEsperado;
        let qr = prev.saldoQrAcumulado;
        if (data.tipo === "INGRESO_CAMBIO") {
          if (data.bolsillo === "EFECTIVO_CAJON") ef += data.monto;
          else qr += data.monto;
        } else {
          if (data.bolsillo === "EFECTIVO_CAJON") ef -= data.monto;
          else qr -= data.monto;
        }
        return { ...prev, saldoEfectivoEsperado: +ef.toFixed(2), saldoQrAcumulado: +qr.toFixed(2) };
      });

      if (data.tipo === "GASTO_INSUMOS") {
        const nuevoPendiente: MovimientoCaja = {
          id: res.movimientoId,
          tipo: data.tipo,
          bolsillo: data.bolsillo,
          monto: data.monto,
          motivo: data.motivo,
          notaOpcional: data.notaOpcional,
          estadoRendicion: "PENDIENTE_COMPROBANTE",
          fechaHora: new Date().toISOString(),
        };
        setPendientes((prev) => [...prev, nuevoPendiente]);
      }
      return true;
    }
    return false;
  };

  // 7. Foto de Rendición
  const handleGuardarFoto = async (movimientoId: string, base64: string): Promise<boolean> => {
    const res = await adjuntarComprobanteFoto(movimientoId, base64);
    if (res.success) {
      setPendientes((prev) => prev.filter((p) => p.id !== movimientoId));
      return true;
    }
    showError(res.error || "No se pudo guardar la foto.");
    return false;
  };

  // 8. Cierre de Turno y Apertura
  const handleEjecutarCierre = async (montoContado: number) => {
    if (!turno) return null;
    const res = await cerrarTurnoCaja(turno.id, montoContado);
    if (res.success && res.reporteZ) {
      setTurno((prev) => ({ ...prev, estado: "CERRADO" }));
      setTicketLines([]);
      setSelectedLineId(null);
      return res.reporteZ;
    }
    showError(res.error || "No se pudo cerrar el turno.");
    return null;
  };

  const handleIniciarNuevoTurno = async (fondoInicial: number) => {
    if (!turno) return;
    const res = await abrirTurno(turno.cajeraId, fondoInicial);
    if (res.success && res.nuevoTurnoId) {
      setTurno({
        id: res.nuevoTurnoId,
        fechaApertura: new Date().toISOString(),
        fechaCierre: null,
        cajeraId: turno.cajeraId,
        fondoInicialEfectivo: fondoInicial,
        saldoEfectivoEsperado: fondoInicial,
        saldoQrAcumulado: 0,
        efectivoContadoCiego: null,
        diferenciaEfectivo: null,
        estado: "ABIERTO",
      });
      setPendientes([]);
      setTicketLines([]);
      setSelectedLineId(null);
      setUltimoTicket(null);
      setShowPostSaleBanner(false);
    } else {
      showError(res.error || "No se pudo abrir el nuevo turno.");
    }
  };

  // 9. Anular Venta (corrige ambos bolsillos de forma exacta)
  const handleConfirmarAnulacion = async (ventaId: string, pinAdmin: string): Promise<boolean> => {
    const res = await anularVenta(ventaId, pinAdmin);
    if (res.success) {
      const descEf = res.montoEfectivo ?? 0;
      const descQr = res.montoQr ?? 0;
      setTurno((prev) => ({
        ...prev,
        saldoEfectivoEsperado: Math.max(0, +(prev.saldoEfectivoEsperado - descEf).toFixed(2)),
        saldoQrAcumulado: Math.max(0, +(prev.saldoQrAcumulado - descQr).toFixed(2)),
      }));

      if (ultimoTicket?.ventaId === ventaId) {
        setUltimoTicket(null);
        setShowPostSaleBanner(false);
      }
      if (isCintaTestigoOpen && turno) {
        const cintaRes = await getCintaTestigoTurno(turno.id);
        if (cintaRes.success && cintaRes.eventos) {
          setEventosCinta(cintaRes.eventos);
        }
      }
      return true;
    }
    return false;
  };

  const selectedLine = ticketLines.find((l) => l.lineId === selectedLineId) || null;
  const cajeraNombre =
    initialData.usuarios.find((u) => u.id === turno?.cajeraId)?.nombre || "Caja";

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0E1117] overflow-hidden text-[#E6EAF2] font-sans">
      <HeaderBolsillos
        saldoEfectivo={turno?.saldoEfectivoEsperado || 0}
        saldoQr={turno?.saldoQrAcumulado || 0}
        pendientesCount={pendientes.length}
        cajeraNombre={cajeraNombre}
        turnoCerrado={turnoCerrado}
        onOpenSalida={() => setIsSalidaOpen(true)}
        onOpenCintaTestigo={handleOpenCintaTestigo}
        onOpenPendientes={() => setIsPendientesOpen(true)}
        onOpenCierreCiego={() => setIsCierreCiegoOpen(true)}
      />

      {/* Aviso de Turno Cerrado (impide ventas huérfanas) */}
      {turnoCerrado && (
        <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/35 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 text-amber-300 font-medium">
            <Lock className="w-4 h-4 shrink-0" />
            <span>El turno actual está cerrado. Abre un nuevo turno para continuar vendiendo.</span>
          </div>
          <button
            type="button"
            onClick={() => setIsCierreCiegoOpen(true)}
            className="h-7 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0E1117] font-bold text-xs cursor-pointer shrink-0"
          >
            Abrir Nuevo Turno
          </button>
        </div>
      )}

      {/* Banner de Error Visible */}
      {errorBanner && (
        <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/35 flex items-center justify-between text-xs text-rose-300 shrink-0">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-200 hover:underline cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        <CatalogoFlash
          categorias={initialData.categorias}
          productos={initialData.productos}
          toppingsFijos={initialData.toppingsFijos}
          ticketLines={ticketLines}
          selectedLine={selectedLine}
          disabled={turnoCerrado}
          onSelectProducto={handleSelectProducto}
          onAddToppingFijo={handleAddToppingFijo}
          onAddExtraLibre={handleAddExtraLibre}
          onSplitOneUnit={handleSplitOneUnit}
          onClearSelection={() => setSelectedLineId(null)}
        />

        <TicketCobroPanel
          lines={ticketLines}
          selectedLineId={selectedLineId}
          disabled={turnoCerrado}
          onSelectLine={(id) => setSelectedLineId(id)}
          onUpdateQty={handleUpdateQty}
          onRemoveLine={handleRemoveLine}
          onRemoveExtraFijo={handleRemoveExtraFijo}
          onRemoveExtraLibre={handleRemoveExtraLibre}
          onLimpiarTicket={handleLimpiarTicket}
          onProcesarVenta={handleProcesarVenta}
          isProcessing={isProcessingSale}
          ultimoTicketGenerado={ultimoTicket}
          showPostSaleBanner={showPostSaleBanner}
          onDismissPostSaleBanner={() => setShowPostSaleBanner(false)}
          onOpenAnularUltimo={() =>
            ultimoTicket &&
            setTicketAAnular({
              nroTicket: ultimoTicket.nroTicket,
              ventaId: ultimoTicket.ventaId,
              total: ultimoTicket.total,
            })
          }
          modalAbierto={modalAbierto}
        />
      </main>

      {isSalidaOpen && (
        <ModalSalidaDinero
          isOpen={isSalidaOpen}
          onClose={() => setIsSalidaOpen(false)}
          turnoId={turno?.id || ""}
          cajeraId={turno?.cajeraId || ""}
          usuarios={initialData.usuarios}
          onConfirmarSalida={handleConfirmarSalida}
        />
      )}

      {isPendientesOpen && (
        <ModalRendicionFoto
          isOpen={isPendientesOpen}
          onClose={() => setIsPendientesOpen(false)}
          pendientes={pendientes}
          onGuardarFoto={handleGuardarFoto}
        />
      )}

      {isCintaTestigoOpen && (
        <CintaTestigoModal
          isOpen={isCintaTestigoOpen}
          onClose={() => setIsCintaTestigoOpen(false)}
          eventos={eventosCinta}
          onSolicitarAnulacion={(ticket) => setTicketAAnular(ticket)}
        />
      )}

      {isCierreCiegoOpen && (
        <CierreCajaModal
          isOpen={isCierreCiegoOpen}
          onClose={() => setIsCierreCiegoOpen(false)}
          turnoCerrado={turnoCerrado}
          onEjecutarCierre={handleEjecutarCierre}
          onIniciarNuevoTurno={handleIniciarNuevoTurno}
        />
      )}

      {ticketAAnular !== null && (
        <ModalAnularAdmin
          isOpen={ticketAAnular !== null}
          onClose={() => setTicketAAnular(null)}
          ticket={ticketAAnular}
          onConfirmarAnulacion={handleConfirmarAnulacion}
        />
      )}
    </div>
  );
}
