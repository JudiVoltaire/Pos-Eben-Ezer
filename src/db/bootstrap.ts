import { client } from "./index";
import { PRECIOS_REALES_DIC, buildHistoricoDiciembreStatements } from "./historico-diciembre";

export interface CategoriaSeed {
  id: string;
  nombre: string;
  colorSemantica: string;
  icono: string;
  orden: number;
}

export interface ProductoSeed {
  id: string;
  categoriaId: string;
  codigoCorto: string;
  nombre: string;
  precioBase: number;
  esFavoritoFlash: boolean;
}

export interface ToppingSeed {
  id: string;
  nombre: string;
  precio: number;
}

export const CATALOGO_VERSION = "ebenezer_menu_v6_especiales_y_delivery";

// PIN de 4 dígitos de todos los usuarios (fijo, sin edición desde la app por ahora)
export const PIN_GENERAL = "2410";

// PRECIOS PROVISIONALES en Bs. (no provienen del PDF; el PDF no trae precios).
// Solo se aplican a ítems que aún están en 0; nunca pisan precios ya editados.
export const PRECIOS_PROVISIONALES: Record<string, number> = {
  "prod-eb-01": 35, "prod-eb-02": 30, "prod-eb-03": 38, "prod-eb-04": 32, "prod-eb-05": 28,
  "prod-eb-06": 40, "prod-eb-07": 35, "prod-eb-08": 30, "prod-eb-09": 33,
  "prod-eb-10": 25, "prod-eb-11": 28, "prod-eb-12": 25, "prod-eb-13": 28, "prod-eb-14": 25,
  "prod-eb-15": 25, "prod-eb-16": 18, "prod-eb-17": 120, "prod-eb-18": 15, "prod-eb-19": 100,
  "prod-eb-20": 8, "prod-eb-21": 8, "prod-eb-22": 8, "prod-eb-23": 15, "prod-eb-24": 20,
  "prod-eb-25": 18,
  "prod-eb-26": 10, "prod-eb-27": 12, "prod-eb-28": 15, "prod-eb-29": 17, "prod-eb-30": 16,
  "prod-eb-31": 14, "prod-eb-32": 15, "prod-eb-33": 20, "prod-eb-34": 8, "prod-eb-35": 10,
  "prod-eb-36": 18, "prod-eb-37": 22, "prod-eb-38": 18, "prod-eb-39": 15, "prod-eb-40": 18,
  "prod-eb-41": 20, "prod-eb-42": 22, "prod-eb-43": 15, "prod-eb-44": 28, "prod-eb-45": 12,
  "prod-eb-46": 40, "prod-eb-47": 80, "prod-eb-48": 10, "prod-eb-49": 15,
  "prod-eb-50": 20, "prod-eb-51": 35, "prod-eb-52": 30, "prod-eb-53": 45, "prod-eb-54": 45,
  "prod-eb-55": 20, "prod-eb-56": 15, "prod-eb-57": 25, "prod-eb-58": 25,
  // Almuerzos de prueba: Sopas y Segundos
  "prod-eb-59": 18, "prod-eb-60": 20, "prod-eb-61": 16, "prod-eb-62": 16,
  "prod-eb-63": 28, "prod-eb-64": 30, "prod-eb-65": 35, "prod-eb-66": 38,
  "top-eb-1": 5, "top-eb-2": 8, "top-eb-3": 6, "top-eb-4": 5,
};

export const EBEN_EZER_CATEGORIAS: CategoriaSeed[] = [
  { id: "cat-eb-salados", nombre: "Desayunos Salados", colorSemantica: "orange", icono: "Utensils", orden: 1 },
  { id: "cat-eb-dulces", nombre: "Desayunos Dulces", colorSemantica: "yellow", icono: "Cake", orden: 2 },
  { id: "cat-eb-calientes", nombre: "Bebidas Calientes", colorSemantica: "blue", icono: "Coffee", orden: 3 },
  { id: "cat-eb-frias", nombre: "Bebidas Frías", colorSemantica: "green", icono: "GlassWater", orden: 4 },
  { id: "cat-eb-artesanias", nombre: "Artesanías", colorSemantica: "purple", icono: "Sparkles", orden: 5 },
  { id: "cat-eb-casa", nombre: "Productos de la Casa", colorSemantica: "teal", icono: "Package", orden: 6 },
  // Caja Almuerzos (subpestañas Sopas y Segundos)
  { id: "cat-eb-sopas", nombre: "Sopas", colorSemantica: "amber", icono: "Soup", orden: 7 },
  { id: "cat-eb-segundos", nombre: "Segundos", colorSemantica: "rose", icono: "UtensilsCrossed", orden: 8 },
  // Caja Especiales (precio editable del día al tocar)
  { id: "cat-eb-esp-bebidas", nombre: "Bebidas Especiales", colorSemantica: "purple", icono: "Coffee", orden: 9 },
  { id: "cat-eb-esp-desayunos", nombre: "Desayunos Especiales", colorSemantica: "amber", icono: "Utensils", orden: 10 },
  { id: "cat-eb-esp-almuerzos", nombre: "Almuerzos Especiales", colorSemantica: "rose", icono: "Soup", orden: 11 },
];

