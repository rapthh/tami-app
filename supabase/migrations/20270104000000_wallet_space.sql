-- Space bareng tahap 1: satu akun bisa dipakai di beberapa space, tiap space punya jatahnya.
-- Jalankan SESUDAH 20270103000000. Tempel seluruh file ini sekali di SQL Editor.
-- Tidak menghapus data. Aplikasi lama (yang sudah online) tetap jalan sesudah file ini dijalankan.
begin;

-- Akun dipakai di space mana saja. share = bagian saldo awal untuk space itu; jumlahnya = accounts.opening_balance.
create table public.account_spaces (
  account_id uuid not null references public.accounts (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  share bigint not null default 0 check (share between 0 and 99999999999),
  created_at timestamptz not null default now(),
  primary key (account_id, space_id),
  unique (space_id, account_id)
);

insert into public.account_spaces (account_id, space_id, share)
  select id, space_id, opening_balance from public.accounts;

alter table public.account_spaces enable row level security;
revoke all on public.account_spaces from anon, authenticated;
-- Hanya dibaca; yang menulis fungsi dan trigger di bawah.
grant select on public.account_spaces to authenticated;
create policy account_spaces_lihat on public.account_spaces for select to authenticated
  using (space_id in (select private.my_space_ids()));

-- Transaksi memakai akun yang dipakai di space-nya, bukan akun yang "lahir" di space itu.
alter table public.transactions drop constraint transactions_space_id_account_id_fkey;
alter table public.transactions drop constraint transactions_space_id_to_account_id_fkey;
alter table public.transactions
  add constraint transactions_akun_space foreign key (space_id, account_id) references public.account_spaces (space_id, account_id),
  add constraint transactions_tujuan_space foreign key (space_id, to_account_id) references public.account_spaces (space_id, account_id);

-- Aplikasi lama menulis langsung ke accounts: jaga jatahnya tetap cocok.
create function private.sinkron_akun() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.account_spaces (account_id, space_id, share) values (new.id, new.space_id, new.opening_balance)
      on conflict do nothing;
  elsif coalesce(current_setting('tami.bagi', true), '') <> '1' then
    update public.account_spaces set share = share + (new.opening_balance - old.opening_balance)
      where account_id = new.id and space_id = new.space_id;
  end if;
  return null;
end $$;
revoke all on function private.sinkron_akun() from public;
create trigger accounts_sinkron_baru after insert on public.accounts
  for each row execute function private.sinkron_akun();
create trigger accounts_sinkron_ubah after update on public.accounts
  for each row when (new.opening_balance is distinct from old.opening_balance) execute function private.sinkron_akun();

-- Saldo akun per space: jatah awal ditambah transaksi space itu. Jumlah semua space = saldo akun.
create view public.space_balances with (security_invoker = true) as
  select s.account_id, s.space_id,
    (s.share
      + coalesce((select sum(case when t.kind = 'income' then t.amount else -t.amount end)
          from public.transactions t where t.account_id = s.account_id and t.space_id = s.space_id and t.archived_at is null), 0)
      + coalesce((select sum(t.amount)
          from public.transactions t where t.to_account_id = s.account_id and t.space_id = s.space_id and t.archived_at is null), 0)
    )::bigint as balance
  from public.account_spaces s;

-- Untuk rincian hitungan di detail akun.
create view public.account_sums with (security_invoker = true) as
  select a.id as account_id,
    coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'income' and archived_at is null), 0)::bigint as income,
    coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'expense' and archived_at is null), 0)::bigint as expense,
    (coalesce((select sum(amount) from public.transactions where to_account_id = a.id and archived_at is null), 0)
      - coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'transfer' and archived_at is null), 0))::bigint as transfer
  from public.accounts a;

revoke all on public.space_balances, public.account_sums from anon, authenticated;
grant select on public.space_balances, public.account_sums to authenticated;

-- Aturan saldo kurang sekarang juga menjaga jatah tiap space.
create or replace function private.cek_saldo() returns trigger
language plpgsql set search_path = ''
as $$
declare
  turun uuid[];
  nama text;
  kurang bigint;
  arsip boolean;
  ruang text;
begin
  if tg_table_name = 'accounts' then
    turun := array[new.id];
  elsif tg_op = 'INSERT' then
    if new.kind <> 'income' and new.archived_at is null then turun := array[new.account_id]; end if;
  else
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

  perform 1 from public.accounts where id = any (turun) order by id for no key update;

  select a.name, -b.balance, a.archived_at is not null into nama, kurang, arsip
    from public.accounts a join public.account_balances b on b.account_id = a.id
    where a.id = any (turun) and b.balance < 0
    order by a.id limit 1;
  if not found and tg_table_name = 'transactions' then
    select a.name, -b.balance, a.archived_at is not null, s.name into nama, kurang, arsip, ruang
      from public.accounts a
      join public.space_balances b on b.account_id = a.id and b.space_id = new.space_id
      join public.spaces s on s.id = b.space_id
      where a.id = any (turun) and b.balance < 0
      order by a.id limit 1;
  end if;
  if nama is not null then
    raise exception 'saldo_kurang' using errcode = 'check_violation',
      detail = json_build_object('akun', nama, 'kurang', kurang, 'arsip', arsip, 'space', ruang)::text;
  end if;
  return null;
