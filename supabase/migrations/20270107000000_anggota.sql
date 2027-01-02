-- Space bareng tahap 2: pemilik dompet, undangan, izin anggota, keluar, dan pengaturan space.
-- Jalankan SESUDAH 20270106000000. Tempel seluruh file ini sekali di SQL Editor.
-- Tidak menghapus data. Aplikasi lama (satu orang per space) tetap jalan sesudah file ini dijalankan.
begin;

------------------------------------------------------------------ izin anggota
-- Lihat dan catat selalu boleh. Owner boleh semuanya; isi perms hanya dipakai untuk member.
alter table public.members add column perms text[] not null default '{}'
  check (perms <@ array['tx_edit', 'tx_archive', 'acc_add', 'settings']);

create function private.boleh(ruang uuid, izin text) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.members where space_id = ruang and user_id = (select auth.uid())
        and (role = 'owner' or izin = any (perms))) $$;
revoke all on function private.boleh(uuid, text) from public;
grant execute on function private.boleh(uuid, text) to authenticated;

------------------------------------------------------------------ pemilik dompet
alter table public.accounts add column owner_id uuid references auth.users (id) on delete cascade;
update public.accounts a set owner_id = s.created_by from public.spaces s where s.id = a.space_id;
alter table public.accounts alter column owner_id set not null;

create function private.isi_pemilik() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.owner_id := coalesce((select auth.uid()), (select created_by from public.spaces where id = new.space_id));
  return new;
end $$;
revoke all on function private.isi_pemilik() from public;
create trigger accounts_pemilik before insert on public.accounts for each row execute function private.isi_pemilik();

-- Tabel accounts (berikut total saldo awalnya) hanya untuk pemiliknya. Anggota lain membaca lewat space_accounts.
drop policy accounts_lihat on public.accounts;
drop policy accounts_ubah on public.accounts;
create policy accounts_lihat on public.accounts for select to authenticated
  using (owner_id = (select auth.uid()));
create policy accounts_ubah on public.accounts for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- closed_at: pemiliknya sudah bukan anggota. Jatahnya dikosongkan, riwayatnya tetap, tidak bisa dipakai lagi.
alter table public.account_spaces add column closed_at timestamptz;
-- Jatah yang ditutup bisa minus di kolom ini (penyeimbang transaksi lama); isian user tetap diperiksa save_account.
alter table public.account_spaces drop constraint account_spaces_share_check;
alter table public.account_spaces add column geser bigint not null default 0;
alter table public.account_spaces add constraint account_spaces_share_check check (share - geser >= 0);
alter table public.accounts drop constraint accounts_opening_balance_check;
alter table public.accounts add constraint accounts_opening_balance_check check (opening_balance between -99999999999999 and 99999999999999);
create or replace function private.sinkron_akun() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.account_spaces (account_id, space_id, share) values (new.id, new.space_id, new.opening_balance) on conflict do nothing;
  elsif coalesce(current_setting('tami.bagi', true), '') <> '1' then
    update public.account_spaces set share = share + (new.opening_balance - old.opening_balance)
      where account_id = new.id and space_id = new.space_id;
    if new.opening_balance < old.opening_balance and exists (select 1 from public.space_balances
        where account_id = new.id and space_id = new.space_id and balance < 0) then
      raise exception 'saldo_kurang' using errcode = 'check_violation';
    end if;
  end if;
  return null;
end $$;

