begin;
alter table public.album_entries
  add column kind text not null default 'entry',
  add column preview_path text,
  add column photo_width integer check (photo_width > 0),
  add column photo_height integer check (photo_height > 0);
commit;
