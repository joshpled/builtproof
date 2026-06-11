-- A document with no line items must not be signable, even via a sign link that
-- was minted before the items were removed (the owner-side actions only guard
-- link creation; this is the deepest enforcement point for the public RPC path).
-- Full redefinition of record_signature from 0005 + the empty-document check.

create or replace function record_signature(
  p_token uuid, p_name text, p_email text, p_image text, p_ip text)
returns uuid language plpgsql security definer set search_path = public as $$
declare d documents%rowtype;
begin
  select * into d from documents where sign_token = p_token;
  if not found then raise exception 'invalid token'; end if;
  if d.sign_token_expires_at is not null and d.sign_token_expires_at < now() then
    raise exception 'link expired';
  end if;
  if d.signed_at is not null then raise exception 'already signed'; end if;
  if (select count(*) from line_items where document_id = d.id) = 0 then
    raise exception 'empty document';
  end if;
  if coalesce(trim(p_name),'') = '' then raise exception 'name required'; end if;
  if p_image !~ '^data:image/png' or length(p_image) > 300000 then
    raise exception 'invalid signature image';
  end if;

  insert into signatures (org_id, document_id, signer_name, signer_email, signature_image, method, signer_ip)
  values (d.org_id, d.id, p_name, nullif(p_email,''), p_image, 'remote', p_ip);

  update documents
    set signed_at = now(),
        status = case when status in ('draft','sent') then 'accepted'::doc_status else status end
    where id = d.id;
  return d.id;
end $$;

-- Re-assert the 0002/0005 hardening on the new definition.
revoke execute on function record_signature(uuid, text, text, text, text) from public;
grant execute on function record_signature(uuid, text, text, text, text) to anon, authenticated;
