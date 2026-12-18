import type { CatalogProduct } from "./types";

export const storefrontOrigin = "https://yourfilterguys.com";

// Reviewed pilot: one purchasable SKU per page, not a list of kit components.
const pilotProducts = new Map([
  ["nox-sensor", ["4326874RX", "Cummins NOx Sensor"]],
  ["cummins-nox-sensor", ["3687930RX", "Cummins NOx Sensor"]],
  ["inlet", ["EA0101531928", "Detroit Inlet NOx Sensor"]],
  ["outlet-sensor", ["EA0101532328", "Detroit Outlet NOx Sensor"]],
  ["detroit-def", ["EA0001407439", "Detroit DEF Metering Unit"]],
  ["detroitfuelpro485", ["DDEA0001485007", "Detroit Fuel Pro 485 Element Kit"]],
  ["fuel-water-sept", ["A0000903651", "Detroit Fuel Water Separator"]],
  ["freightlinerthreefuelfilterkita0000905151", ["A0000905151", "Freightliner 3-Piece Fuel Filter Kit"]],
  ["oil-filter", ["A4731800909", "Detroit Diesel Oil Filter Kit"]],
  ["oil-filter-209", ["A4711800209", "Detroit Diesel Oil Filter Kit"]]
]);

export function getProductSearchDetails(product: CatalogProduct) {
  const match = pilotProducts.get(product.slug);
  if (!match || !product.active) return null;
  const [mpn, label] = match;
  const visiblePartNumbers = (product.name + " " + product.sku).toUpperCase().split(/[^A-Z0-9]+/);
  if (!visiblePartNumbers.includes(mpn)) return null;

  const title = mpn + " " + label;
  const url = storefrontOrigin + "/products/" + encodeURIComponent(product.slug);
  const description = (product.shortDescription.trim() || product.description.trim() || title)
    .replace(/\s+/g, " ");
  const variants = product.variants.filter((variant) => variant.active);
  const variant = variants.length === 1 ? variants[0] : undefined;
  const image = (product.imageGallery ?? []).map((item) => item.url).concat(product.imageUrl)
    .find((value) => /^https:\/\/[^\s]+$/i.test(value));
  // Never publish an ambiguous price/availability or a generic placeholder photo.
  const schema = variant && image && Number.isSafeInteger(variant.priceCents) && variant.priceCents > 0
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description,
        image: [image],
        ...(product.brand.trim() ? { brand: { "@type": "Brand", name: product.brand.trim() } } : {}),
        mpn,
        ...(product.sku === mpn ? { sku: product.sku } : {}),
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "USD",
          price: (variant.priceCents / 100).toFixed(2),
          availability: "https://schema.org/" + (variant.stockQuantity > 0
            ? "InStock"
            : variant.backorderAllowed ? "BackOrder" : "OutOfStock")
        }
      }
    : null;
  return { title, description, url, schema };
}

export function serializeProductSchema(schema: NonNullable<NonNullable<ReturnType<typeof getProductSearchDetails>>["schema"]>) {
  // Product descriptions are catalog data; do not allow them to close the script element.
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}
