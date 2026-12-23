import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { get, run } from "./db";

export type User = { id: number; name: string; email: string; role: "owner" | "staff" };

const COOKIE = "shop_session";
const DAYS = 14;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = Date.now() + DAYS * 864e5;
  run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  run("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)", hash(token), userId, expires);
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: https, path: "/", expires: new Date(expires) });
}

export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) run("DELETE FROM sessions WHERE token_hash=?", hash(t));
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  return get<User>("SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status='active'", hash(t), Date.now()) ?? null;
});

export async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}

/** Profit, commission, vendor accounts and settings are owner-only. */
export async function requireOwner() {
  const u = await requireUser();
  if (u.role !== "owner") redirect("/shop?denied=1");
  return u;
}
