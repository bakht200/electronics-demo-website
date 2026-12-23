import { saveCustomer } from "@/lib/actions";
import type { Customer } from "@/lib/queries";
import { ActionForm, Modal } from "./form";
import { Field } from "./ui";

export function CustomerForm({ c }: { c?: Customer }) {
  return (
    <Modal label={c ? "Edit details" : "Add customer"} title={c ? "Edit customer" : "Add customer"} className={c ? "btn btn-line" : "btn"}>
      <ActionForm action={saveCustomer} submit="Save customer">
        <input type="hidden" name="id" value={c?.id ?? 0} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" name="name" defaultValue={c?.name} required /><Field label="Phone" name="phone" defaultValue={c?.phone} required />
          <Field label="CNIC" name="cnic" defaultValue={c?.cnic} /><Field label="Home address" name="address" defaultValue={c?.address} />
          <Field label="Guarantor name" name="guarantor_name" defaultValue={c?.guarantor_name} /><Field label="Guarantor phone" name="guarantor_phone" defaultValue={c?.guarantor_phone} />
          <Field label="Guarantor CNIC" name="guarantor_cnic" defaultValue={c?.guarantor_cnic} />
        </div>
      </ActionForm>
    </Modal>
  );
}
