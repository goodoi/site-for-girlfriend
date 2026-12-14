begin;

create table public.album_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.album_entries (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in (
    'prologo', '2023', '2024', '2025', '2026', 'memorias',
    'dicionario', 'trilha-sonora', 'sonhos', 'carta'
  )),
  position integer not null default 0,
  title text,
  body text,
  photo_path text,
  photo_alt text,
  track_url text check (track_url is null or track_url ~ '^https://'),
  check (num_nonnulls(title, body, photo_path, track_url) > 0),
  check (photo_path is null or nullif(trim(photo_alt), '') is not null)
);
create index album_entries_order on public.album_entries(section, position, id);

alter table public.album_members enable row level security;
alter table public.album_entries enable row level security;

revoke all on public.album_members, public.album_entries from public, anon, authenticated;
grant select on public.album_members, public.album_entries to authenticated;
grant all on public.album_members, public.album_entries to service_role;

create policy "Consultar a propria autorizacao" on public.album_members
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Ler o album como membro" on public.album_entries
  for select to authenticated using (
    exists (select 1 from public.album_members where user_id = (select auth.uid()))
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('album-privado', 'album-privado', false, 4194304,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Ler fotografias como membro" on storage.objects
  for select to authenticated using (
    bucket_id = 'album-privado'
    and exists (select 1 from public.album_members where user_id = (select auth.uid()))
  );

commit;