------------------------------------------------------------------ saldo
-- Saldo seluruh akun, dihitung dari semua transaksi, siapa pun yang bertanya. Hanya dipanggil dari fungsi di sini.
create function private.saldo(akun uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select (a.opening_balance
    + coalesce((select sum(case when t.kind = 'income' then t.amount else -t.amount end)
        from public.transactions t where t.account_id = a.id and t.archived_at is null), 0)
    + coalesce((select sum(t.amount) from public.transactions t where t.to_account_id = a.id and t.archived_at is null), 0)
  )::bigint from public.accounts a where a.id = akun
$$;
revoke all on function private.saldo(uuid) from public;

-- Total akun tetap benar walau pemiliknya sudah keluar dari sebuah space: dua view ini khusus pemilik.
create or replace view public.account_balances with (security_invoker = false) as
  select a.id as account_id,
    (a.opening_balance
      + coalesce((select sum(case when t.kind = 'income' then t.amount else -t.amount end)
          from public.transactions t where t.account_id = a.id and t.archived_at is null), 0)
      + coalesce((select sum(t.amount) from public.transactions t where t.to_account_id = a.id and t.archived_at is null), 0)
    )::bigint as balance
  from public.accounts a where a.owner_id = (select auth.uid());

create or replace view public.account_sums with (security_invoker = false) as
  select a.id as account_id,
    coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'income' and archived_at is null), 0)::bigint as income,
    coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'expense' and archived_at is null), 0)::bigint as expense,
    (coalesce((select sum(amount) from public.transactions where to_account_id = a.id and archived_at is null), 0)
      - coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'transfer' and archived_at is null), 0))::bigint as transfer
  from public.accounts a where a.owner_id = (select auth.uid());

-- Dompet yang dipakai di space-ku: hanya nama, jenis, dan bagian space itu. Bukan total pemiliknya.
create view public.space_accounts with (security_barrier = true) as
  select a.id, s.space_id, a.kind, a.name, a.created_at, coalesce(s.closed_at, a.archived_at) as archived_at,
    a.owner_id = (select auth.uid()) as mine,
    (s.share - s.geser) as share,
    (s.share
      + coalesce((select sum(case when t.kind = 'income' then t.amount else -t.amount end)
          from public.transactions t where t.account_id = s.account_id and t.space_id = s.space_id and t.archived_at is null), 0)
      + coalesce((select sum(t.amount) from public.transactions t
          where t.to_account_id = s.account_id and t.space_id = s.space_id and t.archived_at is null), 0)
    )::bigint as balance
  from public.account_spaces s join public.accounts a on a.id = s.account_id
  where s.space_id in (select private.my_space_ids());
revoke all on public.space_accounts from anon, authenticated;
grant select on public.space_accounts to authenticated;

-- security definer: pemeriksaan harus melihat dompet milik anggota lain juga.
create or replace function private.cek_saldo() returns trigger
language plpgsql security definer set search_path = ''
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

  -- Bagian space dulu, supaya anggota tidak diberi tahu angka total dompet orang lain.
  if tg_table_name = 'transactions' then
    select a.name, -v.balance, a.archived_at is not null, s.name into nama, kurang, arsip, ruang
      from public.accounts a
      join lateral (select b.balance from public.space_balances b where b.account_id = a.id and b.space_id = new.space_id) v on true
      join public.spaces s on s.id = new.space_id
      where a.id = any (turun) and v.balance < 0
      order by a.id limit 1;
  end if;
  -- Untuk transaksi cek per space sudah cukup (total = jumlah semua bagian), dan total dompet orang tidak bocor.
  if nama is null and tg_table_name = 'accounts' then
    select a.name, -private.saldo(a.id), a.archived_at is not null into nama, kurang, arsip
      from public.accounts a where a.id = any (turun) and private.saldo(a.id) < 0
      order by a.id limit 1;
  end if;
  if nama is not null then
    raise exception 'saldo_kurang' using errcode = 'check_violation',
      detail = json_build_object('akun', nama, 'kurang', kurang, 'arsip', arsip, 'space', ruang)::text;
  end if;
  return null;
end $$;

create or replace function private.cek_transaksi() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  lama uuid[] := '{}';
  kategori_lama uuid;
