import Link from "next/link";
import { fromMonthly, rs, type Plan } from "@/lib/format";
import type { PublicProduct } from "@/lib/queries";
import { ProductArt } from "./product-art";

export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" fill={light ? "#fff" : "#0b4f4a"} />
        <rect x="6" y="10" width="20" height="12" rx="6" fill={light ? "#0b4f4a" : "#dcefe8"} />
        <circle cx="20" cy="16" r="4.4" fill="#ff6b2c" />
      </svg>
      {name}
    </span>
  );
}

export function ProductCard({ p, plans }: { p: PublicProduct; plans: Plan[] }) {
  const best = fromMonthly(p.sale_price, plans);
  return (
    <Link href={`/products/${p.slug}`} className="card-live card-3d group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line">
      <div className={`room wall-${p.wall} flex aspect-[5/4] items-end justify-center pb-[6%]`}>
        <ProductArt art={p.art} tone={p.tone} image={p.image} alt={`${p.brand} ${p.model}`} className={`art-3d drop-shadow-[0_12px_14px_rgba(13,36,34,0.12)] ${p.art === "ac" ? "h-[86%] self-start" : "h-[82%]"}`} />
        {p.old_price && <span className="absolute top-3 left-3 rounded-md bg-ink px-2 py-1 text-xs font-semibold text-white">Save {rs(p.old_price - p.sale_price)}</span>}
        <span className={`absolute top-3 right-3 rounded-md px-2 py-0.5 text-xs font-semibold ${p.stock ? "bg-mint text-teal" : "bg-[#f3f5f5] text-mute"}`}>
          {p.stock ? `In stock (${p.stock})` : "Arriving soon"}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <p className="text-xs font-semibold tracking-wide text-mute uppercase">{p.brand} · {p.model}</p>
        <h3 className="leading-snug font-bold sm:text-lg">{p.name}</h3>
        {p.warranty && <p className="text-xs text-mute">Warranty: {p.warranty}</p>}
        <div className="mt-auto border-t border-line pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="text-xs font-medium text-mute">Cash price</span>
            <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-bold tabular-nums sm:text-xl">
              {rs(p.sale_price)}
              {p.old_price && <s className="text-sm font-medium text-mute">{rs(p.old_price)}</s>}
            </p>
          </div>
          {best && (
            <p className="mt-1 rounded-lg bg-[#fff5f0] px-2.5 py-1.5 text-xs text-tag-deep">
              Installments from <b className="tabular-nums">{rs(best.monthly)}/mo</b> ({best.months} mos, {rs(best.down)} down)
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

export const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{children}</div>;
