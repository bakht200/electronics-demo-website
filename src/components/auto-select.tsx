"use client";

/** A select that submits its form as soon as the value changes. */
export function AutoSelect({ name, label, options, defaultValue }: { name: string; label: string; options: [string, string][]; defaultValue: string }) {
  return (
    <select name={name} aria-label={label} defaultValue={defaultValue} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="input w-auto">
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
}
