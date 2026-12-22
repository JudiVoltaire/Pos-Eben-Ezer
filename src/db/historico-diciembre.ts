export interface HistStatement {
  sql: string;
  args: (string | number | null)[];
}

// Precios reales observados en el cuaderno de ventas de diciembre 2026
// (Los 4 montos variables fueron elegidos entre los dos valores anotados para confirmarlos luego con Mirna)
export const PRECIOS_REALES_DIC: Record<string, number> = {
  // Desayunos Salados
  "prod-eb-01": 30, // Avocado & Ricotta (revuelto guacamole)
  "prod-eb-02": 30, // La Clásica de Palta (palta en rodajas)
  "prod-eb-03": 28, // La Campestre (palta + tocino)
  "prod-eb-04": 26, // Omelette Caprese (espinaca)
  "prod-eb-05": 20, // Omelette Clásico (queso y tomate)
  "prod-eb-06": 30, // Desayuno Proteico
  "prod-eb-07": 26, // Sándwich Pollo Premium (26/28)
  "prod-eb-08": 26, // Sándwich El Artesano (proteico)
  "prod-eb-09": 28, // Sándwich Crujiente (palta y tocino)
  // Desayunos Dulces
  "prod-eb-10": 28, // Tostada Francesa
  "prod-eb-12": 30, // Panqueques
  "prod-eb-13": 30, // Crepas
  "prod-eb-14": 30, // Bowl de Avena
  "prod-eb-15": 15, // Ensalada de Fruta (15/18)
  "prod-eb-18": 12, // Torta de Banana (Porción)
  "prod-eb-20": 8,  // Empanada Integral Queso Ricota
  "prod-eb-21": 7,  // Empanada Integral Queso Criollo
  "prod-eb-24": 15, // Cheesecake
  // Bebidas Calientes
  "prod-eb-27": 8,  // Americano
  "prod-eb-28": 20, // Capuchino (18/20)
  "prod-eb-29": 20, // Mocachino
  "prod-eb-30": 18, // Flat White
  "prod-eb-31": 12, // Café con Leche
  "prod-eb-35": 8,  // Té caliente (8/10)
  // Bebidas Frías
  "prod-eb-37": 20, // Frapuchino (18/20)
  "prod-eb-39": 15, // Jugo de Frutas (Base Agua)
  "prod-eb-40": 20, // Jugo de Frutas (Base Kefir)
  "prod-eb-42": 15, // Piña Colada
  "prod-eb-43": 12, // Kombucha (Botella Pequeña)
  "prod-eb-44": 35, // Kombucha (Botella Grande)
  "prod-eb-45": 10, // Refresco Natural 500ml
  // Productos de la Casa
  "prod-eb-51": 45, // Kefir Artesanal (Botella Grande) (45/50)
  // Nuevos ítems detectados en el cuaderno de ventas
  "prod-eb-67": 12, // Brazo Gitano
  "prod-eb-68": 10, // Galletas
  "prod-eb-69": 10, // Botella de Agua
  "prod-eb-70": 10, // Té Frío / Jamaica Fría
};

interface MovHist {
  suf: string;
  tipo:
    | "INGRESO_INSUMOS"
    | "INGRESO_CAMBIO"
    | "INGRESO_OTRO"
    | "GASTO_INSUMOS"
    | "PAGO_PERSONAL"
    | "GASTO_SERVICIOS"
    | "RETIRO_BOVEDA";
  bolsillo: "EFECTIVO_CAJON" | "QR_BANCO";
  monto: number;
  motivo: string;
  nota?: string;
  receptorId?: string;
}

interface DiaHist {
  fecha: string; // YYYY-MM-DD
  label: string;
  fondoEf: number;
  ventasEf: number;
  ventasQr: number;
  ventasNota?: string;
  movs: MovHist[];
}

