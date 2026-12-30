// Las fechas de las inspecciones son días calendario ("YYYY-MM-DD"), sin hora ni zona.
// `new Date("YYYY-MM-DD")` y `toISOString()` trabajan en UTC, y en Argentina corren el día.

/** Día de hoy en la zona horaria del usuario, como "YYYY-MM-DD". */
export const todayISO = (): string => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

/** Interpreta "YYYY-MM-DD" como medianoche local. */
export const parseLocalDate = (iso: string): Date => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** "2026-12-27" -> "27/12/2026" */
export const formatDate = (iso: string): string => iso.split('-').reverse().join('/');

/** Rango corto: "27/12/2026", "27/12 al 29/12/2026" o "30/12/2026 al 02/01/2027". */
export const formatDateRange = (start: string, end: string): string => {
  if (!end || start === end) return formatDate(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${sameYear ? formatDate(start).slice(0, 5) : formatDate(start)} al ${formatDate(end)}`;
};