begin
  if tg_op = 'UPDATE' then
    lama := array_remove(array[old.account_id, old.to_account_id], null);
    kategori_lama := old.category_id;
  end if;
  if new.date > (now() at time zone 'utc')::date + 1 then
    raise exception 'tanggal_nanti' using errcode = 'check_violation';
  end if;
  perform 1 from public.accounts where id = any (lama || array_remove(array[new.account_id, new.to_account_id], null))
    order by id for no key update;
  if exists (select 1 from public.account_spaces where space_id = new.space_id and closed_at is not null
      and account_id = any (lama || array_remove(array[new.account_id, new.to_account_id], null))) then
    raise exception 'dompet_ditutup' using errcode = 'check_violation';
  end if;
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

-- Tabungan Bebas dihitung dari seluruh dompet di space itu, termasuk milik anggota lain.
alter function private.cek_goal() security definer;

------------------------------------------------------------------ penjaga izin
alter table public.transactions add column created_by uuid default auth.uid();

-- auth.uid() kosong = perawatan lewat SQL Editor. tami.sistem = pembersihan oleh fungsi keluar di bawah.
create function private.jaga_izin() returns trigger
language plpgsql set search_path = ''
as $$
declare
  ruang uuid;
  izin text;
begin
  if (select auth.uid()) is null or coalesce(current_setting('tami.sistem', true), '') = '1' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  ruang := case when tg_op = 'DELETE' then old.space_id else new.space_id end;
  if tg_table_name in ('transactions', 'savings_deposits', 'goal_entries') then
    -- Mencatat (insert) selalu boleh. Arsip dan pulihkan = izin arsip; mengubah isi = izin ubah.
    if tg_op = 'UPDATE' then
      if (new.archived_at is null) is distinct from (old.archived_at is null) and not private.boleh(ruang, 'tx_archive') then
        raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
      end if;
      if (to_jsonb(new) - 'archived_at') is distinct from (to_jsonb(old) - 'archived_at') then izin := 'tx_edit';
      end if;
    end if;
  elsif tg_table_name = 'account_spaces' then
    izin := 'acc_add';
  else
    izin := 'settings';
  end if;
  if izin is not null and not private.boleh(ruang, izin) then
    raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
grant execute on function private.jaga_izin() to authenticated;

create trigger transactions_izin before update on public.transactions for each row execute function private.jaga_izin();
create trigger savings_deposits_izin before update on public.savings_deposits for each row execute function private.jaga_izin();
create trigger goal_entries_izin before update on public.goal_entries for each row execute function private.jaga_izin();
create trigger account_spaces_izin before insert on public.account_spaces for each row execute function private.jaga_izin();
create trigger categories_izin before insert or update on public.categories for each row execute function private.jaga_izin();
create trigger goals_izin before insert or update on public.goals for each row execute function private.jaga_izin();
create trigger savings_izin before insert or update on public.savings for each row execute function private.jaga_izin();
create trigger savings_accounts_izin before insert or delete on public.savings_accounts for each row execute function private.jaga_izin();

-- Kategori bawaan dibuat trigger saat space baru, sebelum ada baris anggotanya.
create or replace function private.space_baru() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform set_config('tami.sistem', '1', true);
  perform private.buat_kategori_bawaan(new.id);
  perform set_config('tami.sistem', '', true);
  return new;
end $$;

