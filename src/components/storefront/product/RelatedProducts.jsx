import { getRelatedProducts } from "@/lib/queries/storefront/products";
import ProductGrid from "@/components/storefront/catalog/ProductGrid";

export default async function RelatedProducts({ productId, categorySlug }) {
  const products = await getRelatedProducts({ currentProductId: productId, categorySlug });

  if (!products || products.length === 0) return null;

  return (
    <div className="mt-20 pt-14 border-t border-neutral-200">
      <div className="text-center mb-10 space-y-1.5">
        <p className="text-[11px] font-sans font-medium tracking-[0.24em] uppercase text-neutral-500">
          Curated Recommendations
        </p>
        <h2 className="text-xl md:text-2xl font-heading font-normal tracking-[0.16em] uppercase text-neutral-900">
          You May Also Like
        </h2>
      </div>
      <ProductGrid products={products} />
    </div>
  );
}
