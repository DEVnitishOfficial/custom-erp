import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { BrandProvider } from "@/components/brand";

import "./globals.css";

// Inter is the Lumen design font.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "custom-erp",
  description: "Tyloones custom-erp frontend on ERPNext",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <BrandProvider>{children}</BrandProvider>
      </body>
    </html>
  );
}
