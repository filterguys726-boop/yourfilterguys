import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/catalog";
import { getProductSearchDetails, storefrontOrigin } from "@/lib/product-search-metadata";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicProducts = await getProducts();
  return [
    { url: storefrontOrigin },
    { url: storefrontOrigin + "/products" },
    ...publicProducts.flatMap((product) => {
      const details = getProductSearchDetails(product);
      return details ? [{ url: details.url }] : [];
    })
  ];
}
