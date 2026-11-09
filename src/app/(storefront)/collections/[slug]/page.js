import { notFound } from "next/navigation";
import { getCollectionBySlug } from "@/lib/queries/storefront/collections";
import { getCategoryBySlug, getCategories } from "@/lib/queries/storefront/categories";
import { getBrands } from "@/lib/queries/storefront/brands";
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
  const collection = await getCollectionBySlug(slug);
  if (collection) {
    return {
      title: `${collection.name} | Maison de Luxe`,
      description: collection.description || `Shop ${collection.name} at Maison de Luxe.`,
    };
  }

  const category = await getCategoryBySlug(slug);
  if (category) {
    return {
      title: `${category.name} | Maison de Luxe`,
      description: category.description || `Shop ${category.name} at Maison de Luxe.`,
    };
  }

  return { title: "Collection Not Found | Maison de Luxe" };
}

export default async function CollectionPage({ params, searchParams }) {
  const { slug } = await params;
  const rawSearchParams = await searchParams;

  const collection = await getCollectionBySlug(slug);
  const category = !collection ? await getCategoryBySlug(slug) : null;

  if (!collection && !category) {
    notFound();
  }

  const entity = collection || category;
  const scopedSearchParams = collection
    ? { ...rawSearchParams, collection: slug }
    : { ...rawSearchParams, category: slug };

  const validParams = validateCatalogParams(scopedSearchParams);

  const [categories, brands, { products, pagination }] = await Promise.all([
    getCategories(),
    getBrands(),
    getProducts(validParams),
  ]);

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-start">
          {/* Left Column: Serif Collection Title + Accordion Sidebar Filters */}
          <aside className="w-full md:w-64 lg:w-72 flex-shrink-0">
            <h1 className="text-[28px] md:text-[32px] font-serif font-normal text-neutral-900 tracking-normal leading-tight mb-6">
              {entity.name}
            </h1>

            <div className="hidden md:block">
              <ProductFilters
                categories={categories}
                brands={brands}
                currentParams={validParams}
                collectionName={entity.name}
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
              hideCategory={true}
            />

            <MobileFilterWrapper>
              <ProductFilters
                categories={categories}
                brands={brands}
                currentParams={validParams}
                collectionName={entity.name}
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
                  We currently have no available pieces matching your selected filters.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
