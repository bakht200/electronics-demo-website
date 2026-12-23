import Link from "next/link";
import { settings } from "@/lib/queries";
import { PrintButton } from "./form";

/** A printable sheet: A4 by default, or an 80 mm roll for thermal receipt printers. */
export function Paper({ title, no, roll = false, sizes, back, children }: { title: string; no: string; roll?: boolean; sizes?: { a4: string; roll: string }; back: string; children: React.ReactNode }) {
  const s = settings();
  return (
    <div className="min-h-dvh bg-[#dfe7e5] py-6 print:bg-white print:py-0">
      <style>{roll ? "@page{size:80mm auto;margin:3mm}" : "@page{size:A4;margin:12mm}"}</style>
      <div className="no-print mx-auto mb-5 flex max-w-[210mm] flex-wrap items-center gap-2 px-4">
        <Link href={back} className="btn btn-line">Back</Link>
        {sizes && <><Link href={sizes.a4} aria-current={!roll ? "true" : undefined} className="btn btn-line ml-auto aria-[current]:ring-2 aria-[current]:ring-teal">A4 page</Link><Link href={sizes.roll} aria-current={roll ? "true" : undefined} className="btn btn-line aria-[current]:ring-2 aria-[current]:ring-teal">80 mm roll</Link></>}
        <PrintButton className={sizes ? "btn" : "btn ml-auto"} />
      </div>
      <article className={`mx-auto bg-white shadow-xl print:w-full print:max-w-none print:p-0 print:shadow-none ${roll ? "w-[80mm] p-[4mm] text-[12px]" : "w-full max-w-[210mm] p-6 text-sm sm:p-[14mm]"}`}>
        <header className={roll ? "mb-3 border-b border-dashed border-ink pb-3 text-center" : "mb-6 flex items-start justify-between gap-6 border-b-2 border-ink pb-5"}>
          <div><p className={`font-display font-extrabold ${roll ? "text-lg" : "text-2xl"}`}>{s.shop_name}</p><p>{s.address}</p><p>{s.phone}</p></div>
          <div className={roll ? "mt-2" : "text-right"}><h1 className={`font-bold ${roll ? "text-base" : "text-xl"}`}>{title}</h1><p className="font-semibold">{no}</p></div>
        </header>
        {children}
        <footer className={roll ? "mt-3 border-t border-dashed border-ink pt-3 text-center" : "mt-8 border-t border-line pt-4 text-mute"}>{s.receipt_note}</footer>
      </article>
    </div>
  );
}

export const Lines = ({ rows }: { rows: [string, React.ReactNode, boolean?][] }) => (
  <dl>{rows.map(([k, v, strong]) => <div key={k} className={`flex justify-between gap-4 py-1 ${strong ? "border-t border-ink text-[1.15em] font-bold" : ""}`}><dt>{k}</dt><dd className="text-right tabular-nums">{v}</dd></div>)}</dl>
);

export const Signatures = ({ names }: { names: string[] }) => <div className="mt-16 flex justify-between gap-6">{names.map((n) => <p key={n} className="flex-1 border-t border-ink pt-1.5 text-center">{n}</p>)}</div>;
