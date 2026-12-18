import assert from "node:assert/strict";
import test from "node:test";
import { getProductSearchDetails, serializeProductSchema } from "../lib/product-search-metadata.ts";
import type { CatalogProduct, ProductVariant } from "../lib/types.ts";

const variant: ProductVariant = {
  id: "variant", productId: "product", name: "NOx Sensor", sku: "Nox Sensor",
  priceCents: 43000, costCents: 10000, stockQuantity: 3, backorderAllowed: false,
  weightOz: null, dimensionsIn: null, active: true
};
const product: CatalogProduct = {
  id: "product", slug: "nox-sensor", sku: "4326874RX", name: "Genuine Cummins NOx Sensor 4326874RX",
  brand: "Cummins", shortDescription: "Cummins NOx sensor.", description: "Cummins NOx sensor.",
  category: { id: "sensors", slug: "sensors", name: "Sensors", description: null },
  imageUrl: "https://example.com/nox.jpg", imageAlt: "NOx sensor", active: true,
  fitmentEnabled: false, inventoryBehavior: "in_stock", shippingNotes: null,
  variants: [variant], fitment: []
};

test("puts the exact part number first and uses the live offer values", () => {
  const details = getProductSearchDetails(product)!;
  assert.equal(details.title, "4326874RX Cummins NOx Sensor");
  assert.equal(details.url, "https://yourfilterguys.com/products/nox-sensor");
  assert.equal(details.schema?.mpn, "4326874RX");
  assert.equal(details.schema?.offers.price, "430.00");
  assert.equal(details.schema?.offers.availability, "https://schema.org/InStock");
  assert.ok(!JSON.stringify(details.schema).includes("costCents"));
});

test("restock, sold-out, and backorder offers reflect the variant", () => {
  const details = (change: Partial<ProductVariant>) => getProductSearchDetails({
    ...product, variants: [{ ...variant, ...change }]
  })!.schema!.offers;
  assert.equal(details({ stockQuantity: 0 }).availability, "https://schema.org/OutOfStock");
  assert.equal(details({ stockQuantity: 0, backorderAllowed: true }).availability, "https://schema.org/BackOrder");
  assert.equal(details({ stockQuantity: 1, priceCents: 29999 }).price, "299.99");
});

test("omits misleading offers and skips products outside the pilot", () => {
  assert.equal(getProductSearchDetails({ ...product, slug: "not-a-pilot-product" }), null);
  assert.equal(getProductSearchDetails({ ...product, active: false }), null);
  assert.equal(getProductSearchDetails({ ...product, name: "Different product", sku: "999" }), null);
  assert.equal(getProductSearchDetails({ ...product, variants: [variant, { ...variant, id: "second" }] })?.schema, null);
  assert.equal(getProductSearchDetails({ ...product, imageUrl: "/product-oil-filter.svg" })?.schema, null);
  assert.equal(getProductSearchDetails({ ...product, variants: [{ ...variant, priceCents: 0 }] })?.schema, null);
});

test("JSON-LD is safe to embed in HTML", () => {
  const unsafe = "</script><script>invalid</script>";
  const schema = getProductSearchDetails({ ...product, name: product.name + " " + unsafe })!.schema!;
  const serialized = serializeProductSchema(schema);
  assert.ok(!serialized.includes("<"));
  assert.equal(JSON.parse(serialized).name, schema.name);
});
