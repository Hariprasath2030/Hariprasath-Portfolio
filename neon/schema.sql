create table if not exists public.portfolio_content (
  id text primary key default 'primary' check (id = 'primary'),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

comment on table public.portfolio_content is
  'The single editable content document rendered by the public portfolio.';
