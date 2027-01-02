import type { Metadata } from "next";
import Link from "next/link";
import { Compare, GoalJars, Panel, Trend } from "@/components/analytics/charts";
import { Donut } from "@/components/analytics/donut";
import { Filters } from "@/components/analytics/filters";
import { Avatar } from "@/components/avatar";
import { PageBody } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { byCategory, byMember, counted, totals } from "@/lib/analytics";
import { getRecorded } from "@/lib/analytics-data";
import { formatRupiah, initials } from "@/lib/format";
import { getGoals } from "@/lib/goals-data";
import { getMembers } from "@/lib/members-data";
import { activeSpace } from "@/lib/spaces-data";
import { accountChoices, dateString, monthLabel, monthOf, parseMonth, shiftMonth } from "@/lib/transactions";
import { getCategories, getLatest, getMonthRows } from "@/lib/transactions-data";

export const metadata: Metadata = { title: "Analytics" };

type Params = { bulan?: string | string[]; akun?: string | string[]; tampil?: string | string[] };

export default async function Halaman({ searchParams }: { searchParams: Promise<Params> }) {
  const { bulan, akun, tampil } = await searchParams;
  const current = monthOf(dateString(new Date(), "Asia/Jakarta"));
  const [context, accounts, categories, goals, latest] = await Promise.all([activeSpace(), getAccounts(), getCategories(), getGoals(), getLatest()]);
  // Gagal dibaca: error.tsx, jangan sampai tampil sebagai data kosong.
  if (!context || !accounts || !categories || !goals || !latest) throw new Error("Gagal membaca Analytics");

  const maxMonth = latest.date && monthOf(latest.date) > current ? monthOf(latest.date) : current;
  const month = parseMonth(bulan, current, maxMonth);
  const account = accounts.find((item) => item.id === akun)?.id ?? "";
  // 24 bulan terakhir di dropdown; bulan lebih lama dari URL tetap ikut.
  const months = Array.from({ length: 24 }, (_, index) => shiftMonth(maxMonth, -index));
  if (!months.includes(month)) months.push(month);

  const shared = context.space.kind !== "personal";
  const view = shared && tampil === "anggota" ? "anggota" : "";
  const trendMonths = [-5, -4, -3, -2, -1, 0].map((by) => shiftMonth(month, by));
  const [history, members, recorded] = await Promise.all([
    Promise.all(trendMonths.map(getMonthRows)),
    shared ? getMembers() : [],
    shared ? getRecorded(month) : [],
  ]);
  if (history.some((rows) => !rows) || !members || !recorded) throw new Error("Gagal membaca Analytics");

  const rows = counted(history[5]!, account);
  const { income, expense, net } = totals(rows);
  const slices = byCategory(rows, categories);
  const active = goals.filter((goal) => !goal.archived_at);
  const people = byMember(counted(recorded, account), [...members].sort((a, b) => a.joined_at.localeCompare(b.joined_at)));

  // Kalimat ringkasan di bawah tiap grafik.
  const percentText = (value: number) => `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
  const top = slices.filter((slice) => slice.name !== "Kategori lain").slice(0, 2);
  const trend = trendMonths.map((value, index) => ({ month: value, net: totals(counted(history[index]!, account)).net }));
  const change = trend[5].net - trend[4].net;
  const allocated = active.reduce((sum, goal) => sum + goal.total, 0);
  const balance = totalBalance(accounts);
  const today = dateString(new Date(), "Asia/Jakarta");
  const tabHref = (value: string) => `/lainnya/analytics?bulan=${month}${account ? `&akun=${account}` : ""}${value ? `&tampil=${value}` : ""}`;

  return (
    <PageBody spaceId={context.spaceId}>
      {shared && (
        <nav aria-label="Tampilan analitik" className="flex w-full gap-1 rounded-full border border-line/40 bg-surface p-1 shadow-card lg:w-fit lg:self-end">
          {(
            [
              ["", "Analitik Space", "bar_chart"],
              ["anggota", "Analitik Anggota", "group"],
            ] as const
          ).map(([value, label, icon]) => (
            <Link
              key={label}
              href={tabHref(value)}
              scroll={false}
              aria-current={view === value ? "page" : undefined}
              className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold lg:flex-none ${view === value ? "bg-ink text-white" : "hover:bg-lavender"}`}
            >
              <Icon name={icon} size={16} />
              {label}
            </Link>
          ))}
        </nav>
      )}

      <Card>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <Filters view={view} month={month} months={months} account={account} accounts={accountChoices(accounts, [account]).map(({ id, name }) => ({ id, name }))} />
          <p className="self-start rounded-full bg-blue px-4 py-1 text-xs font-medium lg:self-auto">Transfer dan penyesuaian saldo nggak dihitung</p>
        </div>
      </Card>

      {!rows.length ? (
        <Card padding="p-8" className="items-center text-center">
          <span aria-hidden="true" className="flex size-28 items-center justify-center rounded-full bg-lavender">
            <span className="flex size-20 items-center justify-center rounded-full bg-blue">
              <Icon name="bar_chart" size={32} />
            </span>
          </span>
          <h2 className="font-display text-base font-semibold">Data belum cukup buat dianalisis</h2>
          <p className="max-w-112 text-sm text-muted">
            Belum ada pemasukan atau pengeluaran di {monthLabel(month)}
            {account ? " untuk akun ini" : ""}. Catat dulu, nanti ringkasannya muncul.
          </p>
          <ButtonLink href="/transaksi" variant="primary">
            Catat transaksi
          </ButtonLink>
        </Card>
      ) : view === "" ? (
        <>
          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
            <Panel
              title="Pengeluaran per kategori"
              chip={monthLabel(month)}
              note={
                top.length
                  ? `${top.map((slice) => slice.name).join(" dan ")} menyumbang ${percentText(top.reduce((sum, slice) => sum + slice.percent, 0))} dari pengeluaran ${monthLabel(month)}.`
                  : undefined
              }
            >
              <Donut slices={slices} total={expense} />
            </Panel>
            <Panel
              title="Pemasukan vs pengeluaran"
              chip={`${net > 0 ? "+" : ""}${formatRupiah(net)}`}
              chipClass={net < 0 ? "bg-expense text-white" : "bg-income text-white"}
              note={
                net === 0
                  ? "Pemasukan dan pengeluaran bulan ini pas seimbang."
                  : `Pemasukan bulan ini ${net > 0 ? "lebih tinggi" : "lebih rendah"} ${formatRupiah(Math.abs(net))} daripada pengeluaran, di luar transfer.`
              }
            >
              <Compare income={income} expense={expense} />
            </Panel>
          </div>

          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12">
            <Panel
              title="Tren arus kas"
              subtitle="Pemasukan dikurangi pengeluaran per bulan"
              chip={`${monthLabel(trendMonths[0]).split(" ")[0]} sampai ${monthLabel(month)}`}
              chipClass="bg-blue"
              note={change === 0 ? "Arus kas bulan ini sama seperti bulan sebelumnya." : `Arus kas ${monthLabel(month)} ${change > 0 ? "naik" : "turun"} ${formatRupiah(Math.abs(change))} dari bulan sebelumnya.`}
              className="lg:col-span-7"
            >
              <Trend points={trend} />
            </Panel>
            <Panel
              title="Progres goals"
              chip={`${active.length} aktif`}
              note={
                active.length && balance > 0
                  ? `${formatRupiah(allocated)} atau ${percentText((allocated / balance) * 100)} dari total saldo sudah dialokasikan. Nggak ikut saringan bulan dan akun.`
                  : "Progres sampai sekarang, nggak ikut saringan bulan dan akun."
              }
              className="lg:col-span-5"
            >
              <GoalJars goals={active} today={today} />
            </Panel>
          </div>
        </>
      ) : (
            <section aria-labelledby="judul-anggota" className="flex flex-col gap-2">
              <h2 id="judul-anggota" className="font-display text-base font-semibold">
                Catatan per anggota
              </h2>
              <p className="text-xs text-muted">Dihitung dari siapa yang mencatat, bukan peringkat dan bukan siapa yang bayar.</p>
              <ul className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
                {[
                  ...people.members.map(({ member, ...sum }) => ({
                    id: member.user_id,
                    name: member.name || member.email,
                    mark: initials(member.name, member.email),
                    role: member.role === "owner" ? "Owner" : "Member",
                    ...sum,
                  })),
                  ...(people.others.count ? [{ id: "lain", name: "Lainnya", mark: "?", role: "Sudah keluar atau pencatatnya nggak diketahui", ...people.others }] : []),
                ].map((person) => (
                  <li key={person.id} className="flex min-w-0">
                    <Card className="w-full">
                      <div className="flex items-center gap-2">
                        <Avatar initials={person.mark} size="card" />
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-base font-semibold">{person.name}</h3>
                          <p className="text-xs text-muted">
                            {person.role} • {person.count} catatan
                          </p>
                        </div>
                      </div>
                      <dl className="grid gap-2 sm:grid-cols-2">
                        {[
                          ["Pemasukan dicatat", person.income],
                          ["Pengeluaran dicatat", person.expense],
                        ].map(([label, value]) => (
                          <div key={label} className="rounded-tile border border-line/40 bg-bg p-2">
                            <dt className="text-xs text-muted">{label}</dt>
                            <dd className="font-display text-base font-bold tabular-nums wrap-anywhere">{formatRupiah(Number(value))}</dd>
                          </div>
                        ))}
                      </dl>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
      )}
    </PageBody>
  );
}
