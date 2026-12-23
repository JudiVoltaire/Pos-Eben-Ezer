"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { HeaderBolsillos } from "./HeaderBolsillos";
import { CatalogoFlash } from "./CatalogoFlash";
import { TicketCobroPanel } from "./TicketCobroPanel";
import { ModalSalidaDinero } from "./ModalSalidaDinero";
import { ModalRendicionFoto } from "./ModalRendicionFoto";
import { CintaTestigoModal } from "./CintaTestigoModal";
import { CierreCajaModal } from "./CierreCajaModal";
import { ModalAnularAdmin } from "./ModalAnularAdmin";
import { ModalQrCobro } from "./ModalQrCobro";
import { ModalGestionCarta } from "./ModalGestionCarta";
import { ModalReinicioSistema } from "./ModalReinicioSistema";
import { ModalFiados } from "./ModalFiados";
import { registrarFiado } from "@/actions/fiado-actions";
import {
  Categoria,
  EventoCinta,
  ModalidadTicket,
  MovimientoCaja,
  ParkedTicket,
  Producto,
  TicketLine,
  ToppingFijo,
  TurnoCaja,
  UltimoTicketResumen,
  Usuario,
  VentaRegistro,
  expandLinesToItems,
  getLineTotal,
} from "./types";
import { DELIVERY_DEFAULT_FEE, isEspecialCategoria } from "@/utils/pos-constants";
import { playPosSound } from "@/utils/pos-sound";

import { abrirTurno, cerrarTurnoCaja, reiniciarSistemaPrueba } from "@/actions/turno-actions";
import { registrarVentaFlash, anularVenta } from "@/actions/venta-actions";
import {
  registrarSalidaDinero,
  editarMovimientoCaja,
  adjuntarComprobanteFoto,
  getCintaTestigoTurno,
  RegistrarSalidaInput,
  EditarMovimientoInput,
} from "@/actions/movimiento-actions";
import { AlertTriangle, Lock } from "lucide-react";

const PARKED_STORAGE_KEY = "pos_eben_ezer_parked_v1";
const SOUND_STORAGE_KEY = "pos_eben_ezer_sound_v1";

interface PosLayoutProps {
  initialData: {
    turno: TurnoCaja;
    categorias: Categoria[];
    productos: Producto[];
    toppingsFijos: ToppingFijo[];
    usuarios: Usuario[];
    pendientesRendir: MovimientoCaja[];
    ultimasVentas: VentaRegistro[];
    fiadosPendientesCount?: number;
  };
}

