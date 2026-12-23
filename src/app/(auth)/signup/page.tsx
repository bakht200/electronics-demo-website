import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/form";
import { Field } from "@/components/ui";
import { signup } from "@/lib/actions";

export const metadata: Metadata = { title: "Create an account" };

export default function Signup() {
  return (
    <>
      <h1 className="text-4xl font-extrabold">Create an account</h1>
      <p className="mt-2 mb-7 text-mute">For shop staff. The owner approves each new account before it can be used.</p>
      <ActionForm action={signup} submit="Create account">
        <Field label="Full name" name="name" autoComplete="name" required />
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters" />
      </ActionForm>
      <p className="mt-5">Already have an account? <Link href="/login" className="link">Log in</Link></p>
    </>
  );
}
