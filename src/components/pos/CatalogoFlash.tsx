"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { Utensils, Coffee, Cake, PlusCircle, Zap, Search, X, LayoutGrid } from "lucide-react";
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
}: CatalogoFlashProps) {
  const [filtroTab, setFiltroTab] = useState<string>("TODOS");
  const [busqueda, setBusqueda] = useState("");
  const [flashId, setFlashId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Atajo "/" para enfocar barra PLU/búsqueda instantánea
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
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const qtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of ticketLines) {
      map.set(line.productoId, (map.get(line.productoId) || 0) + line.cantidad);
    }
    return map;
  }, [ticketLines]);

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);

  // Soporta sintaxis tipo supermercado: "3*05", "3x09", "#01" o texto
  const parsedQuery = useMemo(() => parseSupermarketQuery(busqueda), [busqueda]);
  const queryNormalizada = parsedQuery.search;
  const hasMultiplierSyntax = parsedQuery.qty > 1 || /^\d+\s*[*xX]/.test(busqueda.trim());

  const productosFiltrados = useMemo(() => {
    const base = productos;

    if (queryNormalizada) {
      return base.filter(
        (p) =>
          p.nombre.toLowerCase().includes(queryNormalizada) ||
          p.codigoCorto.toLowerCase().includes(queryNormalizada)
      );
    }

    if (filtroTab === "RAPIDOS") {
      return base.filter((p) => p.esFavoritoFlash);
    }
    if (filtroTab !== "TODOS") {
      return base.filter((p) => p.categoriaId === filtroTab);
    }
    return base;
  }, [productos, filtroTab, queryNormalizada]);

  const favoritosEnVista = useMemo(
    () => (filtroTab === "TODOS" && !queryNormalizada ? productos.filter((p) => p.esFavoritoFlash) : []),
    [productos, filtroTab, queryNormalizada]
  );

  const restoEnVista = useMemo(
    () =>
      filtroTab === "TODOS" && !queryNormalizada
        ? productos.filter((p) => !p.esFavoritoFlash)
        : productosFiltrados,
    [productos, productosFiltrados, filtroTab, queryNormalizada]
  );

  const handleTapProducto = (prod: Producto, overrideQty?: number) => {
    if (disabled) return;
    const qtyToUse = overrideQty ?? (hasMultiplierSyntax ? parsedQuery.qty : multiplier);
    onSelectProducto(prod, qtyToUse);
    setFlashId(prod.id);
    setTimeout(() => {
      setFlashId((prev) => (prev === prod.id ? null : prev));
    }, 180);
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
      case "PlusCircle":
        return <PlusCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
      default:
        return <Utensils className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
    }
  };

  const getAccentBar = (color: string, isFav?: boolean) => {
    if (isFav) return "bg-amber-400";
    switch (color) {
      case "blue":
        return "bg-sky-400";
      case "yellow":
        return "bg-amber-400";
      case "green":
        return "bg-emerald-400";
      default:
        return "bg-orange-400";
    }
  };

  const renderProductCard = (prod: Producto, isFastHighlight = false) => {
    const cat = catMap.get(prod.categoriaId);
    const qty = qtyByProduct.get(prod.id) || 0;
    const isFlashing = flashId === prod.id;
    const accentClass = getAccentBar(cat?.colorSemantica || "orange", isFastHighlight);

    return (
      <button
        key={prod.id}
        type="button"
        disabled={disabled}
        onClick={() => handleTapProducto(prod)}
        className={`group relative h-[86px] p-3 pl-3.5 rounded-xl border text-left flex flex-col justify-between transition-all duration-100 cursor-pointer overflow-hidden active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed ${
          isFlashing
            ? "bg-emerald-500/20 border-emerald-400/70"
            : qty > 0
            ? "bg-[#1B2230] border-emerald-500/40 hover:bg-[#21293A]"
            : "bg-[#161B25] border-[#252B3B] hover:bg-[#1D2331] hover:border-[#323A4F]"
        }`}
      >
        <span className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${accentClass}`} />

        <div className="flex items-start justify-between gap-2 w-full">
          <span className="text-[13px] font-semibold text-[#E6EAF2] leading-snug line-clamp-2">
            {prod.nombre}
          </span>
          {qty > 0 ? (
            <span className="shrink-0 min-w-[22px] h-[20px] px-1.5 rounded-full bg-emerald-500 text-[#0E1117] text-[11px] font-mono font-bold flex items-center justify-center tabular-nums shadow-sm">
              ×{qty}
            </span>
          ) : (
            <span className="shrink-0 text-[10px] font-mono text-[#5D667A] group-hover:text-[#8B95A9] pt-0.5">
              {prod.codigoCorto}
            </span>
          )}
        </div>

        <div className="flex items-baseline justify-between w-full">
          <span className="text-[10px] font-mono text-[#5D667A] truncate">
            {qty > 0 ? prod.codigoCorto : multiplier > 1 ? `+${multiplier}` : ""}
          </span>
          <span className="text-[15px] font-bold font-mono tabular-nums text-[#E6EAF2]">
            <span className="text-[11px] font-normal text-[#8B95A9] mr-0.5">Bs.</span>
            {prod.precioBase.toFixed(2)}
          </span>
        </div>
      </button>
    );
  };

  return (
    <section className="flex-1 flex flex-col h-full overflow-hidden bg-[#0E1117] select-none min-w-0">
      {/* 1. BARRA ESTILO SUPERMERCADO: CATEGORÍAS + PRE-MULTIPLICADOR ×N + PLU */}
      <div className="px-3.5 py-2.5 bg-[#131720] border-b border-[#252B3B] space-y-2 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Categorías sin recortes */}
          <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[250px]">
            <button
              type="button"
              onClick={() => {
                setFiltroTab("TODOS");
                setBusqueda("");
              }}
              className={`h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 border ${
                filtroTab === "TODOS" && !queryNormalizada
                  ? "bg-[#E6EAF2] text-[#0E1117] border-[#E6EAF2] font-semibold"
                  : "bg-[#1A1F2B] border-[#252B3B] text-[#8B95A9] hover:text-[#E6EAF2] hover:bg-[#222838]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Todo</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFiltroTab("RAPIDOS");
                setBusqueda("");
              }}
              className={`h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 border ${
                filtroTab === "RAPIDOS" && !queryNormalizada
                  ? "bg-amber-400 text-[#0E1117] border-amber-400 font-semibold"
                  : "bg-[#1A1F2B] border-[#252B3B] text-[#8B95A9] hover:text-[#E6EAF2] hover:bg-[#222838]"
              }`}
            >
              <Zap className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Más Vendidos</span>
            </button>

            {categorias.map((cat) => {
              const isActiva = filtroTab === cat.id && !queryNormalizada;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setFiltroTab(cat.id);
                    setBusqueda("");
                  }}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 border ${
                    isActiva
                      ? "bg-[#242B3D] border-[#3B4661] text-[#E6EAF2] font-semibold"
                      : "bg-[#1A1F2B] border-[#252B3B] text-[#8B95A9] hover:text-[#E6EAF2] hover:bg-[#222838]"
                  }`}
                >
                  {getCategoryIcon(cat.icono)}
                  <span>{cat.nombre}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fila rápida: Pre-cantidad (tecla QTY de supermercado) + Entrada PLU */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5D667A]">
              Cant:
            </span>
            <div className="flex items-center gap-1 bg-[#0E1117] p-0.5 rounded-lg border border-[#252B3B]">
              {[1, 2, 3, 5].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => onChangeMultiplier(qty)}
                  className={`h-6 px-2.5 rounded-md font-mono text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                    multiplier === qty
                      ? qty > 1
                        ? "bg-amber-400 text-[#0E1117]"
                        : "bg-[#242B3D] text-[#E6EAF2]"
                      : "text-[#8B95A9] hover:text-[#E6EAF2]"
                  }`}
                >
                  ×{qty}
                </button>
              ))}
            </div>
            {multiplier > 1 && (
              <span className="text-[11px] text-amber-300 font-medium">
                Toca un producto para agregar ×{multiplier}
              </span>
            )}
          </div>

          <div className="relative flex-1 max-w-xs min-w-[200px]">
            <Search
              className="w-3.5 h-3.5 text-[#5D667A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={2}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="PLU, 3*05 o buscar..."
              className="w-full h-8 pl-8 pr-12 bg-[#0E1117] border border-[#252B3B] focus:border-[#3B4661] rounded-lg text-xs text-[#E6EAF2] placeholder-[#5D667A] focus:outline-none transition-colors font-mono"
            />
            {hasMultiplierSyntax && (
              <span className="absolute right-7 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold bg-amber-400 text-[#0E1117] px-1 rounded">
                ×{parsedQuery.qty}
              </span>
            )}
            {busqueda ? (
              <button
                type="button"
                onClick={() => setBusqueda("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5D667A] hover:text-[#E6EAF2] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#5D667A] bg-[#161B25] px-1.5 rounded border border-[#252B3B] pointer-events-none">
                /
              </kbd>
            )}
          </div>
        </div>
      </div>

      {/* 2. GRILLA PRINCIPAL DE PRODUCTOS */}
      <div className="flex-1 p-3.5 overflow-y-auto space-y-5">
        {favoritosEnVista.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" strokeWidth={2} />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B95A9]">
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
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B95A9]">
                  Carta Bistró
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5">
              {restoEnVista.map((prod) => renderProductCard(prod, filtroTab === "RAPIDOS"))}
            </div>
          </div>
        ) : favoritosEnVista.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center text-[#5D667A]">
            <Search className="w-7 h-7 mb-2 text-[#252B3B]" strokeWidth={1.5} />
            <p className="text-xs font-medium text-[#8B95A9]">
              Sin coincidencias para &ldquo;{busqueda}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setBusqueda("")}
              className="mt-2 text-xs text-emerald-400 hover:underline cursor-pointer"
            >
              Limpiar filtro
            </button>
          </div>
        ) : null}
      </div>

      {/* 3. BANDEJA CONTEXTUAL DE MODIFICADORES BISTRÓ Y EXTRAS */}
      <BarraExtras
        toppingsFijos={toppingsFijos}
        selectedLine={selectedLine}
        onSetLineNota={onSetLineNota}
        onAddToppingFijo={onAddToppingFijo}
        onAddExtraLibre={onAddExtraLibre}
        onSplitOneUnit={onSplitOneUnit}
        onClearSelection={onClearSelection}
      />
    </section>
  );
}
