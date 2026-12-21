import "dotenv/config";
import { client } from "./index";
import { ensureDatabaseReady } from "./bootstrap";

export async function seed() {
  console.log("[SEED] Verificando esquema, índices y catálogo Eben Ezer en Turso/SQLite...");
  await ensureDatabaseReady();

  const existingOpen = await client.execute({
    sql: `SELECT id FROM turnos_caja WHERE estado = 'ABIERTO' LIMIT 1`,
    args: [],
  });

  if (existingOpen.rows.length === 0) {
    await client.execute({
      sql: `INSERT INTO turnos_caja (id, cajera_id, fondo_inicial_efectivo, saldo_efectivo_esperado, saldo_qr_acumulado, estado)
            VALUES (?, 'u-cajera', 200, 200, 0, 'ABIERTO')`,
      args: ["turno-activo-1"],
    });
  }

  console.log("[DONE] Catálogo Eben Ezer e índices listos sin pérdida de datos.");
}

if (require.main === module || process.argv[1]?.includes("seed")) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("[ERROR] Error en seed:", err);
      process.exit(1);
    });
}
