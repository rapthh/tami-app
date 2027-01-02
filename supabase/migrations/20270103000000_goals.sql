-- Goals: target tabungan dan kontribusinya. Jalankan SESUDAH 20270102000000. Tempel seluruh file ini sekali di SQL Editor.
-- Goal cuma label di atas saldo: tidak memindahkan uang dan tidak mengubah saldo akun. Hanya menambah.
begin;

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]' and char_length(name) <= 40),
  target bigint not null check (target between 1 and 99999999999),
  start_date date not null check (start_date >= '2000-01-01'),
  target_date date not null check (target_date >= start_date),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (space_id, id)
);

create table public.goal_entries (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  goal_id uuid not null,
  amount bigint not null check (amount between 1 and 99999999999),
  date date not null check (date >= '2000-01-01'),
  note text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  foreign key (space_id, goal_id) references public.goals (space_id, id)
);
create index goal_entries_goal on public.goal_entries (space_id, goal_id);

alter table public.goals enable row level security;
alter table public.goal_entries enable row level security;

revoke all on public.goals, public.goal_entries from anon, authenticated;
grant select on public.goals, public.goal_entries to authenticated;
-- Tidak ada grant delete (hapus = arsip). Kontribusi tidak bisa diubah, hanya dibatalkan.
grant insert (id, space_id, name, target, start_date, target_date) on public.goals to authenticated;
grant update (name, target, start_date, target_date, archived_at) on public.goals to authenticated;
grant insert (id, space_id, goal_id, amount, date, note) on public.goal_entries to authenticated;
grant update (archived_at) on public.goal_entries to authenticated;

create policy goals_lihat on public.goals for select to authenticated
  using (space_id in (select private.my_space_ids()));
create policy goals_tambah on public.goals for insert to authenticated
  with check (space_id in (select private.my_space_ids()));
create policy goals_ubah on public.goals for update to authenticated
  using (space_id in (select private.my_space_ids()))
  with check (space_id in (select private.my_space_ids()));
create policy goal_entries_lihat on public.goal_entries for select to authenticated
  using (space_id in (select private.my_space_ids()));
create policy goal_entries_tambah on public.goal_entries for insert to authenticated
  with check (space_id in (select private.my_space_ids()));
create policy goal_entries_ubah on public.goal_entries for update to authenticated
  using (space_id in (select private.my_space_ids()))
  with check (space_id in (select private.my_space_ids()));

create trigger goals_jaga before update on public.goals
  for each row execute function private.jaga_arsip();
create trigger goal_entries_jaga before update on public.goal_entries
  for each row execute function private.jaga_arsip();

-- Yang disisihkan (kontribusi baru atau yang dipulihkan) tidak boleh melebihi saldo yang masih bebas.
-- Pengeluaran sesudahnya boleh membuat Tabungan Bebas minus: uangnya memang sudah keluar, aplikasi cuma memperingatkan.
create function private.cek_goal() returns trigger
language plpgsql set search_path = ''
as $$
declare
  bebas numeric;
begin
  -- Yang baru diarsipkan tidak menambah apa pun; yang sudah aktif dan cuma diubah juga tidak.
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

  -- Satu per satu per space, supaya dua simpanan bersamaan tidak memakai saldo bebas yang sama.
  perform pg_advisory_xact_lock(hashtextextended(new.space_id::text, 1));

  select
    coalesce((select sum(b.balance) from public.accounts a join public.account_balances b on b.account_id = a.id
      where a.space_id = new.space_id and a.archived_at is null), 0)
    - coalesce((select sum(e.amount) from public.goal_entries e join public.goals g on g.id = e.goal_id
      where e.space_id = new.space_id and e.archived_at is null and g.archived_at is null), 0)
    into bebas;
  if bebas < 0 then
    raise exception 'bebas_kurang' using errcode = 'check_violation',
      detail = json_build_object('kurang', -bebas)::text;
  end if;
  return null;
end $$;

create trigger goal_entries_cek after insert or update on public.goal_entries
  for each row execute function private.cek_goal();
create trigger goals_cek after update on public.goals
  for each row execute function private.cek_goal();

create view public.goal_totals with (security_invoker = true) as
  select goal_id, sum(amount)::bigint as total, count(*)::int as entries
  from public.goal_entries where archived_at is null
  group by goal_id;

revoke all on public.goal_totals from anon, authenticated;
grant select on public.goal_totals to authenticated;

commit;
