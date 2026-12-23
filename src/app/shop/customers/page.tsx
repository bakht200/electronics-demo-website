import type { Metadata } from "next";
import Link from "next/link";
import { CustomerForm } from "@/components/customer-form";
import { Badge, Empty, Head, Panel } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rs } from "@/lib/format";
import { customers } from "@/lib/queries";

export const metadata: Metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireUser();
  const q = String((await searchParams).q ?? "").trim();
  const rows = customers(q);
  return (
    <>
      <Head title="Customers" sub={`${rows.length} accounts`}><CustomerForm /></Head>
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={q} aria-label="Search customers" placeholder="Name, phone or CNIC" className="input max-w-sm" /><button className="btn btn-line">Search</button></form>
      <Panel>
        {rows.length ? <table className="table"><thead><tr><th>Customer</th><th>CNIC</th><th className="n">Purchases</th><th className="n">Total bought</th><th className="n">Paid</th><th className="n">Balance</th><th /></tr></thead><tbody>
          {rows.map((c) => <tr key={c.id}><td><Link href={`/shop/customers/${c.id}`} className="font-semibold hover:underline">{c.name}</Link><p className="text-mute">{c.phone}</p></td><td className="whitespace-nowrap">{c.cnic || "-"}</td><td className="n">{c.orders}</td><td className="n">{rs(c.bought)}</td><td className="n">{rs(c.paid)}</td><td className="n font-semibold">{rs(c.bought - c.paid)}</td><td>{c.overdue > 0 && <Badge tone="bad">{rs(c.overdue)} overdue</Badge>}</td></tr>)}
        </tbody></table> : <Empty>No customers match that search.</Empty>}
      </Panel>
    </>
  );
}
