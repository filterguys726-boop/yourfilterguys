import type { Metadata } from "next";
import { AnalyticsPreference } from "@/components/analytics-preference";

export const metadata: Metadata = {
  title: "Analytics Preferences",
  robots: { index: false, follow: false }
};

export default function AnalyticsPreferencesPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-5 px-5 py-12">
      <h1 className="text-3xl font-bold">Analytics preferences</h1>
      <p>Choose whether this browser is included in storefront visitor counts. This doesn’t affect your cart or checkout.</p>
      <p>Set this on each browser and device you use. If you clear site data, set it again.</p>
      <AnalyticsPreference />
    </section>
  );
}
