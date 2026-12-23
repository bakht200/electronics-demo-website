import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { ShopNav } from "@/components/shop-nav";
import { Logo } from "@/components/site";
import { logout } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { fmtDate, today } from "@/lib/format";
import { dueTotals, settings } from "@/lib/queries";

export const metadata: Metadata = { robots: { index: false } };

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const s = settings();
  return (
    <div className="lg:pl-60 print:pl-0">
      <ShopNav owner={u.role === "owner"} overdue={dueTotals(today()).overdue_n}><Logo name={s.shop_name} light /></ShopNav>
      <div className="mx-auto max-w-[1320px] px-4 pb-16 sm:px-7">
        <div className="no-print flex items-center justify-end gap-4 py-4 text-sm">
          <span className="mr-auto text-mute">{fmtDate(today())}</span>
          <span><b>{u.name}</b> <span className="text-mute">({u.role})</span></span>
          <form action={logout}><button className="flex items-center gap-1.5 font-semibold text-teal hover:underline"><LogOut className="size-4" /> Log out</button></form>
        </div>
        <div className="mb-5 hidden border-b pb-3 print:block"><p className="font-display text-xl font-bold">{s.shop_name}</p><p className="text-sm">{s.address}. {s.phone}. Printed {fmtDate(today())}</p></div>
        <main>{children}</main>
      </div>
    </div>
  );
}