------------------------------------------------------------------ dompet: simpan (hanya pemiliknya)
create or replace function public.save_account(p_id uuid, p_kind text, p_name text, p_shares jsonb) returns void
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
    where x.space_id is null or x.share is null or x.share < 0 or x.share > 99999999999
      or x.space_id not in (select private.my_space_ids())
  ) then
    raise exception 'tidak_sah' using errcode = 'insufficient_privilege';
  end if;
  if (select count(*) <> count(distinct x.space_id) from jsonb_to_recordset(p_shares) as x (space_id uuid)) then
    raise exception 'tidak_sah' using errcode = 'check_violation';
  end if;
  select sum(x.share) into total from jsonb_to_recordset(p_shares) as x (space_id uuid, share bigint);
  pertama := (p_shares -> 0 ->> 'space_id')::uuid;
  perform set_config('tami.bagi', '1', true);

  select * into akun from public.accounts where id = p_id for no key update;
  if not found then
    if not private.boleh(pertama, 'acc_add') then raise exception 'tidak_boleh' using errcode = 'insufficient_privilege'; end if;
    insert into public.accounts (id, space_id, kind, name, opening_balance) values (p_id, pertama, p_kind, p_name, total);
    delete from public.account_spaces where account_id = p_id;
    lama := '{}'::jsonb;
  else
    if akun.owner_id <> (select auth.uid()) then raise exception 'tidak_sah' using errcode = 'insufficient_privilege'; end if;
    if akun.archived_at is not null then raise exception 'akun_diarsipkan' using errcode = 'check_violation'; end if;
    select coalesce(jsonb_object_agg(space_id, share), '{}'::jsonb) into lama from public.account_spaces where account_id = p_id;
    if exists (select 1 from public.account_spaces j join jsonb_to_recordset(p_shares) as x (space_id uuid) on x.space_id = j.space_id
        where j.account_id = p_id and j.closed_at is not null and not private.boleh(j.space_id, 'acc_add')) then
      raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
    end if;
    update public.accounts set kind = p_kind, name = p_name,
      space_id = case when exists (select 1 from jsonb_to_recordset(p_shares) as x (space_id uuid) where x.space_id = akun.space_id)
        then akun.space_id else pertama end
      where id = p_id;
  end if;

  -- Update dulu, baru insert: penjaga izin hanya untuk pemakaian di space yang baru.
  -- Yang dibuka lagi (pemiliknya gabung lagi) bagiannya 0, jadi jatah baru ditambahkan ke penyeimbangnya.
  update public.account_spaces j set share = x.share + j.geser, closed_at = null
    from jsonb_to_recordset(p_shares) as x (space_id uuid, share bigint)
    where j.account_id = p_id and j.space_id = x.space_id;
  insert into public.account_spaces (account_id, space_id, share)
    select p_id, x.space_id, x.share from jsonb_to_recordset(p_shares) as x (space_id uuid, share bigint)
    where not exists (select 1 from public.account_spaces j where j.account_id = p_id and j.space_id = x.space_id);

  begin
    delete from public.account_spaces where account_id = p_id and closed_at is null
      and space_id in (select private.my_space_ids())
      and space_id not in (select x.space_id from jsonb_to_recordset(p_shares) as x (space_id uuid));
  exception when foreign_key_violation then
    raise exception 'space_dipakai' using errcode = 'check_violation';
  end;

  update public.accounts set opening_balance = (select sum(share) from public.account_spaces where account_id = p_id) where id = p_id;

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

------------------------------------------------------------------ pengaturan space
grant update (name) on public.spaces to authenticated;
create policy spaces_ubah on public.spaces for update to authenticated
  using (private.boleh(id, 'settings')) with check (private.boleh(id, 'settings'));

-- Anggota space berikut nama dan emailnya. Hanya untuk sesama anggota.
create function public.space_members(p_space uuid)
returns table (user_id uuid, role text, perms text[], name text, email text, joined_at timestamptz, me boolean)
language sql stable security definer set search_path = ''
as $$
  select m.user_id, m.role, m.perms, coalesce(u.raw_user_meta_data ->> 'full_name', ''), u.email::text, m.created_at,
    m.user_id = (select auth.uid())
  from public.members m join auth.users u on u.id = m.user_id
  where m.space_id = p_space and p_space in (select private.my_space_ids())
  order by m.role desc, m.created_at
$$;

create function public.set_member_perms(p_space uuid, p_user uuid, p_perms text[]) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.members where space_id = p_space and user_id = (select auth.uid()) and role = 'owner') then
    raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
  end if;
  update public.members set perms = coalesce(p_perms, '{}') where space_id = p_space and user_id = p_user and role = 'member';
  if not found then raise exception 'bukan_anggota' using errcode = 'check_violation'; end if;
end $$;

