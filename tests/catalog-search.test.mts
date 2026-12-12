import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPartMatch, matchesCatalogQuery } from "../lib/catalog-search.ts";
import { sampleProducts } from "../lib/sample-catalog.ts";

const [kit, element] = sampleProducts;
const pump = {
  ...element,
  sku: "RA4722001001FG",
  name: "Freightliner Detroit DD15 Water Pump RA4722001001",
  description: "Manufacturer part number: RA4722001001. Confirm fitment before ordering.",
  variants: [{ ...element.variants[0], sku: "RA4722001001FG" }]
};

test("the same water pump matches case, spaces, and common dash formats", () => {
  for (const query of ["ra4722001001", "RA 472 200 10 01", "RA-472-200-10-01", "RA–472–200–10–01"]) {
    assert.ok(matchesCatalogQuery(pump, query));
    assert.deepEqual(getExactPartMatch(pump, query).partNumbers, ["RA4722001001"]);
  }
  assert.equal(getExactPartMatch(pump, "RA4722001001").rank, 2);
  assert.equal(getExactPartMatch(pump, "RA 472 200 10 01").rank, 1);
  assert.equal(matchesCatalogQuery(pump, "RA 472 200 10 02"), false);
  assert.equal(matchesCatalogQuery(pump, "RA/4722001001"), false);
  assert.equal(getExactPartMatch(pump, "RA 472 200 10 01 FG").variantId, pump.variants[0].id);
  assert.equal(getExactPartMatch(pump, "DD15").rank, 0);
  const withoutTitleNumber = { ...pump, name: "Detroit DD15 water pump" };
  assert.deepEqual(getExactPartMatch(withoutTitleNumber, "RA-472-200-10-01").partNumbers, ["RA4722001001"]);
});

test("an exact active variant exposes its recorded SKU and identifies that variant", () => {
  const [variant] = kit.variants;
  assert.deepEqual(getExactPartMatch(kit, "FK11011 A4720921705 1"), {
    rank: 1,
    partNumbers: [variant.sku],
    variantId: variant.id
  });
  const inactive = { ...kit, variants: [{ ...variant, active: false }] };
  assert.equal(matchesCatalogQuery(inactive, "FK11011 A4720921705 1"), false);
});

test("ambiguous variant matches never choose a variant for quick add", () => {
  const [variant] = kit.variants;
  const ambiguous = {
    ...kit,
    variants: [variant, { ...variant, id: "second", sku: variant.sku.replaceAll("-", "") }]
  };
  assert.equal(getExactPartMatch(ambiguous, "FK11011 A4720921705 1").variantId, undefined);
  assert.equal(getExactPartMatch(ambiguous, variant.sku).variantId, variant.id);
});

test("regular queries and empty-browse behavior remain intact", () => {
  for (const query of ["Detroit Diesel", "fuel filter insert", "service kits", "A4720921705", " "]) {
    assert.ok(matchesCatalogQuery(kit, query), query);
  }
  assert.equal(getExactPartMatch(kit, "A4720921705").rank, 2);
  assert.equal(getExactPartMatch(kit, "- -").rank, 0);
  assert.equal(matchesCatalogQuery(kit, "- -"), false);
  assert.equal(getExactPartMatch(kit, "").rank, 0);
  assert.equal(matchesCatalogQuery(kit, "Freightliner Cascadia"), false);
  assert.ok(matchesCatalogQuery({ ...kit, fitmentEnabled: true }, "Freightliner Cascadia"));
});
