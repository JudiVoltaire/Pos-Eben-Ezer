"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Utensils,
  Coffee,
  Cake,
  PlusCircle,
  Zap,
  Search,
  X,
  LayoutGrid,
  GlassWater,
  Sparkles,
  Package,
  Soup,
  UtensilsCrossed,
} from "lucide-react";

import { ALMUERZOS_CAT_IDS, isEspecialCategoria } from "@/utils/pos-constants";
import { BarraExtras } from "./BarraExtras";
import { Categoria, Producto, TicketLine, ToppingFijo, parseSupermarketQuery } from "./types";

interface CatalogoFlashProps {
  categorias: Categoria[];
  productos: Producto[];
  toppingsFijos: ToppingFijo[];
  ticketLines: TicketLine[];
  selectedLine: TicketLine | null;
  multiplier: number;
  disabled?: boolean;
  onChangeMultiplier: (qty: number) => void;
  onSelectProducto: (prod: Producto, quantityOverride?: number) => void;
  onSetLineNota: (nota: string | undefined) => void;
  onAddToppingFijo: (top: ToppingFijo) => void;
  onAddExtraLibre: (monto: number, nota?: string) => void;
  onSplitOneUnit: () => void;
  onClearSelection: () => void;
  onEditPrecioProducto: (prod: Producto) => void;
  onOpenCartaExtras: () => void;
}

