import type { Metadata } from "next";
import { StockForm } from "@/components/stock-form";
import { Head } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { today } from "@/lib/format";

export const metadata: Metadata = { title: "Receive stock" };

export default async function NewStock({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  await requireUser();
  return (
    <div className="max-w-4xl">
      <Head title="Receive stock" sub="Choose the vendor, then enter the serial number of each piece." />
      <StockForm today={today()} start={Number((await searchParams).product) || 0} vendors={all<{ id: number; name: string }>("SELECT id,name FROM vendors ORDER BY name")}
        products={all<{ id: number; name: string; cost_price: number; sale_price: number }>("SELECT id,brand||' '||model||' '||name name,cost_price,sale_price FROM products ORDER BY 2")} />
    </div>
  );
}