end $$;

-- Tambah atau ubah akun berikut jatah per space, sekaligus. Aman diulang dengan isian yang sama.
-- p_shares: [{"space_id": "...", "share": 1000}]
create function public.save_account(p_id uuid, p_kind text, p_name text, p_shares jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  total numeric;
  pertama uuid;
  baris record;
  akun public.accounts%rowtype;
  lama jsonb;
begin
  if (select auth.uid()) is null or jsonb_typeof(p_shares) <> 'array' or jsonb_array_length(p_shares) = 0 then
    raise exception 'tidak_sah' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_shares) as x (space_id uuid, share bigint)
    where x.space_id is null or x.share is null or x.share < 0
      or x.space_id not in (select private.my_space_ids())
  ) then
    raise exception 'tidak_sah' using errcode = 'insufficient_privilege';
  end if;
  select sum(x.share) into total from jsonb_to_recordset(p_shares) as x (space_id uuid, share bigint);
  pertama := (p_shares -> 0 ->> 'space_id')::uuid;
  perform set_config('tami.bagi', '1', true);

  select * into akun from public.accounts where id = p_id for no key update;
  if not found then
    insert into public.accounts (id, space_id, kind, name, opening_balance) values (p_id, pertama, p_kind, p_name, total);
    delete from public.account_spaces where account_id = p_id;
    lama := '{}'::jsonb;
  else
    if not exists (select 1 from public.account_spaces where account_id = p_id and space_id in (select private.my_space_ids())) then
      raise exception 'tidak_sah' using errcode = 'insufficient_privilege';
    end if;
    if akun.archived_at is not null then raise exception 'akun_diarsipkan' using errcode = 'check_violation'; end if;
    select coalesce(jsonb_object_agg(space_id, share), '{}'::jsonb) into lama from public.account_spaces where account_id = p_id;
    update public.accounts set kind = p_kind, name = p_name, opening_balance = total,
      space_id = case when exists (select 1 from jsonb_to_recordset(p_shares) as x (space_id uuid) where x.space_id = akun.space_id)
        then akun.space_id else pertama end
      where id = p_id;
  end if;

  insert into public.account_spaces (account_id, space_id, share)
    select p_id, x.space_id, x.share from jsonb_to_recordset(p_shares) as x (space_id uuid, share bigint)
    on conflict (account_id, space_id) do update set share = excluded.share;

  -- Melepas space yang sudah punya transaksi dari akun ini ditolak oleh foreign key.
  begin
    delete from public.account_spaces where account_id = p_id
      and space_id in (select private.my_space_ids())
      and space_id not in (select x.space_id from jsonb_to_recordset(p_shares) as x (space_id uuid));
  exception when foreign_key_violation then
    raise exception 'space_dipakai' using errcode = 'check_violation';
  end;

  -- Jatah yang diturunkan tidak boleh sampai minus.
  select a.name as akun, -b.balance as kurang, s.name as ruang into baris
    from public.space_balances b
    join public.account_spaces j on j.account_id = b.account_id and j.space_id = b.space_id
    join public.accounts a on a.id = b.account_id
    join public.spaces s on s.id = b.space_id
    where b.account_id = p_id and b.balance < 0 and j.share < coalesce((lama ->> b.space_id::text)::bigint, 0)
    limit 1;
  if found then
    raise exception 'saldo_kurang' using errcode = 'check_violation',
      detail = json_build_object('akun', baris.akun, 'kurang', baris.kurang, 'arsip', false, 'space', baris.ruang)::text;
  end if;
  perform set_config('tami.bagi', '', true);
end $$;
revoke all on function public.save_account(uuid, text, text, jsonb) from public, anon;
grant execute on function public.save_account(uuid, text, text, jsonb) to authenticated;

-- Space baru (Shared atau Group) dengan pembuatnya sebagai owner. Personal tetap dibuat otomatis, satu per orang.
create function public.create_space(p_id uuid, p_kind text, p_name text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  saya uuid := (select auth.uid());
begin
  if saya is null or p_kind not in ('couple', 'group') then
    raise exception 'tidak_sah' using errcode = 'insufficient_privilege';
  end if;
  insert into public.spaces (id, kind, name, created_by) values (p_id, p_kind, p_name, saya) on conflict (id) do nothing;
  if found then
    insert into public.members (space_id, user_id, role) values (p_id, saya, 'owner');
  elsif not exists (select 1 from public.spaces where id = p_id and created_by = saya) then
    raise exception 'tidak_sah' using errcode = 'insufficient_privilege';
  end if;
end $$;
revoke all on function public.create_space(uuid, text, text) from public, anon;
grant execute on function public.create_space(uuid, text, text) to authenticated;

-- Tabungan Bebas di sebuah space dihitung dari jatah space itu.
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
    into bebas;
  if bebas < 0 then
    raise exception 'bebas_kurang' using errcode = 'check_violation',
      detail = json_build_object('kurang', -bebas)::text;
  end if;
  return null;
end $$;

commit;
