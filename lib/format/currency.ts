const nl = new Intl.NumberFormat("nl-NL", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
  // Normalize narrow no-break space (U+202F) and other unicode whitespace
  // to regular space for consistent rendering and test stability.
  return nl.format(cents / 100).replace(/\s/g, " ");
}

export function formatCentsRange(minCents: number, maxCents: number): string {
  if (minCents === maxCents) return formatCents(minCents);
  return `vanaf ${formatCents(minCents)}`;
}
