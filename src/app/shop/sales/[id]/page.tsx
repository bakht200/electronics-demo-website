import { Printer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Modal } from "@/components/form";
import { Badge, Field, Head, Method, Panel, Stats } from "@/components/ui";
import { cancelSale, collectInstallment } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { fmtDate, rs, today } from "@/lib/format";
import { saleDetail } from "@/lib/queries";

export const metadata: Metadata = { title: "Sale" };

export default async function SalePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const u = await requireUser();
  const d = saleDetail(Number((await params).id) || 0);
  if (!d) notFound();
  const { sale, customer, items, schedule, payments } = d;
  const paid = payments.reduce((t, p) => t + p.amount, 0);
  const balance = sale.total - paid;
  const next = schedule.find((i) => i.paid < i.amount);
  const t = today();
  const off = sale.status === "cancelled";
  return (
    <>
      {(await searchParams).new && <p role="status" className="mb-5 rounded-lg bg-mint px-4 py-3 font-semibold text-teal">Sale completed. Print the receipt for {customer.name}.</p>}
      <Head title={sale.invoice_no} sub={<>{fmtDate(sale.date)}, {sale.type === "cash" ? "cash sale" : `${sale.months} month plan`} {off && <Badge tone="bad">Cancelled</Badge>}</>}>
        {!off && u.role === "owner" && <Modal label="Cancel sale" title="Cancel this sale?" className="btn btn-bad"><p className="mb-4">The products go back into stock and the sale leaves your profit and commission. {rs(paid)} has been received, so return it to the customer yourself.</p><ActionForm action={cancelSale} submit="Cancel this sale" tone="btn-bad"><input type="hidden" name="id" value={sale.id} /></ActionForm></Modal>}
        <Link href={`/print/invoice/${sale.id}`} target="_blank" className="btn btn-line"><Printer className="size-4" /> Print invoice</Link>
        {!off && next && (
          <Modal label="Take payment" title="Take a payment">
            <ActionForm action={collectInstallment} submit="Save and open receipt" then="/print/receipt/:id">
              <input type="hidden" name="sale_id" value={sale.id} />
              <Field label="Amount" name="amount" type="number" min={1} max={balance} defaultValue={next.amount - next.paid} required hint={`Next due: ${rs(next.amount - next.paid)} on ${fmtDate(next.due_date)}. Full balance: ${rs(balance)}. Extra money goes to the following months.`} />
              <Method />
            </ActionForm>
          </Modal>
        )}
      </Head>
      <Stats items={[
        { label: "Invoice total", value: rs(sale.total), note: sale.markup ? `Includes ${rs(sale.markup)} plan charge` : sale.discount ? `After ${rs(sale.discount)} discount` : undefined },
        { label: "Received", value: rs(paid) },
        { label: "Balance", value: off ? "-" : rs(balance), note: balance === 0 && !off ? "Fully paid" : undefined },
        ...(u.role === "owner" ? [{ label: "Profit on this sale", value: rs(off ? 0 : sale.total - sale.cost_total - sale.commission), note: `After ${rs(sale.commission)} commission` }] : []),
      ]} />
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Products"><table className="table"><thead><tr><th>Product</th><th>Serial number</th><th className="n">Price</th></tr></thead><tbody>{items.map((i) => <tr key={i.id}><td className="font-semibold">{i.name}<p className="font-normal text-mute">{i.warranty}</p></td><td className="whitespace-nowrap">{i.serial}</td><td className="n">{rs(i.price)}</td></tr>)}</tbody></table></Panel>
          {schedule.length > 0 && (
            <Panel title="Installments"><table className="table"><thead><tr><th>No.</th><th>Due date</th><th className="n">Amount</th><th className="n">Received</th><th>Status</th></tr></thead><tbody>
              {schedule.map((i) => <tr key={i.id}><td>{i.no}</td><td>{fmtDate(i.due_date)}</td><td className="n">{rs(i.amount)}</td><td className="n">{i.paid ? rs(i.paid) : "-"}</td><td>{i.paid >= i.amount ? <Badge tone="good">Paid</Badge> : off ? "-" : i.due_date < t ? <Badge tone="bad">Overdue</Badge> : i.paid ? <Badge tone="warn">Part paid</Badge> : <Badge>Upcoming</Badge>}</td></tr>)}
            </tbody></table></Panel>
          )}
        </div>
        <div className="grid min-w-0 gap-5">
          <Panel title="Customer" pad action={<Link href={`/shop/customers/${customer.id}`} className="link text-sm">Open account</Link>}>
            <p className="font-semibold">{customer.name}</p><p>{customer.phone}</p>{customer.cnic && <p>CNIC {customer.cnic}</p>}<p className="text-mute">{customer.address}</p>
            {sale.type !== "cash" && <p className="mt-3 border-t border-line pt-3"><span className="text-mute">Guarantor:</span> {customer.guarantor_name}, {customer.guarantor_phone}</p>}
            <p className="mt-3 border-t border-line pt-3"><span className="text-mute">Sold by:</span> {d.salesman ?? "-"}</p>
          </Panel>
          <Panel title="Payments received"><table className="table"><tbody>{payments.map((p) => <tr key={p.id}><td><Link href={`/print/receipt/${p.id}`} target="_blank" className="link">{p.receipt_no}</Link><p className="text-mute">{fmtDate(p.date)}, {p.method}</p></td><td>{p.note}</td><td className="n font-semibold">{rs(p.amount)}</td></tr>)}</tbody></table></Panel>
        </div>
      </div>
    </>
  );
}
