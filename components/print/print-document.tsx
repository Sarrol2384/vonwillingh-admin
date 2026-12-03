import { hasBankDetails } from "@/lib/company";
import { customerFacingNotes, DOCUMENT_TYPE_LABELS } from "@/lib/documents";
import {
  calcDocumentTotals,
  calcLineTotals,
  formatDate,
  formatLineDiscount,
  formatZar,
  hasAnyDiscount,
} from "@/lib/money";
import {
  LetterheadFooter,
  LetterheadHeader,
} from "@/components/print/letterhead";
import type {
  Client,
  CompanySettings,
  Document,
  DocumentLine,
} from "@/lib/supabase/types";

export type PrintableDocument = Pick<
  Document,
  "type" | "number" | "issue_date" | "due_or_valid_until" | "notes"
>;

export type PrintableClient = Pick<
  Client,
  "name" | "business_name" | "address" | "email" | "phone"
>;

export type PrintableLine = Pick<
  DocumentLine,
    | "id"
  | "description"
  | "qty"
  | "unit_price"
  | "sort_order"
  | "done_date"
  | "discount_type"
  | "discount_value"
>;

export type PrintableCompany = Pick<
  CompanySettings,
  | "company_name"
  | "contact_name"
  | "registration_number"
  | "bank_name"
  | "bank_account_name"
  | "bank_account_number"
  | "bank_branch_code"
>;