const HISTORICO_DICIEMBRE: DiaHist[] = [
  {
    fecha: "2026-12-01",
    label: "Mar 01/Dic",
    fondoEf: 0,
    ventasEf: 1179,
    ventasQr: 500,
    ventasNota: "Resumen cuaderno (sin hoja desglosada EF/QR; QR anotado 500)",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 386, motivo: "Mercado / Insumos 01/Dic", nota: "Gas 74, Huevo 50+50, Limón 10, Bolígrafo 2, Aceite 42, Harina 10, Manzana 30+20, Gualele 20, Café 46, Yogur 25, Mirna 7" },
      { suf: "2", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 40, motivo: "Almuerzo Mirna", receptorId: "u-admin" },
      { suf: "3", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 207, motivo: "Retiro Mirna", receptorId: "u-admin" },
    ],
  },
  {
    fecha: "2026-12-02",
    label: "Mié 02/Dic",
    fondoEf: 0,
    ventasEf: 433,
    ventasQr: 565,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 376, motivo: "Mercado / Insumos 02/Dic", nota: "Bolsas 16, Harina 100, Fruta p/roscón 18, Leche 150, Paltas 20, Frutas 72" },
      { suf: "2", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 36, motivo: "Refrigerio Mirna", receptorId: "u-admin" },
      { suf: "3", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 20, motivo: "Pago - Sergio" },
      { suf: "4", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 40, motivo: "Almuerzo Mirna", receptorId: "u-admin" },
      { suf: "5", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 30, motivo: "Retiro Mirna", receptorId: "u-admin" },
    ],
  },
  {
    fecha: "2026-12-03",
    label: "Jue 03/Dic",
    fondoEf: 0,
    ventasEf: 716,
    ventasQr: 265,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 130, motivo: "Mercado / Insumos 03/Dic", nota: "Acelga 5, Pepino 5, Limón 10, Cúrcuma 10, Uvas 20, Clavo 5, Leche 75" },
      { suf: "2", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 400, motivo: "Retiro Mirna", receptorId: "u-admin" },
      { suf: "3", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 40, motivo: "Almuerzo Mirna", receptorId: "u-admin" },
      { suf: "4", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 10, motivo: "Buñuelo", receptorId: "u-admin" },
    ],
  },
  {
    fecha: "2026-12-04",
    label: "Vie 04/Dic",
    fondoEf: 300,
    ventasEf: 284,
    ventasQr: 398,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 116, motivo: "Mercado / Insumos 04/Dic", nota: "Gualele 16, Huevo 44, Palta 20, Jabón 8, Lavandina 13, Araty 15" },
      { suf: "2", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 100, motivo: "Pago - Vanes" },
      { suf: "3", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 30, motivo: "Engrampadora" },
      { suf: "4", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 50, motivo: "Almuerzo Mirna", receptorId: "u-admin" },
      { suf: "5", tipo: "GASTO_SERVICIOS", bolsillo: "QR_BANCO", monto: 140, motivo: "Arreglo moto (QR)" },
    ],
  },
  {
    fecha: "2026-12-05",
    label: "Sáb 05/Dic",
    fondoEf: 300,
    ventasEf: 466,
    ventasQr: 248,
    ventasNota: "Suma verificada EF 466 + QR 248 = 714 (cuaderno decía 689)",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 322, motivo: "Mercado / Insumos 05/Dic", nota: "Aceite oliva 150, Espinaca 5, Perejil 2, Pimentón 5, Pan molde x6 84, Pepino 10, Manzana 20, Remolacha 12, Linaza 24, Plátano verde 10" },
    ],
  },
  {
    fecha: "2026-12-07",
    label: "Lun 07/Dic",
    fondoEf: 300,
    ventasEf: 706,
    ventasQr: 320,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 207, motivo: "Mercado / Insumos 07/Dic (EF)", nota: "Huevos 2mpl 45, Banana 1doc 15, Café 25, Limón 10, Aceite 42, Jamaica 2u 20, Mangas 18, Pollo 32" },
      { suf: "2", tipo: "GASTO_INSUMOS", bolsillo: "QR_BANCO", monto: 75, motivo: "Leche (QR)" },
      { suf: "3", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 160, motivo: "Mercado 07/Dic (sin detalle)" },
      { suf: "4", tipo: "RETIRO_BOVEDA", bolsillo: "QR_BANCO", monto: 40, motivo: "Almuerzo (QR)", receptorId: "u-admin" },
      { suf: "5", tipo: "PAGO_PERSONAL", bolsillo: "QR_BANCO", monto: 20, motivo: "Pago - Juan Diego (QR)" },
      { suf: "6", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 240, motivo: "WiFi" },
    ],
  },
  {
    fecha: "2026-12-08",
    label: "Mar 08/Dic",
    fondoEf: 300,
    ventasEf: 339,
    ventasQr: 400,
    ventasNota: "Nota cuaderno: debe Carla; se dio 10 Bs. a Kenny",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 355, motivo: "Mercado / Insumos 08/Dic", nota: "Café 25, Leche PIL 72, Detergente 28, Harina 1@ 100, Jamaica 10, Huevos 30, Levadura 15, Leche vaca 75" },
      { suf: "2", tipo: "GASTO_INSUMOS", bolsillo: "QR_BANCO", monto: 67, motivo: "Plásticos (QR)" },
      { suf: "3", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 20, motivo: "Gasolina" },
      { suf: "4", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 25.5, motivo: "Remedio y personal", receptorId: "u-admin" },
      { suf: "5", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 27, motivo: "Retiro Mirna", receptorId: "u-admin" },
    ],
  },
  {
    fecha: "2026-12-09",
    label: "Mié 09/Dic",
    fondoEf: 300,
    ventasEf: 387,
    ventasQr: 333,
    ventasNota: "Incluye pago desayuno Carla Bs. 53",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 158, motivo: "Mercado / Insumos 09/Dic", nota: "Tomate 6, Leche PIL 5u 60, Azúcar 3kg 21, Huevo 30, Bolsas 2u 16, Servilletas 25" },
      { suf: "2", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 25, motivo: "Gasolina" },
      { suf: "3", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 350, motivo: "Luz" },
      { suf: "4", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 205, motivo: "Agua" },
      { suf: "5", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 50, motivo: "Pago - Sergio" },
    ],
  },
  {
    fecha: "2026-12-10",
    label: "Jue 10/Dic",
    fondoEf: 300,
    ventasEf: 280,
    ventasQr: 653,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "QR_BANCO", monto: 75, motivo: "Leche (QR)" },
      { suf: "2", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 145, motivo: "Mercado / Insumos 10/Dic", nota: "Café 25, Perejil 5, Sésamo 1kg 20, Huevos 2mpl 70, Palta 25" },
      { suf: "3", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 10, motivo: "Medicamentos", receptorId: "u-admin" },
      { suf: "4", tipo: "RETIRO_BOVEDA", bolsillo: "QR_BANCO", monto: 50, motivo: "Almuerzo Mirna (QR)", receptorId: "u-admin" },
      { suf: "5", tipo: "RETIRO_BOVEDA", bolsillo: "QR_BANCO", monto: 10, motivo: "Retiro Mirna (QR)", receptorId: "u-admin" },
      { suf: "6", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 40, motivo: "Caja 35 + Rozón 5" },
      { suf: "7", tipo: "PAGO_PERSONAL", bolsillo: "QR_BANCO", monto: 400, motivo: "Pago - Venito / Verito (QR)" },
      { suf: "8", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 42, motivo: "Pago - Sergio" },
    ],
  },
  {
    fecha: "2026-12-11",
    label: "Vie 11/Dic",
    fondoEf: 300,
    ventasEf: 565,
    ventasQr: 743,
    ventasNota: "Cuaderno suma 1,344 (EF 565 + QR 743 = 1,308). Incluye Caja cumpleañera 230 QR",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 192, motivo: "Mercado / Insumos 11/Dic", nota: "Queso 1kg 34, Huevo 1mpl 26, Tocino 39, Pan 30, Cebolla 28, Café 25, Limón 10" },
      { suf: "2", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 72, motivo: "Mirna 22 + Alm. Mirna 50", receptorId: "u-admin" },
      { suf: "3", tipo: "GASTO_SERVICIOS", bolsillo: "QR_BANCO", monto: 200, motivo: "A cuenta alquiler (QR)" },
      { suf: "4", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 25, motivo: "Gasolina" },
      { suf: "5", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 80, motivo: "Adornos" },
    ],
  },
  {
    fecha: "2026-12-12",
    label: "Sáb 12/Dic",
    fondoEf: 300,
    ventasEf: 260,
    ventasQr: 208,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 112.5, motivo: "Leche 22.50 + Adquisiciones 90" },
      { suf: "2", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 15, motivo: "Taxi" },
      { suf: "3", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 10, motivo: "Retiro Mirna", receptorId: "u-admin" },
    ],
  },
  {
    fecha: "2026-12-13",
    label: "Dom 13/Dic",
    fondoEf: 0,
    ventasEf: 0,
    ventasQr: 0,
    ventasNota: "Solo registro de compras de domingo (cerrado a ventas)",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 141, motivo: "Compras Domingo 13/Dic", nota: "Gualele 15, Manzanas 10, Tomate 7.50, Pepino 5, Limón 5, Café 50, Zanahoria 6, Uva 20, Frutillas 12.50, Lavandina 10" },
    ],
  },
  {
    fecha: "2026-12-14",
    label: "Lun 14/Dic",
    fondoEf: 300,
    ventasEf: 539,
    ventasQr: 655,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 193, motivo: "Mercado / Insumos 14/Dic (EF)", nota: "Perejil 5, Acelga 5, Huevo 2mpl 56, Queso 30, Bananas 1doc 10, Café 25, Talonario 12, Pollo 50" },
      { suf: "2", tipo: "GASTO_INSUMOS", bolsillo: "QR_BANCO", monto: 45, motivo: "Leche vaca (QR)" },
      { suf: "3", tipo: "RETIRO_BOVEDA", bolsillo: "QR_BANCO", monto: 50, motivo: "Almuerzo Mirna (QR)", receptorId: "u-admin" },
      { suf: "4", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 30, motivo: "Efectivo Mirna", receptorId: "u-admin" },
      { suf: "5", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 50, motivo: "Adelanto - Leydi" },
      { suf: "6", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 22, motivo: "Greda 5 + Gasolina 17" },
      { suf: "7", tipo: "PAGO_PERSONAL", bolsillo: "QR_BANCO", monto: 100, motivo: "Pago - Norma (repostería, QR)" },
    ],
  },
  {
    fecha: "2026-12-15",
    label: "Mar 15/Dic",
    fondoEf: 243,
    ventasEf: 505,
    ventasQr: 477,
    ventasNota: "Cuaderno egresos decía 1,078 - 878 = 500; hoja ventas corrige egreso a 844.50",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 247.5, motivo: "Mercado / Insumos 15/Dic (EF)", nota: "Café 24, Avena 18, Bolsas 6, Azúcar 16, Cucharas 8, Papel hig. 12.50, Ace 4, Leche PIL 64, Espinacas 3, Huevo 28, Aceite 42, Pan molde 15 + dif." },
      { suf: "2", tipo: "GASTO_INSUMOS", bolsillo: "QR_BANCO", monto: 75, motivo: "Leche vaca (QR)" },
      { suf: "3", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 72, motivo: "Caja 57 + Greda 5 + Flores 10" },
      { suf: "4", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 100, motivo: "Saldo - Venito" },
      { suf: "5", tipo: "PAGO_PERSONAL", bolsillo: "QR_BANCO", monto: 275, motivo: "Saldo - Leydi (QR)" },
      { suf: "6", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 75, motivo: "Desayunos", receptorId: "u-admin" },
    ],
  },
  {
    fecha: "2026-12-16",
    label: "Mié 16/Dic",
    fondoEf: 300,
    ventasEf: 212,
    ventasQr: 642,
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "QR_BANCO", monto: 161, motivo: "Mercado / Insumos 16/Dic (QR)", nota: "Huevo 2mpl 56, Manzana 20, Papaya 10, Leche vaca 75" },
      { suf: "2", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 237, motivo: "Mercado / Insumos 16/Dic (EF)", nota: "Queso 36, Mantequilla 165, Harina arroz 16, Yogurt griego 10, Manzana 10" },
      { suf: "3", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 19, motivo: "Vasos 9 + Pilas 10" },
      { suf: "4", tipo: "PAGO_PERSONAL", bolsillo: "QR_BANCO", monto: 400, motivo: "Pago - Juan de Dios (QR)", receptorId: "u-juandedios" },
    ],
  },
  {
    fecha: "2026-12-17",
    label: "Jue 17/Dic",
    fondoEf: 300,
    ventasEf: 411,
    ventasQr: 471,
    ventasNota: "En cuaderno egresos dice 898 (+16 vs hoja ventas 882)",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 65, motivo: "Mercado / Insumos 17/Dic", nota: "Paltas 20, Pan molde 45" },
      { suf: "2", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 42, motivo: "Merienda 32 + Pilas 10" },
      { suf: "3", tipo: "RETIRO_BOVEDA", bolsillo: "QR_BANCO", monto: 75, motivo: "Almuerzos (QR)", receptorId: "u-admin" },
      { suf: "4", tipo: "PAGO_PERSONAL", bolsillo: "QR_BANCO", monto: 265, motivo: "Pago - Juan de Dios (QR)", receptorId: "u-juandedios" },
      { suf: "5", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 250, motivo: "A cuenta - Talyta", receptorId: "u-cajera" },
      { suf: "6", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 100, motivo: "Pago - Norma" },
    ],
  },
  {
    fecha: "2026-12-18",
    label: "Vie 18/Dic",
    fondoEf: 300,
    ventasEf: 549,
    ventasQr: 257,
    ventasNota: "Cuaderno suma Sobra 96 -> 902 - 536 = 366",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 264, motivo: "Mercado / Insumos 18/Dic", nota: "Leche 64+63, Apto 8, Limón 10, Lechuga 5, Café 44, Pan 70" },
      { suf: "2", tipo: "RETIRO_BOVEDA", bolsillo: "EFECTIVO_CAJON", monto: 77, motivo: "Mirna 30 + Almuerzo 47", receptorId: "u-admin" },
      { suf: "3", tipo: "GASTO_SERVICIOS", bolsillo: "EFECTIVO_CAJON", monto: 45, motivo: "Eléctrico" },
      { suf: "4", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 100, motivo: "Pago - Sergio" },
      { suf: "5", tipo: "PAGO_PERSONAL", bolsillo: "EFECTIVO_CAJON", monto: 50, motivo: "Pago - Norma" },
    ],
  },
  {
    fecha: "2026-12-19",
    label: "Sáb 19/Dic",
    fondoEf: 300,
    ventasEf: 94,
    ventasQr: 232,
    ventasNota: "Ventas EF 94 + QR 232 = 326 (+6 = 332 en hoja lunes 21)",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 150, motivo: "Mercado Sábado 19/Dic", nota: "Huevo 26, Colgador 25, Paltas 70, Espinaca 5, Pepinos 10, Pimentón 3, Tomate 6, Gualele 15" },
    ],
  },
  {
    fecha: "2026-12-21",
    label: "Lun 21/Dic",
    fondoEf: 300,
    ventasEf: 411,
    ventasQr: 250,
    ventasNota: "Ventas EF 411 + QR 250 = 661 (+24 sobra QR = 685)",
    movs: [
      { suf: "1", tipo: "GASTO_INSUMOS", bolsillo: "EFECTIVO_CAJON", monto: 266.5, motivo: "Mercado / Insumos 21/Dic", nota: "Queso 35, Perejil 5, Huevos 52, Harina 90, Chayote 10, Gualele 13, Leche PIL 31.50, Pan molde 30" },
    ],
  },
];

