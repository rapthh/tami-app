-- Potongan 4: kategori, transaksi, transfer, dan saldo hitungan. Jalankan SESUDAH 20261231000000.
-- Tempel seluruh file ini sekali di SQL Editor Supabase. Hanya menambah, tidak menghapus apa pun.
-- Satu transaksi: kalau ada yang gagal (misalnya dijalankan dua kali), tidak ada yang berubah.
begin;

-- Dipakai foreign key di bawah: akun sebuah transaksi wajib satu space dengan transaksinya.
alter table public.accounts add constraint accounts_space_id_id unique (space_id, id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  name text not null check (name ~ '[^[:space:]]' and char_length(name) <= 40),
  icon text not null default 'category',
  -- Urutan bawaan; buatan user (100) tampil sesudahnya.
  sort smallint not null default 100,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (space_id, kind, id)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  amount bigint not null check (amount between 1 and 99999999999),
  date date not null check (date >= '2000-01-01'),
  account_id uuid not null,
  to_account_id uuid,
  category_id uuid,
  note text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  -- Akun satu space; kategori satu space DAN jenisnya sama (pemasukan atau pengeluaran).
  foreign key (space_id, account_id) references public.accounts (space_id, id),
  foreign key (space_id, to_account_id) references public.accounts (space_id, id),
  foreign key (space_id, kind, category_id) references public.categories (space_id, kind, id),
  check ((kind = 'transfer') = (to_account_id is not null)),
  check (to_account_id <> account_id),
  check (kind <> 'transfer' or category_id is null)
);
create index transactions_tanggal on public.transactions (space_id, date desc, created_at desc);
create index transactions_akun on public.transactions (account_id);
create index transactions_akun_tujuan on public.transactions (to_account_id);

alter table public.categories enable row level security;
alter table public.transactions enable row level security;

revoke all on public.categories, public.transactions from anon, authenticated;
grant select on public.categories, public.transactions to authenticated;
-- Tidak ada grant delete (hapus = arsip). space_id, created_at, dan jenis kategori tidak bisa diubah.
grant insert (id, space_id, kind, name) on public.categories to authenticated;
grant update (name, archived_at) on public.categories to authenticated;
grant insert (id, space_id, kind, amount, date, account_id, to_account_id, category_id, note)
  on public.transactions to authenticated;
grant update (kind, amount, date, account_id, to_account_id, category_id, note, archived_at)
  on public.transactions to authenticated;

create policy categories_lihat on public.categories for select to authenticated
  using (space_id in (select private.my_space_ids()));
create policy categories_tambah on public.categories for insert to authenticated
  with check (space_id in (select private.my_space_ids()));
create policy categories_ubah on public.categories for update to authenticated
  using (space_id in (select private.my_space_ids()))
  with check (space_id in (select private.my_space_ids()));
create policy transactions_lihat on public.transactions for select to authenticated
  using (space_id in (select private.my_space_ids()));
create policy transactions_tambah on public.transactions for insert to authenticated
  with check (space_id in (select private.my_space_ids()));
create policy transactions_ubah on public.transactions for update to authenticated
  using (space_id in (select private.my_space_ids()))
  with check (space_id in (select private.my_space_ids()));

-- Yang diarsipkan tidak bisa diubah sebelum dipulihkan; waktu arsip selalu jam server.
create function private.jaga_arsip() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.archived_at is null then
    if new.archived_at is not null then new.archived_at := now(); end if;
  elsif new.archived_at is not null then
    if (to_jsonb(new) - 'archived_at') is distinct from (to_jsonb(old) - 'archived_at') then
      raise exception 'sudah_diarsipkan' using errcode = 'check_violation';
    end if;
    new.archived_at := old.archived_at; -- arsipkan ulang (coba lagi) tidak menggeser waktunya
  end if;
  return new;
end $$;
create trigger categories_jaga before update on public.categories
  for each row execute function private.jaga_arsip();
create trigger transactions_jaga before update on public.transactions
  for each row execute function private.jaga_arsip();

-- Aturan yang tidak bisa jadi check constraint: tanggal nanti, dan memakai akun atau kategori yang diarsipkan.
create function private.cek_transaksi() returns trigger
language plpgsql set search_path = ''
as $$
declare
  lama uuid[] := '{}';
  kategori_lama uuid;
