import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import SWRegister from "@/components/SWRegister";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
export const metadata: Metadata = { title: "National Gym Gomia", description: "Gym membership, attendance and diet", appleWebApp: { capable: true, title: "National Gym" } };
export const viewport: Viewport = { themeColor: "#0B0D10" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="font-sans antialiased">{children}<SWRegister /></body>
    </html>
  );
}
