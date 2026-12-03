import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calcDocumentTotals,
  calcLineDiscount,
  calcLineTotals,
  formatLineDiscount,
  hasAnyDiscount,
} from "./money";

test("lines with no discount total exactly as before", () => {
  const totals = calcDocumentTotals([
    { qty: 2, unit_price: 485 },
    { qty: 1, unit_price: 970, vat_rate: 0 },
  ]);
  assert.deepEqual(totals, {
    subtotal: 1940,
    discount_total: 0,
    vat_total: 0,
    total: 1940,
  });
  assert.equal(
    calcLineTotals({ qty: 3, unit_price: 99.99 }).line_excl,
    299.97,
  );
});

test("percent discount comes off the line", () => {
  const line = { qty: 2, unit_price: 500, discount_type: "percent", discount_value: 10 };
  assert.equal(calcLineDiscount(line), 100);
  const t = calcLineTotals(line);
  assert.equal(t.line_gross, 1000);
  assert.equal(t.line_excl, 900);
});

test("rand discount comes off the line and is capped at the line value", () => {
  assert.equal(
    calcLineTotals({ qty: 1, unit_price: 350, discount_type: "amount", discount_value: 50 })
      .line_excl,
    300,
  );
  assert.equal(
    calcLineTotals({ qty: 1, unit_price: 350, discount_type: "amount", discount_value: 999 })
      .line_excl,
    0,
  );
});

test("percent is capped at 100 and bad values are ignored", () => {
  assert.equal(
    calcLineTotals({ qty: 1, unit_price: 100, discount_type: "percent", discount_value: 250 })
      .line_excl,
    0,
  );
  assert.equal(
    calcLineTotals({ qty: 1, unit_price: 100, discount_type: "percent", discount_value: -5 })
      .line_excl,
    100,
  );
  assert.equal(
    calcLineTotals({ qty: 1, unit_price: 100, discount_type: "nonsense", discount_value: 10 })
      .line_excl,
    90,
  );
});

test("document totals: subtotal before discounts, total discount, final total", () => {
  const totals = calcDocumentTotals([
    { qty: 1, unit_price: 1000, discount_type: "percent", discount_value: 15 },
    { qty: 2, unit_price: 250, discount_type: "amount", discount_value: 100 },
    { qty: 1, unit_price: 75 },
  ]);
  assert.equal(totals.subtotal, 1575);
  assert.equal(totals.discount_total, 250);
  assert.equal(totals.total, 1325);
});

test("discount helpers", () => {
  assert.equal(hasAnyDiscount([{ discount_value: 0 }, {}]), false);
  assert.equal(hasAnyDiscount([{ discount_value: "5" }]), true);
  assert.equal(formatLineDiscount({ discount_type: "percent", discount_value: 12.5 }), "12.5%");
  assert.equal(formatLineDiscount({ discount_type: "percent", discount_value: 0 }), "");
});
