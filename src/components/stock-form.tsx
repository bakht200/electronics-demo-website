"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { receiveStock } from "@/lib/actions";
import { rs } from "@/lib/format";

type Line = { key: number; product_id: number; serials: string; cost: string; price: string };
const split = (s: string) => s.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);

export function StockForm({ vendors, products, today, start }: { vendors: { id: number; name: string }[]; products: { id: number; name: string; cost_price: number; sale_price: number }[]; today: string; start: number }) {
  const router = useRouter();
  const line = (key: number, id = 0): Line => { const p = products.find((x) => x.id === id); return { key, product_id: p?.id ?? 0, serials: "", cost: p ? String(p.cost_price) : "", price: p ? String(p.sale_price) : "" }; };
  const [lines, setLines] = useState<Line[]>([line(0, start)]);
  const [vendor, setVendor] = useState(0);
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, go] = useTransition();
  const edit = (key: number, v: Partial<Line>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...v } : l)));
  const units = lines.reduce((t, l) => t + split(l.serials).length, 0);
  const total = lines.reduce((t, l) => t + split(l.serials).length * (Number(l.cost) || 0), 0);

  return (
    <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); setError(""); go(async () => {
      const r = await receiveStock({ vendor_id: vendor, date, note, lines: lines.map((l) => ({ product_id: l.product_id, serials: split(l.serials), cost: Number(l.cost), price: Number(l.price) })) });
      if (r.error) setError(r.error); else router.push("/shop/stock");
    }); }}>
      <div className="panel grid gap-4 p-5 sm:grid-cols-3">
        <label className="field">Vendor<select className="input" value={vendor} onChange={(e) => setVendor(+e.target.value)}><option value={0}>Choose a vendor</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
        <label className="field">Date received<input type="date" className="input" max={today} value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <label className="field">Bill number or note<input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      {lines.map((l) => (
        <div key={l.key} className="panel grid gap-4 p-5 sm:grid-cols-2">
          <div className="grid content-start gap-4">
            <label className="field">Product<select className="input" value={l.product_id} onChange={(e) => { const p = products.find((x) => x.id === +e.target.value); edit(l.key, { product_id: +e.target.value, cost: String(p?.cost_price ?? ""), price: String(p?.sale_price ?? "") }); }}><option value={0}>Choose a product</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-4">
              <label className="field">Purchase price each<input type="number" min={1} required className="input" value={l.cost} onChange={(e) => edit(l.key, { cost: e.target.value })} /></label>
              <label className="field">Selling price each<input type="number" min={1} required className="input" value={l.price} onChange={(e) => edit(l.key, { price: e.target.value })} /></label>
            </div>
            {lines.length > 1 && <button type="button" onClick={() => setLines(lines.filter((x) => x.key !== l.key))} className="btn btn-line btn-sm justify-self-start"><X className="size-4" /> Remove</button>}
          </div>
          <label className="field">Serial numbers ({split(l.serials).length})<textarea rows={6} className="input font-mono text-sm" value={l.serials} onChange={(e) => edit(l.key, { serials: e.target.value })} placeholder={"One serial number per line.\nA barcode scanner works here too."} /></label>
        </div>
      ))}
      <button type="button" onClick={() => setLines([...lines, line(Math.max(...lines.map((l) => l.key)) + 1)])} className="btn btn-line justify-self-start"><Plus className="size-4" /> Add another product</button>
      {error && <p role="alert" className="rounded-lg bg-[#fdf0ef] px-4 py-3 font-medium text-bad">{error}</p>}
      <div className="panel flex flex-wrap items-center gap-5 p-5"><span>{units} units</span><span className="font-display text-2xl font-bold tabular-nums">{rs(total)}</span><button disabled={busy || !units} className="btn ml-auto">{busy ? "Saving..." : "Add to stock"}</button></div>
    </form>
  );
}
