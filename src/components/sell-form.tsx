"use client";

import { Plus, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createSale } from "@/lib/actions";
import { addMonths, calcPlan, fmtDate, METHODS, minDown, rs, type Plan } from "@/lib/format";
import type { Customer } from "@/lib/queries";
import { ProductArt } from "./product-art";

export type SellUnit = { id: number; serial: string; price: number; model: string; name: string; art: string; tone: string; image: string | null; category: string };
const BLANK = { id: 0, name: "", phone: "", cnic: "", address: "", guarantor_name: "", guarantor_phone: "", guarantor_cnic: "" };
const digits = (v: string) => Number(v.replace(/\D/g, "").slice(0, 9)) || 0;

export function SellForm({ units, customers, salesmen, plans, today, start }: { units: SellUnit[]; customers: Customer[]; salesmen: { id: number; name: string }[]; plans: Plan[]; today: string; start: number }) {
  const router = useRouter();
  const [cart, setCart] = useState<number[]>(units.some((u) => u.id === start) ? [start] : []);
  const [q, setQ] = useState("");
  const [cust, setCust] = useState<typeof BLANK>(BLANK);
  const [custQ, setCustQ] = useState("");
  const [man, setMan] = useState(0);
  const [type, setType] = useState<"cash" | "installment">("cash");
  const [months, setMonths] = useState(plans.find((p) => p.months === 12)?.months ?? plans[0].months);
  const [downIn, setDownIn] = useState<number | null>(null);
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState(METHODS[0]);
  const [error, setError] = useState("");
  const [busy, go] = useTransition();

  const chosen = cart.map((id) => units.find((u) => u.id === id)!).filter(Boolean);
  const term = q.trim().toLowerCase();
  const found = units.filter((u) => !cart.includes(u.id) && `${u.serial} ${u.model} ${u.name} ${u.category}`.toLowerCase().includes(term));
  const people = custQ.trim() ? customers.filter((c) => `${c.name} ${c.phone} ${c.cnic}`.toLowerCase().includes(custQ.trim().toLowerCase())).slice(0, 6) : [];

  const subtotal = chosen.reduce((t, u) => t + u.price, 0);
  const price = Math.max(0, subtotal - discount);
  const plan = plans.find((p) => p.months === months)!;
  const least = Math.min(price, minDown(price, plan.min_down_pct));
  const down = downIn ?? least;
  const c = calcPlan(price, down, months, plan.markup_pct);
  const onPlan = type === "installment";
  const add = (id: number) => { setCart((x) => [...x, id]); setQ(""); };
  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement>) => setCust({ ...cust, [k]: e.target.value });

  const submit = () => { setError(""); go(async () => {
    const r = await createSale({ units: cart, salesman_id: man, type, discount, months, down, method, customer: cust });
    if (r.error) setError(r.error); else router.push(`/shop/sales/${r.id}?new=1`);
  }); };

  const field = (k: keyof typeof BLANK, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label className="field">{label}<input className="input" value={cust[k]} onChange={set(k)} {...extra} /></label>;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_25rem]">
      <div className="grid min-w-0 gap-5">
        <section className="panel p-5">
          <h2 className="text-lg font-bold">Products</h2>
          <label className="relative mt-3 block">
            <Search className="absolute top-3 left-3 size-5 text-mute" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} aria-label="Serial number or product" placeholder="Serial number, brand or model" className="input py-3 pl-10 text-base"
              onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); const hit = found.find((u) => u.serial.toLowerCase() === term) ?? (found.length === 1 ? found[0] : null); if (hit) add(hit.id); }} />
          </label>
          {(term || !chosen.length) && (
            <ul className="mt-3 max-h-80 divide-y divide-line overflow-y-auto rounded-lg ring-1 ring-line">
              {found.slice(0, 40).map((u) => (
                <li key={u.id}><button type="button" onClick={() => add(u.id)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-mint">
                  <ProductArt art={u.art} tone={u.tone} image={u.image} alt="" className="size-10 shrink-0" /><span className="min-w-0 flex-1"><b className="font-semibold">{u.model}</b> {u.name}<span className="block text-sm text-mute">{u.serial}</span></span><span className="font-semibold tabular-nums">{rs(u.price)}</span><Plus className="size-4 text-teal" />
                </button></li>
              ))}
              {!found.length && <li className="px-4 py-6 text-center text-mute">No unit in stock matches &quot;{q}&quot;.</li>}
            </ul>
          )}
          {chosen.length > 0 && (
            <ul className="mt-4 divide-y divide-line">
              {chosen.map((u) => (
                <li key={u.id} className="flex items-center gap-3 py-2.5"><ProductArt art={u.art} tone={u.tone} image={u.image} alt="" className="size-12 shrink-0" /><span className="min-w-0 flex-1"><b className="font-semibold">{u.model}</b> {u.name}<span className="block text-sm text-mute">Serial {u.serial}</span></span><b className="tabular-nums">{rs(u.price)}</b>
                  <button type="button" aria-label={`Remove ${u.serial}`} onClick={() => setCart(cart.filter((x) => x !== u.id))} className="grid size-9 place-items-center rounded-lg text-mute hover:bg-paper hover:text-bad"><X className="size-4" /></button></li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-5">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Customer</h2>{cust.id > 0 && <button type="button" className="link text-sm" onClick={() => setCust(BLANK)}>Change customer</button>}</div>
          {!cust.id && (
            <div className="mt-3">
              <input value={custQ} onChange={(e) => setCustQ(e.target.value)} aria-label="Find a customer" placeholder="Find by name, phone or CNIC, or fill in a new customer below" className="input" />
              {people.length > 0 && <ul className="mt-2 divide-y divide-line rounded-lg ring-1 ring-line">{people.map((p) => <li key={p.id}><button type="button" className="flex w-full justify-between gap-3 px-3 py-2 text-left hover:bg-mint" onClick={() => { setCust({ ...BLANK, ...p }); setCustQ(""); }}><b className="font-semibold">{p.name}</b><span className="text-mute">{p.phone}</span></button></li>)}</ul>}
            </div>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {field("name", "Name", { disabled: cust.id > 0 })}{field("phone", "Phone", { disabled: cust.id > 0, inputMode: "tel" })}
            {(onPlan || !cust.id) && <>{field("cnic", onPlan ? "CNIC" : "CNIC (optional)", { placeholder: "42101-1234567-1", inputMode: "numeric" })}{field("address", onPlan ? "Home address" : "Home address (optional)")}</>}
            {onPlan && <>{field("guarantor_name", "Guarantor name")}{field("guarantor_phone", "Guarantor phone", { inputMode: "tel" })}{field("guarantor_cnic", "Guarantor CNIC (optional)")}</>}
          </div>
        </section>

        {onPlan && chosen.length > 0 && c.monthly > 0 && (
          <section className="panel">
            <h2 className="px-5 pt-4 pb-2 text-lg font-bold">Payment dates</h2>
            <ol className="grid gap-x-8 px-5 pb-5 text-sm sm:grid-cols-2">
              {Array.from({ length: months }, (_, i) => <li key={i} className="flex justify-between border-b border-line py-1.5 tabular-nums"><span className="text-mute">{i + 1}</span><span>{fmtDate(addMonths(today, i + 1))}</span><b className="font-semibold">{rs(i === months - 1 ? c.last : c.monthly)}</b></li>)}
            </ol>
          </section>
        )}
      </div>

      <section className="panel grid gap-4 p-5 xl:sticky xl:top-5" aria-label="Payment">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
          {(["cash", "installment"] as const).map((t) => <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className="rounded-lg py-2.5 font-semibold text-mute aria-pressed:bg-teal aria-pressed:text-white">{t === "cash" ? "Full cash" : "Installments"}</button>)}
        </div>
        {onPlan && (
          <>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Plan length">
              {plans.map((p) => <button key={p.months} type="button" aria-pressed={p.months === months} onClick={() => { setMonths(p.months); setDownIn(null); }} className="rounded-lg py-1.5 ring-1 ring-line aria-pressed:bg-mint aria-pressed:ring-2 aria-pressed:ring-teal"><b className="tabular-nums">{p.months} months</b><span className="block text-xs text-mute">{p.markup_pct ? `${p.markup_pct}% charge` : "No charge"}</span></button>)}
            </div>
            <label className="field">Down payment<input className="input tabular-nums" inputMode="numeric" value={down.toLocaleString("en-US")} onChange={(e) => setDownIn(digits(e.target.value))} />
              <span className={`font-normal ${down < least ? "text-bad" : "text-mute"}`}>At least {rs(least)} on this plan</span></label>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="field">Discount<input className="input tabular-nums" inputMode="numeric" value={discount.toLocaleString("en-US")} onChange={(e) => setDiscount(digits(e.target.value))} /></label>
          <label className="field">{onPlan ? "Down payment by" : "Paid by"}<select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
        </div>
        <label className="field">Salesman<select className="input" value={man} onChange={(e) => setMan(+e.target.value)}><option value={0}>Choose who made this sale</option>{salesmen.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>

        <dl className="grid gap-1.5 border-t border-line pt-4 text-sm [&>div]:flex [&>div]:justify-between [&_dd]:font-semibold [&_dd]:tabular-nums [&_dt]:text-mute">
          <div><dt>{chosen.length} {chosen.length === 1 ? "product" : "products"}</dt><dd>{rs(subtotal)}</dd></div>
          {discount > 0 && <div><dt>Discount</dt><dd>{rs(-discount)}</dd></div>}
          {onPlan && <><div><dt>Plan charge</dt><dd>{rs(c.markup)}</dd></div><div><dt>Total on plan</dt><dd>{rs(c.total)}</dd></div><div><dt>Each month</dt><dd>{rs(c.monthly)}</dd></div></>}
        </dl>
        <div className="flex items-baseline justify-between rounded-xl bg-mint px-4 py-3"><span className="font-semibold">Take now</span><span className="font-display text-3xl font-extrabold tabular-nums">{rs(onPlan ? down : price)}</span></div>
        {error && <p role="alert" className="rounded-lg bg-[#fdf0ef] px-3 py-2 text-sm font-medium text-bad">{error}</p>}
        <button type="button" disabled={busy || !chosen.length} onClick={submit} className="btn btn-tag py-3.5 text-base">{busy ? "Saving..." : "Complete sale"}</button>
      </section>
    </div>
  );
}