export function PrintDocument({
  document,
  client,
  lines,
  company,
}: {
  document: PrintableDocument;
  client: PrintableClient;
  lines: PrintableLine[];
  company: PrintableCompany;
}) {
  const sorted = [...lines].sort((a, b) => a.sort_order - b.sort_order);
  const totals = calcDocumentTotals(
    sorted.map((line) => ({
      qty: Number(line.qty),
      unit_price: Number(line.unit_price),
      discount_type: line.discount_type,
      discount_value: line.discount_value,
    })),
  );
  // The discount column and totals lines only show when something is discounted.
  const showDiscount = hasAnyDiscount(sorted);
  const title = DOCUMENT_TYPE_LABELS[document.type];
  const notes = customerFacingNotes(document.notes);
  const showValidity =
    document.type === "quote" && Boolean(document.due_or_valid_until);
  const showDueDate =
    document.type === "invoice" && Boolean(document.due_or_valid_until);

  return (
    <article className="letterhead-sheet mx-auto max-w-[210mm] text-[12px] print:max-w-none">
      <LetterheadHeader company={company} />

      <div className="letterhead-content">
        <div className="flex items-start justify-between gap-6 border-b border-[var(--lh-navy,#1a2a4e)]/20 pb-4">
          <div className="space-y-0.5 text-[var(--lh-muted,#5a6478)]">
            {company.contact_name ? (
              <p className="font-medium text-[var(--lh-ink,#1a2a4e)]">
                {company.contact_name}
              </p>
            ) : null}
            {company.registration_number ? (
              <p>Reg: {company.registration_number}</p>
            ) : null}
          </div>
          <div className="text-right">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--lh-ink,#1a2a4e)]">
              {title}
            </h1>
            <p className="mt-2 text-base font-semibold text-[var(--lh-accent,#d9782e)]">
              {document.number}
            </p>
            <dl className="mt-3 space-y-1 text-[var(--lh-muted,#5a6478)]">
              <div>
                <dt className="inline">Issue date: </dt>
                <dd className="inline">{formatDate(document.issue_date)}</dd>
              </div>
              {showValidity ? (
                <div>
                  <dt className="inline">Valid until: </dt>
                  <dd className="inline">
                    {formatDate(document.due_or_valid_until)}
                  </dd>
                </div>
              ) : null}
              {showDueDate ? (
                <div>
                  <dt className="inline">Due date: </dt>
                  <dd className="inline">
                    {formatDate(document.due_or_valid_until)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        <section className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
              Bill to
            </h2>
            <p className="mt-1 font-semibold">
              {client.business_name?.trim() || client.name}
            </p>
            {client.business_name?.trim() && client.name ? (
              <p className="text-neutral-600">Attn: {client.name}</p>
            ) : null}
            {client.address ? (
              <p className="whitespace-pre-line text-neutral-600">
                {client.address}
              </p>
            ) : null}
            {client.email ? (
              <p className="text-neutral-600">{client.email}</p>
            ) : null}
            {client.phone ? (
              <p className="text-neutral-600">{client.phone}</p>
            ) : null}
          </div>
        </section>

        <table className="mt-8 w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-[var(--lh-ink,#1a2a4e)] text-left">
              <th className="py-2 pr-2 font-semibold">Description</th>
              <th className="w-16 py-2 pr-2 text-right font-semibold">Qty</th>
              <th className="w-24 py-2 pr-2 text-right font-semibold">Unit</th>
              {showDiscount ? (
                <th className="w-24 py-2 pr-2 text-right font-semibold">
                  Discount
                </th>
              ) : null}
              <th className="w-28 py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((line) => {
              const t = calcLineTotals({
                qty: Number(line.qty),
                unit_price: Number(line.unit_price),
                discount_type: line.discount_type,
                discount_value: line.discount_value,
              });
              return (
                <tr
                  key={line.id}
                  className="border-b border-neutral-200 align-top"
                >
                  <td className="py-2 pr-2 whitespace-pre-wrap">
                    <div>{line.description}</div>
                    {line.done_date ? (
                      <div className="mt-0.5 text-neutral-500">
                        Done: {formatDate(line.done_date)}
                      </div>
                    ) : null}
                  </td>
                  <td className="py-2 pr-2 text-right tabular-nums">
                    {line.qty}
                  </td>
                  <td className="py-2 pr-2 text-right tabular-nums">
                    {formatZar(Number(line.unit_price))}
                  </td>
                  {showDiscount ? (
                    <td className="py-2 pr-2 text-right tabular-nums">
                      {t.line_discount > 0 ? (
                        <>
                          <div>{formatLineDiscount(line)}</div>
                          <div className="text-neutral-500">
                            -{formatZar(t.line_discount)}
                          </div>
                        </>
                      ) : null}
                    </td>
                  ) : null}
                  <td className="py-2 text-right tabular-nums">
                    {formatZar(t.line_excl)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <dl className="w-64 space-y-1">
            {showDiscount ? (
              <>
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums">{formatZar(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Total discount</dt>
                  <dd className="tabular-nums">
                    -{formatZar(totals.discount_total)}
                  </dd>
                </div>
              </>
            ) : null}
            <div className="flex justify-between border-t border-neutral-300 pt-2 text-base font-bold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatZar(totals.total)}</dd>
            </div>
          </dl>
        </div>

        {notes ? (
          <section className="mt-8">
            <h2 className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
              Notes
            </h2>
            <p className="mt-1 whitespace-pre-wrap text-neutral-700">{notes}</p>
          </section>
        ) : null}

        {document.type === "invoice" || document.type === "credit_note" ? (
          <section className="mt-8 rounded border border-neutral-200 bg-neutral-50 p-4">
            <h2 className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
              Banking details
            </h2>
            {hasBankDetails(company) ? (
              <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                {company.bank_name ? (
                  <div>
                    <dt className="inline text-neutral-500">Bank: </dt>
                    <dd className="inline">{company.bank_name}</dd>
                  </div>
                ) : null}
                {company.bank_account_name ? (
                  <div>
                    <dt className="inline text-neutral-500">Account name: </dt>
                    <dd className="inline">{company.bank_account_name}</dd>
                  </div>
                ) : null}
                {company.bank_account_number ? (
                  <div>
                    <dt className="inline text-neutral-500">Account number: </dt>
                    <dd className="inline">{company.bank_account_number}</dd>
                  </div>
                ) : null}
                {company.bank_branch_code ? (
                  <div>
                    <dt className="inline text-neutral-500">Branch code: </dt>
                    <dd className="inline">{company.bank_branch_code}</dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="mt-2 text-neutral-600 italic">
                Bank details not configured — add them under Settings.
              </p>
            )}
          </section>
        ) : null}

        <p className="mt-10 text-neutral-500">Thank you for your business.</p>
      </div>

      <LetterheadFooter company={company} />
    </article>
  );
}
