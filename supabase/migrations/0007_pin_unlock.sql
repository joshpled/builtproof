-- Quick-unlock PIN: per-user numeric PIN that gates the app screen while the
-- Supabase session stays alive (banking-app style lock screen).
--
-- Security: the PIN hash NEVER reaches the client. The table has RLS enabled with
-- no policies and all grants revoked, so PostgREST cannot read it. All access goes
-- through SECURITY DEFINER RPCs (same hardening style as 0002/0005). Verification is
-- rate-limited server-side (5 tries -> 15 min lock) so a stolen device cannot brute
-- force it offline.

-- Supabase installs extensions into the `extensions` schema; create it there and
-- schema-qualify crypt/gen_salt below (these run with search_path = public).
create extension if not exists pgcrypto with schema extensions;

create table user_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid not null references orgs(id) on delete cascade,
  pin_hash text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- Lock the table down completely: RLS on, no policies, no role grants.
-- Only the SECURITY DEFINER functions below (which run as the table owner) touch it.
alter table user_pins enable row level security;
revoke all on table user_pins from anon, authenticated;

-- ---------- Set / change PIN (4-8 digits, bcrypt-hashed server-side) ----------
create or replace function set_user_pin(p_pin text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_pin !~ '^[0-9]{4,8}$' then raise exception 'pin must be 4-8 digits'; end if;
  insert into user_pins (user_id, org_id, pin_hash)
  values (auth.uid(), auth_org_id(), extensions.crypt(p_pin, extensions.gen_salt('bf')))
  on conflict (user_id) do update
    set pin_hash = excluded.pin_hash,
        failed_attempts = 0,
        locked_until = null,
        updated_at = now();
end $$;

-- ---------- Verify PIN with lockout. Returns json. ----------
create or replace function verify_user_pin(p_pin text)
returns json language plpgsql security definer set search_path = public as $$
declare
  r user_pins%rowtype;
  max_attempts int := 5;
  new_attempts int;
  new_lock timestamptz;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into r from user_pins where user_id = auth.uid();
  if not found then
    return json_build_object('ok', false, 'no_pin', true);
  end if;

  -- A lock that has already elapsed resets the counter -> fresh attempts.
  if r.locked_until is not null and r.locked_until <= now() then
    update user_pins set failed_attempts = 0, locked_until = null where user_id = auth.uid();
    r.failed_attempts := 0;
    r.locked_until := null;
  end if;

  if r.locked_until is not null and r.locked_until > now() then
    return json_build_object('ok', false, 'locked_until', r.locked_until);
  end if;

  if r.pin_hash = extensions.crypt(p_pin, r.pin_hash) then
    update user_pins set failed_attempts = 0, locked_until = null where user_id = auth.uid();
    return json_build_object('ok', true);
  end if;

  -- Wrong PIN: increment, and lock on the attempt that exhausts the limit
  -- (so the user never sees a dangling "0 tries left" before the lock).
  new_attempts := r.failed_attempts + 1;
  new_lock := case when new_attempts >= max_attempts then now() + interval '15 minutes' else null end;
  update user_pins set failed_attempts = new_attempts, locked_until = new_lock where user_id = auth.uid();

  if new_lock is not null then
    return json_build_object('ok', false, 'locked_until', new_lock);
  end if;
  return json_build_object('ok', false, 'attempts_left', max_attempts - new_attempts);
end $$;

-- ---------- Does the caller have a PIN set? ----------
create or replace function has_user_pin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from user_pins where user_id = auth.uid());
$$;

-- ---------- Remove PIN ----------
create or replace function clear_user_pin()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from user_pins where user_id = auth.uid();
end $$;

-- Grants: authenticated only (anon/public never need these). Mirrors 0002.
revoke execute on function set_user_pin(text) from public, anon;
revoke execute on function verify_user_pin(text) from public, anon;
revoke execute on function has_user_pin() from public, anon;
revoke execute on function clear_user_pin() from public, anon;
grant execute on function set_user_pin(text) to authenticated;
grant execute on function verify_user_pin(text) to authenticated;
grant execute on function has_user_pin() to authenticated;
grant execute on function clear_user_pin() to authenticated;

-- ---------- Google sign-up support ----------
-- OAuth accounts have no `company_name`; pull the display name from `full_name`
-- or Google's `name`, keeping the existing 'My Company' org-name fallback.
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare new_org_id uuid;
begin
  insert into orgs (name, email)
  values (coalesce(nullif(new.raw_user_meta_data->>'company_name',''), 'My Company'), new.email)
  returning id into new_org_id;

  insert into profiles (id, org_id, full_name, role)
  values (
    new.id,
    new_org_id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    'owner'
  );
  return new;
end $$;
