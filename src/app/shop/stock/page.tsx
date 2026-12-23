import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Head } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { addDays, fmtDate, fmtDay, rs, today, weekStart } from "@/lib/format";

export const metadata: Metadata = { title: "Weekly stock" };

export default async function Stock({ searchParams }: { searchParams: Promise<{ weeks?: string }> }) {
  await requireUser();
  const n = Math.min(104, Number((await searchParams).weeks) || 8);
  const first = addDays(weekStart(today()), -7 * (n - 1));
  const rows = all<{ id: number; serial: string; price: number; cost: number; status: string; name: string; purchase_id: number; date: string; vendor: string }>(
    "SELECT u.id,u.serial,u.price,u.cost,u.status,p.brand||' '||p.model name,b.id purchase_id,b.date,v.name vendor FROM units u JOIN purchases b ON b.id=u.purchase_id JOIN vendors v ON v.id=b.vendor_id JOIN products p ON p.id=u.product_id WHERE b.date>=? ORDER BY b.date DESC,b.id DESC,name,u.id", first);
  const weeks = Map.groupBy(rows, (r) => weekStart(r.date));
  return (
    <>
      <Head title="Weekly stock" sub="Every unit received, week by week, with its own serial number and price."><Link href="/shop/stock/new" className="btn">Receive stock</Link></Head>
      <div className="grid gap-3">
        {Array.from({ length: n }, (_, i) => addDays(weekStart(today()), -7 * i)).map((w, i) => {
          const list = weeks.get(w) ?? [];
          const left = list.filter((u) => u.status === "in_stock").length;
          return (
            <details key={w} open={i === 0 && list.length > 0} className="panel group">
              <summary className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4">
                <span className="min-w-56 font-display text-lg font-bold">{fmtDay(w)} to {fmtDate(addDays(w, 6))}</span>
                {list.length ? <><span>{list.length} units received</span><span className="text-mute">{left} still in stock</span><span className="ml-auto font-semibold tabular-nums">{rs(list.reduce((t, u) => t + u.cost, 0))}</span></> : <span className="text-mute">No stock received</span>}
              </summary>
              {list.length > 0 && <div className="overflow-x-auto border-t border-line"><table className="table"><thead><tr><th>Serial number</th><th>Product</th><th>Vendor</th><th>Received</th><th className="n">Purchase</th><th className="n">Selling</th><th>Status</th></tr></thead><tbody>
                {list.map((u) => <tr key={u.id}><td className="font-semibold whitespace-nowrap">{u.serial}</td><td>{u.name}</td><td>{u.vendor}</td><td className="whitespace-nowrap">{fmtDay(u.date)}</td><td className="n">{rs(u.cost)}</td><td className="n">{rs(u.price)}</td><td><Badge tone={u.status === "in_stock" ? "good" : "flat"}>{u.status === "in_stock" ? "In stock" : "Sold"}</Badge></td></tr>)}
              </tbody></table></div>}
            </details>
          );
        })}
      </div>
      {n < 104 && <Link href={`?weeks=${n + 12}`} scroll={false} className="btn btn-line mt-4">Show older weeks</Link>}
    </>
  );
}
