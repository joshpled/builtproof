-- Idempotent seed for the read-only live demo account. Safe to re-run anytime:
-- wipes the demo org's data and reinserts the fixed dataset.
--
-- ONE-TIME PREREQUISITE — create the auth user (the signup trigger then creates
-- the org + profile). From a shell:
--   curl -s "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/signup" \
--     -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY" -H "Content-Type: application/json" \
--     -d '{"email":"demo@builtproof.test","password":"<DEMO_PASSWORD>","data":{"company_name":"Rivera Home Services","full_name":"Sam Rivera"}}'
-- If email confirmation is ON, confirm it:
--   update auth.users set email_confirmed_at = now() where email = 'demo@builtproof.test' and email_confirmed_at is null;
--
-- RUN: paste this file into the Supabase SQL editor (or apply via MCP
-- execute_sql). Runs as postgres, so the demo restrictive policies (0013)
-- don't block it. Personas mirror lib/marketing/demo-fixtures.ts.

do $seed$
declare
  v_user uuid;
  v_org uuid;
  sig constant text := 'data:image/png;base64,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';
begin
  select id into v_user from auth.users where email = 'demo@builtproof.test';
  if v_user is null then
    raise exception 'demo user missing — run the signup curl in the header of this file first';
  end if;
  select org_id into v_org from public.profiles where id = v_user;

  update public.orgs set
    name = 'Rivera Home Services',
    phone = '(404) 555-0119',
    email = 'demo@builtproof.test',
    address = '2240 Marietta Blvd NW, Atlanta, GA',
    materials_zip = '30318',
    is_demo = true
  where id = v_org;
  update public.profiles set full_name = 'Sam Rivera', preferred_language = 'en' where id = v_user;

  -- Wipe org data, children first (FK styles vary between cascade/set-null).
  delete from public.material_items where org_id = v_org;
  delete from public.material_catalog where org_id = v_org;
  delete from public.payments where org_id = v_org;
  delete from public.signatures where org_id = v_org;
  delete from public.line_items where org_id = v_org;
  delete from public.material_lists where org_id = v_org;
  delete from public.documents where org_id = v_org;
  delete from public.files where org_id = v_org;
  delete from public.jobs where org_id = v_org;
  delete from public.customers where org_id = v_org;

  insert into public.customers (id, org_id, name, phone, email, address) values
    ('de300000-0000-4000-8000-000000000101', v_org, 'Maria Gonzalez', '(404) 555-0142', 'maria.g@example.com', '118 Peachtree Way, Atlanta, GA'),
    ('de300000-0000-4000-8000-000000000102', v_org, 'James Carter', '(404) 555-0177', 'jcarter@example.com', '903 Howell Mill Rd, Atlanta, GA'),
    ('de300000-0000-4000-8000-000000000103', v_org, 'Linda Tran', '(678) 555-0114', null, '47 Grant Park Pl SE, Atlanta, GA'),
    ('de300000-0000-4000-8000-000000000104', v_org, 'Whitfield Property Mgmt', '(404) 555-0190', 'work@whitfieldpm.example.com', '1180 W Marietta St NW, Atlanta, GA'),
    ('de300000-0000-4000-8000-000000000105', v_org, 'Roberto Diaz', '(770) 555-0163', null, '2215 Cascade Rd SW, Atlanta, GA');

  insert into public.jobs (id, org_id, customer_id, title, description, status, scheduled_date) values
    ('de300000-0000-4000-8000-000000000201', v_org, 'de300000-0000-4000-8000-000000000101', 'Bathroom remodel', 'Full hall-bath refresh: demo, tile shower walls, new vanity.', 'in_progress', null),
    ('de300000-0000-4000-8000-000000000202', v_org, 'de300000-0000-4000-8000-000000000102', 'Kitchen faucet replacement', null, 'scheduled', current_date + 3),
    ('de300000-0000-4000-8000-000000000203', v_org, 'de300000-0000-4000-8000-000000000103', 'Install new vanity', '36-inch vanity swap, customer supplied the unit.', 'paid', null),
    ('de300000-0000-4000-8000-000000000204', v_org, 'de300000-0000-4000-8000-000000000104', 'Deck repair & stain', 'Replace damaged boards on the rental unit deck, then stain and seal.', 'quoted', null),
    ('de300000-0000-4000-8000-000000000205', v_org, 'de300000-0000-4000-8000-000000000105', 'Water heater swap', null, 'lead', null),
    ('de300000-0000-4000-8000-000000000206', v_org, 'de300000-0000-4000-8000-000000000102', 'Drywall patch & paint', 'Garage ceiling water-damage repair.', 'completed', null);

  -- number is auto-assigned per org by the BEFORE INSERT trigger.
  insert into public.documents (id, org_id, job_id, type, status, lang, subtotal, tax, total, issued_date, due_date, sign_token, sign_token_expires_at, signed_at) values
    ('de300000-0000-4000-8000-000000000301', v_org, 'de300000-0000-4000-8000-000000000201', 'proposal', 'accepted', 'en', 275000, 13750, 288750, current_date - 5, null, 'de300000-0000-4000-8000-000000000901', now() + interval '25 days', now() - interval '5 days'),
    ('de300000-0000-4000-8000-000000000302', v_org, 'de300000-0000-4000-8000-000000000203', 'invoice', 'paid', 'es', 89500, 4475, 93975, current_date - 10, current_date + 20, null, null, null),
    ('de300000-0000-4000-8000-000000000303', v_org, 'de300000-0000-4000-8000-000000000206', 'receipt', 'paid', 'en', 32000, 0, 32000, current_date - 2, null, null, null, null),
    ('de300000-0000-4000-8000-000000000304', v_org, 'de300000-0000-4000-8000-000000000204', 'proposal', 'sent', 'en', 127147, 0, 127147, current_date - 1, null, 'de300000-0000-4000-8000-000000000902', now() + interval '28 days', null);

  insert into public.material_lists (id, org_id, job_id, document_id, name, markup_pct, status) values
    ('de300000-0000-4000-8000-000000000701', v_org, 'de300000-0000-4000-8000-000000000204', 'de300000-0000-4000-8000-000000000304', 'Deck repair materials', 15, 'open');

  insert into public.line_items (id, org_id, document_id, material_list_id, description, qty, unit_price, amount, position) values
    ('de300000-0000-4000-8000-000000000401', v_org, 'de300000-0000-4000-8000-000000000301', null, 'Demo & prep work', 1, 45000, 45000, 0),
    ('de300000-0000-4000-8000-000000000402', v_org, 'de300000-0000-4000-8000-000000000301', null, 'Tile shower walls', 1, 168000, 168000, 1),
    ('de300000-0000-4000-8000-000000000403', v_org, 'de300000-0000-4000-8000-000000000301', null, 'Install new vanity', 1, 62000, 62000, 2),
    ('de300000-0000-4000-8000-000000000404', v_org, 'de300000-0000-4000-8000-000000000302', null, 'Retirar lavabo anterior', 1, 18000, 18000, 0),
    ('de300000-0000-4000-8000-000000000405', v_org, 'de300000-0000-4000-8000-000000000302', null, 'Instalación de lavabo nuevo', 1, 62000, 62000, 1),
    ('de300000-0000-4000-8000-000000000406', v_org, 'de300000-0000-4000-8000-000000000302', null, 'Sellado y limpieza', 1, 9500, 9500, 2),
    ('de300000-0000-4000-8000-000000000407', v_org, 'de300000-0000-4000-8000-000000000303', null, 'Drywall patch & paint — labor and materials', 1, 32000, 32000, 0),
    ('de300000-0000-4000-8000-000000000408', v_org, 'de300000-0000-4000-8000-000000000304', null, 'Power wash deck', 1, 22000, 22000, 0),
    ('de300000-0000-4000-8000-000000000409', v_org, 'de300000-0000-4000-8000-000000000304', null, 'Replace damaged boards', 1, 41000, 41000, 1),
    ('de300000-0000-4000-8000-00000000040a', v_org, 'de300000-0000-4000-8000-000000000304', null, 'Stain & seal', 1, 35000, 35000, 2),
    ('de300000-0000-4000-8000-00000000040b', v_org, 'de300000-0000-4000-8000-000000000304', 'de300000-0000-4000-8000-000000000701', 'Materials', 1, 29147, 29147, 3);

  insert into public.material_items (id, org_id, list_id, name, model, qty, unit, store, hd_price, lowes_price, unit_cost, position) values
    ('de300000-0000-4000-8000-000000000801', v_org, 'de300000-0000-4000-8000-000000000701', 'Pressure-treated deck board 5/4x6x12', '253920', 6, 'ea', 'home_depot', 1898, 2105, 1898, 0),
    ('de300000-0000-4000-8000-000000000802', v_org, 'de300000-0000-4000-8000-000000000701', 'Exterior wood screws 3in (5 lb)', 'SDWS22300', 1, 'box', 'lowes', 4298, 3997, 3997, 1),
    ('de300000-0000-4000-8000-000000000803', v_org, 'de300000-0000-4000-8000-000000000701', 'Semi-transparent deck stain (1 gal)', 'ST-533', 2, 'gal', 'home_depot', 4498, 4699, 4498, 2);

  insert into public.payments (id, org_id, document_id, amount, method, status, paid_at) values
    ('de300000-0000-4000-8000-000000000501', v_org, 'de300000-0000-4000-8000-000000000302', 93975, 'cash', 'paid', now() - interval '9 days'),
    ('de300000-0000-4000-8000-000000000502', v_org, 'de300000-0000-4000-8000-000000000303', 32000, 'card', 'paid', now() - interval '2 days');

  insert into public.signatures (id, org_id, document_id, signer_name, signer_email, signature_image, method, signed_at) values
    ('de300000-0000-4000-8000-000000000601', v_org, 'de300000-0000-4000-8000-000000000301', 'Maria Gonzalez', null, sig, 'in_person', now() - interval '5 days');
end $seed$;
