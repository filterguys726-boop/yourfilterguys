"use client";

import { Analytics } from "@vercel/analytics/next";
import { useEffect, useState } from "react";
import { analyticsPreferenceKey, analyticsUrl } from "@/lib/storefront-analytics";

function permitsTracking() {
  try {
    return window.localStorage.getItem(analyticsPreferenceKey) !== "1";
  } catch {
    return false;
  }
}

export function StorefrontAnalytics() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(Boolean(analyticsUrl(window.location.origin + "/")) && permitsTracking());
  }, []);
  if (!enabled) return null;
  return (
    <Analytics
      mode="production"
      beforeSend={(event) => {
        if (event.type !== "pageview" || !permitsTracking()) return null;
        const url = analyticsUrl(event.url);
        return url ? { ...event, url } : null;
      }}
    />
  );
}