export function CatalogoFlash({
  categorias,
  productos,
  toppingsFijos,
  ticketLines,
  selectedLine,
  multiplier,
  disabled = false,
  onChangeMultiplier,
  onSelectProducto,
  onSetLineNota,
  onAddToppingFijo,
  onAddExtraLibre,
  onSplitOneUnit,
  onClearSelection,
  onEditPrecioProducto,
  onOpenCartaExtras,
}: CatalogoFlashProps) {
  const [areaActiva, setAreaActiva] = useState<"CAFETERIA" | "ALMUERZOS" | "ESPECIALES">("CAFETERIA");
  const [filtroTab, setFiltroTab] = useState<string>("TODOS");
  const [busqueda, setBusqueda] = useState("");
  const [flashId, setFlashId] = useState<string | null>(null);
  const [especialPendiente, setEspecialPendiente] = useState<{ prod: Producto; qty: number } | null>(null);
  const [especialPrecioStr, setEspecialPrecioStr] = useState("");
  const [especialError, setEspecialError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const especialInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if (e.key === "/" && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "F8") {
        e.preventDefault();
        setAreaActiva((prev) =>
          prev === "CAFETERIA" ? "ALMUERZOS" : prev === "ALMUERZOS" ? "ESPECIALES" : "CAFETERIA"
        );
        setFiltroTab("TODOS");
        setBusqueda("");
      } else if (e.key === "Escape" && especialPendiente) {
        e.preventDefault();
        setEspecialPendiente(null);
        setEspecialPrecioStr("");
        setEspecialError(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [especialPendiente]);

  useEffect(() => {
    if (especialPendiente) {
      const timer = setTimeout(() => especialInputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [especialPendiente]);

  const qtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of ticketLines) {
      map.set(line.productoId, (map.get(line.productoId) || 0) + line.cantidad);
    }
    return map;
  }, [ticketLines]);

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);

  const categoriasCafeteria = useMemo(
    () => categorias.filter((c) => !ALMUERZOS_CAT_IDS.has(c.id) && !isEspecialCategoria(c.id)),
    [categorias]
  );
  const categoriasAlmuerzos = useMemo(
    () => categorias.filter((c) => ALMUERZOS_CAT_IDS.has(c.id)),
    [categorias]
  );
  const categoriasEspeciales = useMemo(
    () => categorias.filter((c) => isEspecialCategoria(c.id)),
    [categorias]
  );
  const categoriasEnArea =
    areaActiva === "CAFETERIA"
      ? categoriasCafeteria
      : areaActiva === "ALMUERZOS"
      ? categoriasAlmuerzos
      : categoriasEspeciales;

  const productosEnArea = useMemo(
    () =>
      productos.filter((p) =>
        areaActiva === "CAFETERIA"
          ? !ALMUERZOS_CAT_IDS.has(p.categoriaId) && !isEspecialCategoria(p.categoriaId)
          : areaActiva === "ALMUERZOS"
          ? ALMUERZOS_CAT_IDS.has(p.categoriaId)
          : isEspecialCategoria(p.categoriaId)
      ),
    [productos, areaActiva]
  );

  const countCafeteria = useMemo(
    () =>
      productos.filter(
        (p) => !ALMUERZOS_CAT_IDS.has(p.categoriaId) && !isEspecialCategoria(p.categoriaId)
      ).length,
    [productos]
  );
  const countAlmuerzos = useMemo(
    () => productos.filter((p) => ALMUERZOS_CAT_IDS.has(p.categoriaId)).length,
    [productos]
  );
  const countEspeciales = useMemo(
    () => productos.filter((p) => isEspecialCategoria(p.categoriaId)).length,
    [productos]
  );

  const parsedQuery = useMemo(() => parseSupermarketQuery(busqueda), [busqueda]);
  const queryNormalizada = parsedQuery.search;
  const hasMultiplierSyntax = parsedQuery.qty > 1 || /^\d+\s*[*xX]/.test(busqueda.trim());

  const productosFiltrados = useMemo(() => {
    // Al buscar por PLU o texto, buscar globalmente en Cafetería + Almuerzos para máxima velocidad
    if (queryNormalizada) {
      return productos.filter(
        (p) =>
          p.nombre.toLowerCase().includes(queryNormalizada) ||
          p.codigoCorto.toLowerCase().includes(queryNormalizada)
      );
    }

    if (filtroTab === "RAPIDOS") {
      return productosEnArea.filter((p) => p.esFavoritoFlash);
    }
    if (filtroTab !== "TODOS") {
      return productosEnArea.filter((p) => p.categoriaId === filtroTab);
    }
    return productosEnArea;
  }, [productos, productosEnArea, filtroTab, queryNormalizada]);

  const favoritosEnVista = useMemo(
    () =>
      filtroTab === "TODOS" && !queryNormalizada
        ? productosEnArea.filter((p) => p.esFavoritoFlash)
        : [],
    [productosEnArea, filtroTab, queryNormalizada]
  );

  const restoEnVista = useMemo(
    () =>
      filtroTab === "TODOS" && !queryNormalizada
        ? productosEnArea.filter((p) => !p.esFavoritoFlash)
        : productosFiltrados,
    [productosEnArea, productosFiltrados, filtroTab, queryNormalizada]
  );

  const handleTapProducto = (prod: Producto, overrideQty?: number) => {
    if (disabled) return;
    const qtyToUse = overrideQty ?? (hasMultiplierSyntax ? parsedQuery.qty : multiplier);
    if (isEspecialCategoria(prod.categoriaId)) {
      setEspecialPendiente({ prod, qty: qtyToUse });
      setEspecialPrecioStr("");
      setEspecialError(null);
      return;
    }
    if (prod.precioBase <= 0) {
      onEditPrecioProducto(prod);
      return;
    }
    onSelectProducto(prod, qtyToUse);
    setFlashId(prod.id);
    setTimeout(() => {
      setFlashId((prev) => (prev === prod.id ? null : prev));
    }, 180);
  };

  const handleConfirmarPrecioEspecial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!especialPendiente) return;
    const precio = parseFloat(especialPrecioStr.replace(",", "."));
    if (!Number.isFinite(precio) || precio <= 0) {
      setEspecialError("Ingresa un precio mayor a Bs. 0.");
      return;
    }
    const precioFinal = +precio.toFixed(2);
    onSelectProducto({ ...especialPendiente.prod, precioBase: precioFinal }, especialPendiente.qty);
    const id = especialPendiente.prod.id;
    setFlashId(id);
    setTimeout(() => {
      setFlashId((prev) => (prev === id ? null : prev));
    }, 180);
    setEspecialPendiente(null);
    setEspecialPrecioStr("");
    setEspecialError(null);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setBusqueda("");
      searchInputRef.current?.blur();
      return;
    }
    if (e.key === "Enter" && productosFiltrados.length > 0 && queryNormalizada) {
      e.preventDefault();
      const cleanCode = queryNormalizada.replace(/^#/, "");
      const exactCode = productosFiltrados.find(
        (p) =>
          p.codigoCorto.toLowerCase() === queryNormalizada ||
          p.codigoCorto.replace(/^#/, "").toLowerCase() === cleanCode
      );
      const target = exactCode || (productosFiltrados.length === 1 ? productosFiltrados[0] : null);
      if (target) {
        handleTapProducto(target, hasMultiplierSyntax ? parsedQuery.qty : multiplier);
        setBusqueda("");
      }
    }
  };

  const getCategoryIcon = (icono: string) => {
    switch (icono) {
      case "Coffee":
        return <Coffee className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      case "Cake":
        return <Cake className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      case "GlassWater":
        return <GlassWater className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      case "Sparkles":
        return <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      case "Package":
        return <Package className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      case "Soup":
        return <Soup className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      case "UtensilsCrossed":
        return <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      case "PlusCircle":
        return <PlusCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      default:
        return <Utensils className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
    }
  };

  const getAccentBar = (color: string, isFav?: boolean) => {
    if (isFav) return "bg-amber-500";
    switch (color) {
      case "blue":
        return "bg-sky-600";
      case "yellow":
        return "bg-amber-500";
      case "amber":
        return "bg-amber-600";
      case "green":
        return "bg-emerald-600";
      case "purple":
        return "bg-violet-600";
      case "teal":
        return "bg-teal-600";
      case "rose":
        return "bg-rose-600";
      default:
        return "bg-orange-600";
    }
  };

  const renderProductCard = (prod: Producto, isFastHighlight = false) => {
    const cat = catMap.get(prod.categoriaId);
    const qty = qtyByProduct.get(prod.id) || 0;
    const isFlashing = flashId === prod.id;
    const esEspecial = isEspecialCategoria(prod.categoriaId);
    const sinPrecio = !esEspecial && prod.precioBase <= 0;
    const accentClass = getAccentBar(cat?.colorSemantica || "orange", isFastHighlight);

    return (
      <button
        key={prod.id}
        type="button"
        disabled={disabled}
        onClick={() => handleTapProducto(prod)}
        className={`group relative h-[82px] px-3 py-2.5 pl-3.5 rounded-lg border text-left flex flex-col justify-between transition-all duration-150 ease-out cursor-pointer overflow-hidden hover:-translate-y-[1px] hover:shadow-md active:translate-y-0 active:scale-[0.985] disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_1px_2px_rgba(15,23,42,0.05)] ${
          isFlashing
            ? "bg-emerald-100 border-emerald-600 ring-2 ring-emerald-400/50"
            : qty > 0
            ? "bg-emerald-50/75 border-emerald-500 hover:bg-emerald-50"
            : esEspecial
            ? "bg-violet-50/45 border-violet-300 hover:border-violet-500 hover:bg-violet-50/90"
            : sinPrecio
            ? "bg-amber-50/40 border-amber-300 hover:border-amber-500 hover:bg-amber-50/80"
            : "bg-white border-slate-300 hover:border-slate-400 hover:bg-slate-50/90"
        }`}
      >
        {/* Franja de departamento */}
        <span className={`absolute left-0 top-0 bottom-0 w-1 transition-all duration-150 group-hover:w-1.5 ${accentClass}`} />

        {/* Fila superior: Nombre + Badge cantidad o PLU */}
        <div className="flex items-start justify-between gap-2 w-full">
          <span className="text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2">
            {prod.nombre}
          </span>
          {qty > 0 ? (
            <span
              key={qty}
              className="shrink-0 min-w-[24px] h-[20px] px-1.5 rounded bg-emerald-600 text-white text-[11px] font-mono font-bold flex items-center justify-center tabular-nums animate-pos-pop"
            >
              ×{qty}
            </span>
          ) : (
            <span className="shrink-0 text-[10px] font-mono font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
              {prod.codigoCorto}
            </span>
          )}
        </div>

        {/* Fila inferior: Código si está seleccionado + Precio fuerte */}
        <div className="flex items-baseline justify-between w-full pt-1 border-t border-slate-100">
          <span className="text-[10px] font-mono text-slate-500">
            {qty > 0 ? prod.codigoCorto : esEspecial ? "Del día" : sinPrecio ? "Pendiente" : multiplier > 1 ? `+${multiplier} uds` : "PLU"}
          </span>
          {esEspecial ? (
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-violet-100 text-violet-900 border border-violet-300">
              Precio del día
            </span>
          ) : sinPrecio ? (
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
              Definir Bs.
            </span>
          ) : (
            <span className="text-[15px] font-bold font-mono tabular-nums text-slate-900">
              <span className="text-[11px] font-medium text-slate-500 mr-0.5">Bs.</span>
              {prod.precioBase.toFixed(2)}
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <section className="flex-1 flex flex-col md:h-full md:overflow-hidden bg-[#EDF1F6] select-none min-w-0">
      {/* 1. BARRA PRINCIPAL DE CAJAS: CAFETERÍA / ALMUERZOS + SUBPESTAÑAS */}
      <div className="bg-white border-b border-slate-300 shrink-0">
        {/* Nivel 1: Switcher principal de área (máxima ergonomía, 1 toque o F8) */}
        <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 bg-slate-100/80 border-b border-slate-200">
          <div className="flex items-center gap-1.5 bg-slate-200/80 p-1 rounded-lg border border-slate-300">
            <button
              type="button"
              onClick={() => {
                setAreaActiva("CAFETERIA");
                setFiltroTab("TODOS");
                setBusqueda("");
              }}
              className={`h-8 px-4 rounded-md text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                areaActiva === "CAFETERIA" && !queryNormalizada
                  ? "bg-[#162032] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white/70"
              }`}
            >
              <Coffee className="w-4 h-4 text-amber-400" strokeWidth={2} />
              <span>Cafetería</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums ${
                  areaActiva === "CAFETERIA" && !queryNormalizada
                    ? "bg-white/15 text-slate-100"
                    : "bg-slate-300/70 text-slate-700"
                }`}
              >
                {countCafeteria}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAreaActiva("ALMUERZOS");
                setFiltroTab("TODOS");
                setBusqueda("");
              }}
              className={`h-8 px-4 rounded-md text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                areaActiva === "ALMUERZOS" && !queryNormalizada
                  ? "bg-rose-700 text-white shadow-xs"
                  : "text-slate-700 hover:bg-white/70"
              }`}
            >
              <UtensilsCrossed className="w-4 h-4 text-rose-400" strokeWidth={2} />
              <span>Almuerzos</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums ${
                  areaActiva === "ALMUERZOS" && !queryNormalizada
                    ? "bg-white/20 text-white"
                    : "bg-slate-300/70 text-slate-700"
                }`}
              >
                {countAlmuerzos}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAreaActiva("ESPECIALES");
                setFiltroTab("TODOS");
                setBusqueda("");
              }}
              className={`h-8 px-4 rounded-md text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                areaActiva === "ESPECIALES" && !queryNormalizada
                  ? "bg-violet-700 text-white shadow-xs"
                  : "text-slate-700 hover:bg-white/70"
              }`}
            >
              <Sparkles
                className={`w-4 h-4 ${
                  areaActiva === "ESPECIALES" && !queryNormalizada ? "text-amber-300" : "text-violet-600"
                }`}
                strokeWidth={2}
              />
              <span>Especiales</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums ${
                  areaActiva === "ESPECIALES" && !queryNormalizada
                    ? "bg-white/20 text-white"
                    : "bg-slate-300/70 text-slate-700"
                }`}
              >
                {countEspeciales}
              </span>
            </button>
          </div>

          <span className="hidden xl:inline-flex items-center gap-1.5 text-[10px] font-mono font-medium text-slate-500">
            <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700">
              F8
            </kbd>
            <span>Cambiar Cafetería / Almuerzos / Especiales</span>
          </span>
        </div>

        {/* Nivel 2: Subpestañas limpias del área seleccionada */}
        <div className="px-3.5 py-1.5 flex flex-wrap items-center gap-1.5 border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              setFiltroTab("TODOS");
              setBusqueda("");
            }}
            className={`h-7 px-3 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 border ${
              filtroTab === "TODOS" && !queryNormalizada
                ? "bg-[#162032] text-white border-[#162032]"
                : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200/70"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Todo</span>
          </button>

          {areaActiva === "CAFETERIA" && (
            <button
              type="button"
              onClick={() => {
                setFiltroTab("RAPIDOS");
                setBusqueda("");
              }}
              className={`h-7 px-3 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 border ${
                filtroTab === "RAPIDOS" && !queryNormalizada
                  ? "bg-amber-500 text-slate-950 border-amber-600"
                  : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
              }`}
            >
              <Zap className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Más Vendidos</span>
            </button>
          )}

          {categoriasEnArea.map((cat) => {
            const isActiva = filtroTab === cat.id && !queryNormalizada;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setFiltroTab(cat.id);
                  setBusqueda("");
                }}
                className={`h-7 px-3 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 border ${
                  isActiva
                    ? areaActiva === "ALMUERZOS"
                      ? "bg-rose-700 border-rose-800 text-white"
                      : areaActiva === "ESPECIALES"
                      ? "bg-violet-700 border-violet-800 text-white"
                      : "bg-sky-700 border-sky-800 text-white"
                    : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {getCategoryIcon(cat.icono)}
                <span>{cat.nombre}</span>
              </button>
            );
          })}
        </div>

        {/* 2. BARRA DE COMANDO TIPO SUPERMERCADO: PRE-CANTIDAD + PLU / ESCÁNER */}
        <div className="px-3.5 py-2 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Multiplicador:
            </span>
            <div className="flex items-center gap-1 bg-white p-0.5 rounded-md border border-slate-300">
              {[1, 2, 3, 5].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => onChangeMultiplier(qty)}
                  className={`h-6 px-2.5 rounded font-mono text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                    multiplier === qty
                      ? qty > 1
                        ? "bg-amber-500 text-slate-950"
                        : "bg-[#162032] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  ×{qty}
                </button>
              ))}
            </div>
            {multiplier > 1 && (
              <span className="text-[11px] font-semibold text-amber-700">
                Siguiente toque suma ×{multiplier}
              </span>
            )}
          </div>

          <div className="relative flex-1 max-w-xs min-w-[210px]">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={2}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="PLU, 3*05 o buscar..."
              className="w-full h-8 pl-8 pr-12 bg-white border border-slate-300 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 rounded-md text-xs text-slate-900 placeholder-slate-400 focus:outline-none font-mono"
            />
            {hasMultiplierSyntax && (
              <span className="absolute right-7 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold bg-amber-500 text-slate-950 px-1 rounded">
                ×{parsedQuery.qty}
              </span>
            )}
            {busqueda ? (
              <button
                type="button"
                onClick={() => setBusqueda("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 rounded border border-slate-300 pointer-events-none">
                /
              </kbd>
            )}
          </div>
        </div>
      </div>

      {/* 3. MATRIZ DE TECLAS PLU */}
      <div className="flex-1 min-h-[220px] p-3.5 overflow-y-auto space-y-5">
        {favoritosEnVista.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Zap className="w-3.5 h-3.5 text-amber-600" strokeWidth={2.25} />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Acceso Rápido
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-2.5">
              {favoritosEnVista.map((prod) => renderProductCard(prod, true))}
            </div>
          </div>
        )}

        {restoEnVista.length > 0 ? (
          <div>
            {favoritosEnVista.length > 0 && (
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Carta Bistró
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5">
              {restoEnVista.map((prod) => renderProductCard(prod, filtroTab === "RAPIDOS"))}
            </div>
          </div>
        ) : favoritosEnVista.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center text-slate-500">
            <Search className="w-7 h-7 mb-2 text-slate-300" strokeWidth={1.5} />
            <p className="text-xs font-medium text-slate-600">
              Sin coincidencias para &ldquo;{busqueda}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setBusqueda("")}
              className="mt-2 text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
            >
              Limpiar filtro
            </button>
          </div>
        ) : null}
      </div>

      {/* 4. BANDEJA CONTEXTUAL DE MODIFICADORES BISTRÓ Y EXTRAS */}
      <BarraExtras
        toppingsFijos={toppingsFijos}
        selectedLine={selectedLine}
        onSetLineNota={onSetLineNota}
        onAddToppingFijo={onAddToppingFijo}
        onAddExtraLibre={onAddExtraLibre}
        onSplitOneUnit={onSplitOneUnit}
        onClearSelection={onClearSelection}
        onOpenCartaExtras={onOpenCartaExtras}
      />

      {/* 5. DIÁLOGO RÁPIDO DE PRECIO DEL DÍA PARA ESPECIALES */}
      {especialPendiente && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Precio del día para ${especialPendiente.prod.nombre}`}
          onClick={() => {
            setEspecialPendiente(null);
            setEspecialPrecioStr("");
            setEspecialError(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 animate-pos-backdrop"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmarPrecioEspecial}
            className="bg-white border border-violet-300 rounded-xl w-full max-w-xs shadow-2xl overflow-hidden animate-pos-modal"
          >
            <div className="h-11 px-4 bg-violet-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" strokeWidth={2} />
                <span className="text-xs font-bold uppercase tracking-wider truncate">
                  Especial del Día
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEspecialPendiente(null);
                  setEspecialPrecioStr("");
                  setEspecialError(null);
                }}
                className="text-violet-200 hover:text-white p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="text-center">
                <div className="text-sm font-bold text-slate-900">
                  {especialPendiente.prod.nombre}
                </div>
                <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                  {especialPendiente.prod.codigoCorto}
                  {especialPendiente.qty > 1 ? ` · ×${especialPendiente.qty} uds.` : ""}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Precio del día (Bs.)
                </label>
                <input
                  ref={especialInputRef}
                  type="number"
                  min="0.5"
                  step="0.5"
                  inputMode="decimal"
                  required
                  value={especialPrecioStr}
                  onChange={(e) => {
                    setEspecialPrecioStr(e.target.value);
                    setEspecialError(null);
                  }}
                  placeholder="0.00"
                  className="w-full h-12 bg-slate-50 border-2 border-violet-300 focus:border-violet-600 rounded-lg px-3 text-center text-2xl font-bold font-mono tabular-nums text-slate-900 focus:outline-none"
                />
                {especialError && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1 text-center">
                    {especialError}
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEspecialPendiente(null);
                    setEspecialPrecioStr("");
                    setEspecialError(null);
                  }}
                  className="flex-1 h-10 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 rounded-lg bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Agregar
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
