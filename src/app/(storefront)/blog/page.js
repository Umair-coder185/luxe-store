import Link from "next/link";

export const metadata = {
  title: "The Editorial Journal | Maison de Luxe",
  description: "Insights, authenticity spotlights, and style curation from Depra Shop Maison de Luxe.",
};

const ARTICLES = [
  {
    slug: "how-to-authenticate-hermes-birkin",
    title: "The Art of Authenticating: Inside the Anatomy of a Hermès Birkin",
    category: "Authentication",
    date: "October 2026",
    excerpt:
      "A deep dive into saddle stitching, blind stamps, and leather grains that separate genuine atelier craftsmanship from counterfeit replicas.",
  },
  {
    slug: "chanel-classic-flap-investment-guide",
    title: "The Enduring Value of the Chanel Classic Flap",
    category: "Market Watch",
    date: "September 2026",
    excerpt:
      "Historical price appreciation, lambskin vs. caviar durability, and why vintage 24k gold-plated hardware remains the collector holy grail.",
  },
  {
    slug: "curating-a-circular-luxury-wardrobe",
    title: "Conscious Curation: Building a Circular Luxury Wardrobe",
    category: "Style Guide",
    date: "August 2026",
    excerpt:
      "How discerning collectors invest in iconic archival silhouettes that retain both personal beauty and resale liquidity.",
  },
];

export default function BlogPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <p className="text-[11px] font-semibold tracking-[0.3em] uppercase text-[#8c6920] mb-2">
          Journal
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif tracking-[0.12em] text-neutral-900 mb-4">
          The Maison Journal
        </h1>
        <p className="text-sm text-neutral-600 font-light leading-relaxed">
          Stories of heritage, horology, and verified pre-owned luxury curation.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {ARTICLES.map((article) => (
          <article
            key={article.slug}
            className="flex flex-col bg-white border border-[#d4af37]/25 p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between text-[11px] tracking-wider uppercase text-[#8c6920] mb-3 font-semibold">
              <span>{article.category}</span>
              <span className="text-neutral-500 font-normal">{article.date}</span>
            </div>
            <h2 className="text-lg font-serif tracking-wide text-neutral-900 mb-3 leading-snug">
              {article.title}
            </h2>
            <p className="text-xs text-neutral-600 font-light leading-relaxed flex-1 mb-6">
              {article.excerpt}
            </p>
            <Link
              href="/new-arrivals"
              className="inline-flex items-center text-xs font-semibold tracking-[0.2em] uppercase text-[#8c6920] hover:text-neutral-900 transition-colors"
            >
              <span>Explore Collection</span>
              <span className="ml-1.5" aria-hidden="true">→</span>
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}

