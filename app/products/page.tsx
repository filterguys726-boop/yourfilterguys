import Link from "next/link";
import { Search } from "lucide-react";
import { brand } from "@/lib/brand";
import { ProductCard } from "@/components/product-card";
import { getExactPartMatch } from "@/lib/catalog-search";
import { getCategories, getProducts } from "@/lib/catalog";
import { getStorefrontGroup, storefrontGroups } from "@/lib/storefront-groups";

type ProductsPageProps = {
  searchParams?: Promise<{
    q?: string | string[];
    group?: string;
  }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const rawQuery = params?.q;
  const query = (Array.isArray(rawQuery) ? rawQuery[0] : rawQuery) ?? "";
  const group = storefrontGroups.find((item) => item.slug === params?.group);
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ query })
  ]);
  const matchingProducts = group
    ? products.filter((product) => getStorefrontGroup(product) === group.slug)
    : products;
  const results = matchingProducts.map((product) => ({
    product,
    match: getExactPartMatch(product, query)
  }));
  const sortedProducts = results.toSorted((a, b) => {
    if (a.match.rank !== b.match.rank) return b.match.rank - a.match.rank;
    const isSoldOut = (product: (typeof products)[number]) => {
      const activeVariants = product.variants.filter((variant) => variant.active);
      return (
        activeVariants.length === 0 ||
        !activeVariants.some(
          (variant) => variant.stockQuantity > 0 || variant.backorderAllowed
        )
      );
    };

    return Number(isSoldOut(a.product)) - Number(isSoldOut(b.product));
  });

  return (
    <div className="bg-paper">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-sm font-black uppercase text-shopred">Catalog</p>
          <h1 className="mt-2 text-4xl font-black text-ink">{group?.name ?? "Products"}</h1>
          <form className="mt-6 flex max-w-2xl flex-col gap-3 sm:flex-row">
            {group && <input type="hidden" name="group" value={group.slug} />}
            <label className="relative flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <span className="sr-only">Search products</span>
              <input
                name="q"
                defaultValue={query}
                className="field h-11 pl-10"
                placeholder="Part number, brand, vehicle, or category"
              />
            </label>
            <button type="submit" className="button-primary h-11">
              <Search aria-hidden className="h-4 w-4" />
              Search
            </button>
          </form>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/products" className="button-secondary px-3 py-1.5">
              All
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="button-secondary px-3 py-1.5"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {sortedProducts.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {sortedProducts.map(({ product, match }) => (
              <ProductCard
                key={product.id}
                product={product}
                quickAdd={
                  !match.rank || Boolean(match.variantId) ||
                  product.variants.filter((variant) => variant.active).length === 1
                }
                matchedPartNumbers={match.partNumbers}
                matchedVariantId={match.variantId}
              />
            ))}
          </div>
        ) : (
          <div className="surface p-8 text-center">
            <h2 className="text-2xl font-black text-ink">No products found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try a different part number, vehicle, or category.
            </p>
            {query.trim() && (
              <div className="mt-5">
                <p className="mb-3 text-sm font-bold text-ink">
                  Can’t find your part? We can help.
                </p>
                <a
                  className="button-primary"
                  href={`mailto:${brand.supportEmail}?subject=${encodeURIComponent("Help finding a part")}&body=${encodeURIComponent(`Hi The Filter Guys, I’m looking for this part:\r\n\r\n${query}`)}`}
                >
                  Email us about this part
                </a>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
