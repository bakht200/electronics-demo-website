"use client";

import { Printer, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useContext, useRef, useState, useTransition } from "react";
import type { Result } from "@/lib/actions";

const CloseModal = createContext<(() => void) | null>(null);

/** Submits to a server action, keeps what was typed when there is an error, and shows the result message. */
export function ActionForm({ action, children, submit = "Save", className = "grid gap-4", then, confirm, tone = "" }: {
  action: (f: FormData) => Promise<Result>; children?: React.ReactNode; submit?: string; className?: string; then?: string; confirm?: string; tone?: string;
}) {
  const [state, setState] = useState<Result>({});
  const [busy, start] = useTransition();
  const close = useContext(CloseModal);
  const router = useRouter();
  return (
    <form className={className} onSubmit={(e) => {
      e.preventDefault();
      if (confirm && !window.confirm(confirm)) return;
      const f = new FormData(e.currentTarget);
      start(async () => {
        const r = await action(f);
        setState(r ?? {});
        if (!r || r.error) return;
        if (then) router.push(then.replace(":id", String(r.id)));
        else close?.();
      });
    }}>
      {children}
      {state.error && <p role="alert" className="rounded-lg bg-[#fdf0ef] px-3 py-2 text-sm font-medium text-bad">{state.error}</p>}
      {state.ok && !close && !then && <p role="status" className="rounded-lg bg-mint px-3 py-2 text-sm font-medium text-teal">{state.ok}</p>}
      <button type="submit" disabled={busy} className={`btn ${tone}`}>{busy ? "Please wait..." : submit}</button>
    </form>
  );
}

export function Modal({ label, title, children, className = "btn" }: { label: React.ReactNode; title: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const show = () => { setOpen(true); ref.current?.showModal(); };
  return (
    <>
      <button type="button" className={className} onClick={show}>{label}</button>
      <dialog ref={ref} aria-label={title} onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="w-[min(34rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-left font-normal whitespace-normal text-ink shadow-2xl">
        {open && (
          <div className="p-6">
            <div className="mb-5 flex items-start justify-between gap-4"><h2 className="text-2xl font-bold">{title}</h2><button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="-m-1 grid size-9 place-items-center rounded-lg hover:bg-paper"><X className="size-5" /></button></div>
            <CloseModal value={() => ref.current?.close()}>{children}</CloseModal>
          </div>
        )}
      </dialog>
    </>
  );
}

export const PrintButton = ({ label = "Print", className = "btn" }: { label?: string; className?: string }) => (
  <button type="button" onClick={() => window.print()} className={`no-print ${className}`}><Printer className="size-4" /> {label}</button>
);

/** Downloads rows as CSV. Text that a spreadsheet could run as a formula is escaped. */
export function CsvButton({ rows, name }: { rows: (string | number)[][]; name: string }) {
  const cell = (v: string | number) => `"${String(typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return (
    <button type="button" className="btn btn-line no-print" onClick={() => {
      const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
      Object.assign(document.createElement("a"), { href: url, download: `${name}.csv` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }}>Export to Excel (CSV)</button>
  );
}
