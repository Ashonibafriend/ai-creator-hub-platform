import "./globals.css";
import { Playfair_Display, Inter } from "next/font/google";
import { StoreProvider, PRODUCTION } from "@/components/store";
import { Header, Footer, PageViewTracker } from "@/components/ui";
import { PERSONALISATION_INIT_SCRIPT } from "@/lib/personalisation";
// Self-hosted at build time by next/font (subset, swap) — no runtime
// Google Fonts request, so students on paid data load two lean fonts.
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["600", "700", "800"],
  variable: "--font-playfair", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter", display: "swap" });
export const viewport = { width: "device-width", initialScale: 1,
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#faf6ef" },
               { media: "(prefers-color-scheme: dark)", color: "#1a120b" }] };
export const metadata = { title: "AI Creator Hub — Learn AI Video Creation",
  description: "Free course: learn how to create 9 types of videos with AI. Talking head, UGC, short drama, cinematic adverts and more." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning className={`${playfair.variable} ${inter.variable}`}>
    <head><script dangerouslySetInnerHTML={{ __html: PERSONALISATION_INIT_SCRIPT }} /></head><body><StoreProvider>
    {!PRODUCTION && <div className="demo-bar">Demo preview — accounts, payments and progress are saved on this device only until the live accounts are connected.</div>}
    <PageViewTracker /><Header /><main>{children}</main><Footer />
  </StoreProvider></body></html>;
}
