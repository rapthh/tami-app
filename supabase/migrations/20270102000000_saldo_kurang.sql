-- Aturan saldo kurang: perubahan yang membuat saldo sebuah akun turun sampai di bawah Rp0 ditolak.
-- Jalankan SESUDAH 20261231010000. Tempel seluruh file ini sekali di SQL Editor Supabase.
-- Data lama tidak diperiksa atau diubah: akun yang sudah minus tetap bisa dibetulkan.
begin;

-- AFTER, bukan BEFORE: simpan ulang dengan id yang sama harus tetap gagal di 23505 dulu, tanpa dihitung dua kali.
-- Tanpa security definer (RLS tetap berlaku) dan volatile, jadi tiap perintah di dalamnya membaca data terbaru.
create function private.cek_saldo() returns trigger
language plpgsql set search_path = ''
as $$
declare
  turun uuid[]; -- akun yang saldonya turun oleh perubahan ini
  nama text;
  kurang bigint;
  arsip boolean;
begin
  if tg_table_name = 'accounts' then
    turun := array[new.id]; -- trigger-nya hanya jalan kalau saldo awal turun
  elsif tg_op = 'INSERT' then
    if new.kind <> 'income' and new.archived_at is null then turun := array[new.account_id]; end if;
  else
    -- Pengaruh lama dibuang, pengaruh baru dipasang, lalu dijumlah per akun. Baris arsip tidak berpengaruh.
    select array_agg(x.akun) into turun from (
      select p.akun from (values
        (new.account_id, case when new.archived_at is null then case when new.kind = 'income' then new.amount else -new.amount end end),
        (new.to_account_id, case when new.archived_at is null then new.amount end),
        (old.account_id, case when old.archived_at is null then case when old.kind = 'income' then -old.amount else old.amount end end),
        (old.to_account_id, case when old.archived_at is null then -old.amount end)
      ) as p (akun, selisih)
      where p.akun is not null
      group by p.akun
      having sum(p.selisih) < 0
    ) x;
  end if;
  if turun is null then return null; end if;

  -- Kunci dulu (urut id), baru baca saldo: simpanan lain ke akun yang sama menunggu di sini.
  -- no key update, bukan for update: tidak bentrok dengan kunci foreign key transaksi lain.
  perform 1 from public.accounts where id = any (turun) order by id for no key update;

  select a.name, -b.balance, a.archived_at is not null into nama, kurang, arsip
    from public.accounts a join public.account_balances b on b.account_id = a.id
    where a.id = any (turun) and b.balance < 0
    order by a.id limit 1;
  if found then
    raise exception 'saldo_kurang' using errcode = 'check_violation',
      detail = json_build_object('akun', nama, 'kurang', kurang, 'arsip', arsip)::text;
  end if;
  return null;
end $$;

create trigger transactions_saldo after insert or update on public.transactions
  for each row execute function private.cek_saldo();
create trigger accounts_saldo after update on public.accounts
  for each row when (new.opening_balance < old.opening_balance) execute function private.cek_saldo();

commit;
