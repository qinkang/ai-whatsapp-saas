import "@/styles/globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI WhatsApp SaaS Case Study",
  description: "Multi-tenant WATI + Supabase + RAG reference implementation"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className + " bg-slate-50 text-slate-900"}>{children}</body>
    </html>
  );
}
