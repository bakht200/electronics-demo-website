import { payVendor, saveVendor } from "@/lib/actions";
import { rs, today } from "@/lib/format";
import { ActionForm, Modal } from "./form";
import { Field, Method } from "./ui";

export type Vendor = { id: number; name: string; contact: string; phone: string; city: string };

export const VendorForm = ({ v }: { v?: Vendor }) => (
  <Modal label={v ? "Edit details" : "Add vendor"} title={v ? "Edit vendor" : "Add vendor"} className={v ? "btn btn-line" : "btn"}>
    <ActionForm action={saveVendor} submit="Save vendor">
      <input type="hidden" name="id" value={v?.id ?? 0} />
      <Field label="Company name" name="name" defaultValue={v?.name} required /><Field label="Contact person" name="contact" defaultValue={v?.contact} /><Field label="Phone" name="phone" defaultValue={v?.phone} required /><Field label="City" name="city" defaultValue={v?.city} />
    </ActionForm>
  </Modal>
);

export const PayVendor = ({ id, name, due, small = false }: { id: number; name: string; due: number; small?: boolean }) => (
  <Modal label="Pay" title={`Pay ${name}`} className={`btn ${small ? "btn-sm" : ""}`}>
    <ActionForm action={payVendor} submit="Record payment">
      <input type="hidden" name="id" value={id} />
      <Field label="Amount" name="amount" type="number" min={1} defaultValue={due > 0 ? due : undefined} required hint={`Balance owed: ${rs(due)}`} /><Field label="Date" name="date" type="date" defaultValue={today()} max={today()} required /><Method /><Field label="Note" name="note" placeholder="Cheque or transfer number" />
    </ActionForm>
  </Modal>
);
