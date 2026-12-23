"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireOwner, requireUser, startSession } from "./auth";
import { all, DATA_DIR, get, run, tx } from "./db";
import { addMonths, ARTS, calcPlan, EXPENSE_TYPES, METHODS, minDown, rs, today, TONES, WALLS, type Plan } from "./format";
import { hashPassword, verifyPassword } from "./password";
import type { Installment, Sale } from "./queries";

export type Result = { error?: string; ok?: string; id?: number };

class Bad extends Error {}
const bad = (m: string): never => { throw new Bad(m); };

/** Turns validation errors into messages for the form and refreshes every page on success. */
async function attempt(fn: () => Result | Promise<Result>): Promise<Result> {
  try {
    const r = await fn();
    revalidatePath("/", "layout");
    return r;
  } catch (e) {
    if (e instanceof Bad) return { error: e.message };
    throw e;
  }
}

const str = (f: FormData, k: string, label?: string, max = 300) => {
  const v = String(f.get(k) ?? "").trim();
  if (label && !v) bad(`${label} is required.`);
  if (v.length > max) bad(`${label ?? k} is too long.`);
  return v;
};
const num = (f: FormData, k: string, label: string, { min = 0, max = 1e9, int = true } = {}) => {
  const raw = String(f.get(k) ?? "").replace(/,/g, "").trim();
  const n = Number(raw);
  if (raw === "" || !Number.isFinite(n) || (int && !Number.isInteger(n))) bad(`${label} must be a number.`);
  if (n < min || n > max) bad(`${label} must be between ${min.toLocaleString("en-US")} and ${max.toLocaleString("en-US")}.`);
  return n;
};
const date = (f: FormData, k = "date") => {
  const v = str(f, k, "Date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) bad("Enter a valid date.");
  if (v > today()) bad("The date cannot be in the future.");
  return v;
};
const oneOf = (v: string, list: string[], label: string) => (list.includes(v) ? v : bad(`Choose a valid ${label}.`));
const idOf = (f: FormData, k = "id") => Number(f.get(k)) || 0;

// ---------- Login and sign up ----------
const tries = new Map<string, { n: number; until: number }>();

export async function login(f: FormData): Promise<Result> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const t = tries.get(email);
  if (t && t.n >= 8 && t.until > Date.now()) return { error: "Too many attempts. Try again in 10 minutes." };
  const u = get<{ id: number; password_hash: string; status: string }>("SELECT id,password_hash,status FROM users WHERE email=?", email);
  if (!u || !verifyPassword(String(f.get("password") ?? ""), u.password_hash)) {
    tries.set(email, { n: (t && t.until > Date.now() ? t.n : 0) + 1, until: Date.now() + 6e5 });
    return { error: "That email and password do not match." };
  }
  tries.delete(email);
  if (u.status !== "active") return { error: "Your account is waiting for the shop owner to approve it." };
  await startSession(u.id);
  redirect("/shop");
}

export async function signup(f: FormData): Promise<Result> {
  return attempt(() => {
    const name = str(f, "name", "Name", 80);
    const email = str(f, "email", "Email", 120).toLowerCase();
    const pw = String(f.get("password") ?? "");
    if (!/^\S+@\S+\.\S+$/.test(email)) bad("Enter a valid email address.");
    if (pw.length < 8) bad("Use a password with at least 8 characters.");
    if (get("SELECT 1 FROM users WHERE email=?", email)) bad("An account with this email already exists. Log in instead.");
    run("INSERT INTO users(name,email,password_hash,created_at) VALUES(?,?,?,?)", name, email, hashPassword(pw), today());
    return { ok: "Account created. The shop owner needs to approve it in Settings before you can log in." };
  });
}

export async function logout() {
  await endSession();
  redirect("/login");
}

