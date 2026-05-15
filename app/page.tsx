import type { Metadata } from "next";
import HomeCalculator from "./home-calculator";
import { siteName } from "./site-config";

export const metadata: Metadata = {
  title: "MRR Calculator for Monthly Recurring Revenue Forecasts",
  description:
    "Use this MRR calculator to forecast monthly recurring revenue, estimate customer growth, and plan business costs with simple inputs.",
  keywords: [
    "mrr calculator",
    "monthly recurring revenue calculator",
    "revenue forecast tool",
    "business growth calculator",
    "customer growth planner"
  ],
  openGraph: {
    title: "MRR Calculator for Monthly Recurring Revenue Forecasts",
    description:
      "Forecast MRR, estimate customer growth, and compare goals with a simple monthly recurring revenue calculator.",
    type: "website"
  },
  twitter: {
    card: "summary",
    title: "MRR Calculator for Monthly Recurring Revenue Forecasts",
    description:
      "Forecast MRR, estimate customer growth, and compare goals with a simple monthly recurring revenue calculator."
  }
};

export default function Page() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: siteName,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "An MRR calculator for forecasting monthly recurring revenue, customer growth, and business costs."
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeCalculator />
    </>
  );
}
