-- Sesuaikan saldo: pemasukan atau pengeluaran bertanda "penyesuaian", tidak dihitung sebagai arus kas.
-- Jalankan SESUDAH 20270107000000. Tempel seluruh file ini sekali di SQL Editor. Hanya menambah.
begin;

alter table public.transactions add column adjustment boolean not null default false;
alter table public.transactions add constraint transactions_penyesuaian
  check (not adjustment or (kind <> 'transfer' and category_id is null and note ~ '[^[:space:]]'));
grant insert (adjustment) on public.transactions to authenticated;

-- Hanya pemilik dompet yang boleh menyesuaikan saldonya. Sesudah dicatat cuma bisa diarsipkan atau dipulihkan.
create function private.cek_penyesuaian() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if not old.adjustment and not new.adjustment then return new; end if;
    if (to_jsonb(new) - 'archived_at') is distinct from (to_jsonb(old) - 'archived_at') then
      raise exception 'penyesuaian' using errcode = 'check_violation';
    end if;
  elsif not new.adjustment then
    return new;
  end if;
  if (select auth.uid()) is not null and not exists (
    select 1 from public.accounts where id = new.account_id and owner_id = (select auth.uid())
  ) then
    raise exception 'tidak_boleh' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
revoke all on function private.cek_penyesuaian() from public;
create trigger transactions_penyesuaian before insert or update on public.transactions
  for each row execute function private.cek_penyesuaian();

create or replace view public.monthly_totals with (security_invoker = true) as
  select space_id, to_char(date, 'YYYY-MM') as month, kind, sum(amount)::bigint as total
  from public.transactions
  where archived_at is null and kind <> 'transfer' and not adjustment
  group by 1, 2, 3;

-- Penyesuaian jadi baris hitungan sendiri di detail dompet. Kolom baru ditaruh di belakang.
create or replace view public.account_sums with (security_invoker = false) as
  select a.id as account_id,
    coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'income' and not adjustment and archived_at is null), 0)::bigint as income,
    coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'expense' and not adjustment and archived_at is null), 0)::bigint as expense,
    (coalesce((select sum(amount) from public.transactions where to_account_id = a.id and archived_at is null), 0)
      - coalesce((select sum(amount) from public.transactions where account_id = a.id and kind = 'transfer' and archived_at is null), 0))::bigint as transfer,
    coalesce((select sum(case when kind = 'income' then amount else -amount end) from public.transactions
      where account_id = a.id and adjustment and archived_at is null), 0)::bigint as adjustment
  from public.accounts a where a.owner_id = (select auth.uid());

-- Selisih dihitung dan dicatat dalam satu perintah, supaya hasilnya selalu sama dengan target. Aman diulang.
create function public.save_adjustment(p_account uuid, p_space uuid, p_target bigint, p_date date, p_note text) returns void
language plpgsql set search_path = ''
as $$
declare
  selisih bigint;
begin
  -- RLS accounts: cuma pemiliknya yang bisa mengunci baris ini.
  perform 1 from public.accounts where id = p_account for no key update;
  if not found then raise exception 'tidak_boleh' using errcode = 'insufficient_privilege'; end if;
  select p_target - balance into selisih from public.space_balances where account_id = p_account and space_id = p_space;
  if selisih is null or p_target < 0 then raise exception 'tidak_sah' using errcode = 'check_violation'; end if;
  if selisih = 0 then return; end if;
  insert into public.transactions (space_id, kind, amount, date, account_id, note, adjustment)
    values (p_space, case when selisih > 0 then 'income' else 'expense' end, abs(selisih), p_date, p_account, p_note, true);
end $$;
revoke all on function public.save_adjustment(uuid, uuid, bigint, date, text) from public, anon;
grant execute on function public.save_adjustment(uuid, uuid, bigint, date, text) to authenticated;

commit;
