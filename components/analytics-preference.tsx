"use client";

import { useEffect, useState } from "react";
import { analyticsPreferenceKey } from "@/lib/storefront-analytics";

export function AnalyticsPreference() {
  const [excluded, setExcluded] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      setExcluded(window.localStorage.getItem(analyticsPreferenceKey) === "1");
    } catch {
      setError(true);
    }
  }, []);

  function update(exclude: boolean) {
    try {
      if (exclude) window.localStorage.setItem(analyticsPreferenceKey, "1");
      else window.localStorage.removeItem(analyticsPreferenceKey);
      window.location.reload();
    } catch {
      setError(true);
    }
  }

  return (
    <div className="space-y-4">
      <p aria-live="polite">
        {error
          ? "This browser could not save or read your preference."
          : excluded === null
            ? "Checking this browser’s preference…"
            : excluded
              ? "Visits from this browser are excluded."
              : "Visits from this browser are not excluded."}
      </p>
      <button
        type="button"
        className="button-primary"
        disabled={excluded === null || error}
        onClick={() => update(!excluded)}
      >
        {excluded ? "Include visits from this browser" : "Exclude visits from this browser"}
      </button>
    </div>
  );
}
