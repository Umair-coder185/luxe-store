import Link from "next/link";
import Image from "next/image";
import ProductCardWishlistStar from "./ProductCardWishlistStar";

export default function ProductCard({ product, priority = false }) {
  const priceFormatter = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  });

  const isSoldOut = product.availability === "out-of-stock";

  // Use Promotion Pricing DTO if available and active
  const hasPromo = product.pricing?.hasPromotion;
  const currentPrice = hasPromo ? product.pricing.effectivePrice : product.price;
  const originalPrice = hasPromo ? product.pricing.basePrice : product.compareAtPrice;
  const hasDiscount = originalPrice && originalPrice > currentPrice;

  // Discount badge calculation
  let discountBadge = null;
  if (hasPromo) {
    if (product.pricing.promotion?.discountType === "PERCENTAGE") {
      discountBadge = `-${product.pricing.promotion.discountValue}%`;
    } else {
      discountBadge = "SALE";
    }
  } else if (hasDiscount) {
    const calcPercent = Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
    discountBadge = `-${calcPercent}%`;
  }

  return (
    <div className="group flex flex-col">
      <div className="relative aspect-[4/5] bg-[#f1f1f1] mb-3.5 overflow-hidden">
        <Link
          href={`/products/${product.slug}`}
          className="block w-full h-full relative"
        >
          {product.image?.url ? (
            <Image
              src={product.image.url}
              alt={product.name}
              fill
              priority={priority}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-xs tracking-widest uppercase text-neutral-400">
              No Image
            </div>
          )}
        </Link>

        {/* Top-right Trading In Style Star Wishlist button */}
        <ProductCardWishlistStar product={product} />

        {/* Top-left badges */}
        <div className="absolute top-3.5 left-3.5 flex flex-col items-start space-y-1 pointer-events-none">
          {isSoldOut && (
            <div className="bg-white/95 backdrop-blur-sm px-2.5 py-1 text-[10px] font-sans font-medium tracking-[0.18em] uppercase text-neutral-900 shadow-xs">
              Sold Out
            </div>
          )}
          {discountBadge && (
            <div className="bg-neutral-900 text-white px-2.5 py-0.5 text-[10px] font-sans font-medium tracking-[0.16em] uppercase">
              {discountBadge}
            </div>
          )}
          {product.isVip && (
            <div className="bg-[#8c6920] text-white px-2.5 py-0.5 text-[10px] font-sans font-medium tracking-[0.16em] uppercase">
              VIP
            </div>
          )}
        </div>
      </div>

      {/* Trading In Style Typography Hierarchy: Small Uppercase Designer -> Editorial Title -> Clean Price */}
      <div className="flex flex-col items-center text-center space-y-1 px-1">
        {product.brand && (
          <span className="text-[11px] font-sans font-medium text-neutral-500 tracking-[0.18em] uppercase">
            {product.brand.name}
          </span>
        )}
        <Link
          href={`/products/${product.slug}`}
          className="text-[14px] md:text-[15px] font-heading font-normal text-neutral-900 hover:text-[#8c6920] tracking-[0.03em] leading-snug line-clamp-1 transition-colors"
        >
          {product.name}
        </Link>
        <div className="flex items-center justify-center gap-2 pt-0.5 text-[13px] font-sans tracking-[0.05em]">
          <span className={hasDiscount ? "text-[#9e2a2b] font-medium" : "text-neutral-900 font-normal"}>
            {priceFormatter.format(currentPrice)}
          </span>
          {hasDiscount && (
            <span className="text-neutral-400 line-through text-[12px] font-light">
              {priceFormatter.format(originalPrice)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
