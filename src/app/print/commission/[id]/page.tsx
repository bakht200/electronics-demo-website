import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lines, Paper, Signatures } from "@/components/paper";
import { requireOwner } from "@/lib/auth";
import { fmtDate, fmtMonth, rs, today } from "@/lib/format";
import { commissions, sales } from "@/lib/queries";

export const metadata: Metadata = { title: "Commission slip" };

export default async function Slip({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ month?: string }> }) {
  await requireOwner();
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.exec(String((await searchParams).month ?? ""))?.[0] ?? today().slice(0, 7);
  const id = Number((await params).id) || 0;
  const m = commissions(`${month}-01`, `${month}-31`).find((x) => x.id === id);
  if (!m) notFound();
  const rows = sales("s.salesman_id=? AND s.status='active' AND substr(s.date,1,7)=? ORDER BY s.id", id, month);
  return (
    <Paper title="Commission slip" no={fmtMonth(month, true)} back={`/shop/salesmen?month=${month}`}>
      <p className="text-lg font-bold">{m.name}</p><p>{m.phone}</p>
      <table className="my-6 w-full [&_td]:border-b [&_td]:border-line [&_td]:py-2 [&_th]:border-b [&_th]:border-ink [&_th]:py-2 [&_th]:text-left"><thead><tr><th>Invoice</th><th>Date</th><th>Products</th><th className="!text-right">Commission</th></tr></thead><tbody>{rows.map((s) => <tr key={s.id}><td className="pr-3">{s.invoice_no}</td><td className="pr-3 whitespace-nowrap">{fmtDate(s.date)}</td><td>{s.items}</td><td className="text-right tabular-nums">{rs(s.commission)}</td></tr>)}</tbody></table>
      <div className="ml-auto max-w-xs"><Lines rows={[["Sales value", rs(m.revenue)], ["Commission earned", rs(m.earned)], ["Already paid", rs(m.paid)], ["To pay", rs(m.earned - m.paid), true]]} /></div>
      <Signatures names={[m.name, "Shop owner"]} />
    </Paper>
  );
}
