import Link from "next/link";
import { getProducts } from "@/lib/queries/storefront/products";
import ProductGrid from "@/components/storefront/catalog/ProductGrid";

export const metadata = {
  title: "Top Luxury Watches | LUXE",
  description: "Discover the most popular luxury watch brands for men and women.",
};

export default async function WatchesPage() {
  const [mensData, womensData] = await Promise.all([
    getProducts({ category: "mens-watches", limit: 8 }),
    getProducts({ category: "womens-watches", limit: 8 }),
  ]);

  const mensWatches = mensData.products || [];
  const womensWatches = womensData.products || [];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header Section */}
      <section className="bg-neutral-900 py-16 md:py-20 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-3">
          <p className="text-[11px] font-sans font-medium tracking-[0.26em] uppercase text-[#d4af37]">
            Fine Horology
          </p>
          <h1 className="text-3xl md:text-4xl font-heading font-normal tracking-[0.16em] uppercase text-white">
            The Watch Boutique
          </h1>
          <p className="text-xs md:text-sm text-white/80 font-sans font-light tracking-wide max-w-xl mx-auto">
            Explore the most sought-after timepieces from legendary Swiss makers.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto w-full px-4 md:px-8 py-16 space-y-20">
        {/* Men's Watches Section */}
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-sans font-medium tracking-[0.22em] uppercase text-neutral-500">
                Gentlemen&apos;s Edit
              </p>
              <h2 className="text-2xl md:text-[28px] font-heading font-normal tracking-[0.14em] uppercase text-neutral-900">
                Top Men&apos;s Watches
              </h2>
              <p className="text-xs md:text-[13px] font-sans font-light text-neutral-500 max-w-2xl">
                Featuring the highest transaction volumes and legendary models from{" "}
                <span className="font-medium text-neutral-900">Rolex, Omega, and Tudor</span>.
              </p>
            </div>
            <Link
              href="/categories/mens-watches"
              className="text-[11px] font-sans font-medium tracking-[0.2em] uppercase border-b border-neutral-900 pb-1 hover:text-neutral-600 self-start md:self-auto"
            >
              Shop All Men&apos;s Watches
            </Link>
          </div>

          {mensWatches.length > 0 ? (
            <ProductGrid products={mensWatches} />
          ) : (
            <p className="text-xs font-sans text-neutral-500 py-10">No men&apos;s watches found.</p>
          )}
        </section>

        {/* Women's Watches Section */}
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-sans font-medium tracking-[0.22em] uppercase text-neutral-500">
                Ladies&apos; Edit
              </p>
              <h2 className="text-2xl md:text-[28px] font-heading font-normal tracking-[0.14em] uppercase text-neutral-900">
                Top Women&apos;s Watches
              </h2>
              <p className="text-xs md:text-[13px] font-sans font-light text-neutral-500 max-w-2xl">
                Timeless gender-neutral appeal and classic elegance from{" "}
                <span className="font-medium text-neutral-900">Cartier, Rolex, and Omega</span>.
              </p>
            </div>
            <Link
              href="/categories/womens-watches"
              className="text-[11px] font-sans font-medium tracking-[0.2em] uppercase border-b border-neutral-900 pb-1 hover:text-neutral-600 self-start md:self-auto"
            >
              Shop All Women&apos;s Watches
            </Link>
          </div>

          {womensWatches.length > 0 ? (
            <ProductGrid products={womensWatches} />
          ) : (
            <p className="text-xs font-sans text-neutral-500 py-10">No women&apos;s watches found.</p>
          )}
        </section>
      </div>
    </div>
  );
}
