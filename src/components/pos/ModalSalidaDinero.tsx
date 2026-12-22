"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Banknote,
  QrCode,
  Check,
  Delete,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Plus,
  Trash2,
} from "lucide-react";
import { RegistrarSalidaInput, TipoMovimientoCaja } from "@/actions/movimiento-actions";
import { Usuario } from "./types";

interface ModalSalidaDineroProps {
  isOpen: boolean;
  onClose: () => void;
  turnoId: string;
  cajeraId: string;
  usuarios: Usuario[];
  onConfirmarSalida: (data: RegistrarSalidaInput) => Promise<boolean>;
}

interface ItemMercado {
  id: string;
  desc: string;
  montoStr: string;
}

const INGRESO_OPCIONES: { tipo: TipoMovimientoCaja; label: string; mot: string }[] = [
  { tipo: "INGRESO_INSUMOS", label: "Aporte p/ Insumos", mot: "Aporte para Compra de Insumos" },
  { tipo: "INGRESO_CAMBIO", label: "Cambio / Sencillo", mot: "Ingreso de Monedas / Cambio" },
  { tipo: "INGRESO_OTRO", label: "Otro Ingreso", mot: "Otro Ingreso a Caja" },
];

const EGRESO_OPCIONES: { tipo: TipoMovimientoCaja; label: string; mot: string }[] = [
  { tipo: "GASTO_INSUMOS", label: "Mercado / Insumos", mot: "Compra de Mercado / Insumos" },
  { tipo: "PAGO_PERSONAL", label: "Personal / Prov.", mot: "Adelanto Personal / Proveedor" },
  { tipo: "GASTO_SERVICIOS", label: "Servicios / Oper.", mot: "Pago de Servicios / Operativo" },
  { tipo: "RETIRO_BOVEDA", label: "Retiro Dueña / Pers.", mot: "Retiro Dueña / Personal" },
];

const PERSONAL_CONCEPTOS = ["Adelanto", "Saldo", "A cuenta", "Almuerzo / Comida", "Pago / Otro"];
const PERSONAL_NOMBRES = ["Keny", "Juan de Dios", "Norma", "Leydi", "Sergio", "Tali"];
const SERVICIOS_PRESETS = [
  "Luz",
  "Agua",
  "WiFi",
  "Alquiler",
  "Gas",
  "Gasolina",
  "Limpieza",
  "Empaques",
  "Mantenimiento",
];
const RETIRO_PRESETS = [
  "Retiro Mirna",
  "Almuerzo Mirna",
  "Gasto Personal",
  "Retiro a Bóveda",
];

