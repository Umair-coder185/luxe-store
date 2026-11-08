import Link from "next/link";
import Image from "next/image";
import { getHomepageData } from "@/lib/queries/storefront/home";
import ProductGrid from "@/components/storefront/catalog/ProductGrid";
import HeroSpecialOffersCarousel from "@/components/storefront/home/HeroSpecialOffersCarousel";

export default async function StorefrontHomepage() {
  const {
    newArrivals,
    categories,
    collections,
    handbags,
    brands,
    heroOffers,
  } = await getHomepageData();

  return (
    <div className="flex flex-col">
      {/* Hero Special Offers Carousel */}
      <HeroSpecialOffersCarousel offers={heroOffers} />

      {/* Shop by Category */}
      {categories && categories.length > 0 && (
        <section className="py-20 px-4 md:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center mb-12 space-y-2">
            <p className="text-[11px] font-sans font-medium tracking-[0.24em] uppercase text-neutral-500">
              Curated Edit
            </p>
            <h2 className="text-2xl md:text-[28px] font-heading font-normal text-neutral-900 tracking-[0.16em] uppercase">
              Shop by Category
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {categories.map((cat, index) => {
              const fallbackImages = [
                "https://images.unsplash.com/photo-1584916201218-f4242ceb4809?q=80&w=1000",
                "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1000",
                "https://images.unsplash.com/photo-1608228079968-c7681eaef81a?q=80&w=1000",
                "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=1000",
                "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1000",
                "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?q=80&w=1000",
              ];
              const imageUrl =
                cat.image && cat.image.url
                  ? cat.image.url
                  : fallbackImages[index % fallbackImages.length];

              return (
                <Link
                  href={`/categories/${cat.slug}`}
                  key={cat.id}
                  className="group block relative aspect-[3/4] bg-neutral-50 flex items-center justify-center overflow-hidden"
                >
                  <Image
                    src={imageUrl}
                    alt={cat.name}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                  <div className="absolute inset-0 bg-black/10 transition-opacity duration-500 group-hover:bg-black/25" />
                  <div className="absolute bottom-8 left-0 right-0 text-center">
                    <span className="inline-block bg-white/95 backdrop-blur-sm px-7 py-3 text-neutral-900 font-sans tracking-[0.2em] text-[11px] uppercase font-medium shadow-md group-hover:bg-neutral-900 group-hover:text-white transition-colors">
                      {cat.name}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Current Collections */}
      {collections && collections.length > 0 && (
        <section className="py-20 px-4 md:px-8 bg-neutral-50">
          <div className="max-w-7xl mx-auto w-full">
            <div className="text-center mb-12 space-y-2">
              <p className="text-[11px] font-sans font-medium tracking-[0.24em] uppercase text-neutral-500">
                Seasonal Archives
              </p>
              <h2 className="text-2xl md:text-[28px] font-heading font-normal text-neutral-900 tracking-[0.16em] uppercase">
                Current Collections
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {collections.map((collection) => (
                <Link
                  href={`/collections/${collection.slug}`}
                  key={collection.id}
                  className="group block relative aspect-[16/9] bg-neutral-100 overflow-hidden"
                >
                  {collection.image && collection.image.url && (
                    <Image
                      src={collection.image.url}
                      alt={collection.name}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/25" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-white">
                    <h3 className="text-3xl md:text-4xl font-heading font-normal tracking-[0.1em] uppercase mb-2 drop-shadow-sm">
                      {collection.name}
                    </h3>
                    {collection.description && (
                      <p className="max-w-md text-white/90 text-xs md:text-sm font-light tracking-wide hidden md:block">
                        {collection.description}
                      </p>
                    )}
                    <span className="mt-6 border-b border-white pb-1 text-[11px] font-sans font-medium tracking-[0.2em] uppercase">
                      Explore Collection
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals && newArrivals.length > 0 && (
        <section className="py-20 px-4 md:px-8 max-w-7xl mx-auto w-full">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-sans font-medium tracking-[0.24em] uppercase text-neutral-500">
                Just Landed
              </p>
              <h2 className="text-2xl md:text-[28px] font-heading font-normal text-neutral-900 tracking-[0.16em] uppercase">
                New Arrivals
              </h2>
            </div>
            <Link
              href="/new-arrivals"
              className="text-[11px] font-sans font-medium tracking-[0.2em] uppercase text-neutral-600 hover:text-neutral-900 border-b border-neutral-300 hover:border-neutral-900 pb-1 transition-all self-start sm:self-auto"
            >
              View All
            </Link>
          </div>
          <ProductGrid products={newArrivals} />
        </section>
      )}

      {/* Handbags */}
      {handbags && handbags.length > 0 && (
        <section className="pb-20 px-4 md:px-8 max-w-7xl mx-auto w-full">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-sans font-medium tracking-[0.24em] uppercase text-neutral-500">
                Iconic Leather Goods
              </p>
              <h2 className="text-2xl md:text-[28px] font-heading font-normal text-neutral-900 tracking-[0.16em] uppercase">
                Handbags
              </h2>
            </div>
            <Link
              href="/categories/handbags"
              className="text-[11px] font-sans font-medium tracking-[0.2em] uppercase text-neutral-600 hover:text-neutral-900 border-b border-neutral-300 hover:border-neutral-900 pb-1 transition-all self-start sm:self-auto"
            >
              Shop Handbags
            </Link>
          </div>
          <ProductGrid products={handbags} />
        </section>
      )}

      {/* Featured Designers / Shop by Brand */}
      {brands && brands.length > 0 && (
        <section className="py-20 px-4 md:px-8 bg-gradient-to-b from-white via-[#fcfbf8] to-[#f6f2e9] border-t border-neutral-200 text-neutral-900">
          <div className="max-w-7xl mx-auto w-full">
            <div className="text-center mb-12 space-y-2">
              <p className="text-[11px] font-sans font-medium tracking-[0.26em] uppercase text-[#9a7422]">
                Curated Houses
              </p>
              <h2 className="text-2xl md:text-[28px] font-heading font-normal tracking-[0.16em] uppercase text-neutral-900">
                Featured Designers
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/brands/${brand.slug}`}
                  className="group relative flex flex-col items-center justify-center p-7 md:p-9 rounded-xl border border-neutral-200 bg-white shadow-xs hover:shadow-md hover:border-[#b38b36] transition-all duration-300 text-center"
                >
                  <span className="font-heading font-normal text-lg md:text-xl tracking-[0.14em] uppercase text-neutral-900 group-hover:text-[#9a7422] transition-colors">
                    {brand.name}
                  </span>
                  <span className="mt-2.5 text-[10px] font-sans font-medium tracking-[0.2em] uppercase text-neutral-400 group-hover:text-neutral-900 transition-colors">
                    Explore Maison &rarr;
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Luxury Service & Authenticity Strip */}
      <section className="py-16 px-4 md:px-8 bg-neutral-50 border-t border-neutral-200">
        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          <div className="space-y-2 px-4">
            <h3 className="text-[13px] font-heading font-normal tracking-[0.18em] uppercase text-neutral-900">
              100% Authenticity
            </h3>
            <p className="text-xs font-sans font-light text-neutral-500 leading-relaxed">
              Every timepiece, handbag, and jewel is verified by our in-house luxury specialists.
            </p>
          </div>
          <div className="space-y-2 px-4">
            <h3 className="text-[13px] font-heading font-normal tracking-[0.18em] uppercase text-neutral-900">
              Express Global Delivery
            </h3>
            <p className="text-xs font-sans font-light text-neutral-500 leading-relaxed">
              Insured, priority door-to-door shipping on every order with real-time tracking.
            </p>
          </div>
          <div className="space-y-2 px-4">
            <h3 className="text-[13px] font-heading font-normal tracking-[0.18em] uppercase text-neutral-900">
              Signature Packaging
            </h3>
            <p className="text-xs font-sans font-light text-neutral-500 leading-relaxed">
              Presented in protective dust bags and luxury gift-ready presentation boxes.
            </p>
          </div>
          <div className="space-y-2 px-4">
            <h3 className="text-[13px] font-heading font-normal tracking-[0.18em] uppercase text-neutral-900">
              Client Concierge
            </h3>
            <p className="text-xs font-sans font-light text-neutral-500 leading-relaxed">
              Dedicated personal styling and after-care assistance for your luxury wardrobe.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
