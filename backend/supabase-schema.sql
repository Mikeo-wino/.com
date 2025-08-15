-- Demos table
create table if not exists public.demos (
  id uuid primary key,
  title text,
  brand_color text,
  logo_url text,
  share_slug text unique,
  created_at timestamptz default now()
);

-- Steps table
create table if not exists public.steps (
  id bigserial primary key,
  demo_id uuid not null references public.demos(id) on delete cascade,
  step_index int not null,
  image_url text not null,
  annotations_json jsonb not null default '[]'::jsonb
);

-- Optional indexes
create index if not exists steps_demo_idx on public.steps(demo_id, step_index);
create index if not exists demos_share_slug_idx on public.demos(share_slug);