export function ModalSalidaDinero({
  isOpen,
  onClose,
  turnoId,
  cajeraId,
  usuarios,
  onConfirmarSalida,
}: ModalSalidaDineroProps) {
  const [modo, setModo] = useState<"INGRESO" | "EGRESO">("EGRESO");
  const [bolsillo, setBolsillo] = useState<"EFECTIVO_CAJON" | "QR_BANCO">("EFECTIVO_CAJON");
  const [tipo, setTipo] = useState<TipoMovimientoCaja>("GASTO_INSUMOS");
  const [montoStr, setMontoStr] = useState("");
  const [motivo, setMotivo] = useState("Compra de Mercado / Insumos");
  const [notaOpcional, setNotaOpcional] = useState("");

  // Detalle multi-ítem para Mercado (evita errores de suma y tachones)
  const [usarDetalle, setUsarDetalle] = useState(false);
  const [itemsMercado, setItemsMercado] = useState<ItemMercado[]>([
    { id: "m-1", desc: "", montoStr: "" },
    { id: "m-2", desc: "", montoStr: "" },
  ]);

  // Sub-selectores para Personal / Proveedores
  const [conceptoPersonal, setConceptoPersonal] = useState("Adelanto");
  const [nombrePersonal, setNombrePersonal] = useState("");

  const defaultReceptorEgreso =
    usuarios.find((u) => u.id === "u-logistica")?.id ||
    usuarios.find((u) => u.rol === "LOGISTICA")?.id ||
    usuarios[0]?.id ||
    "";
  const defaultReceptorIngreso =
    usuarios.find((u) => u.rol === "ADMIN")?.id || usuarios[0]?.id || "";

  const [receptorId, setReceptorId] = useState<string>(defaultReceptorEgreso);
  const [pinReceptor, setPinReceptor] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const totalItemsMercado = useMemo(() => {
    return itemsMercado.reduce((sum, it) => {
      const val = parseFloat(it.montoStr);
      return sum + (isNaN(val) || val <= 0 ? 0 : val);
    }, 0);
  }, [itemsMercado]);

  if (!isOpen) return null;

  const montoFinal =
    modo === "EGRESO" && tipo === "GASTO_INSUMOS" && usarDetalle
      ? +totalItemsMercado.toFixed(2)
      : parseFloat(montoStr) || 0;

  const cambiarModo = (nuevo: "INGRESO" | "EGRESO") => {
    setModo(nuevo);
    setErrorMessage("");
    setUsarDetalle(false);
    setNotaOpcional("");
    if (nuevo === "INGRESO") {
      setTipo("INGRESO_INSUMOS");
      setMotivo("Aporte para Compra de Insumos");
      setReceptorId(defaultReceptorIngreso);
    } else {
      setTipo("GASTO_INSUMOS");
      setMotivo("Compra de Mercado / Insumos");
      setReceptorId(defaultReceptorEgreso);
    }
  };

  const handleAddMercadoRow = () => {
    setItemsMercado((prev) => [
      ...prev,
      { id: crypto.randomUUID(), desc: "", montoStr: "" },
    ]);
  };

  const handleUpdateMercadoRow = (id: string, field: "desc" | "montoStr", val: string) => {
    setItemsMercado((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: val } : it)));
  };

  const handleRemoveMercadoRow = (id: string) => {
    setItemsMercado((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const handleKey = (n: string) => {
    if (pinReceptor.length < 4) {
      setPinReceptor((prev) => prev + n);
      setErrorMessage("");
    }
  };

  const handleBackspace = () => {
    setPinReceptor((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async () => {
    if (montoFinal <= 0) {
      setErrorMessage(
        usarDetalle && tipo === "GASTO_INSUMOS"
          ? "Agrega al menos un producto con su monto en Bs."
          : "Ingresa un monto mayor a 0 Bs."
      );
      return;
    }
    if (pinReceptor.length !== 4) {
      setErrorMessage("Falta el PIN de 4 dígitos para confirmar.");
      return;
    }

    let motivoFinal = motivo;
    let notaFinal = notaOpcional.trim();

    if (modo === "EGRESO" && tipo === "GASTO_INSUMOS" && usarDetalle) {
      const validos = itemsMercado
        .filter((i) => (parseFloat(i.montoStr) || 0) > 0)
        .map((i) => `${i.desc.trim() || "Insumo"} ${parseFloat(i.montoStr).toFixed(2)}`);
      if (validos.length > 0) {
        const resumen = validos.join(" + ");
        notaFinal = notaFinal ? `${resumen} (${notaFinal})` : resumen;
      }
    } else if (modo === "EGRESO" && tipo === "PAGO_PERSONAL") {
      const pers = nombrePersonal.trim() || "Personal";
      motivoFinal = `${conceptoPersonal} - ${pers}`;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const ok = await onConfirmarSalida({
      turnoId,
      registradoPorId: cajeraId,
      tipo,
      bolsillo,
      monto: montoFinal,
      motivo: motivoFinal,
      notaOpcional: notaFinal || undefined,
      receptorId,
      pinReceptor,
    });

    setIsSubmitting(false);

    if (ok) {
      setMontoStr("");
      setPinReceptor("");
      setNotaOpcional("");
      setNombrePersonal("");
      setItemsMercado([
        { id: "m-1", desc: "", montoStr: "" },
        { id: "m-2", desc: "", montoStr: "" },
      ]);
      setUsarDetalle(false);
      onClose();
    } else {
      setErrorMessage("El PIN no coincide con el usuario seleccionado.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Movimientos de caja"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-300 rounded-xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-pos-modal"
      >
        {/* Cabecera */}
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-amber-400" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Caja ± · Ingresos y Egresos del Turno
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selector grande: + Ingreso vs - Egreso */}
        <div className="p-3 bg-slate-100 border-b border-slate-200 grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => cambiarModo("INGRESO")}
            className={`h-10 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 border transition-all cursor-pointer ${
              modo === "INGRESO"
                ? "bg-emerald-600 border-emerald-700 text-white shadow-xs"
                : "bg-white border-slate-300 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" strokeWidth={2.5} />
            <span>+ Ingresar a Caja</span>
          </button>

          <button
            type="button"
            onClick={() => cambiarModo("EGRESO")}
            className={`h-10 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 border transition-all cursor-pointer ${
              modo === "EGRESO"
                ? "bg-rose-600 border-rose-700 text-white shadow-xs"
                : "bg-white border-slate-300 text-slate-600 hover:bg-rose-50 hover:text-rose-800"
            }`}
          >
            <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
            <span>− Sacar / Egreso</span>
          </button>
        </div>

        {/* Cuerpo en 2 columnas */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-[1.25fr_0.95fr] gap-4 overflow-y-auto bg-slate-50">
          {/* Columna izquierda: Bolsillo, Categoría y Detalle */}
          <div className="space-y-3">
            {/* Bolsillo */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                1. Bolsillo ({modo === "INGRESO" ? "donde entra" : "de donde sale"})
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBolsillo("EFECTIVO_CAJON")}
                  className={`h-9 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    bolsillo === "EFECTIVO_CAJON"
                      ? "bg-emerald-50 border-emerald-600 text-emerald-800"
                      : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5" />
                  <span>Efectivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBolsillo("QR_BANCO")}
                  className={`h-9 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    bolsillo === "QR_BANCO"
                      ? "bg-sky-50 border-sky-600 text-sky-800"
                      : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Banco / QR</span>
                </button>
              </div>
            </div>

            {/* Categoría / Motivo */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                2. Categoría
              </label>
              {modo === "INGRESO" ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {INGRESO_OPCIONES.map((op) => (
                    <button
                      key={op.tipo}
                      type="button"
                      onClick={() => {
                        setTipo(op.tipo);
                        setMotivo(op.mot);
                      }}
                      className={`h-9 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        tipo === op.tipo
                          ? "bg-emerald-700 border-emerald-800 text-white"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-emerald-50"
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {EGRESO_OPCIONES.map((op) => (
                    <button
                      key={op.tipo}
                      type="button"
                      onClick={() => {
                        setTipo(op.tipo);
                        setMotivo(op.mot);
                        if (op.tipo !== "GASTO_INSUMOS") setUsarDetalle(false);
                      }}
                      className={`h-9 px-2.5 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer truncate ${
                        tipo === op.tipo
                          ? "bg-[#162032] border-[#162032] text-white"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sub-opciones contextuales según tipo */}
            {modo === "EGRESO" && tipo === "PAGO_PERSONAL" && (
              <div className="p-2.5 rounded-lg bg-white border border-slate-300 space-y-2">
                <div className="flex flex-wrap gap-1">
                  {PERSONAL_CONCEPTOS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setConceptoPersonal(c)}
                      className={`h-6 px-2.5 rounded text-[11px] font-bold border cursor-pointer ${
                        conceptoPersonal === c
                          ? "bg-amber-500 border-amber-600 text-slate-950"
                          : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {PERSONAL_NOMBRES.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNombrePersonal(n)}
                      className={`h-6 px-2 rounded text-[11px] font-semibold border cursor-pointer ${
                        nombrePersonal === n
                          ? "bg-sky-700 border-sky-800 text-white"
                          : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={nombrePersonal}
                  onChange={(e) => setNombrePersonal(e.target.value)}
                  placeholder="Otro nombre (ej. Venito, proveedor...)"
                  className="w-full h-8 px-2.5 bg-slate-50 border border-slate-300 rounded text-xs text-slate-900 focus:outline-none focus:border-sky-600"
                />
              </div>
            )}

            {modo === "EGRESO" && tipo === "GASTO_SERVICIOS" && (
              <div className="flex flex-wrap gap-1">
                {SERVICIOS_PRESETS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setMotivo(s)}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold border cursor-pointer ${
                      motivo === s
                        ? "bg-sky-700 border-sky-800 text-white"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {modo === "EGRESO" && tipo === "RETIRO_BOVEDA" && (
              <div className="flex flex-wrap gap-1">
                {RETIRO_PRESETS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setMotivo(r)}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold border cursor-pointer ${
                      motivo === r
                        ? "bg-violet-700 border-violet-800 text-white"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}

            {/* Opción de lista auto-sumable para Mercado / Insumos */}
            {modo === "EGRESO" && tipo === "GASTO_INSUMOS" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    3. Detalle de compra
                  </span>
                  <button
                    type="button"
                    onClick={() => setUsarDetalle((d) => !d)}
                    className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                  >
                    {usarDetalle ? "Ingresar solo total" : "+ Desglosar ítems (suma automática)"}
                  </button>
                </div>

                {usarDetalle && (
                  <div className="p-2.5 rounded-lg bg-white border border-slate-300 space-y-1.5 max-h-40 overflow-y-auto">
                    {itemsMercado.map((it) => (
                      <div key={it.id} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={it.desc}
                          onChange={(e) => handleUpdateMercadoRow(it.id, "desc", e.target.value)}
                          placeholder="Ej. Huevo 2 mpl, Queso..."
                          className="flex-1 h-7 px-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:outline-none focus:border-sky-600"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={it.montoStr}
                          onChange={(e) => handleUpdateMercadoRow(it.id, "montoStr", e.target.value)}
                          placeholder="Bs."
                          className="w-20 h-7 px-2 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold text-right text-slate-900 focus:outline-none focus:border-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveMercadoRow(it.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={handleAddMercadoRow}
                        className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Añadir ítem</span>
                      </button>
                      <span className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                        Total: Bs. {totalItemsMercado.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Monto y Nota */}
            <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Monto (Bs.)
                </label>
                {modo === "EGRESO" && tipo === "GASTO_INSUMOS" && usarDetalle ? (
                  <div className="h-10 px-2.5 bg-slate-200 border border-slate-300 rounded-lg flex items-center justify-end font-mono font-bold text-sm text-slate-900 tabular-nums">
                    {totalItemsMercado.toFixed(2)}
                  </div>
                ) : (
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="0.00"
                    value={montoStr}
                    onChange={(e) => setMontoStr(e.target.value)}
                    className="w-full h-10 bg-white border border-slate-300 focus:border-sky-600 text-slate-900 text-base font-bold font-mono rounded-lg px-2.5 text-right focus:outline-none tabular-nums"
                  />
                )}
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Nota breve (opcional)
                </label>
                <input
                  type="text"
                  placeholder={
                    modo === "INGRESO"
                      ? "Ej. Mirna dejó para mercado..."
                      : "Ej. Detalle o referencia..."
                  }
                  value={notaOpcional}
                  onChange={(e) => setNotaOpcional(e.target.value)}
                  className="w-full h-10 bg-white border border-slate-300 focus:border-sky-600 rounded-lg px-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Columna derecha: Quién entrega/recibe + PIN */}
          <div className="flex flex-col justify-between space-y-3 bg-white p-3 rounded-xl border border-slate-300">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                {modo === "INGRESO" ? "¿Quién entrega el dinero?" : "¿Quién retira / recibe?"}
              </label>
              <select
                value={receptorId}
                onChange={(e) => setReceptorId(e.target.value)}
                className="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg px-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-600"
              >
                {usuarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                  Confirmar con PIN (4 dígitos)
                </span>
                <div className="flex items-center justify-center gap-2.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`w-3.5 h-3.5 rounded-full border transition-all ${
                        pinReceptor.length > i
                          ? modo === "INGRESO"
                            ? "bg-emerald-600 border-emerald-700 scale-110"
                            : "bg-[#162032] border-[#162032] scale-110"
                          : "bg-slate-100 border-slate-300"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleKey(num.toString())}
                    className="h-9 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 font-mono text-sm font-bold cursor-pointer active:scale-95 transition-transform"
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPinReceptor("")}
                  className="h-9 rounded-md bg-slate-50 hover:bg-slate-200 border border-slate-300 text-slate-600 text-[11px] font-bold cursor-pointer"
                >
                  C
                </button>
                <button
                  type="button"
                  onClick={() => handleKey("0")}
                  className="h-9 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 font-mono text-sm font-bold cursor-pointer active:scale-95 transition-transform"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  className="h-9 rounded-md bg-slate-50 hover:bg-slate-200 border border-slate-300 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5 text-center">
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              disabled={isSubmitting || montoFinal <= 0 || pinReceptor.length !== 4}
              onClick={handleSubmit}
              className={`w-full h-11 rounded-lg text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm ${
                modo === "INGRESO"
                  ? "bg-emerald-600 hover:bg-emerald-500"
                  : "bg-rose-600 hover:bg-rose-500"
              }`}
            >
              <Check className="w-4 h-4" strokeWidth={2.5} />
              <span>
                {isSubmitting
                  ? "Guardando..."
                  : modo === "INGRESO"
                  ? `Registrar Ingreso · Bs. ${montoFinal.toFixed(2)}`
                  : `Registrar Egreso · Bs. ${montoFinal.toFixed(2)}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
