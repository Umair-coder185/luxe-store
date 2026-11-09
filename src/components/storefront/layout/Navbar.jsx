import Link from "next/link";
import MobileMenu from "./MobileMenu";
import CartWishlistNav from "./CartWishlistNav";
import DesktopNav from "./DesktopNav";
import { getStorefrontNavigation } from "@/lib/queries/storefront/navigation";

export default async function Navbar() {
  // Gracefully fallback to empty array if database fails to connect/query during setup
  let navLinks = [];
  try {
    navLinks = await getStorefrontNavigation();
  } catch (error) {
    console.error("Failed to load storefront navigation:", error);
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-[#fcfbf8] border-b border-[#d4af37]/35 shadow-[0_4px_16px_rgba(140,105,32,0.05)]">
      {/* Tier 1 — Utility row: menu/search · centered logo · account actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center h-20 lg:h-[88px]">
          {/* Left: mobile menu (mobile) / search (desktop) */}
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <MobileMenu navLinks={navLinks} />
            </div>
            <Link
              href="/search"
              className="hidden lg:inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-neutral-800 hover:text-[#8c6920] transition-colors"
              aria-label="Search"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <span>Search</span>
            </Link>
          </div>

          {/* Center: Luxury Brand Logo */}
          <div className="flex items-center justify-center">
            <Link href="/" className="group flex flex-col items-center">
              <span className="text-[26px] sm:text-[34px] lg:text-[38px] font-serif tracking-[0.18em] leading-none bg-gradient-to-r from-[#7a5a18] via-[#b38b36] to-[#6b4e12] text-transparent bg-clip-text">
                Depra Shop
              </span>
              <span className="text-[9px] font-semibold tracking-[0.42em] uppercase text-[#8c6920] mt-1.5 group-hover:text-neutral-900 transition-colors">
                Maison de Luxe
              </span>
            </Link>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center justify-end gap-4 lg:gap-6">
            <Link
              href="/search"
              className="lg:hidden w-9 h-9 rounded-full border border-[#b38b36]/45 bg-white/60 hover:bg-neutral-900 text-neutral-900 hover:text-[#f3dc99] transition-all flex items-center justify-center"
              aria-label="Search"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </Link>

            <div className="hidden lg:flex items-center gap-6">
              <CartWishlistNav isMobile={false} />
            </div>
          </div>
        </div>
      </div>

      {/* Tier 2 — Primary category navigation (desktop) */}
      <div className="hidden lg:block relative border-t border-[#d4af37]/30">
        <DesktopNav navLinks={navLinks} />
      </div>
    </header>
  );
}
