-- Materials lists + Home Depot / Lowe's price comparison.
-- All money stored as integer cents (matches 0001_init.sql).

-- ---------- Enums ----------
create type material_store as enum ('unset','home_depot','lowes','other');
create type material_list_status as enum ('open','ordered','archived');

-- ---------- Tables ----------
create table material_lists (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,            -- optional link to a job
  document_id uuid references documents(id) on delete set null,  -- set when rolled into a doc
  name text not null default 'Materials',
  markup_pct numeric not null default 0,    -- internal default markup; customer never sees it
  status material_list_status not null default 'open',
  notes text,
  created_at timestamptz not null default now()
);
create index on material_lists (org_id);
create index on material_lists (job_id);
create index on material_lists (document_id);

create table material_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  list_id uuid not null references material_lists(id) on delete cascade,
  name text not null default '',
  model text,                 -- SKU / model #, sharpens the store deep links
  qty numeric not null default 1,
  unit text,                  -- 'ea','box','ft'...
  store material_store not null default 'unset',  -- chosen pickup store
  hd_price integer,           -- cents, manually entered after viewing Home Depot
  lowes_price integer,        -- cents, manually entered after viewing Lowe's
  unit_cost integer not null default 0,  -- resolved cost of chosen store (cents)
  markup_pct numeric,         -- per-item override; null => use list markup
  notes text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index on material_items (list_id);

create table material_catalog (    -- per-org history -> powers autocomplete
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null,
  name_key text generated always as (lower(name)) stored,
  model text,
  unit text,
  last_store material_store not null default 'unset',
  last_hd_price integer,
  last_lowes_price integer,
  last_unit_cost integer,
  uses integer not null default 1,
  last_used_at timestamptz not null default now(),
  unique (org_id, name_key)        -- dedupe by name (case-insensitive) per org
);
create index on material_catalog (org_id);

-- Roll-up: a single document line can carry a whole materials list, so the
-- customer sees one "Materials" line while the itemized list stays separate.
alter table line_items add column material_list_id uuid references material_lists(id) on delete set null;
create index on line_items (material_list_id);

-- Local pricing config (drives the store deep links).
alter table orgs add column materials_zip text;
alter table orgs add column hd_store_id text;
alter table orgs add column lowes_store_id text;

-- ---------- RLS (mirror 0001_init.sql: org-scoped read/write) ----------
alter table material_lists enable row level security;
alter table material_items enable row level security;
alter table material_catalog enable row level security;

create policy material_lists_rw on material_lists for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy material_items_rw on material_items for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());

create policy material_catalog_rw on material_catalog for all
  using (org_id = auth_org_id()) with check (org_id = auth_org_id());
