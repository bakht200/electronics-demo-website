import type { Metadata } from "next";
import { ProductForm } from "@/components/product-form";
import { Head } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { categories } from "@/lib/queries";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProduct() {
  await requireUser();
  return <div className="max-w-3xl"><Head title="Add product" sub="Create the model once. You add each piece by serial number when stock arrives." /><ProductForm cats={categories()} /></div>;
}
