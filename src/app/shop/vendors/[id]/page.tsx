import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/form";
import { Empty, Head, Panel, Stats } from "@/components/ui";
import { PayVendor, VendorForm } from "@/components/vendor-forms";
import { requireOwner } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtDate, rs } from "@/lib/format";
import { vendors } from "@/lib/queries";

export const metadata: Metadata = { title: "Vendor" };

export default async function VendorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const id = Number((await params).id) || 0;
  const v = vendors().find((x) => x.id === id);
  if (!v) notFound();
  const ledger = all<{ date: string; what: string; debit: number; credit: number; balance: number }>(
    `SELECT date,what,debit,credit,SUM(debit-credit) OVER (ORDER BY date,o,id) balance FROM (SELECT date,(SELECT COUNT(*) FROM units u WHERE u.purchase_id=b.id)||' units received'||CASE WHEN note<>'' THEN ', '||note ELSE '' END what,total debit,0 credit,0 o,id FROM purchases b WHERE vendor_id=?
     UNION ALL SELECT date,'Paid by '||method||CASE WHEN note<>'' THEN ', '||note ELSE '' END,0,amount,1,id FROM vendor_payments WHERE vendor_id=?) ORDER BY date DESC,o DESC,id DESC`, id, id);
  const due = v.purchased - v.paid;
  return (
    <>
      <Head title={v.name} sub={[v.contact, v.phone, v.city].filter(Boolean).join(", ")}><VendorForm v={v} /><PrintButton label="Print ledger" className="btn btn-line" /><PayVendor id={id} name={v.name} due={due} /></Head>
      <Stats items={[{ label: "Purchased", value: rs(v.purchased), note: `${v.units} units` }, { label: "Paid", value: rs(v.paid) }, { label: "You owe", value: rs(due) }]} />
      <Panel title="Ledger" className="mt-5">{ledger.length ? <table className="table"><thead><tr><th>Date</th><th>Details</th><th className="n">Purchased</th><th className="n">Paid</th><th className="n">Balance</th></tr></thead><tbody>{ledger.map((r, i) => <tr key={i}><td className="whitespace-nowrap">{fmtDate(r.date)}</td><td>{r.what}</td><td className="n">{r.debit ? rs(r.debit) : ""}</td><td className="n">{r.credit ? rs(r.credit) : ""}</td><td className="n font-semibold">{rs(r.balance)}</td></tr>)}</tbody></table> : <Empty>No deliveries or payments yet.</Empty>}</Panel>
    </>
  );
}
