export const DEFAULT_VAT_RATE = 0;

export function formatZar(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return "R 0.00";
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function parseDisplayDate(date: string): Date {
  return new Date(date.includes("T") ? date : `${date}T12:00:00`);
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseDisplayDate(date));
}

export function formatDateTime(date: string | null | undefined): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parseDisplayDate(date));
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export type DiscountType = "percent" | "amount";

export type LineInput = {
  qty: number;
  unit_price: number;
  vat_rate?: number;
  /** "percent" = discount_value is a % off the line, "amount" = rand off the line. */
  discount_type?: DiscountType | string | null;
  discount_value?: number | string | null;
};

export type LineTotals = {
  /** qty x unit price, before any discount. */
  line_gross: number;
  /** Rand taken off this line. */
  line_discount: number;
  /** Line amount after the discount (the number shown as the line Amount). */
  line_excl: number;
  line_vat: number;
  line_incl: number;
};

export function normalizeDiscountType(
  value: string | null | undefined,
): DiscountType {
  return value === "amount" ? "amount" : "percent";
}

/**
 * Rand value of a line discount, never below zero and never more than the
 * line itself (so a line can't go negative).
 */
export function calcLineDiscount(line: LineInput): number {
  const qty = Number(line.qty) || 0;
  const unit = Number(line.unit_price) || 0;
  const gross = round2(qty * unit);
  const value = Math.max(0, Number(line.discount_value) || 0);
  if (value <= 0 || gross <= 0) return 0;
  const raw =
    normalizeDiscountType(line.discount_type as string | null | undefined) ===
    "amount"
      ? value
      : gross * (Math.min(value, 100) / 100);
  return Math.min(gross, round2(raw));
}

export function calcLineTotals(line: LineInput): LineTotals {
  const qty = Number(line.qty) || 0;
  const unit = Number(line.unit_price) || 0;
  const rate = Number(line.vat_rate) || 0;
  const line_gross = round2(qty * unit);
  const line_discount = calcLineDiscount(line);
  const line_excl = round2(line_gross - line_discount);
  const line_vat = round2(line_excl * (rate / 100));
  const line_incl = round2(line_excl + line_vat);
  return { line_gross, line_discount, line_excl, line_vat, line_incl };
}

/**
 * subtotal = sum of qty x unit price before discounts.
 * discount_total = sum of line discounts.
 * total = subtotal - discount_total (this is what the client pays).
 */
export function calcDocumentTotals(lines: LineInput[]) {
  let subtotal = 0;
  let discount_total = 0;
  let vat_total = 0;
  for (const line of lines) {
    const t = calcLineTotals(line);
    subtotal = round2(subtotal + t.line_gross);
    discount_total = round2(discount_total + t.line_discount);
    vat_total = round2(vat_total + t.line_vat);
  }
  return {
    subtotal,
    discount_total,
    vat_total,
    total: round2(subtotal - discount_total + vat_total),
  };
}

export function hasAnyDiscount(
  lines: Array<{ discount_value?: number | string | null }>,
): boolean {
  return lines.some((line) => (Number(line.discount_value) || 0) > 0);
}

/** Short label for a line discount, e.g. "10%" or "R 50.00". */
export function formatLineDiscount(line: {
  discount_type?: string | null;
  discount_value?: number | string | null;
}): string {
  const value = Number(line.discount_value) || 0;
  if (value <= 0) return "";
  return normalizeDiscountType(line.discount_type) === "amount"
    ? formatZar(value)
    : `${Number(value.toFixed(2))}%`;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
