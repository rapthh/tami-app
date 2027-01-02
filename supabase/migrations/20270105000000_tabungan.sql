-- Tabungan dan jadwal nabung. Jalankan SESUDAH 20270104000000. Tempel seluruh file ini sekali di SQL Editor.
-- Setor selalu manual: sumber dan tujuan wajib. Beda akun = transfer biasa; akun sama = cuma ditandai. Hanya menambah.
begin;

create table public.savings (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]' and char_length(name) <= 40),
  -- Jadwal opsional: frekuensi dan nominalnya diisi berdua atau tidak sama sekali.
  frequency text check (frequency in ('daily', 'weekly', 'monthly')),
  amount bigint check (amount between 1 and 99999999999),
  start_date date not null check (start_date >= '2000-01-01'),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (space_id, id),
  check ((frequency is null) = (amount is null))
);

-- Akun tempat tabungan disimpan (tujuan), satu atau lebih.
create table public.savings_accounts (
  space_id uuid not null,
  savings_id uuid not null,
  account_id uuid not null,
  primary key (savings_id, account_id),
  foreign key (space_id, savings_id) references public.savings (space_id, id) on delete cascade,
  foreign key (space_id, account_id) references public.account_spaces (space_id, account_id)
);

-- Satu setoran. Kalau sumber beda dengan tujuan, ada transaksi transfer dengan id yang sama.
create table public.savings_deposits (
  id uuid primary key,
  space_id uuid not null,
  savings_id uuid not null,
  from_account_id uuid not null,
  to_account_id uuid not null,
  amount bigint not null check (amount between 1 and 99999999999),
  date date not null check (date >= '2000-01-01'),
  note text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  foreign key (space_id, savings_id) references public.savings (space_id, id),
  foreign key (space_id, from_account_id) references public.account_spaces (space_id, account_id),
  foreign key (space_id, to_account_id) references public.account_spaces (space_id, account_id)
);
create index savings_deposits_savings on public.savings_deposits (space_id, savings_id);

alter table public.savings enable row level security;
alter table public.savings_accounts enable row level security;
alter table public.savings_deposits enable row level security;
revoke all on public.savings, public.savings_accounts, public.savings_deposits from anon, authenticated;
grant select on public.savings, public.savings_accounts, public.savings_deposits to authenticated;
grant insert (id, space_id, name, frequency, amount, start_date) on public.savings to authenticated;
grant update (name, frequency, amount, start_date, archived_at) on public.savings to authenticated;
grant insert, delete on public.savings_accounts to authenticated;
grant insert (id, space_id, savings_id, from_account_id, to_account_id, amount, date, note) on public.savings_deposits to authenticated;
grant update (archived_at) on public.savings_deposits to authenticated;

create policy savings_semua on public.savings for all to authenticated
  using (space_id in (select private.my_space_ids())) with check (space_id in (select private.my_space_ids()));
create policy savings_accounts_semua on public.savings_accounts for all to authenticated
  using (space_id in (select private.my_space_ids())) with check (space_id in (select private.my_space_ids()));
create policy savings_deposits_semua on public.savings_deposits for all to authenticated
  using (space_id in (select private.my_space_ids())) with check (space_id in (select private.my_space_ids()));

create trigger savings_jaga before update on public.savings for each row execute function private.jaga_arsip();
create trigger savings_deposits_jaga before update on public.savings_deposits for each row execute function private.jaga_arsip();

-- Yang ditandai sebagai tabungan di sebuah akun tidak boleh melebihi saldo akun itu di space ini, saat menyetor.
create function private.cek_setoran() returns trigger
language plpgsql set search_path = ''
as $$
declare
  kurang numeric;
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
  select (select coalesce(sum(d.amount), 0) from public.savings_deposits d join public.savings s on s.id = d.savings_id
            where d.space_id = new.space_id and d.to_account_id = new.to_account_id and d.archived_at is null and s.archived_at is null)
         - (select balance from public.space_balances where account_id = new.to_account_id and space_id = new.space_id)
    into kurang;
  if kurang > 0 then
    raise exception 'tabungan_kurang' using errcode = 'check_violation';
  end if;
  return null;
end $$;
create trigger savings_deposits_cek after insert or update on public.savings_deposits
  for each row execute function private.cek_setoran();

-- Transfer milik setoran: isinya tidak boleh diubah; diarsipkan atau dipulihkan berarti setorannya ikut.
create function private.jaga_transfer_tabungan() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if not exists (select 1 from public.savings_deposits where id = new.id) then return new; end if;
  if (new.kind, new.amount, new.account_id, new.to_account_id) is distinct from (old.kind, old.amount, old.account_id, old.to_account_id) then
    raise exception 'punya_tabungan' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger transactions_tabungan before update on public.transactions
  for each row execute function private.jaga_transfer_tabungan();

create function private.ikut_transfer() returns trigger
language plpgsql set search_path = ''
as $$
begin
  update public.savings_deposits set archived_at = new.archived_at where id = new.id;
  return null;
end $$;
create trigger transactions_tabungan_arsip after update on public.transactions
  for each row when ((new.archived_at is null) is distinct from (old.archived_at is null))
  execute function private.ikut_transfer();

-- Setor: transfer (kalau beda akun) dan catatan setoran, sekaligus. Hak aksesnya tetap hak si pemanggil (RLS).
create function public.save_deposit(p_id uuid, p_savings uuid, p_from uuid, p_to uuid, p_amount bigint, p_date date, p_note text) returns void
language plpgsql set search_path = ''
as $$
declare
  ruang uuid;
begin
  if exists (select 1 from public.savings_deposits where id = p_id) then return; end if; -- diulang
  select space_id into ruang from public.savings where id = p_savings;
  if ruang is null then raise exception 'tidak_sah' using errcode = 'insufficient_privilege'; end if;
  if p_from <> p_to then
    insert into public.transactions (id, space_id, kind, amount, date, account_id, to_account_id, note)
      values (p_id, ruang, 'transfer', p_amount, p_date, p_from, p_to, p_note);
  end if;
  insert into public.savings_deposits (id, space_id, savings_id, from_account_id, to_account_id, amount, date, note)
    values (p_id, ruang, p_savings, p_from, p_to, p_amount, p_date, p_note);
end $$;

create function public.cancel_deposit(p_id uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  if exists (select 1 from public.transactions where id = p_id) then
    update public.transactions set archived_at = now() where id = p_id and archived_at is null;
  else
    update public.savings_deposits set archived_at = now() where id = p_id and archived_at is null;
  end if;
end $$;
revoke all on function public.save_deposit(uuid, uuid, uuid, uuid, bigint, date, text), public.cancel_deposit(uuid) from public, anon;
grant execute on function public.save_deposit(uuid, uuid, uuid, uuid, bigint, date, text), public.cancel_deposit(uuid) to authenticated;

-- Tabungan Bebas untuk goal sekarang juga dikurangi yang sudah ditabung.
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

commit;
