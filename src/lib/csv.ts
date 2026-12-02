// CSV que Excel en español abre bien: UTF-8 con BOM, ";" de separador, CRLF y todo entre comillas.
// Sin línea "sep=;": hace que Excel ignore el BOM y rompa los acentos. Puro, sin datos.

// "=", "+", "-", "@", tabulación o retorno al comienzo se ejecutarían como fórmula en Excel.
const FORMULA_START = /^[=+\-@\t\r]/;

const cell = (value: string) => `"${(FORMULA_START.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

/** Encabezados y filas de texto → archivo completo, con el BOM adelante y un CRLF al final de cada línea. */
export function toCsv(headers: string[], rows: string[][]): string {
  return `﻿${[headers, ...rows].map((r) => `${r.map(cell).join(";")}\r\n`).join("")}`;
}

/** 1250050 → "12500,50": coma decimal, sin "$" ni miles, para que Excel lo tome como número y se pueda sumar. */
export function csvMoney(cents: number): string {
  const abs = Math.abs(cents);
  return `${cents < 0 ? "-" : ""}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

/** "2026-12-01" → "01/12/2026" */
export function csvDate(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

/** Respuesta de descarga para un Route Handler: nunca cacheada, el archivo lleva solo el período en el nombre. */
export const csvResponse = ({ filename, body }: { filename: string; body: string }) =>
  new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
