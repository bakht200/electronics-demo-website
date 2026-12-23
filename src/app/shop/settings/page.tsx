import type { Metadata } from "next";
import { ActionForm, Modal } from "@/components/form";
import { Badge, Field, Head, Panel, Select } from "@/components/ui";
import { deleteBanner, deletePlan, saveBanner, savePlan, saveSettings, setUserStatus } from "@/lib/actions";
import { requireOwner } from "@/lib/auth";
import { all } from "@/lib/db";
import { WALLS, type Plan } from "@/lib/format";
import { banners, plans, settings, type Banner } from "@/lib/queries";

export const metadata: Metadata = { title: "Settings" };

const PlanForm = ({ p }: { p?: Plan }) => (
  <Modal label={p ? "Edit" : "Add plan"} title={p ? `${p.months} month plan` : "Add plan"} className={`btn btn-sm ${p ? "btn-line" : ""}`}>
    <ActionForm action={savePlan} submit="Save plan">
      <Field label="Months" name="months" type="number" min={1} max={60} defaultValue={p?.months} readOnly={!!p} required />
      <Field label="Plan charge (%)" name="markup_pct" type="number" step="0.5" min={0} max={200} defaultValue={p?.markup_pct} required hint="Added to the balance after the down payment" />
      <Field label="Smallest down payment (%)" name="min_down_pct" type="number" step="0.5" min={0} max={90} defaultValue={p?.min_down_pct} required />
    </ActionForm>
  </Modal>
);

const BannerForm = ({ b, products }: { b?: Banner; products: { id: number; name: string }[] }) => (
  <Modal label={b ? "Edit" : "Add banner"} title={b ? "Edit banner" : "Add banner"} className={`btn btn-sm ${b ? "btn-line" : ""}`}>
    <ActionForm action={saveBanner} submit="Save banner">
      <input type="hidden" name="id" value={b?.id ?? 0} />
      <Field label="Headline" name="title" maxLength={80} defaultValue={b?.title} required /><Field label="Text" name="subtitle" maxLength={160} defaultValue={b?.subtitle} required />
      <Select label="Product" name="product_id" defaultValue={b?.product_id} options={products.map((p) => [p.id, p.name])} /><Select label="Wall colour" name="wall" defaultValue={b?.wall} options={WALLS.map((w) => [w, w[0].toUpperCase() + w.slice(1)])} />
    </ActionForm>
  </Modal>
);

export default async function SettingsPage() {
  const me = await requireOwner();
  const s = settings();
  const products = all<{ id: number; name: string }>("SELECT id,brand||' '||model||' '||name name FROM products WHERE active=1 ORDER BY 2");
  const users = all<{ id: number; name: string; email: string; role: string; status: string }>("SELECT id,name,email,role,status FROM users ORDER BY status='pending' DESC,id");
  return (
    <>
      <Head title="Settings" sub="Changes show on the website and receipts straight away." />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title="Shop details" pad>
          <ActionForm action={saveSettings} submit="Save shop details">
            <Field label="Shop name" name="shop_name" defaultValue={s.shop_name} required /><Field label="Tagline" name="tagline" defaultValue={s.tagline} />
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Phone" name="phone" defaultValue={s.phone} /><Field label="WhatsApp number" name="whatsapp" defaultValue={s.whatsapp} hint="With country code, like 923001234567" /></div>
            <Field label="Address" name="address" defaultValue={s.address} /><Field label="Opening hours" name="hours" defaultValue={s.hours} /><Field label="Note at the bottom of receipts" name="receipt_note" defaultValue={s.receipt_note} />
          </ActionForm>
        </Panel>
        <div className="grid min-w-0 gap-5">
          <Panel title="Staff accounts"><table className="table"><tbody>{users.map((u) => (
            <tr key={u.id}><td><b className="font-semibold">{u.name}</b><p className="text-mute">{u.email}</p></td><td><Badge tone={u.status === "active" ? "good" : u.status === "pending" ? "warn" : "bad"}>{u.status === "active" ? (u.role === "owner" ? "Owner" : "Staff") : u.status === "pending" ? "Waiting for approval" : "Blocked"}</Badge></td>
              <td>{u.id !== me.id && <Modal label={u.status === "pending" ? "Review" : "Change"} title={u.name} className="btn btn-line btn-sm"><ActionForm action={setUserStatus} submit="Save access"><input type="hidden" name="id" value={u.id} /><Select label="Access" name="status" defaultValue={u.status === "blocked" ? "blocked" : "active"} options={[["active", "Can log in"], ["blocked", "Blocked"]]} /><Select label="Role" name="role" defaultValue={u.role} options={[["staff", "Staff: sales, stock, customers and installments"], ["owner", "Owner: everything, including profit and settings"]]} /></ActionForm></Modal>}</td></tr>
          ))}</tbody></table></Panel>
          <Panel title="Installment plans" action={<PlanForm />}><table className="table"><thead><tr><th>Period</th><th className="n">Charge</th><th className="n">Down payment</th><th /></tr></thead><tbody>{plans().map((p) => <tr key={p.months}><td className="font-semibold">{p.months} months</td><td className="n">{p.markup_pct}%</td><td className="n">{p.min_down_pct}%</td><td><span className="flex justify-end gap-1.5"><PlanForm p={p} /><ActionForm action={deletePlan} submit="Remove" tone="btn-bad btn-sm" className="inline" confirm={`Remove the ${p.months} month plan?`}><input type="hidden" name="months" value={p.months} /></ActionForm></span></td></tr>)}</tbody></table></Panel>
          <Panel title="Website banners" action={<BannerForm products={products} />}><table className="table"><tbody>{banners().map((b) => <tr key={b.id}><td><span className={`wall-${b.wall} mr-2 inline-block size-4 rounded align-[-3px]`} /><b className="font-semibold">{b.title}</b><p className="text-mute">{b.brand} {b.model}</p></td><td><span className="flex justify-end gap-1.5"><BannerForm b={b} products={products} /><ActionForm action={deleteBanner} submit="Remove" tone="btn-bad btn-sm" className="inline" confirm="Remove this banner?"><input type="hidden" name="id" value={b.id} /></ActionForm></span></td></tr>)}</tbody></table></Panel>
        </div>
      </div>
    </>
  );
}
