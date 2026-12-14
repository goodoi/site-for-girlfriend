begin;

alter table public.album_entries
  drop constraint album_entries_section_check,
  add constraint album_entries_section_check check (section in (
    'prologo', '2023', '2024', '2025', '2026', 'memorias',
    'dicionario', 'detalhes', 'trilha-sonora', 'sonhos', 'carta'
  ));

commit;
