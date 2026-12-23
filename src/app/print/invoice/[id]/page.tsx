import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lines, Paper, Signatures } from "@/components/paper";
import { requireUser } from "@/lib/auth";
import { fmtDate, rs } from "@/lib/format";
import { saleDetail } from "@/lib/queries";

export const metadata: Metadata = { title: "Invoice" };

export default async function Invoice({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ size?: string }> }) {
  await requireUser();
  const d = saleDetail(Number((await params).id) || 0);
  if (!d) notFound();
  const roll = (await searchParams).size === "roll";
  const { sale, customer: c, items, schedule, payments } = d;
  const paid = payments.reduce((t, p) => t + p.amount, 0);
  const plan = sale.type !== "cash";
  const base = `/print/invoice/${sale.id}`;
  const person = <><p className="font-bold">{c.name}</p><p>{c.phone}</p>{c.cnic && <p>CNIC {c.cnic}</p>}{c.address && <p>{c.address}</p>}</>;
  return (
    <Paper title={plan ? "Installment invoice" : "Cash invoice"} no={sale.invoice_no} roll={roll} sizes={{ a4: base, roll: `${base}?size=roll` }} back={`/shop/sales/${sale.id}`}>
      {sale.status === "cancelled" && <p className="mb-4 border-2 border-bad py-1 text-center text-lg font-bold text-bad">CANCELLED</p>}
      <div className={roll ? "" : "flex justify-between gap-8"}>
        <div>{person}</div>
        <div className={roll ? "mt-2" : "text-right"}><p>Date: {fmtDate(sale.date)}</p><p>Sold by: {d.salesman ?? "-"}</p>{plan && <p>Guarantor: {c.guarantor_name}, {c.guarantor_phone}</p>}</div>
      </div>
      {roll ? (
        <div className="my-3 border-y border-dashed border-ink py-2">{items.map((i) => <div key={i.id} className="py-1"><p className="font-semibold">{i.name}</p><p className="flex justify-between"><span>S/N {i.serial}</span><span>{rs(i.price)}</span></p></div>)}</div>
      ) : (
        <table className="my-6 w-full [&_td]:border-b [&_td]:border-line [&_td]:py-2.5 [&_th]:border-b [&_th]:border-ink [&_th]:py-2 [&_th]:text-left"><thead><tr><th>Product</th><th>Serial number</th><th>Warranty</th><th className="!text-right">Price</th></tr></thead><tbody>{items.map((i) => <tr key={i.id}><td className="font-semibold">{i.name}</td><td>{i.serial}</td><td>{i.warranty || "-"}</td><td className="text-right tabular-nums">{rs(i.price)}</td></tr>)}</tbody></table>
      )}
      <div className={roll ? "" : "ml-auto max-w-xs"}>
        <Lines rows={[["Subtotal", rs(sale.subtotal)], ...(sale.discount ? [["Discount", rs(-sale.discount)] as [string, string]] : []), ...(plan ? [[`Plan charge (${sale.markup_pct}%)`, rs(sale.markup)] as [string, string]] : []), ["Total", rs(sale.total), true], ...(plan ? [["Down payment", rs(sale.down_payment)] as [string, string]] : []), ["Received so far", rs(paid)], ["Balance", rs(sale.total - paid), true]]} />
      </div>
      {plan && (
        <section className="mt-6 break-inside-avoid">
          <h2 className="mb-2 text-[1.15em] font-bold">Payment plan: {sale.months} months</h2>
          <div className={roll ? "" : "columns-2 gap-10"}>{schedule.map((i) => <p key={i.no} className="flex break-inside-avoid justify-between gap-3 border-b border-line py-1 tabular-nums"><span className="w-6">{i.no}</span><span className="flex-1">{fmtDate(i.due_date)}</span><span className="font-semibold">{rs(i.amount)}</span><span className="w-14 text-right">{i.paid >= i.amount ? "Paid" : i.paid ? "Part" : ""}</span></p>)}</div>
        </section>
      )}
      {!roll && <Signatures names={plan ? ["Customer", "Guarantor", "For the shop"] : ["Customer", "For the shop"]} />}
    </Paper>
  );
}
