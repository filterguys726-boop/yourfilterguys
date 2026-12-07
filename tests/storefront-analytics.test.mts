import assert from "node:assert/strict";
import test from "node:test";
import { analyticsUrl } from "../lib/storefront-analytics.ts";

test("keeps public storefront paths and drops query strings and fragments", () => {
  assert.equal(analyticsUrl("https://yourfilterguys.com/products?q=test#search"), "https://yourfilterguys.com/products");
  assert.equal(analyticsUrl("https://www.yourfilterguys.com/products/test"), "https://www.yourfilterguys.com/products/test");
  assert.equal(analyticsUrl("https://yourfilterguys.com/category/service-kits"), "https://yourfilterguys.com/category/service-kits");
});

test("does not track private pages, development, or preview deployments", () => {
  for (const value of [
    "https://yourfilterguys.com/admin/products",
    "https://yourfilterguys.com/account/orders",
    "https://yourfilterguys.com/checkout/success",
    "https://yourfilterguys.com/analytics-preferences",
    "https://yourfilterguys.com/login",
    "https://yourfilterguys-git-preview.vercel.app/",
    "http://localhost:3000/",
    "not a URL"
  ]) assert.equal(analyticsUrl(value), null, value);
});
