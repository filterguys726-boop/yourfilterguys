export const analyticsPreferenceKey = "tfg-analytics-opt-out";
const websiteHosts = new Set(["yourfilterguys.com", "www.yourfilterguys.com"]);
const publicPaths = new Set(["/", "/products", "/about", "/contact", "/shipping", "/returns", "/privacy"]);

export function analyticsUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !websiteHosts.has(url.hostname)) return null;
  if (!publicPaths.has(url.pathname) && !/^\/(products|category|browse)\/[^/]+\/?$/.test(url.pathname)) {
    return null;
  }
  return url.origin + url.pathname;
}
