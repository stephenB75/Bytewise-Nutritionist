-- Dietary fibre (grams) logged with each meal for the dashboard Fibre card.

alter table public.meals
  add column if not exists total_fiber numeric(8, 2) default 0;
