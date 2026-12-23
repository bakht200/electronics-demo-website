import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { get } from "./db";

export type User = { id: number; name: string; email: string; role: "owner" | "staff" };

const COOKIE = "shop_session";
const DAYS = 14;
const SECRET = process.env.SESSION_SECRET ?? "roshan-electronics-demo-secret-v1";

const sign = (payload: string) => createHmac("sha256", SECRET).update(payload).digest("hex");

function encode(userId: number, expires: number) {
  const payload = `${userId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

function decode(token: string): { userId: number; expires: number } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [idStr, expStr, sig] = parts;
  const expected = sign(`${idStr}.${expStr}`);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const userId = Number(idStr);
  const expires = Number(expStr);
  if (!Number.isInteger(userId) || !Number.isFinite(expires) || expires <= Date.now()) return null;
  return { userId, expires };
}

export async function startSession(userId: number) {
  const expires = Date.now() + DAYS * 864e5;
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, encode(userId, expires), {
    httpOnly: true,
    sameSite: "lax",
    secure: https,
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const data = decode(t);
  if (!data) return null;
  return get<User>("SELECT id,name,email,role FROM users WHERE id=? AND status='active'", data.userId) ?? null;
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
