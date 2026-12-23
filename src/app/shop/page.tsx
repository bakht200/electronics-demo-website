import { PackagePlus, ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BarsChart, ProfitLossChart, RankBars } from "@/components/charts";
import { Badge, Empty, Head, Panel, Stats } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { addDays, daysBetween, fmtDay, fmtMonth, rs, today } from "@/lib/format";
import { byCategory, collected, dues, dueTotals, monthly, pnl, sales } from "@/lib/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const u = await requireUser();
  const owner = u.role === "owner";
  const t = today();
  const from = `${t.slice(0, 7)}-01`;
  const m = pnl(from, t);
  const d = dueTotals(t);
  const got = collected(t, t);
  const series = owner ? monthly(9).map((x) => ({ label: fmtMonth(x.month), revenue: x.revenue, collected: x.collected, net: x.net })) : [];
  const due = dues("0", addDays(t, 7)).slice(-60);
  const next = [...due.filter((x) => x.due_date >= t), ...due.filter((x) => x.due_date < t).reverse()].slice(0, 7);
  const low = all<{ id: number; name: string; n: number }>("SELECT p.id,p.brand||' '||p.model name,(SELECT COUNT(*) FROM units u WHERE u.product_id=p.id AND u.status='in_stock') n FROM products p WHERE p.active=1 AND n<=1 ORDER BY n,name LIMIT 8");
  return (
    <>
      {(await searchParams).denied && <p role="alert" className="mb-5 rounded-lg bg-[#ffe9d6] px-4 py-3 font-medium text-[#8a3a06]">That page is for the shop owner only.</p>}
      <Head title="Dashboard" sub={`${fmtMonth(t.slice(0, 7), true)} so far`}>
        <Link href="/shop/stock/new" className="btn btn-line"><PackagePlus className="size-4" /> Receive stock</Link>
        <Link href="/shop/sell" className="btn"><ShoppingCart className="size-4" /> New sale</Link>
      </Head>
      <Stats items={[
        { label: "Sales this month", value: rs(m.revenue), note: `${m.sales} invoices` },
        ...(owner ? [{ label: m.net < 0 ? "Net loss" : "Net profit", value: rs(m.net), note: "After commission and expenses", bad: m.net < 0 }] : []),
        { label: "Received today", value: rs(got), note: "Cash, bank and wallets" },
        { label: "Overdue installments", value: rs(d.overdue), note: `${d.overdue_n} payments late`, bad: d.overdue > 0 },
        { label: "Still to collect", value: rs(d.balance), note: "On all plans" },
      ]} />
      {owner && (
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Panel title="Sales and money received" pad><BarsChart data={series} bars={[{ key: "revenue", name: "Sales", color: "#0b4f4a" }, { key: "collected", name: "Received", color: "#ff8f5c" }]} /></Panel>
          <Panel title="Profit and loss" pad><ProfitLossChart data={series} /></Panel>
        </div>
      )}
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Installments to collect" action={<Link href="/shop/installments" className="link text-sm">See all</Link>}>
          {next.length ? (
            <table className="table"><thead><tr><th>Customer</th><th>Due</th><th className="n">Amount</th><th /></tr></thead><tbody>
              {next.map((x) => { const late = daysBetween(x.due_date, t); return (
                <tr key={x.id}><td><Link href={`/shop/customers/${x.customer_id}`} className="font-semibold hover:underline">{x.customer}</Link><p className="text-mute">{x.phone}</p></td>
                  <td>{late > 0 ? <Badge tone="bad">{late} {late === 1 ? "day" : "days"} late</Badge> : late === 0 ? <Badge tone="warn">Today</Badge> : fmtDay(x.due_date)}</td>
                  <td className="n">{rs(x.amount - x.paid)}</td><td className="n"><Link href={`/shop/sales/${x.sale_id}`} className="link">Collect</Link></td></tr>
              ); })}
            </tbody></table>
          ) : <Empty>Nothing is due in the next 7 days.</Empty>}
        </Panel>
        <Panel title="Sales by category this month" pad>{m.sales ? <RankBars rows={byCategory(from, t).slice(0, 7).map((c) => ({ name: c.name, value: c.revenue, note: `${c.units}` }))} /> : <Empty>No sales yet this month.</Empty>}</Panel>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Latest sales" action={<Link href="/shop/sales" className="link text-sm">See all</Link>}>
          <table className="table"><tbody>
            {sales("s.status='active' ORDER BY s.id DESC LIMIT 6").map((s) => (
              <tr key={s.id}><td><Link href={`/shop/sales/${s.id}`} className="link">{s.invoice_no}</Link><p className="text-mute">{fmtDay(s.date)}</p></td><td><b className="font-semibold">{s.customer}</b><p className="text-mute">{s.items}</p></td><td><Badge tone={s.type === "cash" ? "good" : "warn"}>{s.type === "cash" ? "Cash" : "Installment"}</Badge></td><td className="n font-semibold">{rs(s.total)}</td></tr>
            ))}
          </tbody></table>
        </Panel>
        <Panel title="Running low">
          {low.length ? <table className="table"><tbody>{low.map((p) => <tr key={p.id}><td><Link href={`/shop/products/${p.id}`} className="font-semibold hover:underline">{p.name}</Link></td><td className="n">{p.n ? <Badge tone="warn">{p.n} left</Badge> : <Badge tone="bad">Out of stock</Badge>}</td></tr>)}</tbody></table> : <Empty>Every product has at least 2 units.</Empty>}
        </Panel>
      </div>
    </>
  );
}
