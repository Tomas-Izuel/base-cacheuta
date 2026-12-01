import type { DayViewData } from "./day-view";

// shortcut: datos FICTICIOS para fijar la dirección visual antes de que exista la base.
// T12 reemplaza esto por el controller del día y borra este archivo.
export function sampleDay(date: string, today: string): DayViewData {
  return {
    date,
    today,
    totals: { departures: 5, passengers: 47, toCollectCents: 41250000, toReview: 2 },
    attention: [
      {
        id: "a1",
        title: "Reserva por verificar",
        detail: "Rafting 14:30 · 4 personas. Llegó comprobante, falta confirmar la transferencia.",
        href: "/reservas/104",
      },
      {
        id: "a2",
        title: "Salida excedida",
        detail: "Rafting 17:00 tiene 26 personas y el cupo es 24.",
        href: "/reservas/109",
      },
    ],
    slots: [
      {
        time: "12:00",
        departures: [
          {
            activityId: 1,
            activityName: "Rafting",
            capacity: 24,
            occupied: 10,
            bookings: [
              { id: 101, holderName: "Lucía Fernández", holderPhone: "261 555-0101", passengers: 4, extras: ["almuerzo"], status: "confirmed", paymentStatus: "paid", balanceCents: 0 },
              { id: 102, holderName: "Martín Gómez", holderPhone: "261 555-0144", passengers: 6, extras: ["transporte", "termas"], status: "confirmed", paymentStatus: "deposit_covered", balanceCents: 16800000 },
            ],
          },
          {
            activityId: 2,
            activityName: "Cabalgata",
            capacity: 12,
            occupied: 2,
            bookings: [
              { id: 103, holderName: "Sofía Ramírez", holderPhone: "11 5555-0190", passengers: 2, extras: [], status: "confirmed", paymentStatus: "deposit_partial", balanceCents: 2450000 },
            ],
          },
        ],
      },
      {
        time: "14:30",
        departures: [
          {
            activityId: 1,
            activityName: "Rafting",
            capacity: 24,
            occupied: 9,
            bookings: [
              { id: 104, holderName: "Andrés Pereyra", holderPhone: "261 555-0177", passengers: 4, extras: ["transporte"], status: "pending", paymentStatus: "unpaid", balanceCents: 11200000 },
              { id: 105, holderName: "Carla Benítez", holderPhone: "351 555-0122", passengers: 5, extras: [], status: "confirmed", paymentStatus: "paid", balanceCents: 0 },
            ],
          },
          { activityId: 3, activityName: "Trekking", capacity: 15, occupied: 0, bookings: [] },
        ],
      },
      {
        time: "17:00",
        departures: [
          {
            activityId: 1,
            activityName: "Rafting",
            capacity: 24,
            occupied: 26,
            bookings: [
              { id: 109, holderName: "Valeria Quiroga", holderPhone: "261 555-0163", passengers: 20, extras: ["almuerzo"], status: "confirmed", paymentStatus: "deposit_covered", balanceCents: 0 },
              { id: 110, holderName: "Diego Sosa", holderPhone: "261 555-0108", passengers: 6, extras: [], status: "confirmed", paymentStatus: "deposit_covered", balanceCents: 10800000 },
            ],
          },
        ],
      },
    ],
  };
}
