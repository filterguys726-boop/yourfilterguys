import type { CatalogProduct } from "./types";

type SearchableProduct = Pick<
  CatalogProduct,
  "sku" | "name" | "brand" | "shortDescription" | "category" | "fitmentEnabled" | "fitment" | "variants"
>;

const literal = (value: string) => value.trim().toLowerCase();
const compactPartNumber = (value: string) => literal(value).replace(/[\s\p{Pd}−]+/gu, "");

function exactRank(candidate: string, query: string, compactQuery: string) {
  if (!compactQuery) return 0;
  if (literal(candidate) === query) return 2;
  return compactPartNumber(candidate) === compactQuery ? 1 : 0;
}

export function getExactPartMatch(product: SearchableProduct, input: string) {
  const query = literal(input);
  const compactQuery = compactPartNumber(input);
  const productRank = exactRank(product.sku, query, compactQuery);
  const candidates = product.variants.filter((variant) => variant.active).map((variant) => ({
    variant,
    rank: exactRank(variant.sku, query, compactQuery)
  }));
  const variantRank = candidates.reduce((best, candidate) => Math.max(best, candidate.rank), 0);
  const rank = Math.max(productRank, variantRank);
  const matches = variantRank
    ? candidates.filter((candidate) => candidate.rank === variantRank).map(({ variant }) => variant)
    : [];
  const partNumbers = [...new Set([
    ...(productRank === rank && rank > 0 ? [product.sku] : []),
    ...matches.map((variant) => variant.sku)
  ])];

  return {
    rank,
    partNumbers,
    variantId: matches.length === 1 ? matches[0].id : undefined
  };
}

export function matchesCatalogQuery(product: SearchableProduct, input: string) {
  const query = literal(input);
  if (!query || getExactPartMatch(product, input).rank > 0) return true;

  return [
    product.name,
    product.brand,
    product.sku,
    product.shortDescription,
    product.category.name,
    ...(product.fitmentEnabled ? product.fitment : []).map(
      (fitment) => `${fitment.year} ${fitment.make} ${fitment.model} ${fitment.engine}`
    )
  ].join(" ").toLowerCase().includes(query);
}