export function buildHistoricoDiciembreStatements(): HistStatement[] {
  const stmts: HistStatement[] = [];

  for (const d of HISTORICO_DICIEMBRE) {
    const turnoId = `hist-turno-${d.fecha}`;
    const totalVentas = +(d.ventasEf + d.ventasQr).toFixed(2);
    const egrEf = d.movs
      .filter((m) => m.bolsillo === "EFECTIVO_CAJON")
      .reduce((s, m) => s + m.monto, 0);
    const egrQr = d.movs
      .filter((m) => m.bolsillo === "QR_BANCO")
      .reduce((s, m) => s + m.monto, 0);
    const saldoEf = +(d.fondoEf + d.ventasEf - egrEf).toFixed(2);
    const saldoQr = +(d.ventasQr - egrQr).toFixed(2);

    stmts.push({
      sql: `INSERT OR IGNORE INTO turnos_caja (
              id, fecha_apertura, fecha_cierre, cajera_id,
              fondo_inicial_efectivo, saldo_efectivo_esperado, saldo_qr_acumulado,
              efectivo_contado_ciego, diferencia_efectivo, estado
            ) VALUES (?, ?, ?, 'u-cajera', ?, ?, ?, ?, 0, 'CERRADO')`,
      args: [
        turnoId,
        `${d.fecha}T08:00:00.000Z`,
        `${d.fecha}T20:00:00.000Z`,
        d.fondoEf,
        saldoEf,
        saldoQr,
        saldoEf,
      ],
    });

    if (totalVentas > 0) {
      const metodo = d.ventasEf > 0 && d.ventasQr > 0 ? "MIXTO" : d.ventasQr > 0 ? "QR" : "EFECTIVO";
      const snap = JSON.stringify({
        nroTicket: 1,
        fechaHora: `${d.fecha}T19:30:00.000Z`,
        cajeraId: "u-cajera",
        metodoPago: metodo,
        montoEfectivo: d.ventasEf,
        montoQr: d.ventasQr,
        efectivoRecibido: d.ventasEf,
        vueltoEntregado: 0,
        modalidad: "LOCAL",
        clienteNombre: d.label,
        subtotalBase: totalVentas,
        totalExtras: 0,
        totalFinal: totalVentas,
        items: [
          {
            productoId: "hist",
            nombre: `Resumen Ventas ${d.label}${d.ventasNota ? ` (${d.ventasNota})` : ""}`,
            precioBase: totalVentas,
            extrasFijos: [],
            extrasLibres: [],
            totalItem: totalVentas,
          },
        ],
      });

      stmts.push({
        sql: `INSERT OR IGNORE INTO ventas (
                id, turno_id, nro_ticket, fecha_hora, cajera_id,
                metodo_pago, monto_efectivo, monto_qr,
                efectivo_recibido, vuelto_entregado,
                subtotal_base, total_extras, total_final, snapshot_ticket_json
              ) VALUES (?, ?, 1, ?, 'u-cajera', ?, ?, ?, ?, 0, ?, 0, ?, ?)`,
        args: [
          `hist-venta-${d.fecha}`,
          turnoId,
          `${d.fecha}T19:30:00.000Z`,
          metodo,
          d.ventasEf,
          d.ventasQr,
          d.ventasEf,
          totalVentas,
          totalVentas,
          snap,
        ],
      });
    }

    for (const m of d.movs) {
      stmts.push({
        sql: `INSERT OR IGNORE INTO movimientos_caja (
                id, turno_id, fecha_hora, tipo, bolsillo, monto,
                motivo, nota_opcional, registrado_por_id, receptor_id,
                estado_rendicion
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'u-cajera', ?, 'RESPALDADO')`,
        args: [
          `hist-mov-${d.fecha}-${m.suf}`,
          turnoId,
          `${d.fecha}T14:00:00.000Z`,
          m.tipo,
          m.bolsillo,
          m.monto,
          m.motivo,
          m.nota || null,
          m.receptorId || "u-cajera",
        ],
      });
    }
  }

  return stmts;
}
