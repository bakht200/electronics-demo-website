import { MapPin, Phone, Search } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/site";
import { categories, settings } from "@/lib/queries";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = settings();
  const cats = categories();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-3 py-3">
          <Link href="/" className="mr-auto md:mr-0"><Logo name={s.shop_name} /></Link>
          <form action="/products" role="search" className="order-last flex w-full items-center rounded-lg bg-paper ring-1 ring-line focus-within:ring-2 focus-within:ring-teal md:order-none md:w-auto md:flex-1">
            <input name="q" aria-label="Search products" placeholder="Search fridge, AC, brand or model" className="min-w-0 flex-1 bg-transparent px-4 py-2.5 outline-none" />
            <button aria-label="Search" className="grid size-11 place-items-center text-teal"><Search className="size-5" /></button>
          </form>
          <a href={`tel:${s.phone}`} className="btn"><Phone className="size-4" /> <span className="hidden sm:inline">{s.phone}</span><span className="sm:hidden">Call</span></a>
        </div>
        <nav aria-label="Categories" className="wrap flex gap-5 overflow-x-auto pb-2.5 text-[0.93rem] font-medium whitespace-nowrap [scrollbar-width:none]">
          <Link href="/products" className="hover:text-teal">All products</Link>
          <Link href="/installments" className="font-semibold text-tag-deep hover:underline">Installment plans</Link>
          {cats.map((c) => <Link key={c.id} href={`/products?category=${c.slug}`} className="hover:text-teal">{c.name}</Link>)}
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-20 bg-teal-deep text-white">
        <div className="wrap grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo name={s.shop_name} light />
            <p className="mt-3 max-w-sm text-white/80">{s.tagline}. Visit us to see any product before you buy.</p>
          </div>
          <div className="grid content-start gap-2 text-white/85">
            <p className="flex gap-2"><MapPin className="mt-0.5 size-4.5 shrink-0" /> {s.address}</p>
            <p className="flex gap-2"><Phone className="mt-0.5 size-4.5 shrink-0" /> <a href={`tel:${s.phone}`} className="hover:underline">{s.phone}</a></p>
            <p>{s.hours}</p>
          </div>
          <div className="grid content-start gap-2 text-white/85">
            <Link href="/products" className="hover:underline">All products</Link>
            <Link href="/installments" className="hover:underline">Installment plans</Link>
            <Link href="/login" className="hover:underline">Shop login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
