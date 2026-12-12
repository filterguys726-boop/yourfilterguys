"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Gauge,
  PackageCheck,
  ShoppingCart
} from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/cart-provider";
import { ProductCardGallery } from "@/components/product-card-gallery";
import { formatMoney } from "@/lib/format";
import type { CatalogProduct } from "@/lib/types";

function getLowestPrice(product: CatalogProduct) {
  const prices = product.variants
    .filter((variant) => variant.active)
    .map((variant) => variant.priceCents);

  return prices.length ? Math.min(...prices) : null;
}

function getInventoryLabel(product: CatalogProduct, matchedVariantId?: string) {
  const activeVariants = product.variants.filter((variant) =>
    variant.active && (!matchedVariantId || variant.id === matchedVariantId)
  );

  if (!activeVariants.length) {
    return "Setup needed";
  }

  const hasStock = activeVariants.some((variant) => variant.stockQuantity > 0);
  const hasBackorder = activeVariants.some((variant) => variant.backorderAllowed);

  if (hasStock) {
    return "In stock";
  }

  if (hasBackorder) {
    return "Ships when restocked";
  }

  return "Sold out";
}

export function ProductCard({
  product,
  className = "",
  quickAdd = false,
  revealOnScroll = true,
  inStockOnly = false,
  partNumber,
  matchedPartNumbers = [],
  matchedVariantId
}: {
  product: CatalogProduct;
  className?: string;
  quickAdd?: boolean;
  revealOnScroll?: boolean;
  inStockOnly?: boolean;
  partNumber?: string;
  matchedPartNumbers?: string[];
  matchedVariantId?: string;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const matchedVariant = product.variants.find(
    (variant) => variant.active && variant.id === matchedVariantId
  );
  const quickAddVariant = product.variants
    .filter(
      (variant) =>
        variant.active &&
        (!matchedVariantId || variant.id === matchedVariantId) &&
        (inStockOnly
          ? variant.stockQuantity > 0 && variant.priceCents > 0
          : variant.stockQuantity > 0 || variant.backorderAllowed)
    )
    .sort((variantA, variantB) => variantA.priceCents - variantB.priceCents)[0];
  const featuredVariant = inStockOnly ? quickAddVariant : undefined;
  const lowestPrice =
    matchedVariant?.priceCents ?? featuredVariant?.priceCents ?? getLowestPrice(product);
  const featuredPartNumber =
    partNumber && product.variants.filter((variant) => variant.active).length === 1
      ? partNumber
      : undefined;
  const gallery =
    product.imageGallery?.length
      ? product.imageGallery
      : [{ url: product.imageUrl, alt: product.imageAlt }];

  return (
    <article
      className={`product-card-interactive surface flex h-full flex-col overflow-hidden ${className}`}
      data-reveal={revealOnScroll ? "fade-up" : undefined}
    >
      <ProductCardGallery
        href={`/products/${product.slug}`}
        images={gallery}
      />
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
            <span>{product.brand}</span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <span>{product.category.name}</span>
          </div>
          <Link href={`/products/${product.slug}`}>
            <h2 className="text-lg font-bold leading-snug text-ink">
              {product.name}
            </h2>
          </Link>
          <p className="line-clamp-2 text-sm leading-6 text-slate-600">
            {product.shortDescription}
          </p>
          {matchedPartNumbers.length ? (
            <p className="break-words text-sm font-semibold text-ink">
              {matchedPartNumbers.length === 1 ? "Part number" : "Part numbers"}: {matchedPartNumbers.join(" / ")}
            </p>
          ) : featuredVariant ? (
            <p className="break-words text-sm font-semibold text-ink">
              {featuredPartNumber ? "Part number" : "SKU"}: {featuredPartNumber ?? featuredVariant.sku}
            </p>
          ) : null}
        </div>

        <div className="mt-auto grid gap-3">
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-1 text-bay">
              <PackageCheck aria-hidden className="h-3.5 w-3.5" />
              {featuredVariant ? `${featuredVariant.stockQuantity} in stock` : getInventoryLabel(product, matchedVariantId)}
            </span>
            {product.fitmentEnabled && product.fitment.length > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-electric">
                <Gauge aria-hidden className="h-3.5 w-3.5" />
                Vehicle applications available
              </span>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              {featuredVariant || matchedVariant ? "" : lowestPrice === null ? "Price " : "From "}
              <span className="text-lg font-black text-ink">
                {lowestPrice === null ? "pending" : formatMoney(lowestPrice)}
              </span>
            </p>
            <Link href={`/products/${product.slug}`} className="button-secondary px-3">
              <span>View</span>
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
          {quickAdd ? (
            <button
              type="button"
              className="button-primary w-full"
              disabled={!quickAddVariant}
              onClick={() => {
                if (!quickAddVariant) {
                  return;
                }

                addItem({
                  productId: product.id,
                  variantId: quickAddVariant.id,
                  productName: product.name,
                  variantName: quickAddVariant.name,
                  sku: quickAddVariant.sku,
                  priceCents: quickAddVariant.priceCents,
                  imageUrl: product.imageUrl,
                  quantity: 1,
                  stockQuantity: quickAddVariant.stockQuantity,
                  backorderAllowed: quickAddVariant.backorderAllowed
                });
                setAdded(true);
                window.setTimeout(() => setAdded(false), 1800);
              }}
            >
              {added ? (
                <>
                  <CheckCircle2 aria-hidden className="h-4 w-4" />
                  Added to cart
                </>
              ) : quickAddVariant ? (
                <>
                  <ShoppingCart aria-hidden className="h-4 w-4" />
                  Add to cart
                </>
              ) : (
                "Sold out"
              )}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
