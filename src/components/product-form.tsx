"use client";

import { useState } from "react";
import { saveProduct } from "@/lib/actions";
import { ARTS, TONES } from "@/lib/format";
import { ActionForm } from "./form";
import { ProductArt } from "./product-art";
import { Field, Select } from "./ui";

export type EditProduct = { id: number; category_id: number; brand: string; model: string; name: string; description: string; specs: string; cost_price: number; sale_price: number; old_price: number | null; warranty: string; art: string; tone: string; image: string | null; featured: number; active: number };
const NAMES: Record<string, string> = { sidebyside: "Side by side fridge", topload: "Top load washer", washer: "Front load washer", ac: "Air conditioner", tv: "TV", airfryer: "Air fryer" };
const title = (s: string) => NAMES[s] ?? s[0].toUpperCase() + s.slice(1);

export function ProductForm({ p, cats }: { p?: EditProduct; cats: { id: number; name: string; art: string }[] }) {
  const [art, setArt] = useState(p?.art ?? cats[0].art);
  const [tone, setTone] = useState(p?.tone ?? "white");
  return (
    <ActionForm action={saveProduct} submit={p ? "Save product" : "Add product"} then={p ? undefined : "/shop/products/:id"} className="panel grid gap-5 p-5 sm:p-6">
      <input type="hidden" name="id" value={p?.id ?? 0} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Category" name="category_id" defaultValue={p?.category_id} options={cats.map((c) => [c.id, c.name])} onChange={(e) => !p && setArt(cats.find((c) => c.id === +e.target.value)!.art)} />
        <Field label="Product name" name="name" defaultValue={p?.name} placeholder="336 L inverter refrigerator" required />
        <Field label="Brand" name="brand" defaultValue={p?.brand} placeholder="Haier" required />
        <Field label="Model" name="model" defaultValue={p?.model} placeholder="HRF-336" required />
        <Field label="Purchase price" name="cost_price" type="number" min={1} defaultValue={p?.cost_price} required />
        <Field label="Selling price (cash)" name="sale_price" type="number" min={1} defaultValue={p?.sale_price} required />
        <Field label="Old price (optional)" name="old_price" type="number" defaultValue={p?.old_price ?? ""} hint="Shown crossed out on the website" />
        <Field label="Warranty" name="warranty" defaultValue={p?.warranty} placeholder="10 years compressor" />
      </div>
      <label className="field">Description<textarea name="description" rows={3} defaultValue={p?.description} className="input" /></label>
      <label className="field">Specifications<textarea name="specs" rows={5} defaultValue={p?.specs} className="input" placeholder={"Capacity: 336 litres\nDoors: 2"} /><span className="font-normal text-mute">One per line, like &quot;Capacity: 336 litres&quot;</span></label>
      <div className="grid gap-5 border-t border-line pt-5 sm:grid-cols-[9rem_1fr]">
        <div className="room wall-powder grid h-40 place-items-center rounded-xl"><ProductArt art={art} tone={tone} image={p?.image} alt="Preview" className="h-32" /></div>
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Select label="Illustration" name="art" value={art} onChange={(e) => setArt(e.target.value)} options={ARTS.map((a) => [a, title(a)])} />
          <Select label="Colour" name="tone" value={tone} onChange={(e) => setTone(e.target.value)} options={TONES.map((a) => [a, title(a)])} />
          <div className="sm:col-span-2"><Field label="Your own photo (optional)" name="image" type="file" accept="image/jpeg,image/png,image/webp" hint="Replaces the illustration. JPG, PNG or WebP, up to 5 MB." /></div>
          {p?.image && <label className="flex items-center gap-2"><input type="checkbox" name="remove_image" /> Remove the photo and use the illustration</label>}
        </div>
      </div>
      <div className="grid gap-2 border-t border-line pt-5">
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={p ? !!p.active : true} className="size-4 accent-teal" /> Show on the website</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={!!p?.featured} className="size-4 accent-teal" /> Show under &quot;Popular in the showroom&quot;</label>
        {p && <label className="flex items-center gap-2"><input type="checkbox" name="reprice" className="size-4 accent-teal" /> Also change the price of every unit in stock</label>}
      </div>
    </ActionForm>
  );
}
