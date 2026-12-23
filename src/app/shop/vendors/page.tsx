import type { Metadata } from "next";
import Link from "next/link";
import { Head, Panel, Stats } from "@/components/ui";
import { PayVendor, VendorForm } from "@/components/vendor-forms";
import { requireOwner } from "@/lib/auth";
import { fmtDate, rs } from "@/lib/format";
import { vendors } from "@/lib/queries";

export const metadata: Metadata = { title: "Vendors" };

export default async function Vendors() {
  await requireOwner();
  const rows = vendors();
  const bought = rows.reduce((t, v) => t + v.purchased, 0), paid = rows.reduce((t, v) => t + v.paid, 0);
  return (
    <>
      <Head title="Vendors" sub="What you bought, what you paid, and what you still owe."><VendorForm /></Head>
      <Stats items={[{ label: "Total purchased", value: rs(bought) }, { label: "Paid", value: rs(paid) }, { label: "You owe", value: rs(bought - paid) }]} />
      <Panel className="mt-5"><table className="table"><thead><tr><th>Vendor</th><th>Contact</th><th>Last delivery</th><th className="n">Units</th><th className="n">Purchased</th><th className="n">Paid</th><th className="n">You owe</th><th /></tr></thead><tbody>
        {rows.map((v) => <tr key={v.id}><td><Link href={`/shop/vendors/${v.id}`} className="font-semibold hover:underline">{v.name}</Link><p className="text-mute">{v.city}</p></td><td>{v.contact}<p className="text-mute">{v.phone}</p></td><td className="whitespace-nowrap">{fmtDate(v.last)}</td><td className="n">{v.units}</td><td className="n">{rs(v.purchased)}</td><td className="n">{rs(v.paid)}</td><td className="n font-semibold">{rs(v.purchased - v.paid)}</td><td className="n"><PayVendor small id={v.id} name={v.name} due={v.purchased - v.paid} /></td></tr>)}
      </tbody></table></Panel>
    </>
  );
}
