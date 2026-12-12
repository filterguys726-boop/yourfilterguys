import type { CatalogProduct } from "./types";

type SearchableProduct = Pick<
  CatalogProduct,
  "sku" | "name" | "brand" | "shortDescription" | "description" | "category" | "fitmentEnabled" | "fitment" | "variants"
>;

const literal = (value: string) => value.trim().toLowerCase();
const compactPartNumber = (value: string) => literal(value).replace(/[\s\p{Pd}−]+/gu, "");

function exactRank(candidate: string, query: string, compactQuery: string) {
  if (!compactQuery) return 0;
  if (literal(candidate) === query) return 2;
  return compactPartNumber(candidate) === compactQuery ? 1 : 0;
}

function getProductPartNumbers(product: SearchableProduct) {
  const labeledNumbers = [
    ...`${product.shortDescription}\n${product.description}`.matchAll(
      /(?:^|[^a-z0-9])(?:(?:manufacturer|oem|oe)\s+)?part\s+number\s*:\s*([a-z0-9]+(?:[\p{Pd}−][a-z0-9]+)*)/giu
    )
  ].map((m) => m[1]);
  const titleNumbers = (product.name.match(/[a-z0-9]+(?:[\p{Pd}−][a-z0-9]+)*/giu) ?? [])
    .filter((token) => /[a-z]/i.test(token) && (token.match(/\d/g)?.length ?? 0) >= 3);

  return [...new Set([...labeledNumbers, ...titleNumbers, product.sku])];
}

export function getExactPartMatch(product: SearchableProduct, input: string) {
  const query = literal(input);
  const compactQuery = compactPartNumber(input);
  const productCandidates = getProductPartNumbers(product).map((partNumber) => ({
    partNumber,
    rank: exactRank(partNumber, query, compactQuery)
  }));
  const productRank = productCandidates.reduce((best, candidate) => Math.max(best, candidate.rank), 0);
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
    ...(rank > 0
      ? productCandidates.filter((candidate) => candidate.rank === rank).map(({ partNumber }) => partNumber)
      : []),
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
