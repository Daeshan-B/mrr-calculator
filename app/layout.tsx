import type { Metadata } from "next";
import Link from "next/link";
import { siteName, siteUrl } from "./site-config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`
  },
  description:
    "A simple MRR calculator for planning recurring revenue, monthly costs, and customer growth.",
  applicationName: siteName,
  category: "business",
  robots: {
    index: true,
    follow: true
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="site-header-inner">
            <Link className="site-brand" href="/">
              {siteName}
            </Link>
            <nav className="site-nav" aria-label="Primary">
              <Link href="/">Home</Link>
              <Link href="/about">About</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <p>{siteName} for MRR forecasts, customer growth, and cost planning.</p>
        </footer>
      </body>
    </html>
  );
}
