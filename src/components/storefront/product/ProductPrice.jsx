export default function ProductPrice({ price, compareAtPrice, pricing }) {
  const priceFormatter = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  });

  const hasPromo = pricing?.hasPromotion;
  const currentPrice = hasPromo ? pricing.effectivePrice : price;
  const originalPrice = hasPromo ? pricing.basePrice : compareAtPrice;
  const hasDiscount = originalPrice && originalPrice > currentPrice;

  return (
    <div className="flex flex-col space-y-1.5 mt-3">
      <div className="flex items-baseline space-x-3 font-sans tracking-[0.06em]">
        <span
          className={`text-base md:text-[18px] ${
            hasDiscount ? "text-[#9e2a2b] font-medium" : "text-neutral-900 font-normal"
          }`}
        >
          {priceFormatter.format(currentPrice)}
        </span>
        {hasDiscount && (
          <span className="text-neutral-400 line-through text-[13px] font-light">
            {priceFormatter.format(originalPrice)}
          </span>
        )}
      </div>
      {hasPromo && pricing.promotion?.name && (
        <div className="text-[11px] font-sans tracking-[0.16em] uppercase text-[#8c6920] font-medium">
          {pricing.promotion.discountType === "PERCENTAGE"
            ? `${pricing.promotion.discountValue}% OFF — `
            : "SALE — "}
          {pricing.promotion.name}
        </div>
      )}
    </div>
  );
}
