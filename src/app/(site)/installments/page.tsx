import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/calculator";
import { plans, settings } from "@/lib/queries";

export const metadata: Metadata = { title: "Installment plans" };

const STEPS = [
  ["Choose your product", "See it running in the showroom and pick the model that suits you."],
  ["Pick a plan and pay the down payment", "We print a receipt with every due date and amount already on it."],
  ["Take it home the same day", "Pay each month at the shop or by bank transfer, JazzCash or Easypaisa. You get a receipt every time."],
];

export default function Installments() {
  const pl = plans();
  const s = settings();
  return (
    <div className="wrap pt-10">
      <h1 className="max-w-3xl text-[clamp(2.4rem,6vw,4rem)] leading-none font-extrabold">Pay monthly, with every date written down</h1>
      <p className="mt-4 max-w-2xl text-lg text-mute">The plan charge applies only to the balance after your down payment, and it never changes once your receipt is printed.</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_30rem] [&>*]:min-w-0">
        <div className="grid content-start gap-10 [&>*]:min-w-0">
          <ol className="grid gap-6">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal font-display text-lg font-bold text-white">{i + 1}</span><div><h2 className="text-xl font-bold">{t}</h2><p className="mt-1 max-w-prose text-mute">{d}</p></div></li>
            ))}
          </ol>
          <div className="panel overflow-x-auto">
            <table className="table">
              <thead><tr><th>Plan</th><th className="n">Smallest down payment</th><th className="n">Charge on the balance</th></tr></thead>
              <tbody>{pl.map((p) => <tr key={p.months}><td className="font-semibold">{p.months} months</td><td className="n">{p.min_down_pct}%</td><td className="n">{p.markup_pct ? `${p.markup_pct}%` : "None"}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="panel border-teal/20 p-6">
            <h2 className="text-2xl font-bold">What to bring</h2>
            <ul className="mt-3 grid list-disc gap-1.5 pl-5"><li>Your original CNIC and one copy</li><li>One guarantor with their CNIC copy and phone number</li><li>A recent utility bill for your home address</li><li>Your down payment</li></ul>
            <p className="mt-4">{s.address}. {s.hours}.</p>
          </div>
        </div>
        <div className="lg:sticky lg:top-36 lg:self-start"><Calculator plans={pl} /><Link href="/products" className="btn mt-4 w-full py-3 text-base">Browse products</Link></div>
      </div>
    </div>
  );
}
