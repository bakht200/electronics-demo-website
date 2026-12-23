import type { Metadata } from "next";
import Link from "next/link";
import { AutoSelect } from "@/components/auto-select";
import { ActionForm, Modal } from "@/components/form";
import { Badge, Empty, Field, Head, Method, Panel, Stats } from "@/components/ui";
import { payCommission, saveSalesman } from "@/lib/actions";
import { requireOwner } from "@/lib/auth";
import { all } from "@/lib/db";
import { addMonths, fmtDate, fmtMonth, rs, today } from "@/lib/format";
import { commissions, type CommissionRow } from "@/lib/queries";

export const metadata: Metadata = { title: "Salesmen" };

function SalesmanForm({ m }: { m?: CommissionRow }) {
  return (
    <Modal label={m ? "Edit" : "Add salesman"} title={m ? "Edit salesman" : "Add salesman"} className={m ? "btn btn-line btn-sm" : "btn"}>
      <ActionForm action={saveSalesman} submit="Save salesman">
        <input type="hidden" name="id" value={m?.id ?? 0} />
        <Field label="Name" name="name" defaultValue={m?.name} required /><Field label="Phone" name="phone" defaultValue={m?.phone} />
        <Field label="Commission (%)" name="commission_pct" type="number" step="0.05" min={0} max={50} defaultValue={m?.commission_pct ?? 1} required hint="Percent of the cash price after discount. The plan charge is not included." />
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={m ? !!m.active : true} className="size-4 accent-teal" /> Working at the shop</label>
      </ActionForm>
    </Modal>
  );
}

export default async function Salesmen({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireOwner();
  const now = today().slice(0, 7);
  const asked = String((await searchParams).month ?? "");
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : now;
  const rows = commissions(`${month}-01`, `${month}-31`);
  const earned = rows.reduce((t, r) => t + r.earned, 0), paid = rows.reduce((t, r) => t + r.paid, 0);
  const months = Array.from({ length: 12 }, (_, i) => addMonths(`${now}-01`, -i).slice(0, 7));
  const history = all<{ id: number; name: string; month: string; amount: number; date: string; method: string }>("SELECT p.*,m.name FROM commission_payouts p JOIN salesmen m ON m.id=p.salesman_id ORDER BY p.id DESC LIMIT 12");
  return (
    <>
      <Head title="Salesmen and commission" sub="Commission is added automatically when a sale is saved."><form><AutoSelect key={month} name="month" label="Month" defaultValue={month} options={months.map((m) => [m, fmtMonth(m, true)])} /></form><SalesmanForm /></Head>
      <Stats items={[{ label: `Earned in ${fmtMonth(month, true)}`, value: rs(earned) }, { label: "Paid", value: rs(paid) }, { label: "Still to pay", value: rs(earned - paid), bad: earned > paid && month < now }]} />
      <Panel className="mt-5">
        <table className="table"><thead><tr><th>Salesman</th><th className="n">Rate</th><th className="n">Sales</th><th className="n">Sales value</th><th className="n">Commission</th><th className="n">Paid</th><th className="n">To pay</th><th /></tr></thead><tbody>
          {rows.map((r) => { const due = r.earned - r.paid; return (
            <tr key={r.id}><td><b className="font-semibold">{r.name}</b> {!r.active && <Badge>Left</Badge>}<p className="text-mute">{r.phone}</p></td><td className="n">{r.commission_pct}%</td><td className="n">{r.sales}</td><td className="n">{rs(r.revenue)}</td><td className="n">{rs(r.earned)}</td><td className="n">{rs(r.paid)}</td><td className="n font-semibold">{due === 0 && r.earned > 0 ? <Badge tone="good">Settled</Badge> : rs(due)}</td>
              <td><span className="flex justify-end gap-1.5"><SalesmanForm m={r} /><Link href={`/print/commission/${r.id}?month=${month}`} target="_blank" className="btn btn-line btn-sm">Slip</Link>
                {due > 0 && <Modal label="Pay" title={`Pay ${r.name}`} className="btn btn-sm"><ActionForm action={payCommission} submit="Record payment"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="month" value={month} /><Field label={`Commission for ${fmtMonth(month, true)}`} name="amount" type="number" min={1} max={due} defaultValue={due} required /><Method /></ActionForm></Modal>}</span></td></tr>
          ); })}
        </tbody></table>
      </Panel>
      <Panel title="Commission payments" className="mt-5">{history.length ? <table className="table"><thead><tr><th>Salesman</th><th>For month</th><th>Paid on</th><th>Paid by</th><th className="n">Amount</th></tr></thead><tbody>{history.map((h) => <tr key={h.id}><td className="font-semibold">{h.name}</td><td>{fmtMonth(h.month, true)}</td><td>{fmtDate(h.date)}</td><td>{h.method}</td><td className="n font-semibold">{rs(h.amount)}</td></tr>)}</tbody></table> : <Empty>No commission has been paid yet.</Empty>}</Panel>
    </>
  );
}
