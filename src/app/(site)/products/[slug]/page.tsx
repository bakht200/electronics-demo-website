import { CheckCircle2, Clock, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calculator } from "@/components/calculator";
import { ProductArt } from "@/components/product-art";
import { Grid, ProductCard } from "@/components/site";
import { Stage3D } from "@/components/stage-3d";
import { calcPlan, minDown, rs } from "@/lib/format";
import { plans, productBySlug, related, settings } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productBySlug((await params).slug);
  return p ? { title: `${p.brand} ${p.model} ${p.name}`, description: p.description } : {};
}

export default async function ProductPage({ params }: Props) {
  const p = productBySlug((await params).slug);
  if (!p) notFound();
  const s = settings();
  const pl = plans();
  const more = related(p);
  const specs = p.specs.split("\n").filter(Boolean).map((l) => { const i = l.indexOf(":"); return i > 0 ? [l.slice(0, i), l.slice(i + 1).trim()] : [l, ""]; });
  const ask = encodeURIComponent(`Assalam o alaikum, I would like to know more about the ${p.brand} ${p.model} (${p.name}).`);
  return (
    <div className="wrap pt-6">
      <nav aria-label="Breadcrumb" className="text-sm text-mute"><Link href="/products" className="hover:underline">Products</Link> / <Link href={`/products?category=${p.category_slug}`} className="hover:underline">{p.category}</Link></nav>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <Stage3D showHint className={`run room wall-${p.wall} flex aspect-square max-h-[38rem] w-full items-end justify-center rounded-3xl pb-[7%]`}>
          <ProductArt art={p.art} tone={p.tone} image={p.image} alt={`${p.brand} ${p.model} ${p.name}`} className="h-[82%] max-w-[88%] drop-shadow-[0_18px_22px_rgba(13,36,34,0.14)]" />
        </Stage3D>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold tracking-wide text-mute uppercase">{p.brand} · {p.model}</span>
            {p.stock ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-xs font-semibold text-teal"><CheckCircle2 className="size-3.5" /> In stock ({p.stock} {p.stock === 1 ? "unit" : "units"} ready)</span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f3f5f5] px-2.5 py-0.5 text-xs font-semibold text-mute"><Clock className="size-3.5" /> Out of stock — arriving soon</span>
            )}
          </div>
          <h1 className="mt-2 text-4xl leading-tight font-extrabold">{p.name}</h1>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3 font-display text-4xl font-extrabold tabular-nums">{rs(p.sale_price)} {p.old_price && <s className="text-xl font-medium text-mute">{rs(p.old_price)}</s>}</p>
          <p className="mt-1 text-mute">Full cash price. {p.stock ? "Available on display in the showroom now." : "Call or WhatsApp us for the next delivery date."}</p>
          <p className="mt-4 max-w-prose">{p.description}</p>
          {p.warranty && <p className="mt-4 flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-teal" /> {p.warranty} official warranty</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={`https://wa.me/${s.whatsapp}?text=${ask}`} className="btn px-5 py-3 text-base"><MessageCircle className="size-5" /> Ask on WhatsApp</a>
            <a href={`tel:${s.phone}`} className="btn btn-line px-5 py-3 text-base"><Phone className="size-5" /> Call the shop</a>
          </div>
          <p className="mt-3 text-sm text-mute">No online checkout — we sell in the showroom only: {s.address}</p>
          {specs.length > 0 && (
            <dl className="mt-8 divide-y divide-line border-y border-line">
              {specs.map(([k, v]) => <div key={k} className="grid grid-cols-[10rem_1fr] gap-4 py-2.5"><dt className="text-mute">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
          )}
        </div>
      </div>

      <section className="mt-16 grid gap-8 lg:grid-cols-[1fr_28rem] [&>*]:min-w-0" aria-labelledby="plans">
        <div>
          <h2 id="plans" className="text-3xl font-extrabold">Take it home on installments</h2>
          <p className="mt-2 text-mute">Every plan is shown with its minimum down payment. Plan charge applies only to the remaining balance after down payment.</p>
          <div className="panel mt-5 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Period</th><th className="n">Down payment</th><th className="n">Plan charge</th><th className="n">Each month</th><th className="n">Total</th></tr></thead>
              <tbody>
                {pl.map((x) => { const d = Math.min(p.sale_price, minDown(p.sale_price, x.min_down_pct)); const c = calcPlan(p.sale_price, d, x.months, x.markup_pct); return (
                  <tr key={x.months}><td className="font-semibold whitespace-nowrap">{x.months} months{!x.markup_pct && <span className="ml-2 rounded bg-mint px-1.5 py-0.5 text-xs text-teal">0% extra</span>}</td><td className="n">{rs(d)}</td><td className="n">{c.markup ? `${rs(c.markup)} (${x.markup_pct}%)` : "None"}</td><td className="n font-bold text-tag-deep">{rs(c.monthly)}</td><td className="n">{rs(c.total)}</td></tr>
                ); })}
              </tbody>
            </table>
          </div>
        </div>
        <Calculator price={p.sale_price} plans={pl} />
      </section>

      {more.length > 0 && <section className="mt-16"><h2 className="mb-6 text-3xl font-extrabold">More {p.category.toLowerCase().replace("led tvs", "LED TVs")}</h2><Grid>{more.map((x) => <ProductCard key={x.id} p={x} plans={pl} />)}</Grid></section>}
    </div>
  );
}
