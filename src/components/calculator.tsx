"use client";

import { useState } from "react";
import { calcPlan, minDown, rs, type Plan } from "@/lib/format";

export function Calculator({ price: fixed, plans }: { price?: number; plans: Plan[] }) {
  const [price, setPrice] = useState(fixed ?? 120000);
  const [months, setMonths] = useState(plans.find((p) => p.months === 12)?.months ?? plans[0].months);
  const [wanted, setWanted] = useState(0);
  const plan = plans.find((p) => p.months === months)!;
  const least = minDown(price, plan.min_down_pct);
  const most = Math.max(least, Math.floor((price * 0.8) / 500) * 500);
  const down = Math.min(most, Math.max(least, wanted));
  const c = calcPlan(price, down, months, plan.markup_pct);

  return (
    <div className="panel grid gap-6 p-5 sm:p-6">
      {!fixed && (
        <label className="field">
          <span className="flex justify-between">Product price <b className="text-base tabular-nums">{rs(price)}</b></span>
          <input type="range" min={15000} max={400000} step={1000} value={price} onChange={(e) => setPrice(+e.target.value)} className="h-8 accent-teal" />
        </label>
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Pay over</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {plans.map((p) => (
            <label key={p.months} className="cursor-pointer rounded-lg py-2 text-center ring-1 ring-line has-checked:bg-teal has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-tag">
              <input type="radio" name="months" className="sr-only" checked={p.months === months} onChange={() => setMonths(p.months)} />
              <b className="block text-lg leading-tight tabular-nums">{p.months}</b><span className="text-xs">months</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span className="flex justify-between">Down payment <b className="text-base tabular-nums">{rs(down)}</b></span>
        <input type="range" min={least} max={most} step={500} value={down} onChange={(e) => setWanted(+e.target.value)} className="h-8 accent-teal" />
        <span className="font-normal text-mute">At least {plan.min_down_pct}% on this plan</span>
      </label>
      <div className="ticket px-5 pt-8 pb-4 text-center" aria-live="polite">
        <p className="font-display text-4xl font-extrabold tabular-nums">{rs(c.monthly)}</p>
        <p className="font-semibold">a month for {months} months</p>
      </div>
      <dl className="grid gap-1.5 text-sm [&>div]:flex [&>div]:justify-between [&_dd]:font-semibold [&_dd]:tabular-nums [&_dt]:text-mute">
        <div><dt>Cash price</dt><dd>{rs(price)}</dd></div>
        <div><dt>Plan charge ({plan.markup_pct}% of the balance)</dt><dd>{c.markup ? rs(c.markup) : "None"}</dd></div>
        <div className="border-t border-line pt-1.5"><dt>Total you pay</dt><dd>{rs(c.total)}</dd></div>
      </dl>
    </div>
  );
}
