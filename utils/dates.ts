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
