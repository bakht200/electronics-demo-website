import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lines, Paper, Signatures } from "@/components/paper";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { fmtDate, rs } from "@/lib/format";
import { saleDetail, type Payment } from "@/lib/queries";

export const metadata: Metadata = { title: "Receipt" };

export default async function ReceiptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ size?: string }> }) {
  await requireUser();
  const p = get<Payment>("SELECT * FROM payments WHERE id=?", Number((await params).id) || 0);
  if (!p) notFound();
  const { sale, customer, items, payments, schedule } = saleDetail(p.sale_id)!;
  const roll = (await searchParams).size !== "a4";
  // Balance as it stood right after this payment, so a reprint always matches the original.
  const after = sale.total - payments.filter((x) => x.id <= p.id).reduce((t, x) => t + x.amount, 0);
  const next = p.id === payments.at(-1)?.id ? schedule.find((i) => i.paid < i.amount) : undefined;
  const base = `/print/receipt/${p.id}`;
  return (
    <Paper title="Payment receipt" no={p.receipt_no} roll={roll} sizes={{ a4: `${base}?size=a4`, roll: base }} back={`/shop/sales/${sale.id}`}>
      {sale.status === "cancelled" && <p className="mb-3 border-2 border-bad py-1 text-center font-bold text-bad">SALE CANCELLED</p>}
      <Lines rows={[["Date", fmtDate(p.date)], ["Customer", customer.name], ["Phone", customer.phone], ["Invoice", sale.invoice_no], ["For", p.note], ["Paid by", p.method]]} />
      <div className="my-3 border-y border-dashed border-ink py-2">{items.map((i) => <p key={i.id}>{i.name} <span className="block">S/N {i.serial}</span></p>)}</div>
      <p className="my-4 text-center"><span className="block">Amount received</span><span className="font-display text-3xl font-extrabold tabular-nums">{rs(p.amount)}</span></p>
      <Lines rows={[["Invoice total", rs(sale.total)], ["Balance after this payment", rs(after), true], ...(next ? [["Next payment", `${rs(next.amount - next.paid)} on ${fmtDate(next.due_date)}`] as [string, string]] : [])]} />
      {!roll && <Signatures names={["Customer", "Received by"]} />}
    </Paper>
  );
}
