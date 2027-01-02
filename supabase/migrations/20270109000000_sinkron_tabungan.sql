-- Jalankan SESUDAH 20270108000000. Tempel seluruh file ini sekali di SQL Editor.
begin;

-- 1. Tanggal dan catatan transfer milik setoran/kontribusi diubah: catatan setorannya ikut.
create function private.ikut_isi_transfer() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.savings_deposits set date = new.date, note = new.note where id = new.id and archived_at is null;
  update public.goal_entries set date = new.date, note = new.note
    where id = new.id and from_account_id is not null and archived_at is null;
  return null;
end $$;
revoke all on function private.ikut_isi_transfer() from public;
create trigger transactions_tabungan_isi after update on public.transactions
  for each row when (new.archived_at is null and (new.date, new.note) is distinct from (old.date, old.note))
  execute function private.ikut_isi_transfer();

-- Betulkan yang telanjur beda.
update public.savings_deposits d set date = t.date, note = t.note from public.transactions t
  where t.id = d.id and d.archived_at is null and (d.date, d.note) is distinct from (t.date, t.note);
update public.goal_entries e set date = t.date, note = t.note from public.transactions t
  where t.id = e.id and e.from_account_id is not null and e.archived_at is null
    and (e.date, e.note) is distinct from (t.date, t.note);

-- 2. Tabungan atau goal yang dipulihkan tidak boleh menandai uang yang sudah ditandai untuk yang lain.
create function private.cek_pulih() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.space_id::text, 1));
  if exists (
    select 1 from (
      select to_account_id as akun from public.savings_deposits
        where tg_table_name = 'savings' and savings_id = new.id and archived_at is null
      union
      select to_account_id from public.goal_entries
        where tg_table_name = 'goals' and goal_id = new.id and archived_at is null and to_account_id is not null
    ) x where private.lebih_ditandai(new.space_id, x.akun) > 0
  ) then
    raise exception 'tabungan_kurang' using errcode = 'check_violation';
  end if;
  return null;
end $$;
revoke all on function private.cek_pulih() from public;
create trigger savings_pulih after update on public.savings for each row
  when (old.archived_at is not null and new.archived_at is null) execute function private.cek_pulih();
create trigger goals_pulih after update on public.goals for each row
  when (old.archived_at is not null and new.archived_at is null) execute function private.cek_pulih();

-- 3. Simpan tabungan dan akun tujuannya sekaligus: gagal = tidak ada yang berubah. Hak tetap hak pemanggil (RLS).
create function public.save_savings(p_id uuid, p_space uuid, p_name text, p_frequency text, p_amount bigint, p_start date, p_accounts uuid[]) returns void
language plpgsql set search_path = ''
as $$
begin
  if coalesce(cardinality(p_accounts), 0) = 0 then raise exception 'tidak_sah' using errcode = 'check_violation'; end if;
  if exists (select 1 from public.savings where id = p_id) then
    update public.savings set name = p_name, frequency = p_frequency, amount = p_amount, start_date = p_start
      where id = p_id and space_id = p_space and archived_at is null;
    if not found then raise exception 'tabungan_diarsipkan' using errcode = 'check_violation'; end if;
  else
    insert into public.savings (id, space_id, name, frequency, amount, start_date)
      values (p_id, p_space, p_name, p_frequency, p_amount, p_start);
  end if;
  delete from public.savings_accounts where savings_id = p_id and not (account_id = any (p_accounts));
  insert into public.savings_accounts (space_id, savings_id, account_id)
    select p_space, p_id, x from unnest(p_accounts) as x on conflict do nothing;
end $$;
revoke all on function public.save_savings(uuid, uuid, text, text, bigint, date, uuid[]) from public, anon;
grant execute on function public.save_savings(uuid, uuid, text, text, bigint, date, uuid[]) to authenticated;

notify pgrst, 'reload schema';
commit;
