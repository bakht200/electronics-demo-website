import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Modal } from "@/components/form";
import { ProductForm, type EditProduct } from "@/components/product-form";
import { Badge, Empty, Field, Head, Panel } from "@/components/ui";
import { updateUnitPrice } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { fmtDate, rs } from "@/lib/format";
import { categories } from "@/lib/queries";

export const metadata: Metadata = { title: "Product" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id) || 0;
  const p = get<EditProduct & { slug: string }>("SELECT * FROM products WHERE id=?", id);
  if (!p) notFound();
  const units = all<{ id: number; serial: string; cost: number; price: number; status: string; received_on: string; sale_id: number | null; vendor: string }>(
    "SELECT u.*,v.name vendor FROM units u JOIN purchases b ON b.id=u.purchase_id JOIN vendors v ON v.id=b.vendor_id WHERE u.product_id=? ORDER BY u.status,u.received_on DESC,u.id DESC LIMIT 100", id);
  return (
    <>
      <Head title={`${p.brand} ${p.model}`} sub={p.name}><Link href={`/products/${p.slug}`} target="_blank" className="btn btn-line">View on website</Link><Link href={`/shop/stock/new?product=${id}`} className="btn">Receive stock</Link></Head>
      <div className="grid gap-5">
        <Panel title={`Serial numbers (${units.filter((u) => u.status === "in_stock").length} in stock)`}>
          {units.length ? (
            <table className="table"><thead><tr><th>Serial number</th><th className="n">Purchase</th><th className="n">Selling</th><th>Status</th><th /></tr></thead><tbody>
              {units.map((u) => (
                <tr key={u.id}><td><b className="font-semibold whitespace-nowrap">{u.serial}</b><p className="text-mute">{fmtDate(u.received_on)}, {u.vendor}</p></td><td className="n">{rs(u.cost)}</td><td className="n font-semibold">{rs(u.price)}</td>
                  <td>{u.status === "in_stock" ? <Badge tone="good">In stock</Badge> : <Link href={`/shop/sales/${u.sale_id}`} className="link">Sold</Link>}</td>
                  <td className="n">{u.status === "in_stock" && <span className="flex justify-end gap-1.5"><Modal label="Price" title={`Price for ${u.serial}`} className="btn btn-line btn-sm"><ActionForm action={updateUnitPrice}><input type="hidden" name="id" value={u.id} /><Field label="Selling price" name="price" type="number" min={u.cost} defaultValue={u.price} required hint={`Purchase price was ${rs(u.cost)}`} /></ActionForm></Modal><Link href={`/shop/sell?unit=${u.id}`} className="btn btn-sm">Sell</Link></span>}</td></tr>
              ))}
            </tbody></table>
          ) : <Empty>No units yet. Receive stock to add serial numbers.</Empty>}
        </Panel>
        <h2 className="mt-4 text-2xl font-bold">Product details</h2>
        <div className="max-w-4xl"><ProductForm p={p} cats={categories()} /></div>
      </div>
    </>
  );
}