export const EBEN_EZER_PRODUCTOS: ProductoSeed[] = [
  // 1. DESAYUNOS SALADOS
  { id: "prod-eb-01", categoriaId: "cat-eb-salados", codigoCorto: "#01", nombre: "Avocado & Ricotta", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-02", categoriaId: "cat-eb-salados", codigoCorto: "#02", nombre: "La Clásica de Palta", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-03", categoriaId: "cat-eb-salados", codigoCorto: "#03", nombre: "La Campestre", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-04", categoriaId: "cat-eb-salados", codigoCorto: "#04", nombre: "Omelette Caprese", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-05", categoriaId: "cat-eb-salados", codigoCorto: "#05", nombre: "Omelette Clásico", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-06", categoriaId: "cat-eb-salados", codigoCorto: "#06", nombre: "Desayuno Proteico", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-07", categoriaId: "cat-eb-salados", codigoCorto: "#07", nombre: "Sándwich Pollo Premium", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-08", categoriaId: "cat-eb-salados", codigoCorto: "#08", nombre: "Sándwich El Artesano", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-09", categoriaId: "cat-eb-salados", codigoCorto: "#09", nombre: "Sándwich Crujiente", precioBase: 0, esFavoritoFlash: false },

  // 2. DESAYUNOS DULCES
  { id: "prod-eb-10", categoriaId: "cat-eb-dulces", codigoCorto: "#10", nombre: "Tostada Francesa", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-11", categoriaId: "cat-eb-dulces", codigoCorto: "#11", nombre: "Waffles", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-12", categoriaId: "cat-eb-dulces", codigoCorto: "#12", nombre: "Panqueques", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-13", categoriaId: "cat-eb-dulces", codigoCorto: "#13", nombre: "Crepas", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-14", categoriaId: "cat-eb-dulces", codigoCorto: "#14", nombre: "Bowl de Avena", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-15", categoriaId: "cat-eb-dulces", codigoCorto: "#15", nombre: "Ensalada de Fruta", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-16", categoriaId: "cat-eb-dulces", codigoCorto: "#16", nombre: "Torta de Arándano (Porción)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-17", categoriaId: "cat-eb-dulces", codigoCorto: "#17", nombre: "Torta de Arándano (Entera)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-18", categoriaId: "cat-eb-dulces", codigoCorto: "#18", nombre: "Torta de Banana (Porción)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-19", categoriaId: "cat-eb-dulces", codigoCorto: "#19", nombre: "Torta de Banana (Entera)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-20", categoriaId: "cat-eb-dulces", codigoCorto: "#20", nombre: "Empanada Integral Queso Ricota", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-21", categoriaId: "cat-eb-dulces", codigoCorto: "#21", nombre: "Empanada Integral Queso Criollo", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-22", categoriaId: "cat-eb-dulces", codigoCorto: "#22", nombre: "Empanada Integral de Plátano", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-23", categoriaId: "cat-eb-dulces", codigoCorto: "#23", nombre: "Brownie de Chocolate", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-24", categoriaId: "cat-eb-dulces", codigoCorto: "#24", nombre: "Cheesecake", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-25", categoriaId: "cat-eb-dulces", codigoCorto: "#25", nombre: "Chocoflan", precioBase: 0, esFavoritoFlash: false },

  // 3. BEBIDAS CALIENTES
  { id: "prod-eb-26", categoriaId: "cat-eb-calientes", codigoCorto: "#26", nombre: "Espresso", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-27", categoriaId: "cat-eb-calientes", codigoCorto: "#27", nombre: "Americano", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-28", categoriaId: "cat-eb-calientes", codigoCorto: "#28", nombre: "Capuchino", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-29", categoriaId: "cat-eb-calientes", codigoCorto: "#29", nombre: "Mocachino", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-30", categoriaId: "cat-eb-calientes", codigoCorto: "#30", nombre: "Flat White", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-31", categoriaId: "cat-eb-calientes", codigoCorto: "#31", nombre: "Café con Leche", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-32", categoriaId: "cat-eb-calientes", codigoCorto: "#32", nombre: "Chocolate con Leche", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-33", categoriaId: "cat-eb-calientes", codigoCorto: "#33", nombre: "Afogato", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-34", categoriaId: "cat-eb-calientes", codigoCorto: "#34", nombre: "Infusión (Manzanilla / Anís / Coca)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-35", categoriaId: "cat-eb-calientes", codigoCorto: "#35", nombre: "Té (Jamaica / Negro / Cúrcuma / Manzana / Cedrón)", precioBase: 0, esFavoritoFlash: false },

  // 4. BEBIDAS FRÍAS
  { id: "prod-eb-36", categoriaId: "cat-eb-frias", codigoCorto: "#36", nombre: "Café Frío", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-37", categoriaId: "cat-eb-frias", codigoCorto: "#37", nombre: "Frapuchino", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-38", categoriaId: "cat-eb-frias", codigoCorto: "#38", nombre: "Jugo Verde", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-39", categoriaId: "cat-eb-frias", codigoCorto: "#39", nombre: "Jugo de Frutas (Base Agua)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-40", categoriaId: "cat-eb-frias", codigoCorto: "#40", nombre: "Jugo de Frutas (Base Kefir)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-41", categoriaId: "cat-eb-frias", codigoCorto: "#41", nombre: "Jugo Especial de Temporada", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-42", categoriaId: "cat-eb-frias", codigoCorto: "#42", nombre: "Piña Colada", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-43", categoriaId: "cat-eb-frias", codigoCorto: "#43", nombre: "Kombucha (Botella Pequeña)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-44", categoriaId: "cat-eb-frias", codigoCorto: "#44", nombre: "Kombucha (Botella Grande)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-45", categoriaId: "cat-eb-frias", codigoCorto: "#45", nombre: "Refresco Natural 500ml", precioBase: 0, esFavoritoFlash: false },

  // 5. ARTESANÍAS
  { id: "prod-eb-46", categoriaId: "cat-eb-artesanias", codigoCorto: "#46", nombre: "Forro para Bidón", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-47", categoriaId: "cat-eb-artesanias", codigoCorto: "#47", nombre: "Cartera Artesanal", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-48", categoriaId: "cat-eb-artesanias", codigoCorto: "#48", nombre: "Posa Vaso", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-49", categoriaId: "cat-eb-artesanias", codigoCorto: "#49", nombre: "Flores para Decoración", precioBase: 0, esFavoritoFlash: false },

  // 6. PRODUCTOS DE LA CASA
  { id: "prod-eb-50", categoriaId: "cat-eb-casa", codigoCorto: "#50", nombre: "Kefir Artesanal (Botella Pequeña)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-51", categoriaId: "cat-eb-casa", codigoCorto: "#51", nombre: "Kefir Artesanal (Botella Grande)", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-52", categoriaId: "cat-eb-casa", codigoCorto: "#52", nombre: "Vinagre de Manzana", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-53", categoriaId: "cat-eb-casa", codigoCorto: "#53", nombre: 'Café "La Coroiqueña"', precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-54", categoriaId: "cat-eb-casa", codigoCorto: "#54", nombre: 'Café "The Coffee Life"', precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-55", categoriaId: "cat-eb-casa", codigoCorto: "#55", nombre: "Estevia", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-56", categoriaId: "cat-eb-casa", codigoCorto: "#56", nombre: "Snacks Naturales", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-57", categoriaId: "cat-eb-casa", codigoCorto: "#57", nombre: "Chocolate de Cururu", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-58", categoriaId: "cat-eb-casa", codigoCorto: "#58", nombre: "Ambientador de Eucalipto", precioBase: 0, esFavoritoFlash: false },

  // 7. ALMUERZOS — SOPAS (productos de prueba)
  { id: "prod-eb-59", categoriaId: "cat-eb-sopas", codigoCorto: "#59", nombre: "Sopa de Maní", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-60", categoriaId: "cat-eb-sopas", codigoCorto: "#60", nombre: "Chairo Paceño", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-61", categoriaId: "cat-eb-sopas", codigoCorto: "#61", nombre: "Caldo de Pollo Casero", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-62", categoriaId: "cat-eb-sopas", codigoCorto: "#62", nombre: "Crema de Verduras", precioBase: 0, esFavoritoFlash: false },

  // 8. ALMUERZOS — SEGUNDOS (productos de prueba)
  { id: "prod-eb-63", categoriaId: "cat-eb-segundos", codigoCorto: "#63", nombre: "Milanesa de Pollo", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-64", categoriaId: "cat-eb-segundos", codigoCorto: "#64", nombre: "Pollo a la Plancha", precioBase: 0, esFavoritoFlash: true },
  { id: "prod-eb-65", categoriaId: "cat-eb-segundos", codigoCorto: "#65", nombre: "Bife a la Criolla", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-66", categoriaId: "cat-eb-segundos", codigoCorto: "#66", nombre: "Almuerzo Completo (Sopa + Segundo)", precioBase: 0, esFavoritoFlash: false },

  // 9. ÍTEMS REALES ADICIONALES DETECTADOS EN EL CUADERNO DE VENTAS (DIC 2026)
  { id: "prod-eb-67", categoriaId: "cat-eb-dulces", codigoCorto: "#67", nombre: "Brazo Gitano", precioBase: 12, esFavoritoFlash: true },
  { id: "prod-eb-68", categoriaId: "cat-eb-dulces", codigoCorto: "#68", nombre: "Galletas", precioBase: 10, esFavoritoFlash: false },
  { id: "prod-eb-69", categoriaId: "cat-eb-frias", codigoCorto: "#69", nombre: "Botella de Agua", precioBase: 10, esFavoritoFlash: false },
  { id: "prod-eb-70", categoriaId: "cat-eb-frias", codigoCorto: "#70", nombre: "Té Frío / Jamaica Fría", precioBase: 10, esFavoritoFlash: true },

  // 10. ESPECIALES DEL DÍA (precio editable en blanco al seleccionar en caja)
  { id: "prod-eb-esp-01", categoriaId: "cat-eb-esp-bebidas", codigoCorto: "#E1", nombre: "Café Especial", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-esp-02", categoriaId: "cat-eb-esp-bebidas", codigoCorto: "#E2", nombre: "Té Especial", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-esp-03", categoriaId: "cat-eb-esp-desayunos", codigoCorto: "#E3", nombre: "Omelette Especial", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-esp-04", categoriaId: "cat-eb-esp-almuerzos", codigoCorto: "#E4", nombre: "Sopa Especial", precioBase: 0, esFavoritoFlash: false },
  { id: "prod-eb-esp-05", categoriaId: "cat-eb-esp-almuerzos", codigoCorto: "#E5", nombre: "Segundo Especial", precioBase: 0, esFavoritoFlash: false },
];

export const EBEN_EZER_TOPPINGS: ToppingSeed[] = [
  { id: "top-eb-1", nombre: "Huevos (c/u)", precio: 0 },
  { id: "top-eb-2", nombre: "Media Palta", precio: 0 },
  { id: "top-eb-3", nombre: "Porción de Tocino", precio: 0 },
  { id: "top-eb-4", nombre: "Extra Especial", precio: 0 },
];

let readyPromise: Promise<void> | null = null;

async function runBootstrap(): Promise<void> {
  // 1. Esquema base + índices de rendimiento para Turso/libSQL en un solo batch
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS usuarios (
        id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        rol TEXT NOT NULL DEFAULT 'CAJERA',
        pin_4_digitos TEXT NOT NULL,
        activo INTEGER NOT NULL DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS categorias (
        id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        color_semantica TEXT NOT NULL DEFAULT 'orange',
        icono TEXT NOT NULL DEFAULT 'Utensils',
        orden INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE IF NOT EXISTS productos (
        id TEXT PRIMARY KEY,
        categoria_id TEXT NOT NULL REFERENCES categorias(id),
        codigo_corto TEXT NOT NULL,
        nombre TEXT NOT NULL,
        precio_base REAL NOT NULL,
        es_favorito_flash INTEGER NOT NULL DEFAULT 0,
        activo INTEGER NOT NULL DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS toppings_fijos (
        id TEXT PRIMARY KEY,
        nombre TEXT NOT NULL,
        precio REAL NOT NULL,
        activo INTEGER NOT NULL DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS turnos_caja (
        id TEXT PRIMARY KEY,
        fecha_apertura TEXT DEFAULT CURRENT_TIMESTAMP,
        fecha_cierre TEXT,
        cajera_id TEXT NOT NULL REFERENCES usuarios(id),
        fondo_inicial_efectivo REAL NOT NULL DEFAULT 0,
        saldo_efectivo_esperado REAL NOT NULL DEFAULT 0,
        saldo_qr_acumulado REAL NOT NULL DEFAULT 0,
        efectivo_contado_ciego REAL,
        diferencia_efectivo REAL,
        estado TEXT NOT NULL DEFAULT 'ABIERTO'
      )`,
      `CREATE TABLE IF NOT EXISTS ventas (
        id TEXT PRIMARY KEY,
        turno_id TEXT NOT NULL REFERENCES turnos_caja(id),
        nro_ticket INTEGER NOT NULL,
        fecha_hora TEXT DEFAULT CURRENT_TIMESTAMP,
        cajera_id TEXT NOT NULL REFERENCES usuarios(id),
        metodo_pago TEXT NOT NULL,
        monto_efectivo REAL NOT NULL DEFAULT 0,
        monto_qr REAL NOT NULL DEFAULT 0,
        efectivo_recibido REAL NOT NULL DEFAULT 0,
        vuelto_entregado REAL NOT NULL DEFAULT 0,
        subtotal_base REAL NOT NULL DEFAULT 0,
        total_extras REAL NOT NULL DEFAULT 0,
        total_final REAL NOT NULL,
        snapshot_ticket_json TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS movimientos_caja (
        id TEXT PRIMARY KEY,
        turno_id TEXT NOT NULL REFERENCES turnos_caja(id),
        fecha_hora TEXT DEFAULT CURRENT_TIMESTAMP,
        tipo TEXT NOT NULL,
        bolsillo TEXT NOT NULL,
        monto REAL NOT NULL,
        motivo TEXT NOT NULL,
        nota_opcional TEXT,
        registrado_por_id TEXT NOT NULL REFERENCES usuarios(id),
        receptor_id TEXT REFERENCES usuarios(id),
        comprobante_foto_base64_o_url TEXT,
        estado_rendicion TEXT NOT NULL DEFAULT 'NO_APLICA'
      )`,
      `CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS fiados (
        id TEXT PRIMARY KEY,
        turno_id TEXT NOT NULL,
        fecha_hora TEXT DEFAULT CURRENT_TIMESTAMP,
        cliente_nombre TEXT NOT NULL,
        monto REAL NOT NULL,
        detalle_json TEXT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'PENDIENTE',
        fecha_pago TEXT,
        metodo_pago TEXT,
        turno_pago_id TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_turnos_estado_fecha ON turnos_caja(estado, fecha_apertura DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_ventas_turno_fecha ON ventas(turno_id, fecha_hora DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_mov_turno_rendicion ON movimientos_caja(turno_id, estado_rendicion)`,
      `CREATE INDEX IF NOT EXISTS idx_prod_activo_cat ON productos(activo, categoria_id, codigo_corto)`,
      `CREATE INDEX IF NOT EXISTS idx_cat_orden ON categorias(orden)`,
      `CREATE INDEX IF NOT EXISTS idx_fiados_estado ON fiados(estado, fecha_hora DESC)`,
    ],
    "write"
  );

  // 2. Verificar si el catálogo oficial ya fue sincronizado en Turso
  const metaRes = await client.execute({
    sql: `SELECT value FROM app_meta WHERE key = 'catalog_version' LIMIT 1`,
    args: [],
  });

  const currentVersion = metaRes.rows[0]?.value;
  if (currentVersion === CATALOGO_VERSION) {
    return;
  }

  // 3. Sincronización idempotente del equipo real, precios reales Dic 2026 y menú Eben Ezer
  const statements: { sql: string; args: (string | number | null)[] }[] = [
    {
      sql: `INSERT INTO usuarios (id, nombre, rol, pin_4_digitos, activo) VALUES (?, ?, ?, ?, 1)
            ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre, rol = excluded.rol, pin_4_digitos = excluded.pin_4_digitos, activo = 1`,
      args: ["u-admin", "Mirna (Dueña)", "ADMIN", PIN_GENERAL],
    },
    {
      sql: `INSERT INTO usuarios (id, nombre, rol, pin_4_digitos, activo) VALUES (?, ?, ?, ?, 1)
            ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre, rol = excluded.rol, pin_4_digitos = excluded.pin_4_digitos, activo = 1`,
      args: ["u-cajera", "Talyta (Cajera)", "CAJERA", PIN_GENERAL],
    },
    {
      sql: `INSERT INTO usuarios (id, nombre, rol, pin_4_digitos, activo) VALUES (?, ?, ?, ?, 1)
            ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre, rol = excluded.rol, pin_4_digitos = excluded.pin_4_digitos, activo = 1`,
      args: ["u-logistica", "Keny (Operativo)", "LOGISTICA", PIN_GENERAL],
    },
    {
      sql: `INSERT INTO usuarios (id, nombre, rol, pin_4_digitos, activo) VALUES (?, ?, ?, ?, 1)
            ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre, rol = excluded.rol, pin_4_digitos = excluded.pin_4_digitos, activo = 1`,
      args: ["u-juandedios", "Juan de Dios (Operativo)", "LOGISTICA", PIN_GENERAL],
    },
  ];

  for (const cat of EBEN_EZER_CATEGORIAS) {
    statements.push({
      sql: `INSERT INTO categorias (id, nombre, color_semantica, icono, orden)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              nombre = excluded.nombre,
              color_semantica = excluded.color_semantica,
              icono = excluded.icono,
              orden = excluded.orden`,
      args: [cat.id, cat.nombre, cat.colorSemantica, cat.icono, cat.orden],
    });
  }

  // Descartar por completo la carta antigua de demostración (las ventas guardan snapshot JSON, sin FK a productos)
  statements.push({ sql: `DELETE FROM productos WHERE id LIKE 'p-%'`, args: [] });
  statements.push({
    sql: `DELETE FROM categorias WHERE id IN ('cat-1', 'cat-2', 'cat-3', 'cat-4')`,
    args: [],
  });
  statements.push({
    sql: `DELETE FROM toppings_fijos WHERE id LIKE 'top-%' AND id NOT LIKE 'top-eb-%'`,
    args: [],
  });

  // PIN único fijo para todos los usuarios
  statements.push({
    sql: `UPDATE usuarios SET pin_4_digitos = ?`,
    args: [PIN_GENERAL],
  });

  for (const prod of EBEN_EZER_PRODUCTOS) {
    const precioFinal =
      PRECIOS_REALES_DIC[prod.id] ?? PRECIOS_PROVISIONALES[prod.id] ?? prod.precioBase;
    statements.push({
      sql: `INSERT INTO productos (id, categoria_id, codigo_corto, nombre, precio_base, es_favorito_flash, activo)
            VALUES (?, ?, ?, ?, ?, ?, 1)
            ON CONFLICT(id) DO UPDATE SET
              precio_base = CASE WHEN productos.precio_base <= 0 THEN excluded.precio_base ELSE productos.precio_base END`,
      args: [
        prod.id,
        prod.categoriaId,
        prod.codigoCorto,
        prod.nombre,
        precioFinal,
        prod.esFavoritoFlash ? 1 : 0,
      ],
    });
  }

  for (const top of EBEN_EZER_TOPPINGS) {
    statements.push({
      sql: `INSERT INTO toppings_fijos (id, nombre, precio, activo)
            VALUES (?, ?, ?, 1)
            ON CONFLICT(id) DO UPDATE SET
              precio = CASE WHEN toppings_fijos.precio <= 0 THEN excluded.precio ELSE toppings_fijos.precio END`,
      args: [top.id, top.nombre, PRECIOS_PROVISIONALES[top.id] ?? top.precio],
    });
  }

  // Cargar histórico cerrado de diciembre 2026 (01/Dic - 21/Dic) sin alterar el turno abierto actual
  for (const histStmt of buildHistoricoDiciembreStatements()) {
    statements.push(histStmt);
  }

  statements.push({
    sql: `INSERT INTO app_meta (key, value) VALUES ('catalog_version', ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    args: [CATALOGO_VERSION],
  });

  await client.batch(statements, "write");
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = runBootstrap().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}