create function public.transfer_owner(p_space uuid, p_user uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.spaces where id = p_space and kind <> 'personal' for update;
  if not found or not exists (select 1 from public.members where space_id = p_space and user_id = (select auth.uid()) and role = 'owner') then
    raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.members where space_id = p_space and user_id = p_user and role = 'member') then
    raise exception 'bukan_anggota' using errcode = 'check_violation';
  end if;
  update public.members set role = 'member', perms = '{}' where space_id = p_space and user_id = (select auth.uid());
  update public.members set role = 'owner', perms = '{}' where space_id = p_space and user_id = p_user;
  update public.spaces set created_by = p_user where id = p_space;
  update public.invites set revoked_at = now() where space_id = p_space and used_at is null and revoked_at is null;
end $$;

-- Keluar (p_user diri sendiri) atau dikeluarkan owner. Dompet milik yang keluar ditutup di space ini:
-- sisa bagiannya pulang ke Personal, tanda tabungan di dompet itu dilepas, riwayat transaksinya tetap.
create function public.remove_member(p_space uuid, p_user uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  saya uuid := (select auth.uid());
  rumah uuid;
  baris record;
begin
  perform 1 from public.spaces where id = p_space and kind <> 'personal' for update;
  if not found or saya is null or not exists (select 1 from public.members where space_id = p_space and user_id = saya
      and (role = 'owner' or saya = p_user)) then
    raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from public.members where space_id = p_space and user_id = p_user and role = 'owner') then
    raise exception 'owner_harus_serah' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.members where space_id = p_space and user_id = p_user) then return; end if;

  select id into rumah from public.spaces where created_by = p_user and kind = 'personal';
  perform set_config('tami.sistem', '1', true);
  perform set_config('tami.bagi', '1', true);
  perform pg_advisory_xact_lock(hashtextextended(p_space::text, 1));

  perform 1 from public.accounts a where a.owner_id = p_user
    and exists (select 1 from public.account_spaces j where j.account_id = a.id and j.space_id = p_space)
    order by a.id for no key update;
  for baris in
    select j.account_id, b.balance from public.account_spaces j
      join public.accounts a on a.id = j.account_id
      join public.space_balances b on b.account_id = j.account_id and b.space_id = j.space_id
      where j.space_id = p_space and a.owner_id = p_user and j.closed_at is null
      order by j.account_id for update of a
  loop
    update public.savings_deposits set archived_at = now()
      where space_id = p_space and to_account_id = baris.account_id and archived_at is null;
    update public.goal_entries set archived_at = now()
      where space_id = p_space and to_account_id = baris.account_id and archived_at is null;
    delete from public.savings_accounts where space_id = p_space and account_id = baris.account_id;
    update public.account_spaces set share = share - baris.balance, geser = share - baris.balance, closed_at = now()
      where space_id = p_space and account_id = baris.account_id;
    insert into public.account_spaces (account_id, space_id, share) values (baris.account_id, rumah, baris.balance)
      on conflict (account_id, space_id) do update set share = public.account_spaces.share + excluded.share;
    update public.accounts set space_id = rumah where id = baris.account_id and space_id = p_space;
  end loop;

  delete from public.members where space_id = p_space and user_id = p_user;
  update public.invites set revoked_at = now() where space_id = p_space and used_at is null and revoked_at is null;
  perform set_config('tami.sistem', '', true);
  perform set_config('tami.bagi', '', true);
end $$;

