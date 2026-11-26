-- BuildGrid v0.1 Foundation Schema (PostgreSQL / Supabase)
-- Strict multi-tenant isolation + separated internal financials + Git-style checkpoints

create extension if not exists "pgcrypto";

-- 1. Organisations & Projects
create table if not exists organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  name text not null,
  client_name text not null,
  template_type text not null default 'museum_pilot',
  status text not null default 'active' check (status in ('draft','active','on_hold','complete','archived')),
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Role-Based Project Members (Admin, Engineer, Procurement Assistant, Contractor, Client)
create table if not exists project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  user_id uuid not null,
  email text not null,
  role text not null check (role in ('owner','admin','engineer','assistant','vendor','contractor','client')),
  assigned_disciplines text[] not null default '{}',
  author_color text not null default '#3b82f6',
  created_at timestamptz not null default now(),
  unique(project_id, user_id)
);

-- 3. Nested Photoshop-Style Layers & Sub-Layers
create table if not exists layers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  parent_layer_id uuid references layers(id) on delete cascade,
  name text not null,
  discipline text not null,
  color_hex text not null default '#38bdf8',
  is_visible boolean not null default true,
  is_locked boolean not null default false,
  locked_by uuid,
  sort_order int not null default 0
);

-- 4. Intelligent Canvas Nodes & Engineering Connections
create table if not exists canvas_nodes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  layer_id uuid references layers(id) on delete set null,
  equipment_id uuid,
  label text not null,
  node_type text not null default 'equipment' check (node_type in ('equipment','dsp','shape','note','zone')),
  x numeric not null default 0,
  y numeric not null default 0,
  width numeric not null default 180,
  height numeric not null default 96,
  color_hex text not null default '#1e293b',
  visible_to_client boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists canvas_edges (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  layer_id uuid references layers(id) on delete set null,
  source_node_id uuid not null references canvas_nodes(id) on delete cascade,
  target_node_id uuid not null references canvas_nodes(id) on delete cascade,
  signal_type text not null default 'video',
  cable_id text,
  color_hex text not null default '#38bdf8',
  label text
);

-- 5. Color-Coded Sticky Notes & Crew Daily Updates
create table if not exists sticky_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  author_id uuid not null,
  author_name text not null,
  color_hex text not null default '#3b82f6',
  text_color text not null default '#ffffff',
  body text not null,
  x numeric not null default 100,
  y numeric not null default 100,
  internal_only boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists team_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  author_id uuid not null,
  author_name text not null,
  author_color text not null default '#3b82f6',
  message text not null,
  hours_logged numeric(4,2) default 0,
  checkpoint_id uuid,
  created_at timestamptz not null default now()
);

-- 6. GitHub-Style Section Checkpoints (Save / Restore / Steal Element)
create table if not exists checkpoints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  version_tag text not null,
  section_name text not null,
  summary text not null,
  author_id uuid not null,
  author_name text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

-- 7. Single-Source Equipment & Multi-Stage Procurement (Separated from Internal Cost)
create table if not exists equipment_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  asset_code text not null,
  name text not null,
  discipline text not null,
  room_name text,
  required_qty int not null default 1,
  ordered_qty int not null default 0,
  received_qty int not null default 0,
  sourcing_status text not null default 'not_checked',
  purchasing_status text not null default 'required',
  install_status text not null default 'not_ready',
  published_to_client boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Strictly Isolated Financial Table (Never exposed to Client Portal or Vendors)
create table if not exists internal_financials (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  equipment_item_id uuid not null references equipment_items(id) on delete cascade,
  supplier_name text,
  internal_cost_minor bigint not null default 0,
  client_price_minor bigint not null default 0,
  gst_rate_bps int not null default 1800,
  currency text not null default 'INR',
  updated_at timestamptz not null default now()
);

-- 8. Revocable Isolated Client Share Tokens
create table if not exists client_share_tokens (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  token text unique not null,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on all tenant tables
alter table organisations enable row level security;
alter table projects enable row level security;
alter table project_members enable row level security;
alter table layers enable row level security;
alter table canvas_nodes enable row level security;
alter table canvas_edges enable row level security;
alter table sticky_notes enable row level security;
alter table team_updates enable row level security;
alter table checkpoints enable row level security;
alter table equipment_items enable row level security;
alter table internal_financials enable row level security;
alter table client_share_tokens enable row level security;

-- Example RLS Policy: Restrict internal_financials strictly to owner/admin
create policy "financials_admin_only" on internal_financials
  for all using (
    exists (
      select 1 from project_members pm
      where pm.project_id = internal_financials.project_id
        and pm.user_id = auth.uid()
        and pm.role in ('owner', 'admin')
    )
  );
