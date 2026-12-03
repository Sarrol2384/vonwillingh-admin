-- Discounts on quotes and invoices.
--
-- !! Apply this in the Supabase SQL editor BEFORE merging/deploying the
-- !! discounts pull request. The app reads and writes these columns.
--
-- Each line can carry a discount, either a percentage off the line
-- (discount_type = 'percent') or a fixed rand amount off the line
-- (discount_type = 'amount').
--   line amount = qty x unit_price - discount
-- On the document:
--   subtotal       = sum of qty x unit_price before discounts (unchanged meaning
--                    for existing documents, which have no discounts)
--   discount_total = sum of the line discounts
--   total          = subtotal - discount_total (what the client pays)
--
-- Existing rows get a 0 discount, so they look and total exactly as before.
-- No grants change: authenticated keeps full access through the existing
-- policies and service_role (public invoice page, PayFast) keeps its table
-- level access. The anon role is not granted anything.

alter table public.document_lines
  add column if not exists discount_type text not null default 'percent',
  add column if not exists discount_value numeric(14, 2) not null default 0;

alter table public.document_lines
  drop constraint if exists document_lines_discount_type_check,
  add constraint document_lines_discount_type_check
    check (discount_type in ('percent', 'amount')),
  drop constraint if exists document_lines_discount_value_check,
  add constraint document_lines_discount_value_check
    check (
      discount_value >= 0
      and (discount_type <> 'percent' or discount_value <= 100)
    );

alter table public.documents
  add column if not exists discount_total numeric(14, 2) not null default 0;
