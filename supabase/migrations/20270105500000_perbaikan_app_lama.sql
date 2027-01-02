-- Perbaikan 20270104000000: primary key gabungan di account_spaces membuat PostgREST melihat dua jalur
-- spaces-accounts, sehingga app yang sedang online gagal membaca akun (PGRST201). Data tidak berubah.
-- Jalankan SESEGERA MUNGKIN, sebelum 20270106000000. Tempel seluruh file ini sekali di SQL Editor.
begin;

-- Foreign key yang menempel di index primary key dilepas dulu, lalu dipasang lagi persis sama
-- (sesudahnya menempel di unique (space_id, account_id)).
create temp table fk_lepas on commit drop as
  select conrelid::regclass::text as tabel, conname, pg_get_constraintdef(oid) as isi
  from pg_constraint where contype = 'f' and conindid = 'public.account_spaces_pkey'::regclass;

do $$
declare k record;
begin
  for k in select * from fk_lepas loop
    execute format('alter table %s drop constraint %I', k.tabel, k.conname);
  end loop;
  alter table public.account_spaces drop constraint account_spaces_pkey;
  alter table public.account_spaces add column id uuid primary key default gen_random_uuid();
  for k in select * from fk_lepas loop
    execute format('alter table %s add constraint %I %s', k.tabel, k.conname, k.isi);
  end loop;
end $$;

notify pgrst, 'reload schema';
commit;
