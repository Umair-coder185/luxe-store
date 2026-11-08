import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductBySlug } from "@/lib/queries/storefront/products";

import ProductGallery from "@/components/storefront/product/ProductGallery";
import ProductPrice from "@/components/storefront/product/ProductPrice";
import ProductPurchaseActions from "@/components/storefront/product/ProductPurchaseActions";
import ProductTabs from "@/components/storefront/product/ProductTabs";
import RelatedProducts from "@/components/storefront/product/RelatedProducts";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Product Not Found | LUXE" };
  }

  return {
    title: `${product.name} | LUXE`,
    description: product.description ? product.description.slice(0, 160) : `Buy ${product.name} at LUXE.`,
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const isSoldOut = product.availability === "out-of-stock";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-12">
      {/* Breadcrumbs Navigation (Trading In Style uppercase minimal breadcrumbs) */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 md:mb-10 text-[11px] font-sans tracking-[0.14em] uppercase text-neutral-500"
      >
        <ol className="flex items-center flex-wrap gap-2">
          <li>
            <Link href="/" className="hover:text-neutral-900 transition-colors">
              Home
            </Link>
          </li>
          <li className="text-neutral-300">/</li>
          {product.brand && (
            <>
              <li>
                <Link
                  href={`/brands/${product.brand.slug || ""}`}
                  className="hover:text-neutral-900 transition-colors"
                >
                  {product.brand.name}
                </Link>
              </li>
              <li className="text-neutral-300">/</li>
            </>
          )}
          {product.category && (
            <>
              <li>
                <Link
                  href={`/categories/${product.category.slug || ""}`}
                  className="hover:text-neutral-900 transition-colors"
                >
                  {product.category.name}
                </Link>
              </li>
              <li className="text-neutral-300">/</li>
            </>
          )}
          <li
            className="text-neutral-900 font-medium truncate max-w-xs md:max-w-md"
            aria-current="page"
          >
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Main Two-Column Product Presentation */}
      <div className="flex flex-col lg:flex-row gap-10 lg:gap-16 items-start">
        {/* Left Column: Image Gallery */}
        <div className="w-full lg:w-7/12 shrink-0">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        {/* Right Column: Product Purchasing & Trading In Style Accordion */}
        <div className="w-full lg:w-5/12 flex flex-col">
          {/* Brand & Stock Status Badge */}
          <div className="flex items-center justify-between mb-2">
            {product.brand ? (
              <span className="text-[11px] font-sans font-medium tracking-[0.22em] uppercase text-neutral-500">
                {product.brand.name}
              </span>
            ) : (
              <span />
            )}

            <div>
              {isSoldOut ? (
                <span className="inline-flex items-center px-2.5 py-0.5 text-[10px] font-sans font-medium tracking-[0.16em] uppercase bg-neutral-100 text-neutral-700">
                  Sold Out
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-sans font-medium tracking-[0.14em] uppercase bg-emerald-50 text-emerald-800 border border-emerald-200/50">
                  ● In Stock
                </span>
              )}
            </div>
          </div>

          {/* Product Title */}
          <h1 className="text-2xl md:text-[28px] font-heading font-normal tracking-[0.03em] text-neutral-900 leading-snug">
            {product.name}
          </h1>

          {/* Price Component */}
          <div className="my-1.5">
            <ProductPrice
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              pricing={product.pricing}
            />
          </div>

          {/* Purchase Actions (Variants, Quantity Stepper, Add to Cart, Wishlist) */}
          <ProductPurchaseActions
            product={{
              id: String(product.id),
              slug: product.slug,
              name: product.name,
              price: product.price,
              pricing: product.pricing,
              availability: product.availability,
              images: product.images?.length > 0 ? [{ url: product.images[0].url }] : [],
              variants: (product.variants || []).map((v) => ({
                id: String(v.id),
                sku: v.sku || null,
                size: v.size || null,
                color: v.color || null,
                stock: v.stock || 0,
              })),
            }}
          />

          {/* Trading In Style 4-Row Collapsible Accordion (DESCRIPTION, CONDITION, AUTHENTICITY, SHIPPING & RETURNS) */}
          <ProductTabs
            productName={product.name}
            description={product.description}
            attributes={product.attributes}
            variants={product.variants}
          />
        </div>
      </div>

      {/* Related Products Carousel / Grid */}
      <RelatedProducts productId={product.id} categorySlug={product.category?.slug} />
    </div>
  );
}
