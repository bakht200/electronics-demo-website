import type { Metadata } from "next";
import { AutoSelect } from "@/components/auto-select";
import { ActionForm, Modal } from "@/components/form";
import { RankBars } from "@/components/charts";
import { Empty, Field, Head, Panel, Select } from "@/components/ui";
import { addExpense, deleteExpense } from "@/lib/actions";
import { requireOwner } from "@/lib/auth";
import { all } from "@/lib/db";
import { addMonths, EXPENSE_TYPES, fmtDate, fmtMonth, rs, today } from "@/lib/format";

export const metadata: Metadata = { title: "Expenses" };

export default async function Expenses({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireOwner();
  const now = today().slice(0, 7);
  const month = /^\d{4}-\d{2}$/.exec(String((await searchParams).month ?? ""))?.[0] ?? now;
  const rows = all<{ id: number; date: string; category: string; amount: number; note: string }>("SELECT * FROM expenses WHERE substr(date,1,7)=? ORDER BY date DESC,id DESC", month);
  const sums = EXPENSE_TYPES.map((c) => ({ name: c, value: rows.filter((r) => r.category === c).reduce((t, r) => t + r.amount, 0) })).filter((r) => r.value).sort((a, b) => b.value - a.value);
  return (
    <>
      <Head title="Expenses" sub={`${rs(rows.reduce((t, r) => t + r.amount, 0))} in this month. Expenses are taken off your profit.`}>
        <form><AutoSelect key={month} name="month" label="Month" defaultValue={month} options={Array.from({ length: 12 }, (_, i) => { const m = addMonths(`${now}-01`, -i).slice(0, 7); return [m, fmtMonth(m, true)] as [string, string]; })} /></form>
        <Modal label="Add expense" title="Add expense"><ActionForm action={addExpense} submit="Add expense"><Select label="Type" name="category" options={EXPENSE_TYPES.map((e) => [e, e])} /><Field label="Amount" name="amount" type="number" min={1} required /><Field label="Date" name="date" type="date" defaultValue={today()} max={today()} required /><Field label="Note" name="note" /></ActionForm></Modal>
      </Head>
      {rows.length ? (
        <div className="grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
          <Panel><table className="table"><thead><tr><th>Date</th><th>Type</th><th>Note</th><th className="n">Amount</th><th /></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap">{fmtDate(r.date)}</td><td className="font-semibold">{r.category}</td><td>{r.note}</td><td className="n font-semibold">{rs(r.amount)}</td><td className="n"><ActionForm action={deleteExpense} submit="Delete" tone="btn-bad btn-sm" className="inline" confirm={`Delete this ${rs(r.amount)} expense?`}><input type="hidden" name="id" value={r.id} /></ActionForm></td></tr>)}</tbody></table></Panel>
          <Panel title="By type" pad><RankBars rows={sums} /></Panel>
        </div>
      ) : <Panel><Empty>No expenses recorded for {fmtMonth(month, true)}.</Empty></Panel>}
    </>
  );
}
