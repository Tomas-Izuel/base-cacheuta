# 02 · Frontend (T3)

Estado: hecho. `pnpm typecheck` limpio; `pnpm lint` sin errores (quedan 3 warnings viejos en `.impeccable/comps/balance-comp.mjs`, ajenos).
No se escribieron tests. Ninguna vista importa modelos para leer datos (solo esquemas y tipos, como el resto del repo); ninguna calcula comisiones.

## Archivos

- Guías: `src/views/guides/guide-dialog.tsx` (campo "Alias o CBU"), `guide-row.tsx` (alias o Badge "Falta alias o CBU").
- Folleteros (nuevo): `src/views/promoters/{promoters-view,promoter-row,promoter-dialog,commission-rule}.tsx|ts`,
  `src/app/(panel)/ajustes/folleteros/{page,error}.tsx`, pestaña en `src/views/panel/settings-nav.tsx`.
  `commission-rule.ts` es el único lugar que arma "$ 5.000 por reserva" / "10 % de la actividad" (lo usan fila, cobro y detalle).
- Liquidación parametrizada por tipo (`"guide" | "promoter"`), sin copiar nada:
  `settlement-kind.ts` (tipo, fila común `SettlementRow`, `SETTLEMENT_COPY` con los rótulos), `settlement-table.tsx` (ahora recibe `kind`, `rows`, `totals {pendingCents,count,owed}`),
  `pay-guide-dialog.tsx` renombrado a `pay-dialog.tsx` (`PayButton`; elige `payGuide`/`payPromoter` por `kind`), `void-payment-dialog.tsx` (elige la action de anular),
  `guide-search.tsx` (prop `kind` opcional, por defecto guía; lo sigue usando `count-list.tsx`), `settlement-view.tsx` (adapta cada liquidación a la fila común; el cuaderno de guías y la nueva `CommissionSheet`).
  `src/app/(panel)/guias/liquidacion/page.tsx` lee `getSettlement` y `getPromoterSettlement` en paralelo.
- Cobro: `src/views/payments/payment-form.tsx`, `collect-payment.tsx`, `payment-list.tsx`. `booking-props.ts` suma `promoters` (activos).
- Reserva: `src/views/bookings/booking-commission.tsx` (nuevo) y `booking-detail-view.tsx`.
- Balance: `categories.tsx` (`comisiones`, ícono Handshake), `globals.css` (`--category-comisiones: #ff9a62`, naranja, distinto de los ocho), `expenses-view.tsx`, `income-view.tsx`, `results-view.tsx`, `flow-card.tsx`, `add-expense-dialog.tsx`.
- Briefs: `.impeccable/surfaces/` de liquidación y de reserva.

## Contratos consumidos

`payoutSchema`/`PayoutInput` (`payeeId`), `payGuide`, `payPromoter`, `voidGuidePayment`, `voidPromoterPayment`, `savePromoter`, `setPromoterActive`,
`setBookingCommission(id, {promoterId} | null)`, `listPromoters`, `getPromoterSettlement`, `promoterSchema`, `bookingCommissionSchema`,
`resolveDiscount`/`DISCOUNT_MODES` (única cuenta del descuento, también en la vista previa), `percentText`, `FinanceSummary.pendingCents/pendingPercent/pendingGuideCents/pendingPromoterCents`, `series[].pendingCents`.

## Comportamientos (por tarea de 01-tasks.md, T3)

- Guías: "Alias o CBU" obligatorio en el diálogo (error bajo el campo). Fila: alias, o "Falta alias o CBU". Pagar por Transferencia: "Transferir a <alias>" en 24 px con "Copiar" (toast "Copiado."); sin alias, aviso con link a Ajustes → Guías; el error del servidor `payout_account_missing` cae bajo el medio. En efectivo no se muestra nada. Historial: "Transferencia a <alias>".
- Folleteros: lista, alta, edición y `ActiveSwitch` (nunca se borran). "¿Cómo cobra?" con dos opciones; el campo cambia entre `MoneyField` y porcentaje entero, y cambiar de modo lo vacía y borra el error viejo. La fila muestra teléfono, alias y la regla.
- Liquidación: bloque "Folleteros" solo si hay alguno (sin folleteros, igual que antes: no aparecen los h2 "Guías"/"Folleteros"). Misma tabla, mismo pago y misma anulación. Detalle del folletero: comisiones pendientes con día, actividad, día de la salida, "Reserva n.º" (link) y monto, total abajo; si son más de 200, lo dice. Sin titular. `amount_changed` refresca y dice "Se cargaron comisiones nuevas. Revisá el total antes de pagar."
- Cobro, descuento: botones `aria-pressed` Porcentaje / Monto fijo / Valor final (por defecto Porcentaje). Un campo con rótulo cambiable; cambiar de modo lo vacía y limpia el error. Línea `aria-live`: "Descuento $ 5.000 (15,2 %) · A cobrar $ 28.000".
- Cobro, comisión: casilla "Esta reserva vino por un folletero" solo si la reserva no tiene comisión y hay folleteros activos; tildada, Select "¿Quién la trajo?" con la regla como hint ("Cobra $ 5.000 por reserva"). Destildada, el pago va sin comisión aunque quede uno elegido (lo garantiza el esquema). Si la reserva ya tiene comisión: línea de solo lectura "Comisión: <folletero> · $ X".
- Reserva: bloque de comisión junto a los pagos. Con comisión: folletero, monto y "Pendiente de pago" / "Ya pagada"; Cambiar y Quitar solo mientras no esté pagada (Quitar pide confirmación). Sin comisión y con un pago vigente: "Agregar comisión". Visible también en canceladas. Los errores `commission_settled` / `commission_needs_payment` salen como mensaje del diálogo.
- Lista de pagos: "Descuento $ X (15,2 %). Cubre $ Y de la reserva."
- Balance: categoría Comisiones; egresos con "Pago a guía: X" / "Comisión de folletero: X" + "Transferencia a <cuenta>" y link a Liquidación (no se anulan desde ahí); hint en el formulario de egreso; ingresos con Descuento en pesos y el % chico debajo (celular: "Con $ X de descuento"); banda gris y tooltips dicen "Por pagar a guías y folleteros" con `pendingCents`/`pendingPercent`; el aviso de Resultados desglosa guías y folleteros.

## Visibilidad por rol y a11y

Todo es de rol administración (las páginas llaman `requireRole("admin")`; las actions lo vuelven a verificar). Cada input nuevo lleva error debajo con `aria-describedby`/`aria-invalid` (vía `FormField`); los grupos de opciones son `fieldset`/`role=group` con leyenda; objetivos de 44 px o más.

## Diferido / avisos

- `DESIGN.md` sigue diciendo "ocho categorías" y no lista `--category-comisiones` (no era un archivo de este carril): actualizarlo desde el hilo principal.
- Sin primitiva nueva en `src/views/shared/` ni cambios en `src/components/ui/`.
- No se probó en navegador (360 px, teclado): revisar a mano las tres opciones de descuento en celular y la casilla de comisión (Checkbox de Base UI dentro de un `label`).
