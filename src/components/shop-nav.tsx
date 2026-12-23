"use client";

import { BarChart3, Boxes, CalendarClock, Home, Menu, PackagePlus, Receipt, Settings, ShoppingCart, Store, Truck, UserRound, Users, Wallet, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  ["/shop", "Dashboard", Home, false], ["/shop/sell", "New sale", ShoppingCart, false], ["/shop/sales", "Sales", Receipt, false], ["/shop/installments", "Installments", CalendarClock, false],
  ["/shop/products", "Products", Boxes, false], ["/shop/stock", "Weekly stock", PackagePlus, false], ["/shop/customers", "Customers", Users, false],
  ["/shop/salesmen", "Salesmen", UserRound, true], ["/shop/vendors", "Vendors", Truck, true], ["/shop/expenses", "Expenses", Wallet, true], ["/shop/reports", "Reports", BarChart3, true], ["/shop/settings", "Settings", Settings, true],
] as const;

export function ShopNav({ owner, overdue, children }: { owner: boolean; overdue: number; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <aside className="no-print z-30 bg-teal-deep text-white max-lg:sticky max-lg:top-0 lg:fixed lg:inset-y-0 lg:left-0 lg:w-60">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/shop" className="min-w-0 [&_span]:text-base">{children}</Link>
          <button className="grid size-10 place-items-center rounded-lg hover:bg-white/10 lg:hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
        <nav aria-label="Shop" className={`${open ? "grid" : "hidden"} gap-0.5 overflow-y-auto px-3 pb-4 max-lg:max-h-[75dvh] lg:grid`} onClick={() => setOpen(false)}>
          {NAV.filter((n) => owner || !n[3]).map(([href, label, Icon]) => {
            const on = href === "/shop" ? path === href : path === href || path.startsWith(`${href}/`);
            return (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} className="flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-white/80 hover:bg-white/10 hover:text-white aria-[current]:bg-white aria-[current]:text-teal-deep">
                <Icon className="size-4.5" /> {label}
                {href === "/shop/installments" && overdue > 0 && <span className="ml-auto rounded-md bg-tag px-1.5 text-xs leading-5 font-bold text-[#2b0f02] tabular-nums" title="Overdue installments">{overdue}</span>}
              </Link>
            );
          })}
          <a href="/" target="_blank" className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-white/80 hover:bg-white/10 hover:text-white"><Store className="size-4.5" /> View website</a>
        </nav>
      </div>
    </aside>
  );
}
