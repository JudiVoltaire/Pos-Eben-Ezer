# Historial de Cambios — POS Eben Ezer

## [0.2.0] — 2026-12-23

### Agregado
- **Sección "Especiales" al lado de Cafetería y Almuerzos (`F8` ahora cicla entre las 3 áreas):**
  - Nuevas subcategorías en base de datos (`CATALOGO_VERSION = ebenezer_menu_v6_especiales_y_delivery`):
    - **Bebidas Especiales** (`cat-eb-esp-bebidas`): `#E1` *Café Especial*, `#E2` *Té Especial*
    - **Desayunos Especiales** (`cat-eb-esp-desayunos`): `#E3` *Omelette Especial*
    - **Almuerzos Especiales** (`cat-eb-esp-almuerzos`): `#E4` *Sopa Especial*, `#E5` *Segundo Especial*
  - Tarjetas identificadas con badge **`Precio del día`**, excluidas de alertas de `Sin Precio` en **Carta**.
  - Mini-diálogo rápido **Especial del Día** al seleccionar un especial: inicia siempre **en blanco** para ingresar el precio del día (`> 0 Bs.`), respeta el multiplicador activo y mantiene líneas separadas cuando se agregan a distinto precio.
  - Validación en servidor (`venta-actions.ts`): permite cualquier precio `> 0` **únicamente** en categorías de Especiales, manteniendo bloqueadas las rebajas por debajo del precio oficial en el resto de la carta.
- **Modalidad "Delivery" en el ticket (cargo base Bs. 3.00 editable):**
  - Selector actualizado a **`Local | Llevar | Delivery`** dentro de la barra del ticket.
  - Al elegir **Delivery** se añade automáticamente una fila **`Delivery`** con valor base **Bs. 3.00**, editable directamente desde el ticket para envíos más lejanos. Al volver a **Local** o **Llevar**, el cargo se quita automáticamente.
  - Cálculo y persistencia end-to-end en `registrarVentaFlash`, `snapshot_ticket_json`, tickets en espera (**Espera**), **Fiados** (registro y cobro, retrocompatible con fiados previos), **Cinta Testigo / Historial** (badge `DELIVERY` + línea `+ Delivery`), exportación **CSV**, **Reporte Z / Cierre de Caja** y resumen de **WhatsApp** (renglón informativo `Incluye Delivery: Bs. X.XX`).
- **Edición de movimientos del día (solo con caja abierta):**
  - Nueva acción atómica en servidor `editarMovimientoCaja` (`movimiento-actions.ts`): valida que el turno esté **`ABIERTO`**, actualiza el movimiento y aplica el ajuste neto exacto en `saldo_efectivo_esperado` y `saldo_qr_acumulado` en un único `batch` (soporta cambios de monto, bolsillo `Efectivo ↔ QR/Banco` y sentido `Ingreso ↔ Egreso`), recalcula `estado_rendicion` y registra auditoría `EDICION_MOVIMIENTO` en el webhook testigo.
  - Botón **`Editar`** en cada movimiento del **Turno Actual** dentro de **Historial (`F4`)**, oculto estrictamente en turnos cerrados y en el **Histórico**.
  - Modal **Editar Movimiento del Día** con vista previa del ajuste automático en caja y sincronización inmediata de saldos en cabecera y recibos pendientes.

### Mejorado / Corregido
- **Bootstrap seguro de precios (`src/db/bootstrap.ts`):** `ON CONFLICT(id) DO UPDATE` ahora solo rellena `precio_base` si el registro existente está en `<= 0`, evitando sobrescribir precios editados manualmente en Turso al actualizar `CATALOGO_VERSION`.
- **Constantes compartidas (`src/utils/pos-constants.ts`):** centraliza `ModalidadTicket`, `DELIVERY_DEFAULT_FEE`, `ALMUERZOS_CAT_IDS`, `ESPECIALES_CAT_IDS` e `isEspecialCategoria`.
- Versión actualizada a `0.2.0` en `package.json`.

### Verificación
- `tsc --noEmit`: OK
- `npm run lint`: OK
- `npm run build` (`next build` 16.5.3): OK
- Pruebas E2E en navegador (`1440×900`, `0` errores de consola) y validación en SQLite para Especiales, Delivery y Edición de movimientos con caja abierta / bloqueo en histórico.

---

## [0.1.0] — Base previa (hasta commit `d583874`)

- Catálogo **Cafetería** y **Almuerzos** (Sopas y Segundos), editor de carta/precios protegido por contraseña y precios reales Dic 2026 con histórico 01–21 Dic en Turso.
- Apertura de turno con Efectivo + Banco/QR, QR oficial de cobro (Banco Ganadero), módulo **Caja ±** y equipo real (Mirna, Talyta, Keny, Juan de Dios).
- **Fiados**, **Resumen por Persona**, **Resumen para WhatsApp**, manifest PWA e iconos en Next.js 16.5.3.
