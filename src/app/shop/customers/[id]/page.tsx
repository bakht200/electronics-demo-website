import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerForm } from "@/components/customer-form";
import { PrintButton } from "@/components/form";
import { Badge, Empty, Head, Panel, Stats } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { fmtDate, rs, today } from "@/lib/format";
import { sales, type Customer, type Payment } from "@/lib/queries";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id) || 0;
  const c = get<Customer>("SELECT * FROM customers WHERE id=?", id);
  if (!c) notFound();
  const list = sales("s.customer_id=? ORDER BY s.id DESC", id);
  const live = list.filter((s) => s.status === "active");
  const pays = all<Payment & { invoice_no: string }>("SELECT p.*,s.invoice_no FROM payments p JOIN sales s ON s.id=p.sale_id WHERE s.customer_id=? ORDER BY p.id DESC", id);
  const overdue = get<{ t: number }>("SELECT COALESCE(SUM(i.amount-i.paid),0) t FROM installments i JOIN sales s ON s.id=i.sale_id WHERE s.customer_id=? AND s.status='active' AND i.due_date<?", id, today())!.t;
  const bought = live.reduce((t, s) => t + s.total, 0), paid = live.reduce((t, s) => t + s.paid, 0);
  return (
    <>
      <Head title={c.name} sub={[c.phone, c.cnic && `CNIC ${c.cnic}`, c.address].filter(Boolean).join(", ")}><CustomerForm c={c} /><PrintButton label="Print statement" /></Head>
      <Stats items={[{ label: "Total bought", value: rs(bought) }, { label: "Paid", value: rs(paid) }, { label: "Balance", value: rs(bought - paid) }, { label: "Overdue", value: rs(overdue), bad: overdue > 0 }]} />
      {c.guarantor_name && <p className="mt-4"><span className="text-mute">Guarantor:</span> {c.guarantor_name}, {c.guarantor_phone}{c.guarantor_cnic && `, CNIC ${c.guarantor_cnic}`}</p>}
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
        <Panel title="Purchases">{list.length ? <table className="table"><thead><tr><th>Invoice</th><th>Products</th><th className="n">Total</th><th className="n">Balance</th></tr></thead><tbody>{list.map((s) => <tr key={s.id}><td><Link href={`/shop/sales/${s.id}`} className="link">{s.invoice_no}</Link><p className="whitespace-nowrap text-mute">{fmtDate(s.date)}</p></td><td>{s.items}</td><td className="n">{rs(s.total)}</td><td className="n font-semibold">{s.status === "cancelled" ? <Badge tone="bad">Cancelled</Badge> : rs(s.total - s.paid)}</td></tr>)}</tbody></table> : <Empty>No purchases yet.</Empty>}</Panel>
        <Panel title="Payments">{pays.length ? <table className="table"><thead><tr><th>Receipt</th><th>For</th><th className="n">Amount</th></tr></thead><tbody>{pays.map((p) => <tr key={p.id}><td><Link href={`/print/receipt/${p.id}`} target="_blank" className="link">{p.receipt_no}</Link><p className="whitespace-nowrap text-mute">{fmtDate(p.date)}</p></td><td>{p.note}<p className="text-mute">{p.invoice_no}, {p.method}</p></td><td className="n font-semibold">{rs(p.amount)}</td></tr>)}</tbody></table> : <Empty>No payments yet.</Empty>}</Panel>
      </div>
    </>
  );
}
