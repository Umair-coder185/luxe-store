import { getCategories } from "@/lib/queries/storefront/categories";
import { getBrands } from "@/lib/queries/storefront/brands";
import { getProducts } from "@/lib/queries/storefront/products";
import { validateCatalogParams } from "@/lib/validation/storefrontCatalog";

import ProductGrid from "@/components/storefront/catalog/ProductGrid";
import ProductFilters from "@/components/storefront/catalog/ProductFilters";
import ActiveFilters from "@/components/storefront/catalog/ActiveFilters";
import CatalogToolbar from "@/components/storefront/catalog/CatalogToolbar";
import MobileFilterWrapper from "@/components/storefront/catalog/MobileFilterWrapper";
import Pagination from "@/components/storefront/catalog/Pagination";

export const metadata = {
  title: "Just In | Maison de Luxe",
  description: "Shop the latest luxury arrivals at Maison de Luxe.",
};

export default async function NewArrivalsPage({ searchParams }) {
  const rawSearchParams = await searchParams;

  const validParams = validateCatalogParams({
    ...rawSearchParams,
    sort: rawSearchParams.sort || "newest",
  });

  const [categories, brands, { products, pagination }] = await Promise.all([
    getCategories(),
    getBrands(),
    getProducts(validParams),
  ]);

  const pageTitle =
    validParams.period === "week"
      ? "New This Week"
      : validParams.period === "month"
      ? "New This Month"
      : "Just In";

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-start">
          {/* Left Column: Serif Title + Accordion Sidebar Filters */}
          <aside className="w-full md:w-64 lg:w-72 flex-shrink-0">
            <h1 className="text-[28px] md:text-[32px] font-serif font-normal text-neutral-900 tracking-normal leading-tight mb-6">
              {pageTitle}
            </h1>

            <div className="hidden md:block">
              <ProductFilters
                categories={categories}
                brands={brands}
                currentParams={validParams}
              />
            </div>
          </aside>

          {/* Right Column: Product Count + Sort Toolbar + 3-Col Product Grid */}
          <div className="flex-1 w-full md:pt-2">
            <CatalogToolbar
              currentParams={validParams}
              totalItems={pagination.totalItems}
            />

            <ActiveFilters
              currentParams={validParams}
              categories={categories}
              brands={brands}
            />

            <MobileFilterWrapper>
              <ProductFilters
                categories={categories}
                brands={brands}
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
                  We currently have no new arrivals matching your selected filters.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