// ---------- Products and stock ----------
const IMG: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function saveProduct(f: FormData): Promise<Result> {
  await requireUser();
  return attempt(async () => {
    const id = idOf(f);
    const brand = str(f, "brand", "Brand", 60);
    const model = str(f, "model", "Model", 60);
    const cost = num(f, "cost_price", "Purchase price", { min: 1 });
    const price = num(f, "sale_price", "Selling price", { min: 1 });
    if (price < cost) bad("The selling price is below the purchase price.");
    const old = str(f, "old_price") ? num(f, "old_price", "Old price") : null;
    if (old && old <= price) bad("The old price must be higher than the selling price, or left empty.");
    const slug = `${brand}-${model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || randomUUID();
    if (get("SELECT 1 FROM products WHERE slug=? AND id<>?", slug, id)) bad("This brand and model already exists.");
    if (!get("SELECT 1 FROM categories WHERE id=?", idOf(f, "category_id"))) bad("Choose a category.");

    let image = id ? get<{ image: string | null }>("SELECT image FROM products WHERE id=?", id)?.image ?? null : null;
    if (f.get("remove_image")) image = null;
    const file = f.get("image");
    if (file instanceof File && file.size) {
      const ext = IMG[file.type] ?? bad("Upload a JPG, PNG or WebP photo.");
      if (file.size > 5e6) bad("The photo must be smaller than 5 MB.");
      image = `${randomUUID()}.${ext}`;
      await mkdir(path.join(DATA_DIR, "uploads"), { recursive: true });
      await writeFile(path.join(DATA_DIR, "uploads", image), Buffer.from(await file.arrayBuffer()));
    }
    const vals = [
      slug, idOf(f, "category_id"), brand, model, str(f, "name", "Product name", 120), str(f, "description", undefined, 1500), str(f, "specs", undefined, 2000), cost, price, old, str(f, "warranty"),
      oneOf(str(f, "art"), ARTS, "illustration"), oneOf(str(f, "tone"), TONES, "colour"), image, f.get("featured") ? 1 : 0, f.get("active") ? 1 : 0,
    ];
    if (id) {
      tx(() => {
        run("UPDATE products SET slug=?,category_id=?,brand=?,model=?,name=?,description=?,specs=?,cost_price=?,sale_price=?,old_price=?,warranty=?,art=?,tone=?,image=?,featured=?,active=? WHERE id=?", ...vals, id);
        if (f.get("reprice")) run("UPDATE units SET price=? WHERE product_id=? AND status='in_stock'", price, id);
      });
      return { ok: "Product saved.", id };
    }
    return { ok: "Product added. Receive stock to add its serial numbers.", id: run("INSERT INTO products(slug,category_id,brand,model,name,description,specs,cost_price,sale_price,old_price,warranty,art,tone,image,featured,active) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", ...vals) };
  });
}

export async function receiveStock(p: { vendor_id: number; date: string; note: string; lines: { product_id: number; serials: string[]; cost: number; price: number }[] }): Promise<Result> {
  await requireUser();
  return attempt(() => tx(() => {
    if (!get("SELECT 1 FROM vendors WHERE id=?", p.vendor_id)) bad("Choose a vendor.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || p.date > today()) bad("Enter a valid date that is not in the future.");
    const seen = new Set<string>();
    let total = 0;
    if (!p.lines.length) bad("Add at least one product.");
    for (const l of p.lines) {
      if (!get("SELECT 1 FROM products WHERE id=?", l.product_id)) bad("Choose a product on every line.");
      if (!Number.isInteger(l.cost) || !Number.isInteger(l.price) || l.cost < 1 || l.price < l.cost) bad("Check the prices: selling price must be at least the purchase price.");
      if (!l.serials.length) bad("Enter at least one serial number on every line.");
      for (const s of l.serials) {
        if (s.length > 60) bad(`Serial ${s.slice(0, 20)}... is too long.`);
        if (seen.has(s)) bad(`Serial ${s} is entered twice.`);
        if (get("SELECT 1 FROM units WHERE serial=?", s)) bad(`Serial ${s} is already in the system.`);
        seen.add(s);
      }
      total += l.cost * l.serials.length;
    }
    const id = run("INSERT INTO purchases(vendor_id,date,total,note) VALUES(?,?,?,?)", p.vendor_id, p.date, total, p.note.slice(0, 300));
    for (const l of p.lines) for (const s of l.serials) run("INSERT INTO units(serial,product_id,purchase_id,cost,price,received_on) VALUES(?,?,?,?,?,?)", s, l.product_id, id, l.cost, l.price, p.date);
    return { ok: `${seen.size} units added to stock.`, id };
  }));
}

export async function updateUnitPrice(f: FormData): Promise<Result> {
  await requireUser();
  return attempt(() => {
    const u = get<{ cost: number; status: string }>("SELECT cost,status FROM units WHERE id=?", idOf(f)) ?? bad("Unit not found.");
    if (u.status !== "in_stock") bad("This unit is already sold.");
    run("UPDATE units SET price=? WHERE id=?", num(f, "price", "Selling price", { min: u.cost }), idOf(f));
    return { ok: "Price updated." };
  });
}

// ---------- Selling ----------
const nextNo = (table: "sales" | "payments", prefix: string) =>
  `${prefix}-${String((get<{ m: number | null }>(`SELECT MAX(id) m FROM ${table}`)?.m ?? 0) + 1).padStart(5, "0")}`;

function addPayment(sale: number, amount: number, method: string, kind: string, note: string, user: number) {
  return run("INSERT INTO payments(receipt_no,sale_id,date,amount,method,kind,note,user_id) VALUES(?,?,?,?,?,?,?,?)", nextNo("payments", "RCT"), sale, today(), amount, method, kind, note, user);
}

export type SalePayload = {
  units: number[]; salesman_id: number; type: "cash" | "installment"; discount: number; months: number; down: number; method: string;
  customer: { id: number; name: string; phone: string; cnic: string; address: string; guarantor_name: string; guarantor_phone: string; guarantor_cnic: string };
};

export async function createSale(p: SalePayload): Promise<Result> {
  const user = await requireUser();
  return attempt(() => tx(() => {
    const ids = [...new Set(p.units)];
    if (!ids.length) bad("Add at least one product.");
    const units = ids.map((id) => {
      const u = get<{ id: number; serial: string; product_id: number; cost: number; price: number; status: string; name: string }>("SELECT u.*,p.brand||' '||p.model||' '||p.name name FROM units u JOIN products p ON p.id=u.product_id WHERE u.id=?", id) ?? bad("A selected unit no longer exists.");
      if (u.status !== "in_stock") bad(`Serial ${u.serial} has already been sold.`);
      return u;
    });
    const man = get<{ id: number; commission_pct: number }>("SELECT id,commission_pct FROM salesmen WHERE id=? AND active=1", p.salesman_id) ?? bad("Choose the salesman for this sale.");
    oneOf(p.method, METHODS, "payment method");
    const subtotal = units.reduce((t, u) => t + u.price, 0);
    const cost = units.reduce((t, u) => t + u.cost, 0);
    if (!Number.isInteger(p.discount) || p.discount < 0 || p.discount >= subtotal) bad("The discount must be less than the bill.");
    const price = subtotal - p.discount;

    // Customer: use an existing record or create one.
    const c = Object.fromEntries(Object.entries(p.customer).map(([k, v]) => [k, typeof v === "string" ? v.trim().slice(0, 200) : v])) as SalePayload["customer"];
    const onPlan = p.type === "installment";
    let customerId = c.id;
    if (customerId) {
      if (!get("SELECT 1 FROM customers WHERE id=?", customerId)) bad("Customer not found.");
    } else if (!c.name || !c.phone) bad("Enter the customer's name and phone number.");
    if (onPlan && (!/^\d{5}-?\d{7}-?\d$/.test(c.cnic) || !c.address || !c.guarantor_name || !c.guarantor_phone)) bad("Installments need a 13 digit CNIC, an address, and a guarantor's name and phone.");
    if (customerId) {
      if (onPlan) run("UPDATE customers SET cnic=?,address=?,guarantor_name=?,guarantor_phone=?,guarantor_cnic=? WHERE id=?", c.cnic, c.address, c.guarantor_name, c.guarantor_phone, c.guarantor_cnic, customerId);
    } else customerId = run("INSERT INTO customers(name,phone,cnic,address,guarantor_name,guarantor_phone,guarantor_cnic) VALUES(?,?,?,?,?,?,?)", c.name, c.phone, c.cnic, c.address, c.guarantor_name, c.guarantor_phone, c.guarantor_cnic);

    let down = price, months = 0, pct = 0;
    let calc: ReturnType<typeof calcPlan> | null = null;
    if (onPlan) {
      const plan = get<Plan>("SELECT * FROM plans WHERE months=?", p.months) ?? bad("Choose an installment plan.");
      const least = Math.min(price, minDown(price, plan.min_down_pct));
      if (!Number.isInteger(p.down) || p.down < least) bad(`This plan needs a down payment of at least ${rs(least)}.`);
      if (p.down >= price) bad("The down payment covers the full price. Record this as a cash sale.");
      down = p.down; months = plan.months; pct = plan.markup_pct;
      calc = calcPlan(price, down, months, pct);
    }
    const commission = Math.round((price * man.commission_pct) / 100);
    const id = run(
      "INSERT INTO sales(invoice_no,date,customer_id,salesman_id,type,subtotal,discount,markup,total,down_payment,months,markup_pct,cost_total,commission_pct,commission,user_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      nextNo("sales", "INV"), today(), customerId, man.id, onPlan ? "installment" : "cash", subtotal, p.discount, calc?.markup ?? 0, price + (calc?.markup ?? 0), down, months, pct, cost, man.commission_pct, commission, user.id);
    for (const u of units) {
      run("UPDATE units SET status='sold',sale_id=? WHERE id=?", id, u.id);
      run("INSERT INTO sale_items(sale_id,unit_id,product_id,serial,name,price,cost) VALUES(?,?,?,?,?,?,?)", id, u.id, u.product_id, u.serial, u.name, u.price, u.cost);
    }
    if (calc) for (let no = 1; no <= months; no++) run("INSERT INTO installments(sale_id,no,due_date,amount) VALUES(?,?,?,?)", id, no, addMonths(today(), no), no === months ? calc.last : calc.monthly);
    if (down > 0) addPayment(id, down, p.method, onPlan ? "down" : "cash", onPlan ? "Down payment" : "Full payment", user.id);
    return { ok: "Sale completed.", id };
  }));
}

/** Applies money to the oldest unpaid installments first, so part payments and advance payments both work. */
export async function collectInstallment(f: FormData): Promise<Result> {
  const user = await requireUser();
  return attempt(() => tx(() => {
    const sale = get<Sale>("SELECT * FROM sales WHERE id=? AND status='active'", idOf(f, "sale_id")) ?? bad("Sale not found.");
    const open = all<Installment>("SELECT * FROM installments WHERE sale_id=? AND paid<amount ORDER BY no", sale.id);
    const balance = open.reduce((t, i) => t + i.amount - i.paid, 0);
    if (!balance) bad("This plan is already fully paid.");
    const amount = num(f, "amount", "Amount", { min: 1, max: balance });
    const method = oneOf(str(f, "method"), METHODS, "payment method");
    let left = amount;
    const nos: number[] = [];
    for (const i of open) {
      if (!left) break;
      const part = Math.min(left, i.amount - i.paid);
      run("UPDATE installments SET paid=paid+? WHERE id=?", part, i.id);
      left -= part;
      nos.push(i.no);
    }
    const label = nos.length > 1 ? `Installments ${nos[0]} to ${nos.at(-1)}` : `Installment ${nos[0]}`;
    return { ok: "Payment received.", id: addPayment(sale.id, amount, method, "installment", `${label} of ${sale.months}`, user.id) };
  }));
}

export async function cancelSale(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => tx(() => {
    const id = idOf(f);
    if (!get("SELECT 1 FROM sales WHERE id=? AND status='active'", id)) bad("Sale not found.");
    run("UPDATE sales SET status='cancelled' WHERE id=?", id);
    run("UPDATE units SET status='in_stock',sale_id=NULL WHERE sale_id=?", id);
    return { ok: "Sale cancelled and units returned to stock." };
  }));
}

// ---------- People ----------
export async function saveCustomer(f: FormData): Promise<Result> {
  await requireUser();
  return attempt(() => {
    const v = [str(f, "name", "Name", 100), str(f, "phone", "Phone", 30), str(f, "cnic"), str(f, "address"), str(f, "guarantor_name"), str(f, "guarantor_phone"), str(f, "guarantor_cnic")];
    const id = idOf(f);
    if (id) run("UPDATE customers SET name=?,phone=?,cnic=?,address=?,guarantor_name=?,guarantor_phone=?,guarantor_cnic=? WHERE id=?", ...v, id);
    else run("INSERT INTO customers(name,phone,cnic,address,guarantor_name,guarantor_phone,guarantor_cnic) VALUES(?,?,?,?,?,?,?)", ...v);
    return { ok: "Customer saved." };
  });
}

export async function saveSalesman(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => {
    const v = [str(f, "name", "Name", 100), str(f, "phone"), num(f, "commission_pct", "Commission", { max: 50, int: false }), f.get("active") ? 1 : 0];
    const id = idOf(f);
    if (id) run("UPDATE salesmen SET name=?,phone=?,commission_pct=?,active=? WHERE id=?", ...v, id);
    else run("INSERT INTO salesmen(name,phone,commission_pct,active,joined_on) VALUES(?,?,?,?,?)", ...v, today());
    return { ok: "Salesman saved. New rates apply to new sales only." };
  });
}

export async function payCommission(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => tx(() => {
    const id = idOf(f), month = str(f, "month", "Month");
    if (!/^\d{4}-\d{2}$/.test(month)) bad("Choose a month.");
    const due = get<{ d: number }>(
      `SELECT (SELECT COALESCE(SUM(commission),0) FROM sales WHERE salesman_id=? AND status='active' AND substr(date,1,7)=?)-(SELECT COALESCE(SUM(amount),0) FROM commission_payouts WHERE salesman_id=? AND month=?) d`, id, month, id, month)!.d;
    if (due <= 0) bad("There is no commission due for this month.");
    const amount = num(f, "amount", "Amount", { min: 1, max: due });
    return { ok: "Commission paid.", id: run("INSERT INTO commission_payouts(salesman_id,month,amount,date,method) VALUES(?,?,?,?,?)", id, month, amount, today(), oneOf(str(f, "method"), METHODS, "payment method")) };
  }));
}

export async function saveVendor(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => {
    const v = [str(f, "name", "Company name", 120), str(f, "contact"), str(f, "phone", "Phone", 30), str(f, "city")];
    const id = idOf(f);
    if (id) run("UPDATE vendors SET name=?,contact=?,phone=?,city=? WHERE id=?", ...v, id);
    else run("INSERT INTO vendors(name,contact,phone,city) VALUES(?,?,?,?)", ...v);
    return { ok: "Vendor saved." };
  });
}

export async function payVendor(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => {
    if (!get("SELECT 1 FROM vendors WHERE id=?", idOf(f))) bad("Vendor not found.");
    run("INSERT INTO vendor_payments(vendor_id,date,amount,method,note) VALUES(?,?,?,?,?)", idOf(f), date(f), num(f, "amount", "Amount", { min: 1 }), oneOf(str(f, "method"), METHODS, "payment method"), str(f, "note"));
    return { ok: "Payment recorded." };
  });
}

export async function addExpense(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => {
    run("INSERT INTO expenses(date,category,amount,note) VALUES(?,?,?,?)", date(f), oneOf(str(f, "category"), EXPENSE_TYPES, "category"), num(f, "amount", "Amount", { min: 1 }), str(f, "note"));
    return { ok: "Expense added." };
  });
}

export async function deleteExpense(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => { run("DELETE FROM expenses WHERE id=?", idOf(f)); return { ok: "Expense deleted." }; });
}

// ---------- Settings ----------
export async function saveSettings(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => tx(() => {
    for (const k of ["shop_name", "tagline", "phone", "whatsapp", "address", "hours", "receipt_note"]) run("UPDATE settings SET value=? WHERE key=?", str(f, k, k === "shop_name" ? "Shop name" : undefined), k);
    return { ok: "Shop details saved." };
  }));
}

export async function savePlan(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => {
    run("INSERT INTO plans(months,markup_pct,min_down_pct) VALUES(?,?,?) ON CONFLICT(months) DO UPDATE SET markup_pct=excluded.markup_pct,min_down_pct=excluded.min_down_pct",
      num(f, "months", "Months", { min: 1, max: 60 }), num(f, "markup_pct", "Markup", { max: 200, int: false }), num(f, "min_down_pct", "Down payment", { max: 90, int: false }));
    return { ok: "Plan saved. Existing sales keep their old terms." };
  });
}

export async function deletePlan(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => {
    if (get<{ n: number }>("SELECT COUNT(*) n FROM plans")!.n < 2) bad("Keep at least one plan.");
    run("DELETE FROM plans WHERE months=?", idOf(f, "months"));
    return { ok: "Plan removed." };
  });
}

export async function saveBanner(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => {
    if (!get("SELECT 1 FROM products WHERE id=?", idOf(f, "product_id"))) bad("Choose a product.");
    const v = [str(f, "title", "Headline", 80), str(f, "subtitle", "Text", 160), idOf(f, "product_id"), oneOf(str(f, "wall"), WALLS, "colour")];
    const id = idOf(f);
    if (id) run("UPDATE banners SET title=?,subtitle=?,product_id=?,wall=? WHERE id=?", ...v, id);
    else run("INSERT INTO banners(title,subtitle,product_id,wall,sort) VALUES(?,?,?,?,(SELECT COALESCE(MAX(sort),0)+1 FROM banners))", ...v);
    return { ok: "Banner saved." };
  });
}

export async function deleteBanner(f: FormData): Promise<Result> {
  await requireOwner();
  return attempt(() => { run("DELETE FROM banners WHERE id=?", idOf(f)); return { ok: "Banner removed." }; });
}

export async function setUserStatus(f: FormData): Promise<Result> {
  const me = await requireOwner();
  return attempt(() => tx(() => {
    const id = idOf(f), status = oneOf(str(f, "status"), ["active", "blocked"], "status"), role = oneOf(str(f, "role"), ["owner", "staff"], "role");
    if (id === me.id) bad("You cannot change your own access.");
    run("UPDATE users SET status=?,role=? WHERE id=?", status, role, id);
    if (status === "blocked") run("DELETE FROM sessions WHERE user_id=?", id);
    return { ok: "Access updated." };
  }));
}
