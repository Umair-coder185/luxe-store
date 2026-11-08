import { getProducts } from "@/lib/queries/storefront/products";
import { getCategories } from "@/lib/queries/storefront/categories";
import { getBrands } from "@/lib/queries/storefront/brands";
import { validateCatalogParams } from "@/lib/validation/storefrontCatalog";

import ProductGrid from "@/components/storefront/catalog/ProductGrid";
import ProductFilters from "@/components/storefront/catalog/ProductFilters";
import CatalogToolbar from "@/components/storefront/catalog/CatalogToolbar";
import Pagination from "@/components/storefront/catalog/Pagination";
import CatalogEmptyState from "@/components/storefront/catalog/CatalogEmptyState";
import ActiveFilters from "@/components/storefront/catalog/ActiveFilters";
import MobileFilterWrapper from "@/components/storefront/catalog/MobileFilterWrapper";

export const metadata = {
  title: "Shop All | Maison de Luxe",
  description: "Shop our complete collection of authenticated luxury pieces.",
};

export default async function ProductsPage({ searchParams }) {
  const rawParams = await searchParams;
  const validatedParams = validateCatalogParams(rawParams);

  const [productsData, categories, brands] = await Promise.all([
    getProducts(validatedParams),
    getCategories(),
    getBrands(),
  ]);

  const { products, pagination } = productsData;

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-start">
          {/* Left Column: Serif Title + Accordion Sidebar Filters */}
          <aside className="w-full md:w-64 lg:w-72 flex-shrink-0">
            <h1 className="text-[28px] md:text-[32px] font-serif font-normal text-neutral-900 tracking-normal leading-tight mb-6">
              Shop All
            </h1>

            <div className="hidden md:block">
              <ProductFilters
                categories={categories}
                brands={brands}
                currentParams={validatedParams}
              />
            </div>
          </aside>

          {/* Right Column */}
          <div className="flex-1 w-full md:pt-2">
            <CatalogToolbar
              totalItems={pagination.totalItems}
              currentParams={validatedParams}
            />

            <ActiveFilters
              currentParams={validatedParams}
              categories={categories}
              brands={brands}
            />

            <MobileFilterWrapper>
              <ProductFilters
                categories={categories}
                brands={brands}
                currentParams={validatedParams}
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
              <CatalogEmptyState />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
