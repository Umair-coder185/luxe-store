"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const CLOSE_DELAY_MS = 120;

export default function DesktopNav({ navLinks = [] }) {
  const pathname = usePathname();
  const [activeMenu, setActiveMenu] = useState(null);
  const closeTimerRef = useRef(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openMenu = (name) => {
    clearCloseTimer();
    setActiveMenu(name);
  };

  // Small delay prevents flicker when the pointer crosses the gap between tab and panel
  const scheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => setActiveMenu(null), CLOSE_DELAY_MS);
  };

  const closeNow = () => {
    clearCloseTimer();
    setActiveMenu(null);
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
        setActiveMenu(null);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  const isCurrent = (href) => {
    if (!href || href === "#") return false;
    const path = href.split("?")[0];
    return pathname === path || (path !== "/" && pathname.startsWith(`${path}/`));
  };

  return (
    <nav aria-label="Primary" onMouseLeave={scheduleClose}>
      <ul className="flex items-center justify-center gap-x-9 xl:gap-x-12 h-12">
        {navLinks.map((link) => {
          const isOpen = activeMenu === link.name;
          const hasPanel = link.hasDropdown && (link.megaMenu?.length > 0 || link.featured);
          const highlighted = isOpen || isCurrent(link.href);

          return (
            <li
              key={link.id || link.name}
              className="h-full flex items-stretch"
              onMouseEnter={() => (hasPanel ? openMenu(link.name) : closeNow())}
              onFocus={() => (hasPanel ? openMenu(link.name) : closeNow())}
            >
              <Link
                href={link.href}
                onClick={closeNow}
                aria-haspopup={hasPanel ? "true" : undefined}
                aria-expanded={hasPanel ? isOpen : undefined}
                className={`relative flex items-center text-[11px] xl:text-xs font-semibold tracking-[0.22em] uppercase transition-colors ${
                  highlighted ? "text-[#8c6920]" : "text-neutral-900 hover:text-[#8c6920]"
                }`}
              >
                <span>{link.name}</span>
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 bottom-2.5 h-px bg-[#8c6920] transition-transform duration-300 origin-left ${
                    highlighted ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>

              {/* Full-width editorial mega menu */}
              {hasPanel && isOpen && (
                <div
                  className="absolute left-0 right-0 top-full z-50 bg-[#faf6ee] border-t border-[#d4af37]/40 border-b border-[#d4af37]/30 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.18)]"
                  onMouseEnter={clearCloseTimer}
                >
                  <div className="max-w-7xl mx-auto px-8 py-10">
                    <div className="flex gap-16 items-start">
                      <div
                        className={`flex-1 grid ${
                          link.megaMenu.length === 1
                            ? "grid-cols-1 max-w-xs"
                            : link.megaMenu.length === 2
                            ? "grid-cols-2 max-w-xl gap-16"
                            : "grid-cols-3 gap-10"
                        }`}
                      >
                        {link.megaMenu.map((column, idx) => (
                          <div key={`${column.title}-${idx}`} className="min-w-0">
                            <h3 className="text-[11px] font-semibold tracking-[0.24em] uppercase text-neutral-900 mb-5">
                              {column.title}
                            </h3>
                            <ul className="space-y-3">
                              {column.items.map((item, itemIdx) => (
                                <li key={`${item.href}-${itemIdx}`}>
                                  <Link
                                    href={item.href}
                                    onClick={closeNow}
                                    className="text-[15px] text-neutral-700 hover:text-[#8c6920] transition-colors"
                                  >
                                    {item.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>

                      {link.featured?.imageUrl && (
                        <Link
                          href={link.featured.href}
                          onClick={closeNow}
                          className="group block w-60 xl:w-64 flex-shrink-0"
                        >
                          <div className="aspect-[4/5] overflow-hidden bg-white border border-[#d4af37]/20">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={link.featured.imageUrl}
                              alt={link.featured.label}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                            />
                          </div>
                          <p className="mt-3 text-[15px] text-neutral-900 group-hover:text-[#8c6920] transition-colors">
                            {link.featured.label}
                          </p>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
