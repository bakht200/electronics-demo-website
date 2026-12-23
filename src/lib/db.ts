import "server-only";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { seed } from "./seed";

export const DATA_DIR = process.env.VERCEL ? path.join("/tmp", "roshan-electronics-data") : path.join(process.cwd(), "data");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'staff', status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS plans(months INTEGER PRIMARY KEY, markup_pct REAL NOT NULL, min_down_pct REAL NOT NULL);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, art TEXT NOT NULL, wall TEXT NOT NULL, sort INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, category_id INTEGER NOT NULL REFERENCES categories(id), brand TEXT NOT NULL, model TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', specs TEXT NOT NULL DEFAULT '', cost_price INTEGER NOT NULL, sale_price INTEGER NOT NULL, old_price INTEGER, warranty TEXT NOT NULL DEFAULT '', art TEXT NOT NULL, tone TEXT NOT NULL DEFAULT 'white', image TEXT, featured INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS banners(id INTEGER PRIMARY KEY, title TEXT NOT NULL, subtitle TEXT NOT NULL, product_id INTEGER NOT NULL REFERENCES products(id), wall TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS vendors(id INTEGER PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL, city TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS purchases(id INTEGER PRIMARY KEY, vendor_id INTEGER NOT NULL REFERENCES vendors(id), date TEXT NOT NULL, total INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS vendor_payments(id INTEGER PRIMARY KEY, vendor_id INTEGER NOT NULL REFERENCES vendors(id), date TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT NOT NULL, note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, cnic TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', guarantor_name TEXT NOT NULL DEFAULT '', guarantor_phone TEXT NOT NULL DEFAULT '', guarantor_cnic TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS salesmen(id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', commission_pct REAL NOT NULL, active INTEGER NOT NULL DEFAULT 1, joined_on TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sales(id INTEGER PRIMARY KEY, invoice_no TEXT NOT NULL UNIQUE, date TEXT NOT NULL, customer_id INTEGER NOT NULL REFERENCES customers(id), salesman_id INTEGER REFERENCES salesmen(id), type TEXT NOT NULL, subtotal INTEGER NOT NULL, discount INTEGER NOT NULL, markup INTEGER NOT NULL, total INTEGER NOT NULL, down_payment INTEGER NOT NULL, months INTEGER NOT NULL, markup_pct REAL NOT NULL, cost_total INTEGER NOT NULL, commission_pct REAL NOT NULL, commission INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'active', user_id INTEGER);
CREATE TABLE IF NOT EXISTS units(id INTEGER PRIMARY KEY, serial TEXT NOT NULL UNIQUE, product_id INTEGER NOT NULL REFERENCES products(id), purchase_id INTEGER NOT NULL REFERENCES purchases(id), cost INTEGER NOT NULL, price INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'in_stock', sale_id INTEGER REFERENCES sales(id), received_on TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sale_items(id INTEGER PRIMARY KEY, sale_id INTEGER NOT NULL REFERENCES sales(id), unit_id INTEGER NOT NULL REFERENCES units(id), product_id INTEGER NOT NULL REFERENCES products(id), serial TEXT NOT NULL, name TEXT NOT NULL, price INTEGER NOT NULL, cost INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS installments(id INTEGER PRIMARY KEY, sale_id INTEGER NOT NULL REFERENCES sales(id), no INTEGER NOT NULL, due_date TEXT NOT NULL, amount INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY, receipt_no TEXT NOT NULL UNIQUE, sale_id INTEGER NOT NULL REFERENCES sales(id), date TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT NOT NULL, kind TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', user_id INTEGER);
CREATE TABLE IF NOT EXISTS commission_payouts(id INTEGER PRIMARY KEY, salesman_id INTEGER NOT NULL REFERENCES salesmen(id), month TEXT NOT NULL, amount INTEGER NOT NULL, date TEXT NOT NULL, method TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY, date TEXT NOT NULL, category TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS i_sales_date ON sales(date);
CREATE INDEX IF NOT EXISTS i_units_product ON units(product_id, status);
CREATE INDEX IF NOT EXISTS i_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS i_inst_sale ON installments(sale_id);
CREATE INDEX IF NOT EXISTS i_pay_sale ON payments(sale_id);
`;

const g = globalThis as unknown as { __shopDb?: DatabaseSync };

function db() {
  if (g.__shopDb) return g.__shopDb;
  mkdirSync(DATA_DIR, { recursive: true });
  const d = new DatabaseSync(path.join(DATA_DIR, "shop.db"));
  d.exec("PRAGMA busy_timeout=8000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
  d.exec("BEGIN IMMEDIATE");
  try {
    d.exec(SCHEMA);
    if (!d.prepare("SELECT 1 FROM users LIMIT 1").get()) seed(d);
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    d.close();
    throw e;
  }
  return (g.__shopDb = d);
}

// node:sqlite rows have a null prototype, which React refuses to pass to client components, so copy them.
export const all = <T>(sql: string, ...p: SQLInputValue[]) => db().prepare(sql).all(...p).map((r) => ({ ...r }) as T);
export const get = <T>(sql: string, ...p: SQLInputValue[]) => {
  const r = db().prepare(sql).get(...p);
  return r ? ({ ...r } as T) : undefined;
};
export const run = (sql: string, ...p: SQLInputValue[]) => Number(db().prepare(sql).run(...p).lastInsertRowid);

/** Runs fn atomically. fn must be synchronous. */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
