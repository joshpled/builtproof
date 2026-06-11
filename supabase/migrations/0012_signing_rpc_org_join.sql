-- Audit S2: get_document_for_signing is SECURITY DEFINER, so its customer join
-- bypasses RLS. If a job was ever forged with another org's customer_id, the
-- public signing page would leak that customer's contact details. Constrain the
-- joins to the document's org so a cross-tenant chain yields no row at all.
-- Full redefinition from 0008 (the live version, incl. lang) + the org conditions.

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
  join jobs j on j.id = d.job_id and j.org_id = d.org_id
  join customers c on c.id = j.customer_id and c.org_id = d.org_id
  join orgs o on o.id = d.org_id
  where d.sign_token = p_token
    and (d.sign_token_expires_at is null or d.sign_token_expires_at > now());
$$;

-- Re-assert the 0005 grant on the redefined function (CREATE OR REPLACE keeps the
-- old ACL, but spell it out so this file is self-contained).
revoke execute on function get_document_for_signing(uuid) from public;
grant execute on function get_document_for_signing(uuid) to anon, authenticated;
