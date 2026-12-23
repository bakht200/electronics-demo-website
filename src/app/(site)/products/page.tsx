import type { Metadata } from "next";
import Link from "next/link";
import { AutoSelect } from "@/components/auto-select";
import { Grid, ProductCard } from "@/components/site";
import { brands, browse, categories, plans } from "@/lib/queries";

export const metadata: Metadata = { title: "Products" };

export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { category: one("category"), brand: one("brand"), q: one("q").trim(), sort: one("sort") };
  const cats = categories();
  const list = browse(f);
  const pl = plans();
  const cat = cats.find((c) => c.slug === f.category);
  const href = (category: string) => `/products?${new URLSearchParams(Object.entries({ category, sort: f.sort }).filter(([, v]) => v))}`;
  return (
    <div className="wrap pt-8">
      <h1 className="text-4xl font-extrabold">{f.q ? `Results for "${f.q}"` : cat?.name ?? "All products"}</h1>
      <p className="mt-1 text-mute">{list.length} {list.length === 1 ? "product" : "products"} with cash and monthly prices</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="flex flex-1 flex-wrap gap-2">
          {[{ slug: "", name: "All" }, ...cats].map((c) => (
            <Link key={c.slug} href={href(c.slug)} aria-current={c.slug === f.category ? "page" : undefined} className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold ring-1 ring-line hover:bg-mint aria-[current]:bg-teal aria-[current]:text-white">{c.name}</Link>
          ))}
        </div>
        <form className="flex gap-2">
          {f.category && <input type="hidden" name="category" value={f.category} />}
          {f.q && <input type="hidden" name="q" value={f.q} />}
          <AutoSelect key={`b${f.category}${f.brand}`} name="brand" label="Brand" defaultValue={f.brand} options={[["", "All brands"], ...brands(f.category).map((b) => [b, b] as [string, string])]} />
          <AutoSelect name="sort" label="Sort" defaultValue={f.sort} options={[["", "Recommended"], ["low", "Lowest price"], ["high", "Highest price"]]} />
        </form>
      </div>
      <div className="mt-6">
        {list.length ? <Grid>{list.map((p) => <ProductCard key={p.id} p={p} plans={pl} />)}</Grid> : (
          <div className="panel px-6 py-16 text-center"><p className="text-xl font-bold">Nothing matches that search</p><p className="mt-1 text-mute">Try a brand name, or browse everything we stock.</p><Link href="/products" className="btn mt-5">Show all products</Link></div>
        )}
      </div>
    </div>
  );
}
