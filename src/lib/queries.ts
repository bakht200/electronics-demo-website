import "server-only";
import { cache } from "react";
import { all, get } from "./db";
import { addMonths, today, type Plan } from "./format";

export type Settings = Record<"shop_name" | "tagline" | "phone" | "whatsapp" | "address" | "hours" | "receipt_note", string>;
export const settings = cache(() => Object.fromEntries(all<{ key: string; value: string }>("SELECT key,value FROM settings").map((r) => [r.key, r.value])) as Settings);
export const plans = cache(() => all<Plan>("SELECT * FROM plans ORDER BY months"));

export type Category = { id: number; slug: string; name: string; art: string; wall: string; n: number };
export const categories = cache(() => all<Category>("SELECT c.id,c.slug,c.name,c.art,c.wall,(SELECT COUNT(*) FROM products p WHERE p.category_id=c.id AND p.active=1) n FROM categories c ORDER BY sort"));

// Public product shape. Cost prices must never be selected here: these rows are sent to the browser.
export type PublicProduct = {
  id: number; slug: string; brand: string; model: string; name: string; description: string; specs: string; sale_price: number; old_price: number | null;
  warranty: string; art: string; tone: string; image: string | null; category: string; category_slug: string; wall: string; stock: number;
};
const PUBLIC = `SELECT p.id,p.slug,p.brand,p.model,p.name,p.description,p.specs,p.sale_price,p.old_price,p.warranty,p.art,p.tone,p.image,c.name category,c.slug category_slug,c.wall,
 (SELECT COUNT(*) FROM units u WHERE u.product_id=p.id AND u.status='in_stock') stock FROM products p JOIN categories c ON c.id=p.category_id WHERE p.active=1`;

export const featured = () => all<PublicProduct>(`${PUBLIC} AND p.featured=1 ORDER BY c.sort,p.sale_price DESC`);
export const offers = () => all<PublicProduct>(`${PUBLIC} AND p.old_price>p.sale_price ORDER BY (p.old_price-p.sale_price)*1.0/p.old_price DESC LIMIT 4`);
export const productBySlug = (slug: string) => get<PublicProduct>(`${PUBLIC} AND p.slug=?`, slug);
export const related = (p: PublicProduct) => all<PublicProduct>(`${PUBLIC} AND c.slug=? AND p.id<>? ORDER BY ABS(p.sale_price-?) LIMIT 4`, p.category_slug, p.id, p.sale_price);
export function browse(f: { category?: string; brand?: string; q?: string; sort?: string }) {
  let sql = PUBLIC;
  const a: string[] = [];
  if (f.category) { sql += " AND c.slug=?"; a.push(f.category); }
  if (f.brand) { sql += " AND p.brand=?"; a.push(f.brand); }
  if (f.q) { sql += " AND (p.brand||' '||p.model||' '||p.name||' '||c.name) LIKE ?"; a.push(`%${f.q}%`); }
  sql += f.sort === "low" ? " ORDER BY p.sale_price" : f.sort === "high" ? " ORDER BY p.sale_price DESC" : " ORDER BY c.sort,p.featured DESC,p.sale_price";
  return all<PublicProduct>(sql, ...a);
}
export const brands = (category?: string) => all<{ brand: string }>(`SELECT DISTINCT p.brand FROM products p JOIN categories c ON c.id=p.category_id WHERE p.active=1 AND (?='' OR c.slug=?) ORDER BY 1`, category ?? "", category ?? "").map((b) => b.brand);

export type Banner = { id: number; title: string; subtitle: string; wall: string; sort: number; product_id: number; slug: string; brand: string; model: string; art: string; tone: string; image: string | null; sale_price: number };
export const banners = () => all<Banner>("SELECT b.*,p.slug,p.brand,p.model,p.art,p.tone,p.image,p.sale_price FROM banners b JOIN products p ON p.id=b.product_id WHERE p.active=1 ORDER BY b.sort,b.id");

// ---------- Accounts ----------
export type Pnl = { sales: number; subtotal: number; discount: number; markup: number; revenue: number; cogs: number; gross: number; commission: number; expenses: number; net: number };

