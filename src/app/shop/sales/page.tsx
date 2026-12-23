import type { Metadata } from "next";
import Link from "next/link";
import { AutoSelect } from "@/components/auto-select";
import { Badge, Empty, Head, Panel } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { fmtDate, rs } from "@/lib/format";
import { sales } from "@/lib/queries";

export const metadata: Metadata = { title: "Sales" };
const SIZE = 40;

export default async function Sales({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim(), type = String(sp.type ?? ""), page = Math.max(1, Number(sp.page) || 1);
  const where = `(?='' OR s.type=? OR s.status=?) AND (s.invoice_no||' '||c.name||' '||c.phone LIKE ? OR EXISTS(SELECT 1 FROM sale_items i WHERE i.sale_id=s.id AND i.serial||' '||i.name LIKE ?))`;
  const args = [type, type, type, `%${q}%`, `%${q}%`];
  const n = get<{ n: number }>(`SELECT COUNT(*) n FROM sales s JOIN customers c ON c.id=s.customer_id WHERE ${where}`, ...args)!.n;
  const rows = sales(`${where} ORDER BY s.id DESC LIMIT ? OFFSET ?`, ...args, SIZE, (page - 1) * SIZE);
  const link = (p: number) => `?${new URLSearchParams({ q, type, page: String(p) })}`;
  return (
    <>
      <Head title="Sales" sub={`${n} invoices`}><Link href="/shop/sell" className="btn">New sale</Link></Head>
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} aria-label="Search sales" placeholder="Invoice, customer, phone or serial number" className="input max-w-sm flex-1" />
        <AutoSelect name="type" label="Type" defaultValue={type} options={[["", "All sales"], ["cash", "Cash"], ["installment", "Installments"], ["cancelled", "Cancelled"]]} />
        <button className="btn btn-line">Search</button>
      </form>
      <Panel>
        {rows.length ? (
          <table className="table"><thead><tr><th>Invoice</th><th>Customer</th><th>Products</th><th>Salesman</th><th>Type</th><th className="n">Total</th><th className="n">Balance</th></tr></thead><tbody>
            {rows.map((s) => (
              <tr key={s.id}><td><Link href={`/shop/sales/${s.id}`} className="link">{s.invoice_no}</Link><p className="whitespace-nowrap text-mute">{fmtDate(s.date)}</p></td><td className="font-semibold">{s.customer}</td><td className="min-w-52">{s.items}</td><td>{s.salesman}</td>
                <td>{s.status === "cancelled" ? <Badge tone="bad">Cancelled</Badge> : <Badge tone={s.type === "cash" ? "good" : "warn"}>{s.type === "cash" ? "Cash" : "Installment"}</Badge>}</td>
                <td className="n font-semibold">{rs(s.total)}</td><td className="n">{s.status === "cancelled" ? "-" : s.total - s.paid ? rs(s.total - s.paid) : <span className="text-teal">Paid</span>}</td></tr>
            ))}
          </tbody></table>
        ) : <Empty>No sales match. Try another name or serial number.</Empty>}
      </Panel>
      {n > SIZE && <div className="mt-4 flex items-center justify-between"><span className="text-mute">Page {page} of {Math.ceil(n / SIZE)}</span><span className="flex gap-2">{page > 1 && <Link href={link(page - 1)} className="btn btn-line">Newer</Link>}{page * SIZE < n && <Link href={link(page + 1)} className="btn btn-line">Older</Link>}</span></div>}
    </>
  );
}
