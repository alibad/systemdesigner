/** A date saved as a Firestore Timestamp or as ISO text. Null when there is none, never today's date. */
export function storedDate(value: unknown): Date | null {
  const date =
    typeof (value as { toDate?: unknown } | null)?.toDate === 'function'
      ? (value as { toDate: () => Date }).toDate()
      : typeof value === 'string' || value instanceof Date
        ? new Date(value)
        : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

export function latestDate(...values: unknown[]): Date | null {
  return values
    .map(storedDate)
    .reduce((latest, date) => (date && (!latest || date > latest) ? date : latest), null);
}
