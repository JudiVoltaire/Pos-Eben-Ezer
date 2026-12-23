"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  BookOpen,
  Search,
  Star,
  Plus,
  Check,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import {
  obtenerCartaCompleta,
  guardarCambiosCarta,
  crearProductoCarta,
} from "@/actions/catalogo-actions";
import { Categoria, Producto, ToppingFijo } from "./types";
import { isEspecialCategoria } from "@/utils/pos-constants";

interface ModalGestionCartaProps {
  isOpen: boolean;
  onClose: () => void;
  initialFilterTab?: string;
  initialSearch?: string;
  onCartaActualizada: () => void;
}

export function ModalGestionCarta({
  isOpen,
  onClose,
  initialFilterTab = "TODOS",
  initialSearch = "",
  onCartaActualizada,
}: ModalGestionCartaProps) {
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [toppings, setToppings] = useState<ToppingFijo[]>([]);

  const [tab, setTab] = useState<string>(initialFilterTab);
  const [search, setSearch] = useState<string>(initialSearch);

  // Nuevo producto rápido
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCatId, setNewCatId] = useState("");
  const [newCodigo, setNewCodigo] = useState("#59");
  const [newNombre, setNewNombre] = useState("");
  const [newPrecio, setNewPrecio] = useState("");

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError(null);
    const res = await obtenerCartaCompleta(password);
    if (res.success && res.categorias && res.productos && res.toppingsFijos) {
      setCategorias(res.categorias);
      setProductos(res.productos);
      setToppings(res.toppingsFijos);
      setNewCatId(res.categorias[0]?.id || "");
      setNewCodigo(`#${String(res.productos.length + 1).padStart(2, "0")}`);
      setUnlocked(true);
    } else {
      setError(res.error || "Contraseña incorrecta.");
      setPassword("");
    }
    setLoading(false);
  };

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);
  const sinPrecioCount = useMemo(
    () =>
      productos.filter(
        (p) => p.activo && !isEspecialCategoria(p.categoriaId) && p.precioBase <= 0
      ).length,
    [productos]
  );

  const productosFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    return productos.filter((p) => {
      if (q) {
        const match =
          p.nombre.toLowerCase().includes(q) || p.codigoCorto.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (tab === "SIN_PRECIO") return !isEspecialCategoria(p.categoriaId) && p.precioBase <= 0;
      if (tab === "EXTRAS") return false;
      if (tab !== "TODOS" && p.categoriaId !== tab) return false;
      return true;
    });
  }, [productos, tab, search]);

  const toppingsFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return toppings;
    return toppings.filter((t) => t.nombre.toLowerCase().includes(q));
  }, [toppings, search]);

  if (!isOpen) return null;

  if (!unlocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Acceso al editor de precios"
        onClick={onClose}
        className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
      >
        <form
          onClick={(e) => e.stopPropagation()}
          onSubmit={handleUnlock}
          className="bg-white border border-slate-300 rounded-xl w-full max-w-sm shadow-2xl overflow-hidden animate-pos-modal"
        >
          <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400" strokeWidth={2} />
              <h3 className="text-xs font-bold uppercase tracking-wider">Editor de Precios</h3>
            </div>
            <button type="button" onClick={onClose} className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5 space-y-3">
            <p className="text-xs text-slate-600">Acceso restringido. Ingresa la contraseña para ver y editar la carta y sus precios.</p>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="Contraseña"
              className="w-full h-10 px-3 bg-slate-50 border border-slate-300 focus:border-sky-600 rounded-lg text-sm font-mono tracking-widest text-slate-900 focus:outline-none"
            />
            {error && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={loading || !password}
              className="w-full h-10 rounded-lg bg-sky-700 hover:bg-sky-600 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              <span>{loading ? "Verificando..." : "Desbloquear"}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  const updateProdField = <K extends keyof Producto>(id: string, key: K, val: Producto[K]) => {
    setProductos((prev) => prev.map((p) => (p.id === id ? { ...p, [key]: val } : p)));
  };

  const updateToppingField = <K extends keyof ToppingFijo>(
    id: string,
    key: K,
    val: ToppingFijo[K]
  ) => {
    setToppings((prev) => prev.map((t) => (t.id === id ? { ...t, [key]: val } : t)));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setError(null);
    const res = await guardarCambiosCarta({
      password,
      productos: productos.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        codigoCorto: p.codigoCorto,
        precioBase: p.precioBase,
        esFavoritoFlash: p.esFavoritoFlash,
        activo: p.activo,
      })),
      toppings: toppings.map((t) => ({
        id: t.id,
        nombre: t.nombre,
        precio: t.precio,
        activo: t.activo,
      })),
    });
    setSaving(false);

    if (res.success) {
      setSavedToast(true);
      onCartaActualizada();
      setTimeout(() => {
        setSavedToast(false);
        onClose();
      }, 650);
    } else {
      setError(res.error || "No se pudo guardar en la base de datos.");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNombre.trim() || !newCatId) return;
    setSaving(true);
    setError(null);

    const res = await crearProductoCarta({
      password,
      categoriaId: newCatId,
      codigoCorto: newCodigo,
      nombre: newNombre,
      precioBase: parseFloat(newPrecio) || 0,
      esFavoritoFlash: false,
    });

    if (res.success && res.id) {
      const reloaded = await obtenerCartaCompleta(password);
      if (reloaded.success && reloaded.productos) {
        setProductos(reloaded.productos);
        setNewCodigo(`#${String(reloaded.productos.length + 1).padStart(2, "0")}`);
      }
      setNewNombre("");
      setNewPrecio("");
      setShowNewForm(false);
      onCartaActualizada();
    } else {
      setError(res.error || "Error al agregar producto");
    }
    setSaving(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gestión de Carta y Precios en Turso"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 select-none animate-pos-backdrop"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-300 rounded-xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-pos-modal"
      >
        {/* Header */}
        <div className="h-12 px-4 bg-[#162032] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={2} />
            <h3 className="text-xs font-bold uppercase tracking-wider truncate">
              Carta &amp; Precios Oficiales (Turso Sync)
            </h3>
            {sinPrecioCount > 0 && (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 shrink-0 tabular-nums">
                {sinPrecioCount} sin precio
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de Filtros y Nuevo Ítem */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar ítem o código PLU (#01)..."
                className="w-full h-8 pl-8 pr-3 bg-white border border-slate-300 focus:border-sky-600 rounded-md text-xs text-slate-900 placeholder-slate-400 focus:outline-none font-mono"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowNewForm((s) => !s)}
              className="h-8 px-3 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Nuevo Ítem</span>
            </button>
          </div>

          {/* Formulario rápido de creación */}
          {showNewForm && (
            <form
              onSubmit={handleCreateProduct}
              className="p-2.5 bg-white border border-sky-300 rounded-lg grid grid-cols-1 sm:grid-cols-[150px_70px_1fr_95px_auto] gap-2 items-center animate-pos-drawer"
            >
              <select
                value={newCatId}
                onChange={(e) => setNewCatId(e.target.value)}
                className="h-8 px-2 bg-slate-50 border border-slate-300 rounded text-xs text-slate-900 focus:outline-none"
              >
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newCodigo}
                onChange={(e) => setNewCodigo(e.target.value)}
                placeholder="#59"
                className="h-8 px-2 bg-slate-50 border border-slate-300 rounded text-xs font-mono text-slate-900 focus:outline-none"
              />
              <input
                type="text"
                required
                value={newNombre}
                onChange={(e) => setNewNombre(e.target.value)}
                placeholder="Nombre del producto..."
                className="h-8 px-2.5 bg-slate-50 border border-slate-300 rounded text-xs text-slate-900 focus:outline-none"
              />
              <input
                type="number"
                min="0"
                step="0.5"
                value={newPrecio}
                onChange={(e) => setNewPrecio(e.target.value)}
                placeholder="Bs. 0.00"
                className="h-8 px-2 bg-slate-50 border border-slate-300 rounded text-xs font-mono text-right font-bold text-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="h-8 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                Agregar
              </button>
            </form>
          )}

          {/* Pestañas */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTab("TODOS")}
              className={`h-7 px-2.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                tab === "TODOS"
                  ? "bg-[#162032] text-white border-[#162032]"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
              }`}
            >
              Todos ({productos.length})
            </button>

            <button
              type="button"
              onClick={() => setTab("SIN_PRECIO")}
              className={`h-7 px-2.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                tab === "SIN_PRECIO"
                  ? "bg-amber-500 text-slate-950 border-amber-600"
                  : "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
              }`}
            >
              Sin Precio ({sinPrecioCount})
            </button>

            {categorias.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setTab(c.id)}
                className={`h-7 px-2.5 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                  tab === c.id
                    ? "bg-sky-700 text-white border-sky-800"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {c.nombre}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setTab("EXTRAS")}
              className={`h-7 px-2.5 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                tab === "EXTRAS"
                  ? "bg-emerald-700 text-white border-emerald-800"
                  : "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
              }`}
            >
              Extras ({toppings.length})
            </button>
          </div>
        </div>

        {/* Lista editable */}
        <div className="flex-1 overflow-y-auto p-3 bg-slate-100 space-y-1.5">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
              <span className="text-xs font-medium">Consultando catálogo en Turso...</span>
            </div>
          ) : tab === "EXTRAS" ? (
            <div className="space-y-1.5">
              {toppingsFiltrados.map((top) => (
                <div
                  key={top.id}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                    <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      EXTRA
                    </span>
                    <input
                      type="text"
                      value={top.nombre}
                      onChange={(e) => updateToppingField(top.id, "nombre", e.target.value)}
                      className="flex-1 h-8 px-2 bg-slate-50 border border-slate-200 focus:border-sky-600 rounded text-xs font-semibold text-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-mono text-slate-500">Bs.</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={top.precio}
                        onChange={(e) =>
                          updateToppingField(top.id, "precio", parseFloat(e.target.value) || 0)
                        }
                        className={`w-20 h-8 px-2 rounded border text-right font-mono font-bold text-xs focus:outline-none tabular-nums ${
                          top.precio <= 0
                            ? "bg-amber-50 border-amber-400 text-amber-900"
                            : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600"
                        }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => updateToppingField(top.id, "activo", !top.activo)}
                      title={top.activo ? "Extra visible en caja" : "Extra oculto"}
                      className={`h-8 px-2.5 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                        top.activo
                          ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                          : "bg-slate-100 border-slate-300 text-slate-500"
                      }`}
                    >
                      {top.activo ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{top.activo ? "Activo" : "Oculto"}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : productosFiltrados.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 font-medium">
              No hay productos para mostrar en este filtro.
            </div>
          ) : (
            productosFiltrados.map((prod) => {
              const cat = catMap.get(prod.categoriaId);
              const esEspecial = isEspecialCategoria(prod.categoriaId);
              return (
                <div
                  key={prod.id}
                  className={`bg-white border rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 transition-colors ${
                    !prod.activo
                      ? "border-slate-200 opacity-60"
                      : esEspecial
                      ? "border-violet-300 bg-violet-50/30"
                      : prod.precioBase <= 0
                      ? "border-amber-300 bg-amber-50/30"
                      : "border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-[230px]">
                    <input
                      type="text"
                      value={prod.codigoCorto}
                      onChange={(e) => updateProdField(prod.id, "codigoCorto", e.target.value)}
                      className="w-12 h-8 px-1.5 text-center bg-slate-100 border border-slate-300 focus:border-sky-600 rounded font-mono text-[11px] font-bold text-slate-800 focus:outline-none shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={prod.nombre}
                        onChange={(e) => updateProdField(prod.id, "nombre", e.target.value)}
                        className="w-full h-8 px-2 bg-slate-50 border border-slate-200 focus:border-sky-600 rounded text-xs font-semibold text-slate-900 focus:outline-none"
                      />
                    </div>
                    {cat && (
                      <span className="hidden md:inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                        {cat.nombre}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {esEspecial ? (
                      <span className="text-[10px] font-bold px-2 py-1 rounded bg-violet-100 text-violet-900 border border-violet-300">
                        Precio del día
                      </span>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] font-mono text-slate-500">Bs.</span>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={prod.precioBase}
                          onChange={(e) =>
                            updateProdField(
                              prod.id,
                              "precioBase",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className={`w-20 h-8 px-2 rounded border text-right font-mono font-bold text-xs focus:outline-none tabular-nums ${
                            prod.precioBase <= 0
                              ? "bg-amber-50 border-amber-400 text-amber-900"
                              : "bg-white border-slate-300 text-slate-900 focus:border-emerald-600"
                          }`}
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        updateProdField(prod.id, "esFavoritoFlash", !prod.esFavoritoFlash)
                      }
                      title="Destacar en Acceso Rápido"
                      className={`h-8 w-8 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                        prod.esFavoritoFlash
                          ? "bg-amber-100 border-amber-400 text-amber-600"
                          : "bg-white border-slate-300 text-slate-400 hover:text-amber-500"
                      }`}
                    >
                      <Star
                        className="w-3.5 h-3.5"
                        fill={prod.esFavoritoFlash ? "currentColor" : "none"}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => updateProdField(prod.id, "activo", !prod.activo)}
                      title={prod.activo ? "Visible en caja" : "Oculto de caja"}
                      className={`h-8 w-8 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                        prod.activo
                          ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                          : "bg-slate-100 border-slate-300 text-slate-400"
                      }`}
                    >
                      {prod.activo ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-500 hidden sm:inline">
            Los cambios se sincronizan en bloque directamente en Turso.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving || loading}
              onClick={handleSaveAll}
              className="h-9 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" strokeWidth={2.5} />
              )}
              <span>
                {savedToast
                  ? "¡Guardado en Turso!"
                  : saving
                  ? "Guardando..."
                  : "Guardar Cambios"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
