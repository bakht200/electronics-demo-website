import Link from "next/link";
import { ProductArt } from "@/components/product-art";
import { Logo } from "@/components/site";
import { Stage3D } from "@/components/stage-3d";
import { settings } from "@/lib/queries";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const s = settings();
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-2">
      <div className="flex flex-col bg-white p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/"><Logo name={s.shop_name} /></Link>
          <Link href="/" className="link text-sm">Back to website</Link>
        </div>
        <main className="m-auto w-full max-w-md py-10">{children}</main>
      </div>
      <div className="run room wall-pistachio hidden flex-col justify-between p-10 [--floor:16%] lg:flex">
        <div className="max-w-md">
          <span className="inline-block rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-teal">Shop management portal</span>
          <h2 className="mt-3 text-3xl font-extrabold text-ink">Inventory, installments, commissions &amp; profit in one place</h2>
          <p className="mt-2 text-ink/75">Every serial number, customer payment plan, salesman commission, and printable receipt stays in sync automatically.</p>
        </div>
        <Stage3D className="flex h-[28rem] w-full items-end justify-center">
          <div className="flex items-end justify-center gap-4">
            <ProductArt art="fan" alt="" className="h-64 drop-shadow-[0_18px_20px_rgba(13,36,34,0.14)]" />
            <ProductArt art="sidebyside" tone="black" alt="" className="h-96 drop-shadow-[0_18px_22px_rgba(13,36,34,0.18)]" />
            <ProductArt art="washer" alt="" className="h-64 drop-shadow-[0_18px_20px_rgba(13,36,34,0.14)]" />
          </div>
        </Stage3D>
      </div>
    </div>
  );
}
