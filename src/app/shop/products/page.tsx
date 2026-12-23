import type { Metadata } from "next";
import Link from "next/link";
import { AutoSelect } from "@/components/auto-select";
import { ProductArt } from "@/components/product-art";
import { Badge, Empty, Head, Panel } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { rs } from "@/lib/format";
import { categories } from "@/lib/queries";

export const metadata: Metadata = { title: "Products" };

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim(), category = String(sp.category ?? "");
  const rows = all<{ id: number; brand: string; model: string; name: string; art: string; tone: string; image: string | null; category: string; cost_price: number; sale_price: number; active: number; stock: number; sold: number }>(
    `SELECT p.*,c.name category,(SELECT COUNT(*) FROM units u WHERE u.product_id=p.id AND u.status='in_stock') stock,(SELECT COUNT(*) FROM units u WHERE u.product_id=p.id AND u.status='sold') sold
     FROM products p JOIN categories c ON c.id=p.category_id WHERE (?='' OR c.slug=?) AND (p.brand||' '||p.model||' '||p.name LIKE ? OR EXISTS(SELECT 1 FROM units u WHERE u.product_id=p.id AND u.serial LIKE ?)) ORDER BY c.sort,p.brand,p.model`, category, category, `%${q}%`, `%${q}%`);
  return (
    <>
      <Head title="Products" sub={`${rows.length} models, ${rows.reduce((t, r) => t + r.stock, 0)} units in stock`}><Link href="/shop/stock/new" className="btn btn-line">Receive stock</Link><Link href="/shop/products/new" className="btn">Add product</Link></Head>
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} aria-label="Search products" placeholder="Brand, model or serial number" className="input max-w-sm flex-1" />
        <AutoSelect name="category" label="Category" defaultValue={category} options={[["", "All categories"], ...categories().map((c) => [c.slug, c.name] as [string, string])]} />
        <button className="btn btn-line">Search</button>
      </form>
      <Panel>
        {rows.length ? (
          <table className="table"><thead><tr><th>Product</th><th>Category</th><th className="n">Purchase price</th><th className="n">Selling price</th><th className="n">Margin</th><th className="n">In stock</th><th className="n">Sold</th></tr></thead><tbody>
            {rows.map((p) => (
              <tr key={p.id}><td><Link href={`/shop/products/${p.id}`} className="flex min-w-60 items-center gap-3 hover:underline"><ProductArt art={p.art} tone={p.tone} image={p.image} alt="" className="size-11 shrink-0" /><span><b className="font-semibold">{p.brand} {p.model}</b><span className="block text-mute">{p.name}</span></span></Link></td>
                <td>{p.category}{!p.active && <> <Badge>Hidden</Badge></>}</td><td className="n">{rs(p.cost_price)}</td><td className="n font-semibold">{rs(p.sale_price)}</td><td className="n">{rs(p.sale_price - p.cost_price)}</td>
                <td className="n">{p.stock ? p.stock : <Badge tone="bad">0</Badge>}</td><td className="n">{p.sold}</td></tr>
            ))}
          </tbody></table>
        ) : <Empty>No products match. Clear the search or add a new product.</Empty>}
      </Panel>
    </>
  );
}
