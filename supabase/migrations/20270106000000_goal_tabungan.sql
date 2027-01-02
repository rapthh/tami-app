-- Goal boleh disambung ke tabungan, dan kontribusi goal punya sumber dan tujuan.
-- Jalankan SESUDAH 20270105000000. Tempel seluruh file ini sekali di SQL Editor. Hanya menambah.
begin;

alter table public.goals add column savings_id uuid;
alter table public.goals add foreign key (space_id, savings_id) references public.savings (space_id, id);
-- Satu tabungan cuma untuk satu goal yang aktif, supaya uang yang sama tidak terhitung dua kali.
create unique index goals_savings on public.goals (savings_id) where archived_at is null;
grant insert (savings_id), update (savings_id) on public.goals to authenticated;

-- Kontribusi lama (sebelum ini) dibiarkan tanpa akun.
alter table public.goal_entries add column from_account_id uuid, add column to_account_id uuid,
  add check ((from_account_id is null) = (to_account_id is null)),
  add foreign key (space_id, from_account_id) references public.account_spaces (space_id, account_id),
  add foreign key (space_id, to_account_id) references public.account_spaces (space_id, account_id);
grant insert (from_account_id, to_account_id) on public.goal_entries to authenticated;

-- Yang sedang ditandai di sebuah akun (setoran tabungan + kontribusi goal) dikurangi saldonya. Lebih dari 0 = kebanyakan.
create function private.lebih_ditandai(ruang uuid, akun uuid) returns numeric
language sql stable set search_path = ''
as $$
  select (select coalesce(sum(d.amount), 0) from public.savings_deposits d join public.savings s on s.id = d.savings_id
            where d.space_id = ruang and d.to_account_id = akun and d.archived_at is null and s.archived_at is null)
       + (select coalesce(sum(e.amount), 0) from public.goal_entries e join public.goals g on g.id = e.goal_id
            where e.space_id = ruang and e.to_account_id = akun and e.archived_at is null and g.archived_at is null)
       - (select balance from public.space_balances where account_id = akun and space_id = ruang)
$$;
-- Dipanggil dari trigger yang berjalan sebagai user; RLS tetap berlaku di dalamnya.
grant execute on function private.lebih_ditandai(uuid, uuid) to authenticated;

create or replace function private.cek_setoran() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.archived_at is not null then return null; end if;
  if tg_op = 'UPDATE' then
    if old.archived_at is null then return null; end if;
  end if;
  if not exists (select 1 from public.savings_accounts where savings_id = new.savings_id and account_id = new.to_account_id) then
    raise exception 'bukan_tujuan' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.savings where id = new.savings_id and archived_at is not null) then
    raise exception 'tabungan_diarsipkan' using errcode = 'check_violation';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.space_id::text, 1));
  if private.lebih_ditandai(new.space_id, new.to_account_id) > 0 then
    raise exception 'tabungan_kurang' using errcode = 'check_violation';
  end if;
  return null;
end $$;

create or replace function private.cek_goal() returns trigger
language plpgsql set search_path = ''
as $$
declare
  bebas numeric;
begin
  if new.archived_at is not null then return null; end if;
  if tg_op = 'UPDATE' then
    if old.archived_at is null then return null; end if;
  end if;
  if tg_table_name = 'goal_entries' then
    if new.date > (now() at time zone 'utc')::date + 1 then
      raise exception 'tanggal_nanti' using errcode = 'check_violation';
    end if;
    if exists (select 1 from public.goals where id = new.goal_id and archived_at is not null) then
      raise exception 'goal_diarsipkan' using errcode = 'check_violation';
    end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.space_id::text, 1));
  -- Dua tabel punya trigger ini; to_account_id cuma ada di goal_entries.
  if tg_table_name = 'goal_entries' then
    if private.lebih_ditandai(new.space_id, new.to_account_id) > 0 then
      raise exception 'tabungan_kurang' using errcode = 'check_violation';
    end if;
  end if;
  select
    coalesce((select sum(b.balance) from public.space_balances b join public.accounts a on a.id = b.account_id
      where b.space_id = new.space_id and a.archived_at is null), 0)
    - coalesce((select sum(e.amount) from public.goal_entries e join public.goals g on g.id = e.goal_id
      where e.space_id = new.space_id and e.archived_at is null and g.archived_at is null), 0)
    - coalesce((select sum(d.amount) from public.savings_deposits d join public.savings s on s.id = d.savings_id
      where d.space_id = new.space_id and d.archived_at is null and s.archived_at is null), 0)
    into bebas;
  if bebas < 0 then
    raise exception 'bebas_kurang' using errcode = 'check_violation', detail = json_build_object('kurang', -bebas)::text;
  end if;
  return null;
end $$;

-- Transfer milik setoran atau kontribusi: isinya tidak boleh diubah; diarsipkan atau dipulihkan berarti ikut.
create or replace function private.jaga_transfer_tabungan() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if not exists (select 1 from public.savings_deposits where id = new.id)
     and not exists (select 1 from public.goal_entries where id = new.id and from_account_id is not null) then
    return new;
  end if;
  if (new.kind, new.amount, new.account_id, new.to_account_id) is distinct from (old.kind, old.amount, old.account_id, old.to_account_id) then
    raise exception 'punya_tabungan' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create or replace function private.ikut_transfer() returns trigger
language plpgsql set search_path = ''
as $$
begin
  update public.savings_deposits set archived_at = new.archived_at where id = new.id;
  update public.goal_entries set archived_at = new.archived_at where id = new.id and from_account_id is not null;
  return null;
end $$;

-- Kontribusi goal: transfer (kalau beda akun) dan catatannya, sekaligus. Hak aksesnya tetap hak si pemanggil (RLS).
create function public.save_goal_entry(p_id uuid, p_goal uuid, p_from uuid, p_to uuid, p_amount bigint, p_date date, p_note text) returns void
language plpgsql set search_path = ''
as $$
declare
  ruang uuid;
begin
  if exists (select 1 from public.goal_entries where id = p_id) then return; end if; -- diulang
  select space_id into ruang from public.goals where id = p_goal;
  if ruang is null or p_from is null or p_to is null then
    raise exception 'tidak_sah' using errcode = 'insufficient_privilege';
  end if;
  if p_from <> p_to then
    insert into public.transactions (id, space_id, kind, amount, date, account_id, to_account_id, note)
      values (p_id, ruang, 'transfer', p_amount, p_date, p_from, p_to, p_note);
  end if;
  insert into public.goal_entries (id, space_id, goal_id, from_account_id, to_account_id, amount, date, note)
    values (p_id, ruang, p_goal, p_from, p_to, p_amount, p_date, p_note);
end $$;

create function public.cancel_goal_entry(p_id uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  if exists (select 1 from public.transactions where id = p_id) then
    update public.transactions set archived_at = now() where id = p_id and archived_at is null;
  else
    update public.goal_entries set archived_at = now() where id = p_id and archived_at is null;
  end if;
end $$;
revoke all on function public.save_goal_entry(uuid, uuid, uuid, uuid, bigint, date, text), public.cancel_goal_entry(uuid) from public, anon;
grant execute on function public.save_goal_entry(uuid, uuid, uuid, uuid, bigint, date, text), public.cancel_goal_entry(uuid) to authenticated;

commit;