------------------------------------------------------------------ undangan (kode/tautan, sekali pakai, 7 hari)
create table public.invites (
  code text primary key,
  space_id uuid not null references public.spaces (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz,
  revoked_at timestamptz
);
create index invites_space on public.invites (space_id);
-- Tidak ada akses langsung: semuanya lewat fungsi di bawah.
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;

-- Membuat undangan baru membatalkan yang lama, jadi cuma satu kode hidup per space.
create function public.create_invite(p_space uuid) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  kode text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
begin
  perform 1 from public.spaces where id = p_space and kind <> 'personal' for update;
  if not found or not exists (select 1 from public.members where space_id = p_space and user_id = (select auth.uid()) and role = 'owner') then
    raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
  end if;
  if (select kind = 'couple' from public.spaces where id = p_space)
     and (select count(*) from public.members where space_id = p_space) >= 2 then
    raise exception 'space_penuh' using errcode = 'check_violation';
  end if;
  update public.invites set revoked_at = now() where space_id = p_space and used_at is null and revoked_at is null;
  insert into public.invites (code, space_id, created_by) values (kode, p_space, (select auth.uid()));
  return kode;
end $$;

-- Pratinjau sebelum gabung. Kosong = kodenya tidak berlaku.
create function public.peek_invite(p_code text)
returns table (space_id uuid, space_name text, kind text, inviter text, member boolean)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.name, s.kind, coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), u.email::text),
    exists (select 1 from public.members m where m.space_id = s.id and m.user_id = (select auth.uid()))
  from public.invites i
  join public.spaces s on s.id = i.space_id
  join auth.users u on u.id = i.created_by
  where i.code = upper(p_code) and i.used_at is null and i.revoked_at is null and i.expires_at > now()
    and (select auth.uid()) is not null
$$;

create function public.join_space(p_code text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  saya uuid := (select auth.uid());
  undangan public.invites%rowtype;
  jenis text;
begin
  if saya is null then raise exception 'tidak_boleh' using errcode = 'insufficient_privilege'; end if;
  select * into undangan from public.invites where code = upper(p_code) for update;
  -- Dipakai ulang oleh orang yang sama (klik dua kali) tetap berhasil selama masih anggota.
  if found and undangan.used_by = saya
     and exists (select 1 from public.members where space_id = undangan.space_id and user_id = saya) then
    return undangan.space_id;
  end if;
  if undangan.code is null or undangan.used_at is not null or undangan.revoked_at is not null or undangan.expires_at <= now() then
    raise exception 'undangan_tidak_berlaku' using errcode = 'check_violation';
  end if;
  select kind into jenis from public.spaces where id = undangan.space_id for update;
  if exists (select 1 from public.members where space_id = undangan.space_id and user_id = saya) then
    return undangan.space_id;
  end if;
  if jenis = 'couple' and (select count(*) from public.members where space_id = undangan.space_id) >= 2 then
    raise exception 'space_penuh' using errcode = 'check_violation';
  end if;
  insert into public.members (space_id, user_id, role) values (undangan.space_id, saya, 'member');
  update public.invites set used_by = saya, used_at = now() where code = undangan.code;
  return undangan.space_id;
end $$;

revoke all on function public.space_members(uuid), public.set_member_perms(uuid, uuid, text[]), public.transfer_owner(uuid, uuid),
  public.remove_member(uuid, uuid), public.create_invite(uuid), public.peek_invite(text), public.join_space(text) from public, anon;
grant execute on function public.space_members(uuid), public.set_member_perms(uuid, uuid, text[]), public.transfer_owner(uuid, uuid),
  public.remove_member(uuid, uuid), public.create_invite(uuid), public.peek_invite(text), public.join_space(text) to authenticated;

create function private.cek_id_setoran() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.from_account_id is distinct from new.to_account_id then
    if not exists (select 1 from public.transactions t where t.id = new.id and t.space_id = new.space_id and t.kind = 'transfer'
        and t.amount = new.amount and t.account_id = new.from_account_id and t.to_account_id = new.to_account_id and t.archived_at is null) then
      raise exception 'tidak_sah' using errcode = 'check_violation';
    end if;
  elsif exists (select 1 from public.transactions where id = new.id) then
    raise exception 'tidak_sah' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger savings_deposits_id before insert on public.savings_deposits for each row execute function private.cek_id_setoran();
create trigger goal_entries_id before insert on public.goal_entries for each row execute function private.cek_id_setoran();
commit;