/** Profit is counted when the sale is made (accrual), including plan markup. Cancelled sales are excluded. */
export function pnl(from: string, to: string): Pnl {
  const s = get<Omit<Pnl, "gross" | "net" | "expenses">>(
    `SELECT COUNT(*) sales,COALESCE(SUM(subtotal),0) subtotal,COALESCE(SUM(discount),0) discount,COALESCE(SUM(markup),0) markup,COALESCE(SUM(total),0) revenue,COALESCE(SUM(cost_total),0) cogs,COALESCE(SUM(commission),0) commission
     FROM sales WHERE status='active' AND date BETWEEN ? AND ?`, from, to)!;
  const expenses = get<{ t: number }>("SELECT COALESCE(SUM(amount),0) t FROM expenses WHERE date BETWEEN ? AND ?", from, to)!.t;
  const gross = s.revenue - s.cogs;
  return { ...s, gross, expenses, net: gross - s.commission - expenses };
}

export const collected = (from: string, to: string) =>
  get<{ t: number }>("SELECT COALESCE(SUM(p.amount),0) t FROM payments p JOIN sales s ON s.id=p.sale_id WHERE s.status='active' AND p.date BETWEEN ? AND ?", from, to)!.t;

export function monthly(n: number) {
  const first = `${today().slice(0, 7)}-01`;
  return Array.from({ length: n }, (_, i) => {
    const from = addMonths(first, i - n + 1);
    const month = from.slice(0, 7);
    return { month, ...pnl(from, `${month}-31`), collected: collected(from, `${month}-31`) };
  });
}

export const byCategory = (from: string, to: string) =>
  all<{ name: string; units: number; revenue: number; profit: number }>(
    `SELECT c.name,COUNT(*) units,SUM(i.price) revenue,SUM(i.price-i.cost) profit FROM sale_items i JOIN sales s ON s.id=i.sale_id JOIN products p ON p.id=i.product_id JOIN categories c ON c.id=p.category_id
     WHERE s.status='active' AND s.date BETWEEN ? AND ? GROUP BY c.id ORDER BY revenue DESC`, from, to);

export type DueRow = { id: number; sale_id: number; invoice_no: string; no: number; months: number; due_date: string; amount: number; paid: number; customer_id: number; customer: string; phone: string };
export const dues = (from: string, to: string) =>
  all<DueRow>(`SELECT i.*,s.invoice_no,s.months,c.id customer_id,c.name customer,c.phone FROM installments i JOIN sales s ON s.id=i.sale_id JOIN customers c ON c.id=s.customer_id
   WHERE s.status='active' AND i.paid<i.amount AND i.due_date BETWEEN ? AND ? ORDER BY i.due_date,i.id`, from, to);
export const dueTotals = (t: string) =>
  get<{ overdue: number; overdue_n: number; balance: number }>(`SELECT COALESCE(SUM(CASE WHEN i.due_date<? THEN i.amount-i.paid END),0) overdue,COALESCE(SUM(i.due_date<?),0) overdue_n,COALESCE(SUM(i.amount-i.paid),0) balance
   FROM installments i JOIN sales s ON s.id=i.sale_id WHERE s.status='active' AND i.paid<i.amount`, t, t)!;

export type SaleRow = { id: number; invoice_no: string; date: string; type: string; total: number; status: string; customer: string; customer_id: number; salesman: string | null; items: string; paid: number; commission: number; cost_total: number; markup: number };
export const sales = (where: string, ...p: (string | number)[]) =>
  all<SaleRow>(`SELECT s.id,s.invoice_no,s.date,s.type,s.total,s.status,s.commission,s.cost_total,s.markup,c.name customer,c.id customer_id,m.name salesman,
   (SELECT GROUP_CONCAT(name,', ') FROM sale_items WHERE sale_id=s.id) items,(SELECT COALESCE(SUM(amount),0) FROM payments WHERE sale_id=s.id) paid
   FROM sales s JOIN customers c ON c.id=s.customer_id LEFT JOIN salesmen m ON m.id=s.salesman_id WHERE ${where}`, ...p);

