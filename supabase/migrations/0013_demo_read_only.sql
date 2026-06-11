-- The live demo account (demo@builtproof.test) is read-only. Two layers:
--   1) RESTRICTIVE RLS policies (they AND with the existing permissive ones,
--      so they only ever narrow access) blocking INSERT/UPDATE/DELETE for the
--      demo session on every org-scoped table and on storage.objects;
--   2) an in-function guard in record_signature(), because SECURITY DEFINER
--      bypasses RLS — without it a demo signing link could still write.
-- The app-layer guard in lib/demo.ts is UX only; this migration is the
-- authoritative block. Additive and a no-op for every non-demo user.

alter table public.orgs add column if not exists is_demo boolean not null default false;

create or replace function public.is_demo_user()
returns boolean language sql stable as $$
  select coalesce(auth.jwt()->>'email','') = 'demo@builtproof.test'
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'customers','jobs','documents','line_items','payments','signatures',
    'files','material_lists','material_items','material_catalog','user_pins'
  ]
  loop
    execute format(
      'create policy %I on public.%I as restrictive for insert to authenticated with check (not public.is_demo_user())',
      t || '_demo_no_insert', t);
    execute format(
      'create policy %I on public.%I as restrictive for update to authenticated using (not public.is_demo_user())',
      t || '_demo_no_update', t);
    execute format(
      'create policy %I on public.%I as restrictive for delete to authenticated using (not public.is_demo_user())',
      t || '_demo_no_delete', t);
  end loop;
end $$;

-- The demo profile/org themselves must stay frozen too.
create policy "orgs_demo_no_update" on public.orgs
  as restrictive for update to authenticated using (not public.is_demo_user());
create policy "profiles_demo_no_update" on public.profiles
  as restrictive for update to authenticated using (not public.is_demo_user());

-- Storage (job-files bucket): FilesSection writes client-side, so RLS is the
-- only enforcement point for uploads/deletes.
create policy "storage_demo_no_insert" on storage.objects
  as restrictive for insert to authenticated with check (not public.is_demo_user());
create policy "storage_demo_no_update" on storage.objects
  as restrictive for update to authenticated using (not public.is_demo_user());
create policy "storage_demo_no_delete" on storage.objects
  as restrictive for delete to authenticated using (not public.is_demo_user());

-- Full redefinition of record_signature from 0011 + the demo-org guard (the
-- RPC is SECURITY DEFINER, so the restrictive policies above don't reach it).
create or replace function record_signature(
  p_token uuid, p_name text, p_email text, p_image text, p_ip text)
returns uuid language plpgsql security definer set search_path = public as $$
declare d documents%rowtype;
begin
  select * into d from documents where sign_token = p_token;
  if not found then raise exception 'invalid token'; end if;
  if exists (select 1 from orgs o where o.id = d.org_id and o.is_demo) then
    raise exception 'demo read-only';
  end if;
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
