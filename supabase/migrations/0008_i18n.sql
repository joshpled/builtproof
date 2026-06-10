-- i18n: per-user UI language + per-document output language.
-- No CHECK constraint on values — the app validates against its Locale union,
-- so adding a language later is a code-only change.

alter table profiles add column preferred_language text not null default 'en';
alter table documents add column lang text not null default 'en';

-- Re-create the signing read RPC (body copied from 0005) adding the document's
-- language so the public signing page renders in the language the sender chose.
create or replace function get_document_for_signing(p_token uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', d.id, 'type', d.type, 'number', d.number, 'status', d.status,
    'issued_date', d.issued_date, 'due_date', d.due_date, 'notes', d.notes,
    'subtotal', d.subtotal, 'tax', d.tax, 'total', d.total,
    'lang', d.lang,
    'already_signed', d.signed_at is not null,
    'org', json_build_object('name', o.name, 'address', o.address, 'phone', o.phone, 'email', o.email),
    'customer', json_build_object('name', c.name, 'address', c.address, 'phone', c.phone, 'email', c.email),
    'items', coalesce((
      select json_agg(json_build_object(
        'description', li.description, 'qty', li.qty,
        'unit_price', li.unit_price, 'amount', li.amount) order by li.position)
      from line_items li where li.document_id = d.id), '[]'::json)
  )
  from documents d
  join jobs j on j.id = d.job_id
  join customers c on c.id = j.customer_id
  join orgs o on o.id = d.org_id
  where d.sign_token = p_token
    and (d.sign_token_expires_at is null or d.sign_token_expires_at > now());
$$;
