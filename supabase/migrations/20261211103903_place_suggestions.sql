-- Places users suggest for Popular Food Choices. They stay pending until an admin reviews them.
-- Only the server (service role) reads or writes this table.

create table if not exists public.place_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  city text not null check (char_length(city) between 2 and 80),
  state varchar(2) not null,
  cuisine text,
  address text,
  website text,
  popular_items text,
  status varchar(10) not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists place_suggestions_status_idx on public.place_suggestions (status, created_at desc);
create index if not exists place_suggestions_user_idx on public.place_suggestions (user_id);

alter table public.place_suggestions enable row level security;

grant select, insert, update, delete on public.place_suggestions to service_role;
