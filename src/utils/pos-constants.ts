export type ModalidadTicket = "LOCAL" | "PARA_LLEVAR" | "DELIVERY";

export const DELIVERY_DEFAULT_FEE = 3;

export const ALMUERZOS_CAT_IDS = new Set(["cat-eb-sopas", "cat-eb-segundos"]);

export const ESPECIALES_CAT_IDS = new Set([
  "cat-eb-esp-bebidas",
  "cat-eb-esp-desayunos",
  "cat-eb-esp-almuerzos",
]);

export function isEspecialCategoria(categoriaId: string): boolean {
  return ESPECIALES_CAT_IDS.has(categoriaId) || categoriaId.startsWith("cat-eb-esp-");
}
