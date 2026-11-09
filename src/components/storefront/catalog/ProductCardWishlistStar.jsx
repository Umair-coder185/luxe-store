"use client";

import { useIsMounted } from "@/hooks/useIsMounted";
import useWishlistStore, {
  selectIsWishlisted,
} from "@/stores/storefront/wishlistStore";

export default function ProductCardWishlistStar({ product }) {
  const isMounted = useIsMounted();
  const isWishlisted = useWishlistStore(selectIsWishlisted(product.id));
  const toggleItem = useWishlistStore((state) => state.toggleItem);

  const handleToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const currentPrice = product.pricing?.hasPromotion
      ? product.pricing.effectivePrice
      : product.price;

    toggleItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: currentPrice,
      image: product.image?.url ? { url: product.image.url } : null,
    });
  };

  const active = isMounted && isWishlisted;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={active}
      suppressHydrationWarning
      className="absolute top-3.5 right-3.5 z-10 p-1.5 text-neutral-900 hover:scale-110 transition-transform focus:outline-none"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        suppressHydrationWarning
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
      </svg>
    </button>
  );
}
