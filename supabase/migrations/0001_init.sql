-- Builtproof v1 schema: multi-tenant CRM + documents
-- All money stored as integer cents.

-- ---------- Enums ----------
create type job_status as enum ('lead','quoted','scheduled','in_progress','completed','paid','closed');
create type doc_type as enum ('proposal','invoice','receipt');
create type doc_status as enum ('draft','sent','accepted','paid','void');
create type pay_method as enum ('cash','card');
create type pay_status as enum ('pending','paid');
create type member_role as enum ('owner','member');

-- ---------- Tables ----------
create table orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  address text,
  phone text,
  email text,
  stripe_account_id text,            -- null until v2 Stripe Connect
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid not null references orgs(id) on delete cascade,
  full_name text,
  role member_role not null default 'owner',
  created_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);
create index on customers (org_id);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  title text not null,
  description text,
  status job_status not null default 'lead',
  scheduled_date date,
  created_at timestamptz not null default now()
);
create index on jobs (org_id);
create index on jobs (customer_id);

create table documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  type doc_type not null,
  number integer,                    -- per-org sequence, set by trigger
  status doc_status not null default 'draft',
  subtotal integer not null default 0,
  tax integer not null default 0,
  total integer not null default 0,
  notes text,
  issued_date date default current_date,
  due_date date,
  pdf_url text,
  created_at timestamptz not null default now()
);
create index on documents (org_id);
create index on documents (job_id);

create table line_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  description text not null default '',
  qty numeric not null default 1,
  unit_price integer not null default 0,
  amount integer not null default 0,
  position integer not null default 0
);
create index on line_items (document_id);

create table files (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  job_id uuid references jobs(id) on delete cascade,
  name text not null,
  storage_path text not null,
  mime text,
  size bigint,
  created_at timestamptz not null default now()
);
create index on files (org_id);
create index on files (job_id);

create table payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  document_id uuid references documents(id) on delete cascade,
  amount integer not null,
  method pay_method not null default 'cash',
  status pay_status not null default 'paid',
  paid_at timestamptz default now(),
  note text,
  created_at timestamptz not null default now()
);
create index on payments (org_id);
create index on payments (document_id);

-- ---------- Helper: caller's org (SECURITY DEFINER avoids RLS recursion) ----------
create or replace function auth_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select org_id from profiles where id = auth.uid()
$$;

-- ---------- Per-org document numbering ----------
create or replace function set_document_number()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.number is null or new.number = 0 then
    select coalesce(max(number),0)+1 into new.number from documents where org_id = new.org_id;
  end if;
  return new;
end $$;
create trigger trg_document_number before insert on documents
  for each row execute function set_document_number();

-- ---------- Signup: create org + owner profile ----------
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare new_org_id uuid;
begin
  insert into orgs (name, email)
  values (coalesce(nullif(new.raw_user_meta_data->>'company_name',''), 'My Company'), new.email)
  returning id into new_org_id;

  insert into profiles (id, org_id, full_name, role)
  values (new.id, new_org_id, new.raw_user_meta_data->>'full_name', 'owner');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- RLS ----------
alter table orgs enable row level security;
alter table profiles enable row level security;
alter table customers enable row level security;
alter table jobs enable row level security;
alter table documents enable row level security;
alter table line_items enable row level security;
alter table files enable row level security;
alter table payments enable row level security;

create policy org_rw on orgs for all
  using (id = auth_org_id()) with check (id = auth_org_id());

create policy profile_rw on profiles for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy customers_rw on customers for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy jobs_rw on jobs for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy documents_rw on documents for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy line_items_rw on line_items for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy files_rw on files for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy payments_rw on payments for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

-- ---------- Storage: private bucket, org-scoped by path prefix ----------
insert into storage.buckets (id, name, public)
  values ('job-files','job-files', false)
  on conflict (id) do nothing;

create policy "job_files_select" on storage.objects for select
  using (bucket_id = 'job-files' and (storage.foldername(name))[1] = auth_org_id()::text);
create policy "job_files_insert" on storage.objects for insert
  with check (bucket_id = 'job-files' and (storage.foldername(name))[1] = auth_org_id()::text);
create policy "job_files_delete" on storage.objects for delete
  using (bucket_id = 'job-files' and (storage.foldername(name))[1] = auth_org_id()::text);