export function PosLayout({ initialData }: PosLayoutProps) {
  const router = useRouter();
  const [turno, setTurno] = useState<TurnoCaja>(initialData.turno);
  const [pendientes, setPendientes] = useState<MovimientoCaja[]>(initialData.pendientesRendir || []);

  // Estado del pedido activo (Bistró + Caja Rápida)
  const [ticketLines, setTicketLines] = useState<TicketLine[]>([]);
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [modalidad, setModalidad] = useState<ModalidadTicket>("LOCAL");
  const [costoDelivery, setCostoDelivery] = useState<number>(0);
  const [clienteNombre, setClienteNombre] = useState<string>("");
  const [isProcessingSale, setIsProcessingSale] = useState(false);

  // Pedidos en espera y sonido tipo supermercado
  const [parkedTickets, setParkedTickets] = useState<ParkedTicket[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const savedSound = localStorage.getItem(SOUND_STORAGE_KEY);
        if (savedSound === "false") setSoundEnabled(false);

        const savedParked = localStorage.getItem(PARKED_STORAGE_KEY);
        if (savedParked) {
          const parsed = JSON.parse(savedParked) as ParkedTicket[];
          if (Array.isArray(parsed)) setParkedTickets(parsed);
        }
      } catch {
        // Ignorar errores de almacenamiento
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const persistParked = useCallback((next: ParkedTicket[]) => {
    setParkedTickets(next);
    try {
      localStorage.setItem(PARKED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, []);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      } catch {}
      if (next) playPosSound("scan", true);
      return next;
    });
  };

  const [errorBanner, setErrorBanner] = useState<string | null>(null);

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

  const [isSalidaOpen, setIsSalidaOpen] = useState(false);
  const [isPendientesOpen, setIsPendientesOpen] = useState(false);
  const [isCintaTestigoOpen, setIsCintaTestigoOpen] = useState(false);
  const [isCierreCiegoOpen, setIsCierreCiegoOpen] = useState(false);
  const [qrModalState, setQrModalState] = useState<{
    monto: number;
    canConfirm: boolean;
    onConfirm?: () => Promise<void>;
  } | null>(null);
  const [cartaModalState, setCartaModalState] = useState<{
    tab: string;
    search: string;
  } | null>(null);
  const [isReinicioOpen, setIsReinicioOpen] = useState(false);
  const [isFiadosOpen, setIsFiadosOpen] = useState(false);
  const [fiadosCount, setFiadosCount] = useState<number>(initialData.fiadosPendientesCount || 0);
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
    isReinicioOpen ||
    isFiadosOpen ||
    qrModalState !== null ||
    cartaModalState !== null ||
    ticketAAnular !== null;

  const turnoCerrado = turno?.estado === "CERRADO";

  const showError = useCallback(
    (msg: string) => {
      playPosSound("error", soundEnabled);
      setErrorBanner(msg);
      setTimeout(() => {
        setErrorBanner((prev) => (prev === msg ? null : prev));
      }, 4500);
    },
    [soundEnabled]
  );

  const handleOpenCintaTestigo = useCallback(async () => {
    setIsCintaTestigoOpen(true);
    if (turno) {
      const res = await getCintaTestigoTurno(turno.id);
      if (res.success && res.eventos) {
        setEventosCinta(res.eventos);
      }
    }
  }, [turno]);

  const handleChangeModalidad = useCallback((next: ModalidadTicket) => {
    setModalidad(next);
    if (next === "DELIVERY") {
      setCostoDelivery((prev) => (prev > 0 ? prev : DELIVERY_DEFAULT_FEE));
    } else {
      setCostoDelivery(0);
    }
  }, []);

  // Suspender pedido actual en espera (estilo Supermercado F6)
  const handleParkCurrentTicket = useCallback(() => {
    if (ticketLines.length === 0) return;
    const label =
      clienteNombre.trim() ||
      `${ticketLines[0].nombre}${ticketLines.length > 1 ? ` +${ticketLines.length - 1}` : ""}`;
    const parked: ParkedTicket = {
      id: crypto.randomUUID(),
      label,
      createdAt: new Date().toISOString(),
      modalidad,
      costoDelivery: modalidad === "DELIVERY" ? costoDelivery : 0,
      clienteNombre,
      lines: ticketLines,
    };
    persistParked([parked, ...parkedTickets]);
    setTicketLines([]);
    setSelectedLineId(null);
    setModalidad("LOCAL");
    setCostoDelivery(0);
    setClienteNombre("");
    setMultiplier(1);
    playPosSound("park", soundEnabled);
  }, [ticketLines, clienteNombre, modalidad, costoDelivery, parkedTickets, persistParked, soundEnabled]);

  const handleResumeParked = (parkedId: string) => {
    const target = parkedTickets.find((p) => p.id === parkedId);
    if (!target) return;

    let remaining = parkedTickets.filter((p) => p.id !== parkedId);
    if (ticketLines.length > 0) {
      const currentLabel =
        clienteNombre.trim() ||
        `${ticketLines[0].nombre}${ticketLines.length > 1 ? ` +${ticketLines.length - 1}` : ""}`;
      const parkedCurrent: ParkedTicket = {
        id: crypto.randomUUID(),
        label: currentLabel,
        createdAt: new Date().toISOString(),
        modalidad,
        costoDelivery: modalidad === "DELIVERY" ? costoDelivery : 0,
        clienteNombre,
        lines: ticketLines,
      };
      remaining = [parkedCurrent, ...remaining];
    }

    persistParked(remaining);
    setTicketLines(target.lines);
    setModalidad(target.modalidad);
    setCostoDelivery(
      target.modalidad === "DELIVERY" ? target.costoDelivery ?? DELIVERY_DEFAULT_FEE : 0
    );
    setClienteNombre(target.clienteNombre);
    setSelectedLineId(target.lines[target.lines.length - 1]?.lineId || null);
    setShowPostSaleBanner(false);
    playPosSound("scan", soundEnabled);
  };

  const handleDeleteParked = (parkedId: string) => {
    persistParked(parkedTickets.filter((p) => p.id !== parkedId));
  };

  // Atajos globales: F4 (Historial), F6 (Espera), Esc (cerrar modal o deseleccionar)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F4") {
        e.preventDefault();
        handleOpenCintaTestigo();
      } else if (e.key === "F6" && !modalAbierto && ticketLines.length > 0) {
        e.preventDefault();
        handleParkCurrentTicket();
      } else if (e.key === "Escape") {
        if (ticketAAnular) setTicketAAnular(null);
        else if (isReinicioOpen) setIsReinicioOpen(false);
        else if (isFiadosOpen) setIsFiadosOpen(false);
        else if (qrModalState) setQrModalState(null);
        else if (cartaModalState) setCartaModalState(null);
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
    isReinicioOpen,
    isFiadosOpen,
    qrModalState,
    cartaModalState,
    isSalidaOpen,
    isPendientesOpen,
    isCintaTestigoOpen,
    isCierreCiegoOpen,
    modalAbierto,
    ticketLines.length,
    handleOpenCintaTestigo,
    handleParkCurrentTicket,
  ]);

  // 1. Agregar producto con multiplicador estilo supermercado
  const handleSelectProducto = (prod: Producto, quantityOverride?: number) => {
    if (turnoCerrado) return;
    const qtyToAdd = Math.max(1, quantityOverride ?? multiplier);
    setShowPostSaleBanner(false);
    playPosSound("scan", soundEnabled);

    setTicketLines((prev) => {
      const plainIdx = prev.findIndex(
        (l) =>
          l.productoId === prod.id &&
          l.precioBase === prod.precioBase &&
          !l.nota &&
          l.extrasFijos.length === 0 &&
          l.extrasLibres.length === 0
      );

      if (plainIdx >= 0) {
        const next = [...prev];
        const updated = { ...next[plainIdx], cantidad: next[plainIdx].cantidad + qtyToAdd };
        next[plainIdx] = updated;
        setSelectedLineId(updated.lineId);
        return next;
      }

      const newLine: TicketLine = {
        lineId: crypto.randomUUID(),
        productoId: prod.id,
        nombre: prod.nombre,
        precioBase: prod.precioBase,
        cantidad: qtyToAdd,
        extrasFijos: [],
        extrasLibres: [],
      };
      setSelectedLineId(newLine.lineId);
      return [...prev, newLine];
    });

    if (multiplier !== 1) {
      setMultiplier(1);
    }
  };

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
        nota: original.nota,
        extrasFijos: original.extrasFijos.map((e) => ({ ...e })),
        extrasLibres: original.extrasLibres.map((e) => ({ ...e })),
      };

      const next = [...prev];
      next.splice(idx, 1, reduced, single);
      setSelectedLineId(single.lineId);
      return next;
    });
  };

  const handleSetLineNota = (nota: string | undefined) => {
    const targetId = selectedLineId || ticketLines[ticketLines.length - 1]?.lineId;
    if (!targetId) return;
    setTicketLines((prev) =>
      prev.map((l) => (l.lineId === targetId ? { ...l, nota } : l))
    );
  };

  const handleClearLineNota = (lineId: string) => {
    setTicketLines((prev) =>
      prev.map((l) => (l.lineId === lineId ? { ...l, nota: undefined } : l))
    );
  };

  const handleAddToppingFijo = (top: ToppingFijo) => {
    const targetId = selectedLineId || ticketLines[ticketLines.length - 1]?.lineId;
    if (!targetId) return;
    playPosSound("scan", soundEnabled);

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
    playPosSound("scan", soundEnabled);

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
    setModalidad("LOCAL");
    setCostoDelivery(0);
    setClienteNombre("");
    setMultiplier(1);
  };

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
      modalidad,
      costoDelivery: modalidad === "DELIVERY" ? costoDelivery : 0,
      clienteNombre: clienteNombre.trim() || undefined,
      items,
    });

    setIsProcessingSale(false);

    if (res.success && res.nroTicket && res.ventaId) {
      playPosSound("cash", soundEnabled);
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
      setModalidad("LOCAL");
      setCostoDelivery(0);
      setClienteNombre("");
      setMultiplier(1);
      return true;
    }

    showError(res.error || "No se pudo registrar la venta. Intenta nuevamente.");
    return false;
  };

  const handleConfirmarSalida = async (data: RegistrarSalidaInput): Promise<boolean> => {
    const res = await registrarSalidaDinero(data);
    if (res.success && res.movimientoId) {
      const esIngreso = data.tipo.startsWith("INGRESO_");
      setTurno((prev) => {
        let ef = prev.saldoEfectivoEsperado;
        let qr = prev.saldoQrAcumulado;
        if (esIngreso) {
          if (data.bolsillo === "EFECTIVO_CAJON") ef += data.monto;
          else qr += data.monto;
        } else {
          if (data.bolsillo === "EFECTIVO_CAJON") ef -= data.monto;
          else qr -= data.monto;
        }
        return { ...prev, saldoEfectivoEsperado: +ef.toFixed(2), saldoQrAcumulado: +qr.toFixed(2) };
      });

      if (data.tipo === "GASTO_INSUMOS" || data.tipo === "GASTO_SERVICIOS") {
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

  const handleEditarMovimiento = async (
    input: EditarMovimientoInput
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await editarMovimientoCaja(input);
    if (res.success && res.movimiento) {
      const netEf = res.netEf ?? 0;
      const netQr = res.netQr ?? 0;
      setTurno((prev) => ({
        ...prev,
        saldoEfectivoEsperado: +(prev.saldoEfectivoEsperado + netEf).toFixed(2),
        saldoQrAcumulado: +(prev.saldoQrAcumulado + netQr).toFixed(2),
      }));

      setPendientes((prev) => {
        const exists = prev.some((p) => p.id === res.movimiento!.id);
        if (res.movimiento!.estadoRendicion === "PENDIENTE_COMPROBANTE") {
          const updatedItem: MovimientoCaja = {
            id: res.movimiento!.id,
            tipo: res.movimiento!.tipo,
            bolsillo: res.movimiento!.bolsillo,
            monto: res.movimiento!.monto,
            motivo: res.movimiento!.motivo,
            notaOpcional: res.movimiento!.notaOpcional,
            estadoRendicion: res.movimiento!.estadoRendicion,
            fechaHora: res.movimiento!.fechaHora,
          };
          return exists
            ? prev.map((p) => (p.id === updatedItem.id ? updatedItem : p))
            : [...prev, updatedItem];
        }
        return exists ? prev.filter((p) => p.id !== res.movimiento!.id) : prev;
      });

      if (turno) {
        const cintaRes = await getCintaTestigoTurno(turno.id);
        if (cintaRes.success && cintaRes.eventos) {
          setEventosCinta(cintaRes.eventos);
        }
      }
      playPosSound("scan", soundEnabled);
      return { success: true };
    }
    return { success: false, error: res.error || "No se pudo editar el movimiento." };
  };

  const handleGuardarFoto = async (movimientoId: string, base64: string): Promise<boolean> => {
    const res = await adjuntarComprobanteFoto(movimientoId, base64);
    if (res.success) {
      setPendientes((prev) => prev.filter((p) => p.id !== movimientoId));
      return true;
    }
    showError(res.error || "No se pudo guardar la foto.");
    return false;
  };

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

  const handleIniciarNuevoTurno = async (
    fondoInicialEfectivo: number,
    fondoInicialQr: number
  ) => {
    if (!turno) return;
    const res = await abrirTurno(turno.cajeraId, fondoInicialEfectivo, fondoInicialQr);
    if (res.success && res.nuevoTurnoId) {
      setTurno({
        id: res.nuevoTurnoId,
        fechaApertura: new Date().toISOString(),
        fechaCierre: null,
        cajeraId: turno.cajeraId,
        fondoInicialEfectivo,
        saldoEfectivoEsperado: fondoInicialEfectivo,
        saldoQrAcumulado: fondoInicialQr,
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

  const handleDejarFiado = async (): Promise<boolean> => {
    if (ticketLines.length === 0 || !turno || turnoCerrado) return false;
    const nombre = clienteNombre.trim();
    if (!nombre) {
      showError("Escribe primero el nombre del cliente en el campo 'Cliente / Vaso' para dejar el fiado.");
      return false;
    }
    const items = expandLinesToItems(ticketLines);
    const res = await registrarFiado({
      turnoId: turno.id,
      clienteNombre: nombre,
      items,
      modalidad,
      costoDelivery: modalidad === "DELIVERY" ? costoDelivery : 0,
    });
    if (res.success) {
      playPosSound("park", soundEnabled);
      setFiadosCount((c) => c + 1);
      setTicketLines([]);
      setSelectedLineId(null);
      setModalidad("LOCAL");
      setCostoDelivery(0);
      setClienteNombre("");
      setMultiplier(1);
      return true;
    }
    showError(res.error || "No se pudo registrar el fiado.");
    return false;
  };

  const handleConfirmarReinicio = async (
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await reiniciarSistemaPrueba(password);
    if (res.success && res.turno) {
      setTurno(res.turno);
      setPendientes([]);
      setTicketLines([]);
      setSelectedLineId(null);
      setModalidad("LOCAL");
      setCostoDelivery(0);
      setClienteNombre("");
      setMultiplier(1);
      setUltimoTicket(null);
      setShowPostSaleBanner(false);
      setEventosCinta([]);
      persistParked([]);
      router.refresh();
      return { success: true };
    }
    return { success: false, error: res.error || "No se pudo reiniciar." };
  };

  const selectedLine = ticketLines.find((l) => l.lineId === selectedLineId) || null;
  const deliveryActivo = modalidad === "DELIVERY" ? Math.max(0, costoDelivery) : 0;
  const ticketTotalActual =
    ticketLines.reduce((sum, l) => sum + getLineTotal(l), 0) + deliveryActivo;
  const sinPrecioCount = initialData.productos.filter(
    (p) => !isEspecialCategoria(p.categoriaId) && p.precioBase <= 0
  ).length;
  const cajeraNombre =
    initialData.usuarios.find((u) => u.id === turno?.cajeraId)?.nombre || "Caja";

  return (
    <div className="h-screen w-screen flex flex-col bg-[#EDF1F6] overflow-hidden text-[#0F172A] font-sans">
      <HeaderBolsillos
        saldoEfectivo={turno?.saldoEfectivoEsperado || 0}
        saldoQr={turno?.saldoQrAcumulado || 0}
        pendientesCount={pendientes.length}
        fiadosCount={fiadosCount}
        sinPrecioCount={sinPrecioCount}
        cajeraNombre={cajeraNombre}
        turnoCerrado={turnoCerrado}
        soundEnabled={soundEnabled}
        parkedTickets={parkedTickets}
        onToggleSound={handleToggleSound}
        onResumeParked={handleResumeParked}
        onDeleteParked={handleDeleteParked}
        onOpenSalida={() => setIsSalidaOpen(true)}
        onOpenGestionCarta={() =>
          setCartaModalState({
            tab: sinPrecioCount > 0 ? "SIN_PRECIO" : "TODOS",
            search: "",
          })
        }
        onOpenQrCobro={() =>
          setQrModalState({
            monto: ticketTotalActual,
            canConfirm: false,
          })
        }
        onOpenCintaTestigo={handleOpenCintaTestigo}
        onOpenFiados={() => setIsFiadosOpen(true)}
        onOpenPendientes={() => setIsPendientesOpen(true)}
        onOpenCierreCiego={() => setIsCierreCiegoOpen(true)}
        onOpenReinicio={() => setIsReinicioOpen(true)}
      />

      {turnoCerrado && (
        <div className="px-4 py-2 bg-amber-100 border-b border-amber-300 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 text-amber-900 font-semibold">
            <Lock className="w-4 h-4 shrink-0 text-amber-700" />
            <span>El turno actual está cerrado. Abre un nuevo turno para continuar vendiendo.</span>
          </div>
          <button
            type="button"
            onClick={() => setIsCierreCiegoOpen(true)}
            className="h-7 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
          >
            Abrir Nuevo Turno
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="px-4 py-2 bg-rose-100 border-b border-rose-300 flex items-center justify-between text-xs text-rose-900 shrink-0">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-700" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-700 font-semibold hover:underline cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      <main className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden min-h-0">
        <CatalogoFlash
          categorias={initialData.categorias}
          productos={initialData.productos}
          toppingsFijos={initialData.toppingsFijos}
          ticketLines={ticketLines}
          selectedLine={selectedLine}
          multiplier={multiplier}
          disabled={turnoCerrado}
          onChangeMultiplier={setMultiplier}
          onSelectProducto={handleSelectProducto}
          onSetLineNota={handleSetLineNota}
          onAddToppingFijo={handleAddToppingFijo}
          onAddExtraLibre={handleAddExtraLibre}
          onSplitOneUnit={handleSplitOneUnit}
          onClearSelection={() => setSelectedLineId(null)}
          onEditPrecioProducto={(prod) =>
            setCartaModalState({
              tab: prod.categoriaId,
              search: prod.codigoCorto,
            })
          }
          onOpenCartaExtras={() =>
            setCartaModalState({
              tab: "EXTRAS",
              search: "",
            })
          }
        />

        <TicketCobroPanel
          lines={ticketLines}
          selectedLineId={selectedLineId}
          modalidad={modalidad}
          costoDelivery={costoDelivery}
          clienteNombre={clienteNombre}
          disabled={turnoCerrado}
          onChangeModalidad={handleChangeModalidad}
          onChangeCostoDelivery={setCostoDelivery}
          onChangeClienteNombre={setClienteNombre}
          onSelectLine={(id) => setSelectedLineId(id)}
          onUpdateQty={handleUpdateQty}
          onRemoveLine={handleRemoveLine}
          onClearLineNota={handleClearLineNota}
          onRemoveExtraFijo={handleRemoveExtraFijo}
          onRemoveExtraLibre={handleRemoveExtraLibre}
          onParkTicket={handleParkCurrentTicket}
          onDejarFiado={handleDejarFiado}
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
          onOpenQrCobro={(opts) => setQrModalState(opts)}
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
          turnoCerrado={turnoCerrado}
          usuarios={initialData.usuarios}
          onSolicitarAnulacion={(ticket) => setTicketAAnular(ticket)}
          onEditarMovimiento={handleEditarMovimiento}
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

      {qrModalState !== null && (
        <ModalQrCobro
          isOpen={qrModalState !== null}
          onClose={() => setQrModalState(null)}
          montoACobrar={qrModalState.monto}
          clienteNombre={clienteNombre.trim() || undefined}
          canConfirm={qrModalState.canConfirm}
          isProcessing={isProcessingSale}
          onConfirmarCobro={
            qrModalState.onConfirm
              ? async () => {
                  const confirmFn = qrModalState.onConfirm;
                  setQrModalState(null);
                  if (confirmFn) await confirmFn();
                }
              : undefined
          }
        />
      )}

      {cartaModalState !== null && (
        <ModalGestionCarta
          isOpen={cartaModalState !== null}
          onClose={() => setCartaModalState(null)}
          initialFilterTab={cartaModalState.tab}
          initialSearch={cartaModalState.search}
          onCartaActualizada={() => router.refresh()}
        />
      )}

      {isReinicioOpen && (
        <ModalReinicioSistema
          isOpen={isReinicioOpen}
          onClose={() => setIsReinicioOpen(false)}
          onConfirmarReinicio={handleConfirmarReinicio}
        />
      )}

      {isFiadosOpen && (
        <ModalFiados
          isOpen={isFiadosOpen}
          onClose={() => setIsFiadosOpen(false)}
          turnoId={turno?.id || ""}
          cajeraId={turno?.cajeraId || ""}
          onPendientesCountChange={setFiadosCount}
          onFiadoCobrado={(res) => {
            playPosSound("cash", soundEnabled);
            setTurno((prev) => ({
              ...prev,
              saldoEfectivoEsperado: +(prev.saldoEfectivoEsperado + res.montoEfectivo).toFixed(2),
              saldoQrAcumulado: +(prev.saldoQrAcumulado + res.montoQr).toFixed(2),
            }));
          }}
        />
      )}
    </div>
  );
}
