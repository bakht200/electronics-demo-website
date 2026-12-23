import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { settings } from "@/lib/queries";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const text = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

// Prices, stock and accounts change all day, so nothing is prerendered at build time.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const s = settings();
  return { title: { default: s.shop_name, template: `%s | ${s.shop_name}` }, description: s.tagline };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