export type Sale = {
  id: number; invoice_no: string; date: string; customer_id: number; salesman_id: number | null; type: string; subtotal: number; discount: number; markup: number; total: number; down_payment: number;
  months: number; markup_pct: number; cost_total: number; commission_pct: number; commission: number; status: string;
};
export type Customer = { id: number; name: string; phone: string; cnic: string; address: string; guarantor_name: string; guarantor_phone: string; guarantor_cnic: string };
export type Payment = { id: number; receipt_no: string; sale_id: number; date: string; amount: number; method: string; kind: string; note: string };
export type Installment = { id: number; no: number; due_date: string; amount: number; paid: number };

export function saleDetail(id: number) {
  const sale = get<Sale>("SELECT * FROM sales WHERE id=?", id);
  if (!sale) return null;
  return {
    sale,
    customer: get<Customer>("SELECT * FROM customers WHERE id=?", sale.customer_id)!,
    salesman: sale.salesman_id ? get<{ name: string }>("SELECT name FROM salesmen WHERE id=?", sale.salesman_id)?.name ?? null : null,
    items: all<{ id: number; serial: string; name: string; price: number; warranty: string }>("SELECT i.id,i.serial,i.name,i.price,p.warranty FROM sale_items i JOIN products p ON p.id=i.product_id WHERE i.sale_id=?", id),
    schedule: all<Installment>("SELECT * FROM installments WHERE sale_id=? ORDER BY no", id),
    payments: all<Payment>("SELECT * FROM payments WHERE sale_id=? ORDER BY id", id),
  };
}

export type CommissionRow = { id: number; name: string; phone: string; commission_pct: number; active: number; joined_on: string; sales: number; revenue: number; earned: number; paid: number };
export const commissions = (from: string, to: string) =>
  all<CommissionRow>(`SELECT m.*,COUNT(s.id) sales,COALESCE(SUM(s.subtotal-s.discount),0) revenue,COALESCE(SUM(s.commission),0) earned,
   (SELECT COALESCE(SUM(amount),0) FROM commission_payouts WHERE salesman_id=m.id AND month BETWEEN ? AND ?) paid
   FROM salesmen m LEFT JOIN sales s ON s.salesman_id=m.id AND s.status='active' AND s.date BETWEEN ? AND ? GROUP BY m.id ORDER BY earned DESC`, from.slice(0, 7), to.slice(0, 7), from, to);

export type VendorRow = { id: number; name: string; contact: string; phone: string; city: string; purchased: number; paid: number; units: number; last: string | null };
export const vendors = (from = "0", to = "9") =>
  all<VendorRow>(`SELECT v.*,(SELECT COALESCE(SUM(total),0) FROM purchases WHERE vendor_id=v.id AND date BETWEEN ? AND ?) purchased,(SELECT COALESCE(SUM(amount),0) FROM vendor_payments WHERE vendor_id=v.id AND date BETWEEN ? AND ?) paid,
   (SELECT COUNT(*) FROM units u JOIN purchases p ON p.id=u.purchase_id WHERE p.vendor_id=v.id AND p.date BETWEEN ? AND ?) units,(SELECT MAX(date) FROM purchases WHERE vendor_id=v.id) last FROM vendors v ORDER BY v.name`, from, to, from, to, from, to);

export type CustomerRow = Customer & { orders: number; bought: number; paid: number; overdue: number };
export const customers = (q = "", from = "0", to = "9") =>
  all<CustomerRow>(`SELECT c.*,COUNT(s.id) orders,COALESCE(SUM(s.total),0) bought,COALESCE(SUM((SELECT SUM(amount) FROM payments WHERE sale_id=s.id)),0) paid,
   COALESCE(SUM((SELECT SUM(amount-paid) FROM installments WHERE sale_id=s.id AND due_date<?)),0) overdue
   FROM customers c LEFT JOIN sales s ON s.customer_id=c.id AND s.status='active' AND s.date BETWEEN ? AND ? WHERE (c.name||' '||c.phone||' '||c.cnic) LIKE ? GROUP BY c.id ORDER BY bought DESC,c.name`, today(), from, to, `%${q}%`);
