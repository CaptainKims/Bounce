/** Parses decimal text; accepts comma or dot as the separator. */
export function parseDecimalInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === "-" || trimmed === "+" || trimmed === ".") {
    return null;
  }

  const normalized = trimmed.replace(",", ".");
  if (normalized === "-" || normalized === "+") {
    return null;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumberForInput(value: number): string {
  return Number.isFinite(value) ? String(value) : "";
}
