"use server";

import { db, client } from "@/db";
import { categorias, productos, toppingsFijos } from "@/db/schema";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

// Contraseña fija del editor de precios (verificada SOLO en el servidor, sin opción de edición por ahora)
const PASSWORD_EDITOR = "24102006";
const ERROR_PASSWORD = "Contraseña incorrecta.";

function passwordValida(password: string | undefined): boolean {
  return typeof password === "string" && password === PASSWORD_EDITOR;
}

export async function obtenerCartaCompleta(password: string) {
  if (!passwordValida(password)) return { success: false, error: ERROR_PASSWORD };
  try {
    await ensureDatabaseReady();
    const [cats, prods, tops] = await Promise.all([
      db.select().from(categorias).orderBy(asc(categorias.orden)),
      db.select().from(productos).orderBy(asc(productos.codigoCorto)),
      db.select().from(toppingsFijos).orderBy(asc(toppingsFijos.nombre)),
    ]);

    return { success: true, categorias: cats, productos: prods, toppingsFijos: tops };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error al cargar la carta" };
  }
}

export interface ProductoUpdateInput {
  id: string;
  nombre: string;
  codigoCorto: string;
  precioBase: number;
  esFavoritoFlash: boolean;
  activo: boolean;
}

export interface ToppingUpdateInput {
  id: string;
  nombre: string;
  precio: number;
  activo: boolean;
}

export async function guardarCambiosCarta(input: {
  password: string;
  productos: ProductoUpdateInput[];
  toppings: ToppingUpdateInput[];
}) {
  if (!passwordValida(input.password)) return { success: false, error: ERROR_PASSWORD };
  try {
    await ensureDatabaseReady();

    const statements: { sql: string; args: (string | number)[] }[] = [];

    for (const p of input.productos) {
      const precio = Math.max(0, +(Number(p.precioBase) || 0).toFixed(2));
      const codigo = p.codigoCorto.trim() || "#00";
      const nombre = p.nombre.trim();
      if (!nombre) continue;

      statements.push({
        sql: `UPDATE productos
              SET nombre = ?, codigo_corto = ?, precio_base = ?, es_favorito_flash = ?, activo = ?
              WHERE id = ?`,
        args: [nombre, codigo, precio, p.esFavoritoFlash ? 1 : 0, p.activo ? 1 : 0, p.id],
      });
    }

    for (const t of input.toppings) {
      const precio = Math.max(0, +(Number(t.precio) || 0).toFixed(2));
      const nombre = t.nombre.trim();
      if (!nombre) continue;

      statements.push({
        sql: `UPDATE toppings_fijos SET nombre = ?, precio = ?, activo = ? WHERE id = ?`,
        args: [nombre, precio, t.activo ? 1 : 0, t.id],
      });
    }

    if (statements.length > 0) {
      await client.batch(statements, "write");
    }

    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error al guardar cambios en Turso" };
  }
}

export async function crearProductoCarta(input: {
  password: string;
  categoriaId: string;
  codigoCorto: string;
  nombre: string;
  precioBase: number;
  esFavoritoFlash?: boolean;
}) {
  if (!passwordValida(input.password)) return { success: false, error: ERROR_PASSWORD };
  try {
    await ensureDatabaseReady();
    const nombre = input.nombre.trim();
    if (!nombre) return { success: false, error: "El nombre del producto es obligatorio." };

    const precio = Math.max(0, +(Number(input.precioBase) || 0).toFixed(2));
    const raw = input.codigoCorto.trim();
    const codigo = raw.startsWith("#") ? raw : `#${raw || "99"}`;
    const id = `prod-eb-custom-${crypto.randomUUID().slice(0, 8)}`;

    await db.insert(productos).values({
      id,
      categoriaId: input.categoriaId,
      codigoCorto: codigo,
      nombre,
      precioBase: precio,
      esFavoritoFlash: Boolean(input.esFavoritoFlash),
      activo: true,
    });

    revalidatePath("/");
    return { success: true, id };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Error al crear producto" };
  }
}
