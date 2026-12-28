import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Nav } from "@/components/site/Nav";
import { ThemeSync } from "@/components/site/ThemeSync";
import "./globals.css";

// Headings use Code 7x5. Body text uses Consolas from the visitor's computer (see globals.css).
const code7x5 = localFont({ src: "../fonts/Code7x5.ttf", variable: "--font-code7x5", display: "swap" });

export const metadata: Metadata = {
  title: "Abdul Samad Sohail | Product Engineer",
  description: "Abdul Samad Sohail, product engineer: I design, build and ship products people enjoy using, from apps to games.",
};

// viewportFit "cover" lets the phone layout respect the home bar / notch (safe-area insets).
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#0c0e17" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={code7x5.variable} suppressHydrationWarning>
      <body>
        <ThemeSync />
        <Nav />
        {children}
      </body>
    </html>
  );
}
