import Link from "next/link";
import dbConnect from "@/lib/db";
import Brand from "@/models/Brand";
import Product from "@/models/Product";

export const metadata = {
  title: "Designers A–Z | Maison de Luxe",
  description: "Browse the world's most coveted luxury fashion houses and contemporary designers.",
};

export const revalidate = 300;

async function getDesignersDirectory() {
  await dbConnect();

  // Find all active brands
  const brands = await Brand.find({ isActive: true })
    .sort({ name: 1 })
    .select("name slug logo")
    .lean();

  // Optionally count active products per brand
  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$brand", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id?.toString(), c.count]));

  // Group alphabetically
  const grouped = {};
  for (const b of brands) {
    const firstLetter = (b.name[0] || "#").toUpperCase();
    const key = /[A-Z]/.test(firstLetter) ? firstLetter : "#";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push({
      id: b._id.toString(),
      name: b.name,
      slug: b.slug,
      productCount: countMap.get(b._id.toString()) || 0,
    });
  }

  return { brands, grouped, letters: Object.keys(grouped).sort() };
}

export default async function DesignersPage() {
  const { grouped, letters } = await getDesignersDirectory();

  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      {/* Editorial Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-[11px] font-semibold tracking-[0.3em] uppercase text-[#8c6920] mb-2">
          Directory
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif tracking-[0.12em] text-neutral-900 mb-4">
          Designers A–Z
        </h1>
        <p className="text-sm text-neutral-600 font-light leading-relaxed">
          Explore our authenticated collection of pre-owned luxury pieces from the world’s most prestigious fashion houses.
        </p>
      </div>

      {/* Alphabetical Quick Jump Navigation */}
      <div className="sticky top-20 lg:top-[136px] z-20 bg-[#fcfbf8]/95 backdrop-blur-sm border-y border-[#d4af37]/25 py-3 mb-12">
        <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2 text-xs font-medium tracking-wider">
          {alphabet.map((letter) => {
            const hasBrands = !!grouped[letter];
            return hasBrands ? (
              <a
                key={letter}
                href={`#letter-${letter}`}
                className="w-7 h-7 flex items-center justify-center text-neutral-900 hover:text-[#8c6920] hover:bg-neutral-100/60 rounded transition-colors font-semibold"
              >
                {letter}
              </a>
            ) : (
              <span
                key={letter}
                className="w-7 h-7 flex items-center justify-center text-neutral-400 cursor-not-allowed select-none"
              >
                {letter}
              </span>
            );
          })}
        </div>
      </div>

      {/* Grouped Designers Grid */}
      <div className="space-y-12">
        {letters.map((letter) => (
          <div
            key={letter}
            id={`letter-${letter}`}
            className="scroll-mt-36 grid grid-cols-1 md:grid-cols-[100px_1fr] gap-6 border-b border-[#d4af37]/20 pb-10"
          >
            <div className="text-3xl font-serif text-[#8c6920] font-normal">
              {letter}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
              {grouped[letter].map((designer) => (
                <Link
                  key={designer.id}
                  href={`/brands/${designer.slug}`}
                  className="group flex items-baseline justify-between py-1.5 border-b border-neutral-100 hover:border-[#8c6920]/40 transition-colors"
                >
                  <span className="text-[15px] text-neutral-800 group-hover:text-[#8c6920] transition-colors font-medium">
                    {designer.name}
                  </span>
                  {designer.productCount > 0 && (
                    <span className="text-xs text-neutral-500 font-light">
                      ({designer.productCount})
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

