import type { Metadata, Viewport } from "next";
import { Caprasimo, Hanken_Grotesk } from "next/font/google";
import { HireLink } from "@/components/HireLink";
import { site } from "@/data/site";
import { PreviewFor } from "@/components/PreviewFor";
import "./globals.css";

const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });
const caprasimo = Caprasimo({ subsets: ["latin"], weight: "400", variable: "--font-caprasimo", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { title: site.title, description: site.description, type: "website", locale: "en_IN" },
};
export const viewport: Viewport = { themeColor: "#3a1e14", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${hanken.variable} ${caprasimo.variable} antialiased`}>
      <body className="font-sans">
        <a href="#prices" className="btn btn-butter sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10">
          {site.skipLink}
        </a>
        <PreviewFor copy={site.preview} />
        {children}
        <footer className="border-t border-cocoa-line">
          <p className="mx-auto max-w-5xl px-4 py-6 sm:px-8">
            {site.footer.text} <HireLink />
          </p>
        </footer>
      </body>
    </html>
  );
}
