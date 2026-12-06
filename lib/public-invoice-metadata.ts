import { formatDate } from "@/lib/money";

const TYPE_LABELS: Record<string, string> = {
  invoice: "Invoice",
  quote: "Quote",
  credit_note: "Credit note",
};

export const PUBLIC_SHARE_FALLBACK = {
  title: "Invoice | VonWillingh Online",
  description: "View this document from VonWillingh Online",
} as const;

/** Compact rand amount for link previews, e.g. R308.00 */
export function formatShareAmount(
  amount: number | string | null | undefined,
): string {
  const value = Number(amount);
  return `R${(Number.isFinite(value) ? value : 0).toFixed(2)}`;
}

/**
 * Title and description for a public document link preview.
 * Only uses the document number, amount and date — never client details.
 */
export function publicDocumentShareText(doc: {
  type: string;
  number: string;
  status: string;
  total: number | string | null;
  due_or_valid_until?: string | null;
}): { title: string; description: string } {
  const kind = TYPE_LABELS[doc.type] ?? "Invoice";
  const title = `${kind} ${doc.number} · ${formatShareAmount(doc.total)}`;

  let detail: string | null = null;
  if (doc.type === "invoice" && doc.status === "paid") {
    detail = "Paid";
  } else if (doc.type === "quote" && doc.due_or_valid_until) {
    const date = formatDate(doc.due_or_valid_until);
    if (date) detail = `Valid until ${date}`;
  } else if (doc.type === "invoice" && doc.due_or_valid_until) {
    const date = formatDate(doc.due_or_valid_until);
    if (date) detail = `Due ${date}`;
  }

  return {
    title,
    description: detail
      ? `From VonWillingh Online · ${detail}`
      : "From VonWillingh Online",
  };
}
