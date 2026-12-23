import { Calculator as CalcIcon, Eye, MapPin, MessageCircle, Store } from "lucide-react";
import Link from "next/link";
import { Calculator } from "@/components/calculator";
import { Hero } from "@/components/hero";
import { ProductArt } from "@/components/product-art";
import { Grid, ProductCard } from "@/components/site";
import { Stage3D } from "@/components/stage-3d";
import { fromMonthly } from "@/lib/format";
import { banners, brands, categories, featured, offers, plans, settings } from "@/lib/queries";

export default function Home() {
  const s = settings();
  const pl = plans();
  const cats = categories();
  const names = brands();
  const slides = banners().map((b) => {
    const m = fromMonthly(b.sale_price, pl)!;
    return { id: b.id, title: b.title, subtitle: b.subtitle, wall: b.wall, slug: b.slug, label: `${b.brand} ${b.model}`, art: b.art, tone: b.tone, image: b.image, price: b.sale_price, ...m };
  });
  return (
    <div className="bg-white">
      {slides.length > 0 && <Hero slides={slides} />}

      <section className="wrap pt-10" aria-label="How this showroom works">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="panel flex gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-teal"><Eye className="size-5" /></span>
            <div>
              <h2 className="text-base font-bold">1. Browse prices online (view-only)</h2>
              <p className="mt-0.5 text-sm text-mute">See every model, cash price, warranty, and stock status. There is no online checkout.</p>
            </div>
          </div>
          <div className="panel flex gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff2eb] text-tag-deep"><CalcIcon className="size-5" /></span>
            <div>
              <h2 className="text-base font-bold">2. Check your exact installment plan</h2>
              <p className="mt-0.5 text-sm text-mute">Pick 3 to 24 months and adjust your down payment to see the exact monthly figure.</p>
            </div>
          </div>
          <div className="panel flex gap-3.5 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-teal"><Store className="size-5" /></span>
            <div>
              <h2 className="text-base font-bold">3. Visit the showroom to buy</h2>
              <p className="mt-0.5 text-sm text-mute">Inspect the appliance switched on, pay cash or down payment, and take it home with a printed receipt.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap pt-14" aria-labelledby="cats">
        <h2 id="cats" className="text-3xl font-extrabold">What does your home need?</h2>
        <p className="mt-1 text-mute">Hover any appliance to see it switch on in 3D, or click a category to filter.</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
          {cats.map((c) => (
            <Link key={c.id} href={`/products?category=${c.slug}`} className="card-live card-3d group rounded-2xl bg-white p-2 ring-1 ring-line">
              <span className={`room wall-${c.wall} flex aspect-square items-end justify-center rounded-xl pb-2`}>
                <ProductArt art={c.art} tone={c.art === "tv" ? "black" : "white"} alt="" className="art-3d h-[82%]" />
              </span>
              <span className="mt-2 block text-center text-sm font-semibold">{c.name}</span>
              <span className="block text-center text-xs text-mute">{c.n} {c.n === 1 ? "model" : "models"}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap pt-16" aria-labelledby="offers">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="offers" className="text-3xl font-extrabold">Biggest savings right now</h2>
            <p className="mt-1 text-mute">Reduced cash prices — all eligible for monthly installment plans too.</p>
          </div>
          <Link href="/products" className="link shrink-0">See all products</Link>
        </div>
        <Grid>{offers().map((p) => <ProductCard key={p.id} p={p} plans={pl} />)}</Grid>
      </section>

      <section className="wrap mt-20">
        <div className="panel grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_30rem]">
          <div>
            <span className="inline-block rounded-full bg-mint px-3 py-1 text-xs font-semibold text-teal">Transparent installment math</span>
            <h2 className="mt-3 max-w-lg text-4xl font-extrabold sm:text-5xl">Work out your monthly payment before you visit</h2>
            <p className="mt-4 max-w-lg text-lg text-mute">Choose a price, a period and a down payment. The plan charge applies only to the remaining balance after your down payment, and the figure you see here is the figure we write on your receipt.</p>
            <Link href="/installments" className="btn btn-tag mt-7 px-5 py-3 text-base">What to bring with you</Link>
          </div>
          <div><Calculator plans={pl} /></div>
        </div>
      </section>

      <section className="wrap pt-16" aria-labelledby="popular">
        <div className="mb-6">
          <h2 id="popular" className="text-3xl font-extrabold">Popular in the showroom</h2>
          <p className="mt-1 text-mute">Each card shows live stock, cash price, warranty, and lowest monthly installment.</p>
        </div>
        <Grid>{featured().slice(0, 12).map((p) => <ProductCard key={p.id} p={p} plans={pl} />)}</Grid>
      </section>

      <section className="mt-16 overflow-hidden border-y border-line bg-white py-7" aria-label={`Brands we stock: ${names.join(", ")}`}>
        <div className="marquee" aria-hidden>
          {[0, 1].map((k) => <div key={k} className="flex">{[...names, ...names].map((b, i) => <span key={i} className="px-8 font-display text-3xl font-bold text-ink/45">{b}</span>)}</div>)}
        </div>
      </section>

      <section className="wrap pt-16">
        <div className="panel grid items-center gap-6 px-6 py-10 md:grid-cols-[1fr_auto] md:px-12">
          <div>
            <h2 className="text-4xl font-extrabold">Come and see it switched on</h2>
            <p className="mt-3 flex max-w-md gap-2 text-lg"><MapPin className="mt-1 size-5 shrink-0 text-teal" />{s.address}</p>
            <p className="mt-1 text-lg text-mute">{s.hours}</p>
            <a href={`https://wa.me/${s.whatsapp}`} className="btn mt-6 px-5 py-3 text-base"><MessageCircle className="size-5" /> Ask on WhatsApp</a>
          </div>
          <Stage3D className="run flex h-56 items-end justify-center md:h-72 md:w-96">
            <div className="flex items-end justify-center gap-1 md:gap-3">
              <ProductArt art="fan" alt="" className="h-40 md:h-56" />
              <ProductArt art="washer" alt="" className="h-40 md:h-60" />
              <ProductArt art="fridge" tone="red" alt="" className="hidden h-68 sm:block" />
            </div>
          </Stage3D>
        </div>
      </section>
    </div>
  );
}
