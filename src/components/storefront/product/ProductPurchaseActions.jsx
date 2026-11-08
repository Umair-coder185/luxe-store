"use client";

import { useState } from "react";
import ProductVariants from "./ProductVariants";
import AddToCartButton from "./AddToCartButton";
import WishlistButton from "./WishlistButton";

export default function ProductPurchaseActions({ product }) {
  const hasVariants = product.variants && product.variants.length > 0;
  const [quantity, setQuantity] = useState(1);

  const [selectedVariantId, setSelectedVariantId] = useState(() => {
    if (!hasVariants) return null;
    const firstAvailable = product.variants.find((v) => v.stock > 0);
    return firstAvailable ? firstAvailable.id : null;
  });

  let isPurchasable = false;
  let disabledReason = "Sold Out";

  if (hasVariants) {
    if (selectedVariantId) {
      const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);
      if (selectedVariant && selectedVariant.stock > 0) {
        isPurchasable = true;
      }
    } else {
      disabledReason = "Select an option";
      const anyInStock = product.variants.some((v) => v.stock > 0);
      if (!anyInStock) disabledReason = "Sold Out";
    }
  } else {
    if (product.availability !== "out-of-stock") {
      isPurchasable = true;
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-5 pt-4">
      {/* Variants (Sizes / Colors) */}
      {hasVariants && (
        <ProductVariants
          variants={product.variants}
          selectedVariantId={selectedVariantId}
          onSelectVariant={setSelectedVariantId}
        />
      )}

      {/* Quantity & Add to Cart */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch gap-3">
          {/* Quantity Selector */}
          <div className="flex items-center justify-between border border-neutral-300 w-full sm:w-36 h-12 px-3 bg-white shrink-0">
            <span className="text-xs text-neutral-400 uppercase tracking-wider font-medium sm:hidden">
              Quantity
            </span>
            <div className="flex items-center justify-between w-full sm:w-full">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || !isPurchasable}
                className="w-8 h-8 flex items-center justify-center text-neutral-600 hover:text-neutral-900 disabled:opacity-30 disabled:cursor-not-allowed text-lg font-light transition-colors"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="text-sm font-medium text-neutral-900 w-8 text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                disabled={!isPurchasable}
                className="w-8 h-8 flex items-center justify-center text-neutral-600 hover:text-neutral-900 disabled:opacity-30 disabled:cursor-not-allowed text-lg font-light transition-colors"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          {/* Add to Cart Button */}
          <div className="grow">
            <AddToCartButton
              product={product}
              selectedVariantId={selectedVariantId}
              isPurchasable={isPurchasable}
              disabledReason={disabledReason}
              quantity={quantity}
            />
          </div>
        </div>

        {/* Wishlist Button */}
        <WishlistButton product={product} />
      </div>
    </div>
  );
}
