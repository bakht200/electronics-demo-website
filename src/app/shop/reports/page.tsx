import type { Metadata } from "next";
import Link from "next/link";
import { BarsChart, ProfitLossChart, RankBars } from "@/components/charts";
import { CsvButton, PrintButton } from "@/components/form";
import { Empty, Head, Panel, Stats } from "@/components/ui";
import { requireOwner } from "@/lib/auth";
import { all } from "@/lib/db";
import { addDays, addMonths, daysBetween, fmtDate, fmtDay, fmtMonth, rs, today, weekStart } from "@/lib/format";
import { byCategory, collected, commissions, customers, dues, monthly, pnl, sales, vendors } from "@/lib/queries";

export const metadata: Metadata = { title: "Reports" };

const TABS = [["profit", "Profit and loss"], ["sales", "Sales"], ["products", "Products"], ["customers", "Customers"], ["salesmen", "Salesmen"], ["vendors", "Vendors"], ["installments", "Installments"], ["stock", "Stock value"]] as const;
type Cell = string | number;
type Report = { cols: string[]; rows: Cell[][]; money: number[]; total?: Cell[]; links?: string[]; top?: React.ReactNode };

export default async function Reports({ searchParams }: { searchParams: Promise<{ tab?: string; from?: string; to?: string }> }) {
  await requireOwner();
  const sp = await searchParams;
  const t = today(), first = `${t.slice(0, 7)}-01`;
  const ok = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  let from = ok(sp.from) ? sp.from : first, to = ok(sp.to) ? sp.to : t;
  if (from > to) [from, to] = [to, from];
  const tab = TABS.find(([k]) => k === sp.tab)?.[0] ?? "profit";
  const url = (o: { tab?: string; from?: string; to?: string }) => `/shop/reports?${new URLSearchParams({ tab, from, to, ...o })}`;
  const ranges: [string, string, string][] = [["This month", first, t], ["Last month", addMonths(first, -1), addDays(first, -1)], ["Last 3 months", addMonths(first, -2), t], ["Last 6 months", addMonths(first, -5), t], ["This year", `${t.slice(0, 4)}-01-01`, t]];
  const snapshot = tab === "stock" || tab === "installments";
  const r = build(tab, from, to, t);
  const name = TABS.find(([k]) => k === tab)![1];
  return (
    <>
      <Head title={`${name} report`} sub={snapshot ? `As of ${fmtDate(t)}` : `${fmtDate(from)} to ${fmtDate(to)}`}><CsvButton name={`${tab}-${from}-to-${to}`} rows={[r.cols, ...r.rows, ...(r.total ? [r.total] : [])]} /><PrintButton label="Print report" /></Head>
      <nav aria-label="Reports" className="no-print mb-4 flex flex-wrap gap-2">{TABS.map(([k, l]) => <Link key={k} href={url({ tab: k })} aria-current={k === tab ? "page" : undefined} className="rounded-full bg-white px-4 py-1.5 font-semibold ring-1 ring-line hover:bg-mint aria-[current]:bg-teal aria-[current]:text-white">{l}</Link>)}</nav>
      {!snapshot && (
        <div className="no-print mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {ranges.map(([l, a, b]) => <Link key={l} href={url({ from: a, to: b })} aria-current={a === from && b === to ? "true" : undefined} className="link aria-[current]:text-ink aria-[current]:no-underline">{l}</Link>)}
          <form key={`${from}${to}`} className="flex flex-wrap items-center gap-2 sm:ml-auto"><input type="hidden" name="tab" value={tab} /><input type="date" name="from" aria-label="From" defaultValue={from} max={t} className="input w-auto" /> to <input type="date" name="to" aria-label="To" defaultValue={to} max={t} className="input w-auto" /><button className="btn btn-line">Show</button></form>
        </div>
      )}
      <div className="grid gap-5">
        {r.top}
        <Panel>
          {r.rows.length ? (
            <table className="table"><thead><tr>{r.cols.map((c, i) => <th key={c} className={typeof r.rows[0][i] === "number" ? "n" : ""}>{c}</th>)}</tr></thead>
              <tbody>{r.rows.map((row, n) => <tr key={n}>{row.map((c, i) => <td key={i} className={typeof c === "number" ? "n" : i === 0 ? "font-semibold" : ""}>{i === 0 && r.links ? <Link href={r.links[n]} className="hover:underline">{c}</Link> : r.money.includes(i) ? rs(Number(c)) : c}</td>)}</tr>)}</tbody>
              {r.total && <tfoot><tr>{r.total.map((c, i) => <td key={i} className={typeof c === "number" ? "n" : ""}>{typeof c === "number" && r.money.includes(i) ? rs(c) : c}</td>)}</tr></tfoot>}
            </table>
          ) : <Empty>There is nothing to report for these dates.</Empty>}
        </Panel>
      </div>
    </>
  );
}

