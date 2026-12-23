// Pure helpers shared by server and client.

export const rs = (n: number) => `${n < 0 ? "-" : ""}Rs ${Math.abs(Math.round(n)).toLocaleString("en-US")}`;

export const rsShort = (n: number) => {
  const a = Math.abs(n);
  const s = a >= 1e7 ? `${(a / 1e7).toFixed(2)} cr` : a >= 1e5 ? `${(a / 1e5).toFixed(1)} lac` : a >= 1e3 ? `${Math.round(a / 1e3)}k` : `${Math.round(a)}`;
  return `${n < 0 ? "-" : ""}${s}`;
};

/** Today in the shop's timezone as YYYY-MM-DD. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (d: string, n: number) => {
  const x = utc(d);
  x.setUTCDate(x.getUTCDate() + n);
  return iso(x);
};

/** Adds calendar months, clamping to the last day (31 Jan + 1 month = 28/29 Feb). */
export const addMonths = (d: string, n: number) => {
  const x = utc(d);
  const day = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + n);
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(day, last));
  return iso(x);
};

export const daysBetween = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 864e5);

/** Monday of the week containing d. */
export const weekStart = (d: string) => addDays(d, -((utc(d).getUTCDay() + 6) % 7));

export const fmtDate = (d?: string | null) =>
  d ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(utc(d)) : "-";

export const fmtDay = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(utc(d));

export const fmtMonth = (m: string, long = false) =>
  new Intl.DateTimeFormat("en-GB", { month: long ? "long" : "short", year: long ? "numeric" : "2-digit", timeZone: "UTC" }).format(utc(`${m}-01`));

export type Plan = { months: number; markup_pct: number; min_down_pct: number };

/** Installment maths. Markup applies only to the balance left after the down payment. */
export function calcPlan(price: number, down: number, months: number, markupPct: number) {
  const balance = Math.max(0, price - down);
  const markup = Math.round((balance * markupPct) / 100);
  const financed = balance + markup;
  // Round each month up to the next 10 rupees; the final month absorbs the difference.
  let monthly = Math.ceil(financed / months / 10) * 10;
  let last = financed - monthly * (months - 1);
  if (last <= 0) {
    monthly = Math.floor(financed / months);
    last = financed - monthly * (months - 1);
  }
  return { balance, markup, financed, monthly, last, total: price + markup };
}

export const minDown = (price: number, pct: number) => Math.ceil((price * pct) / 100 / 100) * 100;

/** The lowest monthly figure we can honestly advertise for a price. */
export function fromMonthly(price: number, plans: Plan[]) {
  let best: { monthly: number; months: number; down: number } | null = null;
  for (const p of plans) {
    const down = Math.min(price, minDown(price, p.min_down_pct));
    const { monthly } = calcPlan(price, down, p.months, p.markup_pct);
    if (!best || monthly < best.monthly) best = { monthly, months: p.months, down };
  }
  return best;
}

export const METHODS = ["Cash", "Bank transfer", "JazzCash", "Easypaisa", "Card"];
export const EXPENSE_TYPES = ["Rent", "Salaries", "Electricity", "Transport", "Marketing", "Repairs", "Other"];
export const TONES = ["white", "steel", "black", "red", "gold", "blue"];
export const ARTS = ["fridge", "sidebyside", "freezer", "ac", "washer", "topload", "tv", "microwave", "dispenser", "fan", "geyser", "airfryer"];
export const WALLS = ["pistachio", "powder", "apricot", "blush", "butter"];
