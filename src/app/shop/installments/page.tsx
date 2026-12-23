import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/form";
import { Badge, Empty, Head, Panel, Stats } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { addDays, daysBetween, fmtDate, rs, today } from "@/lib/format";
import { collected, dues, dueTotals } from "@/lib/queries";

export const metadata: Metadata = { title: "Installments" };

export default async function Installments({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireUser();
  const t = today();
  const show = (await searchParams).show ?? "overdue";
  const [from, to] = show === "week" ? [t, addDays(t, 7)] : show === "month" ? [t, addDays(t, 31)] : ["0", addDays(t, -1)];
  const rows = dues(from, to);
  const d = dueTotals(t);
  const tabs = [["overdue", "Overdue"], ["week", "Next 7 days"], ["month", "Next 31 days"]];
  return (
    <>
      <Head title="Installments" sub="Who needs to pay, and when."><PrintButton label="Print list" className="btn btn-line" /></Head>
      <Stats items={[
        { label: "Overdue", value: rs(d.overdue), note: `${d.overdue_n} payments`, bad: d.overdue > 0 },
        { label: "Due in the next 7 days", value: rs(dues(t, addDays(t, 7)).reduce((s, x) => s + x.amount - x.paid, 0)) },
        { label: "Received this month", value: rs(collected(`${t.slice(0, 7)}-01`, t)), note: "Including cash sales" },
        { label: "Total still to collect", value: rs(d.balance) },
      ]} />
      <div className="no-print mt-5 mb-3 flex gap-2">{tabs.map(([k, l]) => <Link key={k} href={`?show=${k}`} aria-current={k === show ? "page" : undefined} className="rounded-full bg-white px-4 py-1.5 font-semibold ring-1 ring-line aria-[current]:bg-teal aria-[current]:text-white">{l}</Link>)}</div>
      <Panel>
        {rows.length ? (
          <table className="table"><thead><tr><th>Customer</th><th>Invoice</th><th>Installment</th><th>Due date</th><th className="n">Amount</th><th className="no-print" /></tr></thead><tbody>
            {rows.map((x) => { const late = daysBetween(x.due_date, t); return (
              <tr key={x.id}><td><Link href={`/shop/customers/${x.customer_id}`} className="font-semibold hover:underline">{x.customer}</Link><p className="text-mute">{x.phone}</p></td><td>{x.invoice_no}</td><td>{x.no} of {x.months}</td>
                <td>{fmtDate(x.due_date)} {late > 0 ? <Badge tone="bad">{late} {late === 1 ? "day" : "days"} late</Badge> : late === 0 && <Badge tone="warn">Today</Badge>}</td><td className="n font-semibold">{rs(x.amount - x.paid)}</td>
                <td className="n no-print"><Link href={`/shop/sales/${x.sale_id}`} className="btn btn-line btn-sm">Collect</Link></td></tr>
            ); })}
          </tbody><tfoot><tr><td colSpan={4}>Total</td><td className="n">{rs(rows.reduce((s, x) => s + x.amount - x.paid, 0))}</td><td className="no-print" /></tr></tfoot></table>
        ) : <Empty>{show === "overdue" ? "No one is late. Every due installment has been paid." : "Nothing is due in this period."}</Empty>}
      </Panel>
    </>
  );
}
