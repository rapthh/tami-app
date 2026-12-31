-- Potongan 3: space, anggota, dan akun uang. Tempel seluruh file ini sekali di SQL Editor Supabase.
-- Satu transaksi: kalau ada yang gagal (misalnya dijalankan dua kali), tidak ada yang berubah.
begin;

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('personal', 'couple', 'group')),
  name text not null check (name ~ '[^[:space:]]' and char_length(name) <= 40),
  -- shortcut: akun login dihapus = space ikut terhapus. Sebelum ada space bareng, tambahkan serah-terima owner.
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index spaces_satu_personal on public.spaces (created_by) where kind = 'personal';

create table public.members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (space_id, user_id)
);
create index members_user on public.members (user_id);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  kind text not null check (kind in ('bank', 'ewallet', 'cash', 'custom')),
  name text not null check (name ~ '[^[:space:]]' and char_length(name) <= 40),
  opening_balance bigint not null default 0 check (opening_balance between 0 and 99999999999),
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create index accounts_space on public.accounts (space_id);

-- Fungsi bantu di schema yang tidak dibuka ke API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- security definer: policy di members tidak boleh membaca members lewat policy-nya sendiri (rekursi).
create function private.my_space_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$ select space_id from public.members where user_id = (select auth.uid()) $$;
revoke all on function private.my_space_ids() from public;
grant execute on function private.my_space_ids() to authenticated;

-- Hak akses. anon tidak dapat apa-apa; tidak ada grant delete untuk siapa pun (hapus = arsip).
-- space dan anggota hanya bisa dibaca; yang membuatnya hanya trigger di bawah.
alter table public.spaces enable row level security;
alter table public.members enable row level security;
alter table public.accounts enable row level security;

revoke all on public.spaces, public.members, public.accounts from anon, authenticated;
grant select on public.spaces, public.members, public.accounts to authenticated;
grant insert (id, space_id, kind, name, opening_balance) on public.accounts to authenticated;
grant update (kind, name, opening_balance, archived_at) on public.accounts to authenticated;

create policy spaces_lihat on public.spaces for select to authenticated
  using (id in (select private.my_space_ids()));
create policy members_lihat on public.members for select to authenticated
  using (space_id in (select private.my_space_ids()));
create policy accounts_lihat on public.accounts for select to authenticated
  using (space_id in (select private.my_space_ids()));
create policy accounts_tambah on public.accounts for insert to authenticated
  with check (space_id in (select private.my_space_ids()));
create policy accounts_ubah on public.accounts for update to authenticated
  using (space_id in (select private.my_space_ids()))
  with check (space_id in (select private.my_space_ids()));

-- Akun arsip tidak bisa diubah sebelum dipulihkan; waktu arsip selalu jam server.
create function private.jaga_akun() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.archived_at is null then
    if new.archived_at is not null then new.archived_at := now(); end if;
  elsif new.archived_at is not null then
    if (new.kind, new.name, new.opening_balance) is distinct from (old.kind, old.name, old.opening_balance) then
      raise exception 'akun_diarsipkan' using errcode = 'check_violation';
    end if;
    new.archived_at := old.archived_at; -- arsipkan ulang (coba lagi) tidak menggeser waktunya
  end if;
  return new;
end $$;
create trigger accounts_jaga before update on public.accounts
  for each row execute function private.jaga_akun();

-- Space Personal otomatis: untuk user baru (trigger) dan user lama (baris select di bawah).
create function private.buat_space_personal(pemilik uuid) returns void
language sql security definer set search_path = ''
as $$
  with baru as (
    insert into public.spaces (kind, name, created_by) values ('personal', 'Personal', pemilik)
    on conflict (created_by) where kind = 'personal' do nothing
    returning id, created_by
  )
  insert into public.members (space_id, user_id, role) select id, created_by, 'owner' from baru;
$$;
revoke all on function private.buat_space_personal(uuid) from public;

create function private.user_baru() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.buat_space_personal(new.id);
  return new;
end $$;
revoke all on function private.user_baru() from public;
create trigger tami_user_baru after insert on auth.users
  for each row execute function private.user_baru();

select private.buat_space_personal(id) from auth.users;

commit;
