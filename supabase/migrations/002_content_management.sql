create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  content_type text not null check (content_type in ('job', 'review', 'tip')),
  title text not null check (char_length(title) between 1 and 180),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null check (char_length(summary) between 1 and 500),
  body text not null check (char_length(body) between 1 and 30000),
  cover_image_url text check (cover_image_url is null or char_length(cover_image_url) <= 2048),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured boolean not null default false,
  application_deadline date,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (content_type = 'job' or application_deadline is null)
);

create index if not exists content_public_listing_idx
  on public.content_items(content_type, status, featured desc, published_at desc);
create index if not exists content_job_deadline_idx
  on public.content_items(application_deadline)
  where content_type = 'job' and status = 'published';

drop trigger if exists content_items_set_updated_at on public.content_items;
create trigger content_items_set_updated_at before update on public.content_items
for each row execute function public.set_updated_at();

alter table public.content_items enable row level security;
grant select on public.content_items to anon, authenticated;
grant insert, update, delete on public.content_items to authenticated;
grant all on public.content_items to service_role;

drop policy if exists "public reads active content" on public.content_items;
create policy "public reads active content" on public.content_items for select to anon, authenticated
using (
  status = 'published'
  and (content_type <> 'job' or application_deadline is null or application_deadline >= current_date)
);

drop policy if exists "content editors manage content" on public.content_items;
create policy "content editors manage content" on public.content_items for all to authenticated
using (public.current_admin_role() in ('admin', 'editor'))
with check (public.current_admin_role() in ('admin', 'editor'));
