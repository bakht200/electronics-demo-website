import Link from "next/link";
import { ProductArt } from "@/components/product-art";

export default function NotFound() {
  return (
    <main className="room wall-powder grid min-h-dvh place-items-center text-center">
      <div><ProductArt art="fridge" alt="" className="mx-auto h-64" /><h1 className="mt-6 text-4xl font-extrabold">This page is not on the shelf</h1><p className="mt-2">It may have been moved or removed.</p><Link href="/" className="btn mt-6">Back to the shop</Link></div>
    </main>
  );
}
