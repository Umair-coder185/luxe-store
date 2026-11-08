import { notFound } from "next/navigation";
import { getBrandBySlug, getBrands } from "@/lib/queries/storefront/brands";
import { getCategories } from "@/lib/queries/storefront/categories";
import { getProducts } from "@/lib/queries/storefront/products";
import { validateCatalogParams } from "@/lib/validation/storefrontCatalog";

import ProductGrid from "@/components/storefront/catalog/ProductGrid";
import ProductFilters from "@/components/storefront/catalog/ProductFilters";
import ActiveFilters from "@/components/storefront/catalog/ActiveFilters";
import CatalogToolbar from "@/components/storefront/catalog/CatalogToolbar";
import MobileFilterWrapper from "@/components/storefront/catalog/MobileFilterWrapper";
import Pagination from "@/components/storefront/catalog/Pagination";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);

  if (!brand) return { title: "Designer Not Found | Maison de Luxe" };

  return {
    title: `${brand.name} | Maison de Luxe`,
    description: brand.description || `Shop ${brand.name} at Maison de Luxe.`,
  };
}

export default async function BrandPage({ params, searchParams }) {
  const { slug } = await params;
  const rawSearchParams = await searchParams;

  const brand = await getBrandBySlug(slug);

  if (!brand) {
    notFound();
  }

  const scopedSearchParams = { ...rawSearchParams, brand: slug };
  const validParams = validateCatalogParams(scopedSearchParams);

  const [categories, brandsList, { products, pagination }] = await Promise.all([
    getCategories(),
    getBrands(),
    getProducts(validParams),
  ]);

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-start">
          {/* Left Column: Serif Designer Title + Accordion Sidebar Filters */}
          <aside className="w-full md:w-64 lg:w-72 flex-shrink-0">
            <h1 className="text-[28px] md:text-[32px] font-serif font-normal text-neutral-900 tracking-normal leading-tight mb-6">
              {brand.name}
            </h1>

            <div className="hidden md:block">
              <ProductFilters
                categories={categories}
                brands={brandsList}
                currentParams={validParams}
              />
            </div>
          </aside>

          {/* Right Column */}
          <div className="flex-1 w-full md:pt-2">
            <CatalogToolbar
              currentParams={validParams}
              totalItems={pagination.totalItems}
            />

            <ActiveFilters
              currentParams={validParams}
              categories={categories}
              brands={brandsList}
              hideBrand={true}
            />

            <MobileFilterWrapper>
              <ProductFilters
                categories={categories}
                brands={brandsList}
                currentParams={validParams}
              />
            </MobileFilterWrapper>

            {products.length > 0 ? (
              <>
                <ProductGrid products={products} />
                {pagination.totalPages > 1 && (
                  <div className="mt-12 flex justify-center">
                    <Pagination pagination={pagination} />
                  </div>
                )}
              </>
            ) : (
              <div className="py-24 text-center">
                <h2 className="text-lg font-serif font-normal tracking-wide text-neutral-900 mb-2">
                  No products found
                </h2>
                <p className="text-xs text-neutral-500 font-light">
                  We currently have no available {brand.name} pieces matching your selected filters.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
