import { ShieldCheck, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/form";
import { Field } from "@/components/ui";
import { login } from "@/lib/actions";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Shop login" };

export default async function Login() {
  if (await currentUser()) redirect("/shop");
  return (
    <>
      <span className="inline-block rounded-full bg-mint px-3 py-1 text-xs font-semibold text-teal">Staff &amp; owner access</span>
      <h1 className="mt-3 text-4xl font-extrabold">Shop login</h1>
      <p className="mt-2 mb-7 text-mute">Sign in to manage weekly stock, create cash or installment sales, and view reports.</p>
      <div className="panel p-6">
        <ActionForm action={login} submit="Log in">
          <Field label="Email" name="email" type="email" autoComplete="username" placeholder="owner@demo.pk" required />
          <Field label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
        </ActionForm>
      </div>
      <p className="mt-5 text-sm">New staff member? <Link href="/signup" className="link">Create an account</Link></p>
      <div className="mt-7 grid gap-3 rounded-2xl border border-line bg-white p-4 text-sm">
        <p className="font-bold">Demo accounts <span className="font-normal text-mute">(password for both: <code className="rounded bg-mint px-1.5 py-0.5 font-mono text-teal">demo1234</code>)</span></p>
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-teal" />
          <div>
            <p className="font-semibold">Owner — <code className="font-mono text-xs">owner@demo.pk</code></p>
            <p className="text-xs text-mute">Full access: profit &amp; loss, graphs, commissions, vendors, expenses, and settings.</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 border-t border-line pt-2.5">
          <UserCheck className="mt-0.5 size-4.5 shrink-0 text-tag-deep" />
          <div>
            <p className="font-semibold">Staff — <code className="font-mono text-xs">staff@demo.pk</code></p>
            <p className="text-xs text-mute">Counter access: new sales, installments, receipts, customers, and stock only.</p>
          </div>
        </div>
      </div>
    </>
  );
}