begin
  if tg_op = 'UPDATE' then
    lama := array_remove(array[old.account_id, old.to_account_id], null);
    kategori_lama := old.category_id;
  end if;

  -- Kelonggaran satu hari dari UTC: di WITA dan WIT "hari ini" sudah besok menurut server.
  if new.date > (now() at time zone 'utc')::date + 1 then
    raise exception 'tanggal_nanti' using errcode = 'check_violation';
  end if;

  -- Yang sudah dipakai transaksi ini boleh dipertahankan walau sekarang diarsipkan.
  if exists (
    select 1 from public.accounts
    where id in (new.account_id, new.to_account_id) and archived_at is not null and not (id = any (lama))
  ) or exists (
    select 1 from public.categories
    where id = new.category_id and archived_at is not null and id is distinct from kategori_lama
  ) then
    raise exception 'pilihan_diarsipkan' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger transactions_cek before insert or update on public.transactions
  for each row execute function private.cek_transaksi();

-- Saldo dihitung di sini, bukan di aplikasi (API membatasi jumlah baris per permintaan).
-- security_invoker: RLS tabel di bawahnya tetap berlaku untuk yang membaca view.
create view public.account_balances with (security_invoker = true) as
  select a.id as account_id,
    (a.opening_balance
      + coalesce((select sum(case when t.kind = 'income' then t.amount else -t.amount end)
          from public.transactions t where t.account_id = a.id and t.archived_at is null), 0)
      + coalesce((select sum(t.amount)
          from public.transactions t where t.to_account_id = a.id and t.archived_at is null), 0)
    )::bigint as balance
  from public.accounts a;

-- Pemasukan dan pengeluaran per bulan. Transfer tidak ikut.
create view public.monthly_totals with (security_invoker = true) as
  select space_id, to_char(date, 'YYYY-MM') as month, kind, sum(amount)::bigint as total
  from public.transactions
  where archived_at is null and kind <> 'transfer'
  group by 1, 2, 3;

revoke all on public.account_balances, public.monthly_totals from anon, authenticated;
grant select on public.account_balances, public.monthly_totals to authenticated;

-- Kategori bawaan (DESIGN.md 11.5): untuk tiap space baru (trigger) dan yang sudah ada (select di bawah).
create function private.buat_kategori_bawaan(ruang uuid) returns void
language sql security definer set search_path = ''
as $$
  insert into public.categories (space_id, kind, name, icon, sort) values
    (ruang, 'expense', 'Makan & minum', 'restaurant', 1),
    (ruang, 'expense', 'Belanja', 'shopping_bag', 2),
    (ruang, 'expense', 'Transportasi', 'directions_car', 3),
    (ruang, 'expense', 'Tagihan & pulsa', 'receipt_long', 4),
    (ruang, 'expense', 'Rumah', 'cottage', 5),
    (ruang, 'expense', 'Kesehatan', 'medical_services', 6),
    (ruang, 'expense', 'Hiburan', 'movie', 7),
    (ruang, 'expense', 'Pendidikan', 'school', 8),
    (ruang, 'expense', 'Keluarga', 'family_restroom', 9),
    (ruang, 'expense', 'Sedekah & hadiah', 'redeem', 10),
    (ruang, 'expense', 'Biaya admin', 'percent', 11),
    (ruang, 'expense', 'Lainnya', 'category', 12),
    (ruang, 'income', 'Gaji', 'payments', 1),
    (ruang, 'income', 'Usaha', 'storefront', 2),
    (ruang, 'income', 'Freelance', 'computer', 3),
    (ruang, 'income', 'Uang saku', 'savings', 4),
    (ruang, 'income', 'Bonus & hadiah', 'redeem', 5),
    (ruang, 'income', 'Lainnya', 'category', 6);
$$;
revoke all on function private.buat_kategori_bawaan(uuid) from public;

create function private.space_baru() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.buat_kategori_bawaan(new.id);
  return new;
end $$;
revoke all on function private.space_baru() from public;
create trigger tami_space_baru after insert on public.spaces
  for each row execute function private.space_baru();

select private.buat_kategori_bawaan(id) from public.spaces;

commit;
