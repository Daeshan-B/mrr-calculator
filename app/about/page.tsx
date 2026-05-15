import type { Metadata } from "next";
import Link from "next/link";
import { siteName } from "../site-config";

export const metadata: Metadata = {
  title: "About the MRR Calculator",
  description:
    "Learn how the MRR Calculator helps businesses forecast monthly recurring revenue, estimate customer growth, and plan costs.",
  keywords: [
    "about mrr calculator",
    "monthly recurring revenue forecasting tool",
    "small business revenue planning",
    "customer growth calculator"
  ],
  openGraph: {
    title: "About the MRR Calculator",
    description:
      "Learn how this monthly recurring revenue forecasting tool helps with planning revenue, costs, and customer growth.",
    type: "article"
  },
  twitter: {
    card: "summary",
    title: "About the MRR Calculator",
    description:
      "Learn how this monthly recurring revenue forecasting tool helps with planning revenue, costs, and customer growth."
  }
};

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `About the ${siteName}`,
    description:
      "Information about a tool for monthly recurring revenue forecasting, cost planning, and customer growth estimates."
  };

  return (
    <main className="page-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="about-card">
        <div className="hero-actions">
          <p className="eyebrow">About</p>
          <Link className="text-link" href="/">
            Back to calculator
          </Link>
        </div>

        <div className="about-content">
          <h1>About the MRR Calculator</h1>
          <p className="lede">
            The {siteName} is a simple tool for estimating monthly recurring
            revenue, customer growth, and business costs. It is built for founders,
            small business owners, consultants, and teams that want a quick way to
            test different growth scenarios.
          </p>

          <div className="about-grid">
            <article className="formula-block">
              <h2>What this calculator does</h2>
              <p>
                This MRR calculator helps you forecast recurring revenue over time,
                compare current performance to future goals, and understand how pricing,
                retention, and new customers affect your business.
              </p>
            </article>

            <article className="formula-block">
              <h2>Who it is for</h2>
              <p>
                It is useful for businesses with recurring customer revenue, including
                membership programs, subscriptions, service retainers, and other
                predictable monthly billing models.
              </p>
            </article>

            <article className="formula-block formula-block-wide">
              <h2>How the revenue forecast works</h2>
              <p>
                The calculator combines your monthly price, current customer count,
                estimated customer loss, new customer growth, and business costs to
                create a simple revenue forecast. You can use the forecast view to see
                how revenue may change over time or switch to the goal view to estimate
                the customer growth needed for a target monthly revenue number.
              </p>
            </article>

            <article className="formula-block formula-block-wide">
              <h2>Why we made it simple</h2>
              <p>
                Many revenue planning tools are full of financial jargon. This tool is
                designed to stay clear and practical, so you can make decisions faster
                without needing a finance background.
              </p>
            </article>
          </div>
        </div>
      </section>
    </main>
  );
}
