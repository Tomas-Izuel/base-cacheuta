# Entrega 1 — Firmas de controllers y actions (R1 a R4)

Fuente única para backend y frontend. Los `fieldErrors` usan la ruta completa del campo
(`"extras.0.quantity"`), armados por `invalidInput` en `action-result.ts`. Tipos de `src/models/types.ts`, esquemas de
`src/models/*.schema.ts`. Las actions reciben los **valores crudos** del formulario
(`z.input<typeof schema>`), validan en el servidor con el mismo esquema y devuelven
`ActionResult`; después de mutar llaman a `refresh()`. Toda lectura y toda action empiezan con
`requireRole('admin')`. Si una firma tiene que cambiar, se avisa en el log de la tarea.

## R1 · Ajustes (`settings.controller.ts`, `settings.actions.ts`) — hecho en T8

```ts
listActivities(): Promise<Activity[]>
listExtras(): Promise<Extra[]>
listSeasons(): Promise<(Season & { slots: (ScheduleSlot & { activityName: string })[] })[]>
listAccounts(): Promise<Account[]>
saveActivity(input: ActivityInput, id?: number): Promise<ActionResult<{ id: number }>>
saveExtra(input: ExtraInput, id?: number): Promise<ActionResult<{ id: number }>>
saveSeason(input: SeasonInput, id?: number): Promise<ActionResult<{ id: number }>>
saveAccount(input: AccountInput, id?: number): Promise<ActionResult<{ id: number }>>
setActivityActive(id: number, active: boolean): Promise<ActionResult>
setExtraActive(id: number, active: boolean): Promise<ActionResult>
setAccountActive(id: number, active: boolean): Promise<ActionResult>
addScheduleSlot(input: ScheduleSlotInput): Promise<ActionResult<{ id: number }>>
removeScheduleSlot(id: number): Promise<ActionResult>
deleteSeason(id: number): Promise<ActionResult>
```

## R2 · Día, calendario y reservas

```ts
// src/controllers/schedule.controller.ts
getDay(date: string): Promise<DaySchedule>                 // RPC day_schedule
getCalendar(month: string /* YYYY-MM */): Promise<CalendarDay[]>   // RPC calendar_range del mes

// src/controllers/bookings.controller.ts
getBookingFormData(date: string): Promise<{
  activities: Activity[];          // activas
  extras: Extra[];                 // activos
  slots: Pick<DaySlot, "activityId" | "startTime" | "capacity" | "occupied">[];  // del día, para "lugares libres"
}>
getBooking(id: number): Promise<BookingDetail | null>      // incluye extras y pagos (con createdByName); null → notFound()

// src/controllers/bookings.actions.ts
createBooking(input: BookingInput, force?: boolean): Promise<ActionResult<{ id: number }>>
  // capacity_exceeded → { ok: false, code: "capacity_exceeded", detail: { capacity, occupied, requested }, message }
setBookingStatus(
  id: number,
  status: "confirmed" | "done" | "no_show" | "cancelled",
  input?: CancelBookingInput,      // motivo opcional al cancelar
  force?: boolean,
): Promise<ActionResult>
```

## R3 · Pagos

```ts
// src/controllers/payments.actions.ts
registerPayment(bookingId: number, formData: FormData): Promise<ActionResult<{ id: number }>>
  // FormData: paidOn, method, accountId ("" si no hay), covered, hasDiscount ("true"/"on"; ausente = false),
  // discountPercent, receipt (archivo opcional; 0 bytes = sin archivo), notes.
  // Ocultar el formulario en reservas canceladas (si no, el archivo queda huérfano).
  // exceeds_balance → fieldErrors.covered: "El saldo es $ X. Cargá un monto igual o menor."
voidPayment(paymentId: number, input: VoidPaymentInput): Promise<ActionResult>
getReceiptUrl(paymentId: number): Promise<ActionResult<{ url: string }>>   // firmada, 60 segundos
```

## R4 · Guías

```ts
// src/controllers/guides.controller.ts
listGuides(): Promise<{
  guides: (Guide & { userName: string | null })[];       // activos primero, después por nombre
  linkableUsers: { id: string; fullName: string }[];     // activos, rol guide o guide_lead, sin guía vinculado
}>
getGuideCounts(date: string): Promise<{
  counts: (GuideCount & { guideName: string })[];        // renglones del día, incluidos los de guías hoy inactivos
  guides: { id: number; fullName: string }[];            // solo activos, para cargar
  activities: { id: number; name: string; guideRateCents: number }[];  // activas y con tarifa > 0
}>
getSettlement(until: string): Promise<GuideSettlement[]>  // RPC guide_settlement
listGuidePayments(guideId: number): Promise<GuidePaymentRow[]>   // últimos 50
  // GuidePaymentRow = GuidePayment & { createdByName, voidedByName } (exportado de guides.model.ts, solo el tipo)
  // getGuideCounts y getSettlement lanzan si la fecha es inválida: la página valida antes con isCalendarDate.
  // Al editar un guía con usuario, ese usuario no está en linkableUsers: la vista lo suma con guide.userId/userName.

// src/controllers/guides.actions.ts
saveGuide(input: GuideInput, id?: number): Promise<ActionResult<{ id: number }>>
setGuideActive(id: number, active: boolean): Promise<ActionResult>
addGuideCount(input: GuideCountInput): Promise<ActionResult<{ id: number }>>
updateGuideCount(id: number, runs: number): Promise<ActionResult>
deleteGuideCount(id: number): Promise<ActionResult>
payGuide(input: PayGuideInput): Promise<ActionResult<{ id: number }>>
  // amount_changed → { ok: false, code: "amount_changed", detail: { amount } }: la vista recarga el pendiente
voidGuidePayment(id: number, input: VoidGuidePaymentInput): Promise<ActionResult>
```
