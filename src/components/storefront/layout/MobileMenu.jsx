"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import CartWishlistNav from "./CartWishlistNav";

export default function MobileMenu({ navLinks = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState({});

  const toggleExpand = (name) => {
    setExpandedItems((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") closeMenu();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-2 -ml-2 text-neutral-800 hover:text-[#8c6920] focus:outline-none focus:ring-1 focus:ring-[#8c6920] transition-colors"
        aria-label="Open menu"
        aria-expanded={isOpen}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
            onClick={closeMenu}
            aria-hidden="true"
          />

          {/* Drawer */}
          <div
            className="relative flex flex-col w-full max-w-sm bg-[#faf6ee] shadow-2xl h-full border-r border-[#d4af37]/30"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#d4af37]/30">
              <div className="flex flex-col">
                <span className="text-xl font-serif tracking-[0.18em] leading-none text-[#7a5a18]">
                  Depra Shop
                </span>
                <span className="text-[9px] font-semibold tracking-[0.3em] uppercase text-[#8c6920] mt-1">
                  Maison de Luxe
                </span>
              </div>
              <button
                onClick={closeMenu}
                className="p-1.5 text-neutral-600 hover:text-neutral-900 focus:outline-none rounded"
                aria-label="Close menu"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Navigation links */}
            <nav className="flex-1 overflow-y-auto px-6 py-6 flex flex-col divide-y divide-[#d4af37]/20">
              {navLinks.map((link) => {
                const isExpanded = !!expandedItems[link.name];
                return (
                  <div key={link.id || link.name} className="py-3">
                    {link.hasDropdown ? (
                      <div>
                        <div className="flex items-center justify-between">
                          <Link
                            href={link.href}
                            onClick={closeMenu}
                            className="text-xs font-semibold tracking-[0.22em] uppercase text-neutral-900 hover:text-[#8c6920] transition-colors flex-1 py-1"
                          >
                            {link.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleExpand(link.name)}
                            aria-expanded={isExpanded}
                            className="p-2 -mr-2 text-neutral-500 hover:text-neutral-900"
                            aria-label={`Toggle ${link.name} submenu`}
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className={`transform transition-transform duration-200 ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            >
                              <polyline points="6 9 12 15 18 9"></polyline>
                            </svg>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 pl-3 space-y-5 border-l-2 border-[#d4af37]/40 pb-2">
                            {link.megaMenu?.map((column, colIdx) => (
                              <div key={`${column.title}-${colIdx}`} className="space-y-2">
                                <span className="block text-[10px] font-semibold tracking-[0.22em] uppercase text-[#8c6920]">
                                  {column.title}
                                </span>
                                <ul className="space-y-2">
                                  {column.items.map((item, itemIdx) => (
                                    <li key={`${item.href}-${itemIdx}`}>
                                      <Link
                                        href={item.href}
                                        onClick={closeMenu}
                                        className="text-[13px] text-neutral-700 hover:text-[#8c6920] transition-colors block py-0.5"
                                      >
                                        {item.name}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}

                            {link.featured?.imageUrl && (
                              <Link
                                href={link.featured.href}
                                onClick={closeMenu}
                                className="group block pt-2"
                              >
                                <div className="aspect-[4/3] w-48 overflow-hidden bg-white border border-[#d4af37]/30">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={link.featured.imageUrl}
                                    alt={link.featured.label}
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                </div>
                                <span className="block mt-1.5 text-xs font-medium text-neutral-900 group-hover:text-[#8c6920]">
                                  {link.featured.label} →
                                </span>
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={link.href}
                        onClick={closeMenu}
                        className="block text-xs font-semibold tracking-[0.22em] uppercase text-neutral-900 hover:text-[#8c6920] transition-colors py-1"
                      >
                        {link.name}
                      </Link>
                    )}
                  </div>
                );
              })}

              <div className="pt-6 mt-4">
                <CartWishlistNav isMobile={true} onClick={closeMenu} />
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