const sum = (rows: Cell[][], i: number) => rows.reduce((t, r) => t + Number(r[i]), 0);

function build(tab: (typeof TABS)[number][0], from: string, to: string, t: string): Report {
  if (tab === "profit") {
    const p = pnl(from, to);
    const series = monthly(12).filter((m, i, a) => m.revenue || m.expenses || a.slice(0, i).some((x) => x.revenue));
    const spent = all<{ category: string; t: number }>("SELECT category,SUM(amount) t FROM expenses WHERE date BETWEEN ? AND ? GROUP BY category ORDER BY t DESC", from, to);
    const rows: Cell[][] = [["Products sold at list price", p.subtotal], ["Discounts given", -p.discount], ["Installment plan charges", p.markup], ["Total sales", p.revenue], ["Purchase cost of products sold", -p.cogs], ["Gross profit", p.gross], ["Salesman commission", -p.commission], ...spent.map((e) => [`Expense: ${e.category}`, -e.t] as Cell[])];
    return {
      cols: ["Item", "Amount"], rows, money: [1], total: [p.net < 0 ? "Net loss" : "Net profit", p.net],
      top: (
        <>
          <Stats items={[{ label: "Total sales", value: rs(p.revenue), note: `${p.sales} invoices` }, { label: "Gross profit", value: rs(p.gross), note: p.revenue ? `${((p.gross / p.revenue) * 100).toFixed(1)}% of sales` : undefined }, { label: "Commission and expenses", value: rs(p.commission + p.expenses) }, { label: p.net < 0 ? "Net loss" : "Net profit", value: rs(p.net), bad: p.net < 0 }, { label: "Money received", value: rs(collected(from, to)), note: "From customers" }]} />
          <div className="grid gap-5 xl:grid-cols-2 print:grid-cols-1">
            <Panel title="Net profit or loss by month" pad><ProfitLossChart data={series.map((m) => ({ label: fmtMonth(m.month), net: m.net }))} /></Panel>
            <Panel title="Where the money goes" pad><BarsChart data={series.map((m) => ({ label: fmtMonth(m.month), cost: m.cogs, gross: m.gross, out: m.expenses + m.commission }))} bars={[{ key: "cost", name: "Purchase cost", color: "#9fb8b4" }, { key: "gross", name: "Gross profit", color: "#0b4f4a" }, { key: "out", name: "Expenses and commission", color: "#ff8f5c" }]} /></Panel>
          </div>
          <p className="text-sm text-mute">Profit counts the full value of a sale, including the plan charge, on the day it is made. &quot;Money received&quot; shows what customers have actually paid so far.</p>
        </>
      ),
    };
  }
  if (tab === "sales") {
    const list = sales("s.status='active' AND s.date BETWEEN ? AND ? ORDER BY s.id DESC", from, to);
    const rows = list.map((s) => [s.invoice_no, fmtDate(s.date), s.customer, s.items, s.salesman ?? "-", s.type === "cash" ? "Cash" : "Installment", s.total, s.total - s.cost_total - s.commission, s.total - s.paid]);
    const daily = daysBetween(from, to) <= 31;
    const key = (d: string) => (daily ? d : weekStart(d));
    const points = new Map<string, { cash: number; plan: number }>();
    for (let d = key(from); d <= to; d = addDays(d, daily ? 1 : 7)) points.set(d, { cash: 0, plan: 0 });
    for (const s of list) points.get(key(s.date))![s.type === "cash" ? "cash" : "plan"] += s.total;
    const cash = list.filter((s) => s.type === "cash");
    return {
      cols: ["Invoice", "Date", "Customer", "Products", "Salesman", "Type", "Total", "Profit", "Balance"], rows, money: [6, 7, 8], links: list.map((s) => `/shop/sales/${s.id}`), total: ["Total", "", "", "", "", "", sum(rows, 6), sum(rows, 7), sum(rows, 8)],
      top: <><Stats items={[{ label: "Invoices", value: String(list.length) }, { label: "Cash sales", value: rs(cash.reduce((a, s) => a + s.total, 0)), note: `${cash.length} invoices` }, { label: "Installment sales", value: rs(list.reduce((a, s) => a + s.total, 0) - cash.reduce((a, s) => a + s.total, 0)), note: `${list.length - cash.length} invoices` }, { label: "Average invoice", value: rs(list.length ? sum(rows, 6) / list.length : 0) }]} />
        <Panel title={daily ? "Sales by day" : "Sales by week"} pad><BarsChart data={[...points].map(([d, v]) => ({ label: fmtDay(d), ...v }))} bars={[{ key: "cash", name: "Cash", color: "#0b4f4a" }, { key: "plan", name: "Installments", color: "#ff8f5c" }]} /></Panel></>,
    };
  }
  if (tab === "products") {
    const list = all<{ id: number; name: string; category: string; units: number; revenue: number; cost: number }>("SELECT p.id,p.brand||' '||p.model||' '||p.name name,c.name category,COUNT(*) units,SUM(i.price) revenue,SUM(i.cost) cost FROM sale_items i JOIN sales s ON s.id=i.sale_id JOIN products p ON p.id=i.product_id JOIN categories c ON c.id=p.category_id WHERE s.status='active' AND s.date BETWEEN ? AND ? GROUP BY p.id ORDER BY revenue DESC", from, to);
    const rows = list.map((p) => [p.name, p.category, p.units, p.revenue, p.cost, p.revenue - p.cost]);
    const cats = byCategory(from, to);
    return {
      cols: ["Product", "Category", "Units sold", "Sales", "Purchase cost", "Margin"], rows, money: [3, 4, 5], links: list.map((p) => `/shop/products/${p.id}`), total: ["Total", "", sum(rows, 2), sum(rows, 3), sum(rows, 4), sum(rows, 5)],
      top: cats.length ? <div className="grid gap-5 xl:grid-cols-2"><Panel title="Sales by category" pad><RankBars rows={cats.map((c) => ({ name: c.name, value: c.revenue, note: `${c.units} units` }))} /></Panel><Panel title="Margin by category" pad><RankBars rows={[...cats].sort((a, b) => b.profit - a.profit).map((c) => ({ name: c.name, value: c.profit }))} /></Panel></div> : undefined,
    };
  }
  if (tab === "customers") {
    const list = customers("", from, to).filter((c) => c.orders);
    const rows = list.map((c) => [c.name, c.phone, c.orders, c.bought, c.paid, c.bought - c.paid, c.overdue]);
    return { cols: ["Customer", "Phone", "Purchases", "Bought", "Paid", "Balance", "Overdue"], rows, money: [3, 4, 5, 6], links: list.map((c) => `/shop/customers/${c.id}`), total: ["Total", "", sum(rows, 2), sum(rows, 3), sum(rows, 4), sum(rows, 5), sum(rows, 6)], top: list.length ? <Panel title="Top customers" pad><RankBars rows={list.slice(0, 8).map((c) => ({ name: c.name, value: c.bought }))} /></Panel> : undefined };
  }
  if (tab === "salesmen") {
    const list = commissions(from, to);
    const rows = list.map((m) => [m.name, m.sales, m.revenue, m.earned, m.paid, m.earned - m.paid]);
    return { cols: ["Salesman", "Sales", "Sales value", "Commission", "Paid", "To pay"], rows, money: [2, 3, 4, 5], total: ["Total", sum(rows, 1), sum(rows, 2), sum(rows, 3), sum(rows, 4), sum(rows, 5)], top: <Panel title="Sales by salesman" pad><RankBars rows={list.map((m) => ({ name: m.name, value: m.revenue, note: `${m.sales} sales` }))} /></Panel> };
  }
  if (tab === "vendors") {
    const now = new Map(vendors().map((v) => [v.id, v.purchased - v.paid]));
    const list = vendors(from, to);
    const rows = list.map((v) => [v.name, v.city, v.units, v.purchased, v.paid, now.get(v.id) ?? 0]);
    return { cols: ["Vendor", "City", "Units", "Purchased", "Paid", "Owed today"], rows, money: [3, 4, 5], links: list.map((v) => `/shop/vendors/${v.id}`), total: ["Total", "", sum(rows, 2), sum(rows, 3), sum(rows, 4), sum(rows, 5)], top: <Panel title="Purchases by vendor" pad><RankBars rows={[...list].sort((a, b) => b.purchased - a.purchased).map((v) => ({ name: v.name, value: v.purchased, note: `${v.units} units` }))} /></Panel> };
  }
  if (tab === "installments") {
    const list = dues("0", "9");
    const left = (a: number, b: number) => list.filter((x) => { const l = daysBetween(x.due_date, t); return l >= a && l <= b; }).reduce((s, x) => s + x.amount - x.paid, 0);
    const late = list.filter((x) => x.due_date < t);
    const rows = late.map((x) => [x.customer, x.phone, x.invoice_no, `${x.no} of ${x.months}`, fmtDate(x.due_date), daysBetween(x.due_date, t), x.amount - x.paid]);
    return { cols: ["Customer", "Phone", "Invoice", "Installment", "Due date", "Days late", "Amount"], rows, money: [6], links: late.map((x) => `/shop/sales/${x.sale_id}`), total: ["Total overdue", "", "", "", "", "", sum(rows, 6)], top: <Stats items={[{ label: "Not due yet", value: rs(left(-1e5, 0)) }, { label: "1 to 30 days late", value: rs(left(1, 30)) }, { label: "31 to 60 days late", value: rs(left(31, 60)), bad: left(31, 60) > 0 }, { label: "Over 60 days late", value: rs(left(61, 1e5)), bad: left(61, 1e5) > 0 }]} /> };
  }
  const list = all<{ id: number; name: string; category: string; n: number; cost: number; price: number }>("SELECT p.id,p.brand||' '||p.model||' '||p.name name,c.name category,COUNT(*) n,SUM(u.cost) cost,SUM(u.price) price FROM units u JOIN products p ON p.id=u.product_id JOIN categories c ON c.id=p.category_id WHERE u.status='in_stock' GROUP BY p.id ORDER BY cost DESC");
  const rows = list.map((p) => [p.name, p.category, p.n, p.cost, p.price, p.price - p.cost]);
  const cats = Map.groupBy(list, (p) => p.category);
  return { cols: ["Product", "Category", "Units", "Purchase value", "Selling value", "Expected margin"], rows, money: [3, 4, 5], links: list.map((p) => `/shop/products/${p.id}`), total: ["Total", "", sum(rows, 2), sum(rows, 3), sum(rows, 4), sum(rows, 5)], top: <Panel title="Money in stock by category" pad><RankBars rows={[...cats].map(([name, l]) => ({ name, value: l.reduce((a, p) => a + p.cost, 0), note: `${l.reduce((a, p) => a + p.n, 0)} units` })).sort((a, b) => b.value - a.value)} /></Panel> };
}
