import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: "CrossTime: crosswalk timing for the people who actually use it",
  description: "Estimate how many older pedestrians can't finish crossing before the signal changes, and rank street-design and timing fixes by people helped.",
};
export const viewport: Viewport = { themeColor: "#0b6e4f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 rounded z-50">Skip to content</a>
        <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-lg font-semibold tracking-tight"><Logo />CrossTime</Link>
            <ul className="flex items-center gap-0.5 text-sm sm:gap-1 sm:text-[15px]">
              {[["/check", "Check a crossing"], ["/batch", "Rank crossings"], ["/method", "Method"]].map(([h, l]) => (
                <li key={h}><Link className="rounded-md px-2 py-1.5 hover:bg-brand-soft sm:px-3" href={h}>{l}</Link></li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-6 text-sm text-muted">
            <p>CrossTime is a planning aid that estimates shares from published walking-speed data. It is not a traffic engineering study or a statement of compliance with any standard.</p>
            <p>Walking speeds: Asher et al., Age and Ageing 2012. Signal timing conventions: Maryland SHA Bicycle and Pedestrian Design Guidelines, Ch. 11.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
