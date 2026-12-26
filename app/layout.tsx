import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

const overpass = localFont({ src: "./fonts/overpass.woff2", weight: "100 900", variable: "--font-overpass", display: "swap" });
const overpassMono = localFont({ src: "./fonts/overpass-mono.woff2", weight: "300 700", variable: "--font-overpass-mono", display: "swap" });

const TITLE = "CrossTime: crosswalk timing for the people who actually use it";
const DESCRIPTION = "Estimate how many older pedestrians can't finish crossing before the signal changes, and rank street-design and timing fixes by people helped.";
// absolute links for link previews (chat apps and email show the title, the description and a picture of the landing page)
export const metadata: Metadata = {
  metadataBase: new URL("https://boandme.github.io/crosstime/"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "./", images: [{ url: "og.png", width: 1200, height: 630, alt: "The CrossTime home page" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["og.png"] },
};
export const viewport: Viewport = { themeColor: "#1d2126", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${overpass.variable} ${overpassMono.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only bg-sheet px-4 py-2 font-semibold focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50">Skip to content</a>
        <header className="border-b-4 border-mark bg-ink text-white">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight hover:underline"><Logo />CrossTime</Link>
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] font-semibold sm:gap-x-6 sm:text-base">
              {[["/check", "Check a crossing"], ["/batch", "Rank crossings"], ["/method", "Method"]].map(([h, l]) => (
                <li key={h}><Link className="inline-block py-2 underline-offset-4 hover:underline hover:decoration-mark hover:decoration-2" href={h}>{l}</Link></li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-sheet">
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-6 text-[15px] text-muted">
            <p>CrossTime is a planning aid that estimates shares from published walking-speed data. It is not a traffic engineering study or a statement of compliance with any standard.</p>
            <p>Walking speeds: Asher et al., Age and Ageing 2012. Signal timing conventions: Maryland SHA Bicycle and Pedestrian Design Guidelines, Ch. 11.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
