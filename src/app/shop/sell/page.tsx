import type { Metadata } from "next";
import { SellForm, type SellUnit } from "@/components/sell-form";
import { Head } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { today } from "@/lib/format";
import { plans, type Customer } from "@/lib/queries";

export const metadata: Metadata = { title: "New sale" };

export default async function Sell({ searchParams }: { searchParams: Promise<{ unit?: string }> }) {
  await requireUser();
  const units = all<SellUnit>("SELECT u.id,u.serial,u.price,p.brand||' '||p.model model,p.name,p.art,p.tone,p.image,c.name category FROM units u JOIN products p ON p.id=u.product_id JOIN categories c ON c.id=p.category_id WHERE u.status='in_stock' ORDER BY c.sort,p.brand,u.received_on,u.id");
  return (
    <>
      <Head title="New sale" sub="Scan or search the serial number, choose the customer, then take the payment." />
      <SellForm units={units} plans={plans()} today={today()} start={Number((await searchParams).unit) || 0}
        customers={all<Customer>("SELECT * FROM customers ORDER BY name")} salesmen={all<{ id: number; name: string }>("SELECT id,name FROM salesmen WHERE active=1 ORDER BY name")} />
    </>
  );
}
