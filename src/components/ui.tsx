import { METHODS } from "@/lib/format";

export function Head({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-extrabold">{title}</h1>{sub && <p className="mt-1 text-mute">{sub}</p>}</div>
      {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Stats({ items }: { items: { label: string; value: string; note?: React.ReactNode; bad?: boolean }[] }) {
  return (
    <dl className="panel grid grid-cols-2 overflow-hidden lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
      {items.map((s) => (
        <div key={s.label} className="border-line p-4 not-first:border-l max-lg:border-b max-lg:nth-[odd]:border-l-0 sm:p-5">
          <dt className="text-sm font-medium text-mute">{s.label}</dt>
          <dd className={`mt-1 font-display text-lg font-bold whitespace-nowrap tabular-nums sm:text-2xl ${s.bad ? "text-bad" : ""}`}>{s.value}</dd>
          {s.note && <dd className="mt-0.5 text-sm text-mute">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function Panel({ title, action, children, className = "", pad = false }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`panel min-w-0 ${className}`}>
      {title && <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-5"><h2 className="text-lg font-bold">{title}</h2>{action}</div>}
      <div className={pad ? "px-4 pt-1 pb-5 sm:px-5" : "overflow-x-auto"}>{children}</div>
    </section>
  );
}

const COLORS = { good: "bg-mint text-teal", warn: "bg-[#ffe9d6] text-[#8a3a06]", bad: "bg-[#fbe3e1] text-bad", flat: "bg-[#e9eeed] text-mute" };
export const Badge = ({ tone = "flat", children }: { tone?: keyof typeof COLORS; children: React.ReactNode }) => <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${COLORS[tone]}`}>{children}</span>;

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="px-5 py-10 text-center text-mute">{children}</p>;

type FieldProps = { label: string; name: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>;
export const Field = ({ label, hint, ...p }: FieldProps) => <label className="field">{label}<input className="input" {...p} />{hint && <span className="font-normal text-mute">{hint}</span>}</label>;
export const Select = ({ label, name, options, ...p }: { label: string; name: string; options: [string | number, string][] } & React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <label className="field">{label}<select name={name} className="input" {...p}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
);
export const Method = () => <Select label="Paid by" name="method" options={METHODS.map((m) => [m, m])} />;
