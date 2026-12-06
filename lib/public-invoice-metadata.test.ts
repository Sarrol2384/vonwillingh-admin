import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatShareAmount,
  publicDocumentShareText,
} from "./public-invoice-metadata";

test("invoice preview uses the number, rand amount and due date", () => {
  assert.deepEqual(
    publicDocumentShareText({
      type: "invoice",
      number: "INV-2026-0012",
      status: "sent",
      total: 308,
      due_or_valid_until: "2026-12-17",
    }),
    {
      title: "Invoice INV-2026-0012 · R308.00",
      description: "From VonWillingh Online · Due 17 December 2026",
    },
  );
});

test("paid invoices say Paid instead of the due date", () => {
  assert.deepEqual(
    publicDocumentShareText({
      type: "invoice",
      number: "INV-2026-0006",
      status: "paid",
      total: "497.00",
      due_or_valid_until: "2026-12-14",
    }),
    {
      title: "Invoice INV-2026-0006 · R497.00",
      description: "From VonWillingh Online · Paid",
    },
  );
});

test("quotes use Valid until, credit notes have no due line", () => {
  assert.deepEqual(
    publicDocumentShareText({
      type: "quote",
      number: "QUO-2026-0001",
      status: "sent",
      total: 1500.5,
      due_or_valid_until: "2026-12-31",
    }),
    {
      title: "Quote QUO-2026-0001 · R1500.50",
      description: "From VonWillingh Online · Valid until 31 December 2026",
    },
  );
  assert.deepEqual(
    publicDocumentShareText({
      type: "credit_note",
      number: "CN-2026-0001",
      status: "issued",
      total: 100,
      due_or_valid_until: "2026-12-01",
    }),
    {
      title: "Credit note CN-2026-0001 · R100.00",
      description: "From VonWillingh Online",
    },
  );
});

test("share amounts are rand with two decimals and never mention VAT", () => {
  assert.equal(formatShareAmount(970), "R970.00");
  assert.equal(formatShareAmount(0), "R0.00");
  assert.equal(formatShareAmount(null), "R0.00");
  const text = publicDocumentShareText({
    type: "invoice",
    number: "INV-2026-0005",
    status: "sent",
    total: 970,
    due_or_valid_until: "2026-11-30",
  });
  assert.equal(text.title, "Invoice INV-2026-0005 · R970.00");
  assert.equal(text.description, "From VonWillingh Online · Due 30 November 2026");
  assert.equal(/\bvat\b/i.test(`${text.title} ${text.description}`), false);
});
