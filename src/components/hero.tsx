"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rs } from "@/lib/format";
import { ProductArt } from "./product-art";
import { Stage3D } from "./stage-3d";

export type Slide = { id: number; title: string; subtitle: string; wall: string; slug: string; label: string; art: string; tone: string; image: string | null; price: number; monthly: number; months: number; down: number };
const MS = 6500;

export function Hero({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hold, setHold] = useState(false);
  const go = (n: number) => setI((n + slides.length) % slides.length);

  useEffect(() => {
    if (!playing || hold || slides.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((x) => (x + 1) % slides.length), MS);
    return () => clearTimeout(t);
  }, [i, playing, hold, slides.length]);

  const s = slides[i];
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Offers"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      className={`room wall-${s.wall} transition-colors duration-700 [--floor:15%] ${playing && !hold ? "" : "paused"}`}
    >
      <div className="wrap grid min-h-[34rem] grid-rows-[auto_1fr] gap-6 pt-10 pb-20 md:min-h-[36rem] md:grid-cols-[1.05fr_1fr] md:grid-rows-1 md:items-center md:py-0" aria-live={playing ? "off" : "polite"}>
        <div key={`t${s.id}`} className="slide-text max-w-2xl md:pb-12">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1 text-xs font-semibold text-teal">
            <span className="size-2 rounded-full bg-teal" /> Showroom catalogue — view prices &amp; plans online, buy in-store
          </span>
          <h1 className="text-[clamp(2.5rem,5.4vw,4.2rem)] leading-[0.98] font-extrabold text-pretty">{s.title}</h1>
          <p className="mt-4 max-w-md text-lg text-ink/80">{s.subtitle}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`/products/${s.slug}`} className="btn px-5 py-3 text-base">See this {s.label}</Link>
            <Link href="/installments" className="btn btn-line px-5 py-3 text-base">How installments work</Link>
          </div>
        </div>
        <div key={`a${s.id}`} className="slide-art run relative flex h-80 items-end justify-center self-end md:h-[33rem] md:pb-[4.5rem]">
          <Stage3D
            className="flex h-full w-full items-end justify-center"
            badge={
              <div className={`swing absolute right-3 md:right-5 ${s.art === "ac" ? "bottom-6 md:bottom-16" : "top-4 md:top-10"}`}>
                <div className="ticket px-4 pt-7 pb-3 text-center shadow-lg">
                  <p className="font-display text-2xl leading-none font-extrabold tabular-nums md:text-3xl">{rs(s.monthly)}</p>
                  <p className="mt-1 text-sm font-semibold">a month for {s.months} months</p>
                  <p className="mt-2 border-t border-[#2b0f02]/25 pt-2 text-xs">{rs(s.down)} down, or {rs(s.price)} cash</p>
                </div>
              </div>
            }
          >
            <ProductArt art={s.art} tone={s.tone} image={s.image} alt={s.label} className={`h-[82%] max-w-full drop-shadow-[0_18px_20px_rgba(13,36,34,0.14)] ${s.art === "ac" ? "scale-105" : ""}`} />
          </Stage3D>
        </div>
      </div>
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-4">
          <div className="wrap flex items-center gap-2">
            {slides.map((x, n) => (
              <button key={x.id} onClick={() => go(n)} aria-label={`Show offer ${n + 1}`} aria-current={n === i} className="h-8 w-10 md:w-14">
                <span className="block h-1.5 overflow-hidden rounded-full bg-ink/15">{n === i && <span key={`${i}${playing}${hold}`} className="progress block h-full bg-teal" style={{ "--ms": `${MS}ms` } as React.CSSProperties} />}</span>
              </button>
            ))}
            <div className="ml-auto flex gap-1.5">
              {[["Previous offer", () => go(i - 1), ChevronLeft], [playing ? "Pause offers" : "Play offers", () => setPlaying(!playing), playing ? Pause : Play], ["Next offer", () => go(i + 1), ChevronRight]].map(([label, fn, Icon]) => {
                const I = Icon as typeof Pause;
                return <button key={label as string} aria-label={label as string} onClick={fn as () => void} className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-line hover:bg-mint"><I className="size-4.5" /></button>;
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
