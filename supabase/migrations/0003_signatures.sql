-- v2 e-signatures: in-person (authenticated) + remote (tokenized, anon).

alter table documents
  add column sign_token uuid unique,
  add column signed_at timestamptz;

create table signatures (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  signer_name text not null,
  signer_email text,
  signature_image text not null,            -- PNG data URL
  method text not null check (method in ('in_person','remote')),
  signer_ip text,
  signed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on signatures (document_id);
create index on signatures (org_id);

alter table signatures enable row level security;
create policy signatures_rw on signatures for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

-- ---------- Public signing RPCs (token-gated, SECURITY DEFINER) ----------
-- Read one document by token. Returns null if token unmatched.
create or replace function get_document_for_signing(p_token uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', d.id,
    'type', d.type,
    'number', d.number,
    'status', d.status,
    'issued_date', d.issued_date,
    'due_date', d.due_date,
    'notes', d.notes,
    'subtotal', d.subtotal,
    'tax', d.tax,
    'total', d.total,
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
  where d.sign_token = p_token;
$$;

-- Record a remote signature. Validates token + not-yet-signed.
create or replace function record_signature(
  p_token uuid, p_name text, p_email text, p_image text, p_ip text)
returns uuid language plpgsql security definer set search_path = public as $$
declare d documents%rowtype;
begin
  select * into d from documents where sign_token = p_token;
  if not found then raise exception 'invalid token'; end if;
  if d.signed_at is not null then raise exception 'already signed'; end if;
  if coalesce(trim(p_name),'') = '' then raise exception 'name required'; end if;
  if coalesce(p_image,'') = '' then raise exception 'signature required'; end if;

  insert into signatures (org_id, document_id, signer_name, signer_email, signature_image, method, signer_ip)
  values (d.org_id, d.id, p_name, nullif(p_email,''), p_image, 'remote', p_ip);

  update documents
    set signed_at = now(),
        status = case when status in ('draft','sent') then 'accepted'::doc_status else status end
    where id = d.id;
  return d.id;
end $$;

revoke execute on function get_document_for_signing(uuid) from public;
revoke execute on function record_signature(uuid, text, text, text, text) from public;
grant execute on function get_document_for_signing(uuid) to anon, authenticated;
grant execute on function record_signature(uuid, text, text, text, text) to anon, authenticated;
