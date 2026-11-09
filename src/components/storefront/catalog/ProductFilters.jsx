"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import {
  PRODUCT_TYPES_LIST,
  SUBCATEGORIES_BY_PARENT,
  getTaxonomyEntry,
} from "@/constants/taxonomy";

const LUXURY_SIZES = [
  "One Size",
  "XS",
  "S",
  "M",
  "L",
  "EU 36",
  "EU 37",
  "EU 38",
  "EU 39",
  "EU 40",
  "EU 41",
];

const LUXURY_COLOURS = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#FAFAFA" },
  { name: "Beige", hex: "#D8C8B0" },
  { name: "Brown", hex: "#6B4423" },
  { name: "Gold", hex: "#C5A059" },
  { name: "Silver", hex: "#C0C0C0" },
  { name: "Red", hex: "#8B1E24" },
  { name: "Pink", hex: "#E6B8C2" },
  { name: "Blue", hex: "#23395B" },
  { name: "Green", hex: "#2D4F3E" },
];

function AccordionSection({ title, isOpen, onToggle, badgeCount = 0, children }) {
  return (
    <div className="border-t border-neutral-200">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex items-center justify-between w-full py-4 text-left focus:outline-none group"
      >
        <span className="text-[11px] font-sans font-semibold tracking-[0.16em] uppercase text-neutral-900 group-hover:text-neutral-600 transition-colors">
          {title}
          {badgeCount > 0 && (
            <span className="ml-1.5 text-[10px] font-normal text-neutral-500">
              ({badgeCount})
            </span>
          )}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`text-neutral-700 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
            }`}
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      {isOpen && <div className="pb-5 pt-1 space-y-2.5">{children}</div>}
    </div>
  );
}

export default function ProductFilters({
  categories = [],
  brands = [],
  currentParams = {},
  collectionName = null,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [openSections, setOpenSections] = useState({});

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateFilter = (key, value) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  // Determine current taxonomy context (e.g., if on /collections/boots -> parentSlug is "shoes")
  const activeSlug =
    currentParams.subCategory ||
    currentParams.category ||
    currentParams.collection ||
    currentParams.productType ||
    (collectionName ? collectionName.toLowerCase().replace(/\s+/g, "-") : null);

  const taxonomyEntry = getTaxonomyEntry(activeSlug);
  const activeParentSlug = taxonomyEntry?.parentSlug || null;

  // PRODUCT TYPE:
  // "jo collection ka name hai wohi product type ho ga"
  // When inside a specific collection/category, ONLY show that collection's product type and remove all other options.
  const resolvedProductType = collectionName
    ? { name: collectionName, slug: activeSlug || collectionName.toLowerCase().replace(/\s+/g, "-") }
    : taxonomyEntry
    ? { name: taxonomyEntry.name, slug: taxonomyEntry.slug }
    : null;

  const productTypesToShow = resolvedProductType
    ? [resolvedProductType]
    : PRODUCT_TYPES_LIST;

  // CATEGORY:
  // If inside a parent collection (e.g. Bags), CATEGORY should only show the relevant category
  let categoriesToShow = categories;
  if (activeParentSlug) {
    const parentEntry = getTaxonomyEntry(activeParentSlug);
    const parentName =
      parentEntry?.name ||
      (activeParentSlug.charAt(0).toUpperCase() + activeParentSlug.slice(1));
    categoriesToShow = [
      { id: activeParentSlug, name: parentName, slug: activeParentSlug },
    ];
  } else if (!categoriesToShow || categoriesToShow.length === 0) {
    categoriesToShow = PRODUCT_TYPES_LIST;
  }

  // Sub-categories list tailored to current product type (or all if on general catalog)
  const subCategoryOptions =
    activeParentSlug && SUBCATEGORIES_BY_PARENT[activeParentSlug]
      ? SUBCATEGORIES_BY_PARENT[activeParentSlug]
      : [
          ...SUBCATEGORIES_BY_PARENT.bags,
          ...SUBCATEGORIES_BY_PARENT.shoes,
          ...SUBCATEGORIES_BY_PARENT.accessories,
          ...SUBCATEGORIES_BY_PARENT.clothing,
        ];

  const handleCollectionOrFilterNav = (targetSlug, paramKey) => {
    // If user is on a /collections/[slug] or /categories/[slug] route, navigate directly to /collections/[targetSlug]
    if (pathname.startsWith("/collections/") || pathname.startsWith("/categories/")) {
      if (activeSlug === targetSlug) {
        return;
      }
      router.push(`/collections/${targetSlug}`);
    } else {
      const currentVal = currentParams[paramKey];
      updateFilter(paramKey, currentVal === targetSlug ? null : targetSlug);
    }
  };

  return (
    <div className="border-b border-neutral-200 select-none">
      {/* 1. PRODUCT TYPE */}
      <AccordionSection
        title="Product Type"
        isOpen={!!openSections.productType}
        onToggle={() => toggleSection("productType")}
      >
        {productTypesToShow.map((type) => {
          const isSelected =
            resolvedProductType
              ? true
              : activeParentSlug === type.slug || currentParams.productType === type.slug;
          return (
            <label
              key={type.slug}
              onClick={() => handleCollectionOrFilterNav(type.slug, "productType")}
              className="flex items-center gap-3 cursor-pointer py-0.5 group"
            >
              <span
                className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${
                  isSelected
                    ? "bg-neutral-900 border-neutral-900 text-white"
                    : "border-neutral-300 group-hover:border-neutral-600"
                }`}
              >
                {isSelected && (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                )}
              </span>
              <span
                className={`text-[13px] ${
                  isSelected
                    ? "text-neutral-900 font-medium"
                    : "text-neutral-600 group-hover:text-neutral-900"
                }`}
              >
                {type.name}
              </span>
            </label>
          );
        })}
      </AccordionSection>

      {/* 2. CATEGORY */}
      <AccordionSection
        title="Category"
        isOpen={!!openSections.category}
        onToggle={() => toggleSection("category")}
      >
        {categoriesToShow.map((cat) => {
          const isSelected =
            activeParentSlug === cat.slug ||
            currentParams.category === cat.slug ||
            activeSlug === cat.slug;
          return (
            <label
              key={cat.id || cat.slug}
              onClick={() => handleCollectionOrFilterNav(cat.slug, "category")}
              className="flex items-center gap-3 cursor-pointer py-0.5 group"
            >
              <span
                className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${
                  isSelected
                    ? "bg-neutral-900 border-neutral-900 text-white"
                    : "border-neutral-300 group-hover:border-neutral-600"
                }`}
              >
                {isSelected && (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                )}
              </span>
              <span
                className={`text-[13px] ${
                  isSelected
                    ? "text-neutral-900 font-medium"
                    : "text-neutral-600 group-hover:text-neutral-900"
                }`}
              >
                {cat.name}
              </span>
            </label>
          );
        })}
      </AccordionSection>

      {/* 3. SUB-CATEGORY */}
      <AccordionSection
        title="Sub-Category"
        isOpen={!!openSections.subCategory}
        onToggle={() => toggleSection("subCategory")}
      >
        {subCategoryOptions.map((sub) => {
          const isSelected =
            currentParams.subCategory === sub.slug || activeSlug === sub.slug;
          return (
            <label
              key={sub.slug}
              onClick={() => handleCollectionOrFilterNav(sub.slug, "subCategory")}
              className="flex items-center gap-3 cursor-pointer py-0.5 group"
            >
              <span
                className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${isSelected
                    ? "bg-neutral-900 border-neutral-900 text-white"
                    : "border-neutral-300 group-hover:border-neutral-600"
                  }`}
              >
                {isSelected && (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                )}
              </span>
              <span
                className={`text-[13px] ${isSelected ? "text-neutral-900 font-medium" : "text-neutral-600 group-hover:text-neutral-900"
                  }`}
              >
                {sub.name}
              </span>
            </label>
          );
        })}
      </AccordionSection>

      {/* 4. BRAND */}
      <AccordionSection
        title="Brand"
        isOpen={!!openSections.brand}
        onToggle={() => toggleSection("brand")}
        badgeCount={currentParams.brand ? 1 : 0}
      >
        <div className="max-h-60 overflow-y-auto pr-1 space-y-2">
          {brands.map((brand) => {
            const isSelected = currentParams.brand === brand.slug;
            return (
              <label
                key={brand.id || brand.slug}
                onClick={() => updateFilter("brand", isSelected ? null : brand.slug)}
                className="flex items-center gap-3 cursor-pointer py-0.5 group"
              >
                <span
                  className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${isSelected
                      ? "bg-neutral-900 border-neutral-900 text-white"
                      : "border-neutral-300 group-hover:border-neutral-600"
                    }`}
                >
                  {isSelected && (
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  )}
                </span>
                <span
                  className={`text-[13px] ${isSelected ? "text-neutral-900 font-medium" : "text-neutral-600 group-hover:text-neutral-900"
                    }`}
                >
                  {brand.name}
                </span>
              </label>
            );
          })}
        </div>
      </AccordionSection>

      {/* 5. SIZE */}
      <AccordionSection
        title="Size"
        isOpen={!!openSections.size}
        onToggle={() => toggleSection("size")}
        badgeCount={currentParams.size ? 1 : 0}
      >
        <div className="grid grid-cols-2 gap-2">
          {LUXURY_SIZES.map((sz) => {
            const isSelected = currentParams.size === sz;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => updateFilter("size", isSelected ? null : sz)}
                className={`text-xs py-2 px-2.5 border text-center transition-colors ${isSelected
                    ? "border-neutral-900 bg-neutral-900 text-white font-medium"
                    : "border-neutral-200 text-neutral-700 hover:border-neutral-900"
                  }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </AccordionSection>

      {/* 6. COLOUR */}
      <AccordionSection
        title="Colour"
        isOpen={!!openSections.color}
        onToggle={() => toggleSection("color")}
        badgeCount={currentParams.color ? 1 : 0}
      >
        <div className="space-y-2">
          {LUXURY_COLOURS.map((col) => {
            const isSelected =
              currentParams.color &&
              currentParams.color.toLowerCase() === col.name.toLowerCase();
            return (
              <label
                key={col.name}
                onClick={() =>
                  updateFilter("color", isSelected ? null : col.name.toLowerCase())
                }
                className="flex items-center gap-3 cursor-pointer py-0.5 group"
              >
                <span
                  className={`w-3.5 h-3.5 rounded-full border ${isSelected ? "ring-2 ring-offset-1 ring-neutral-900" : "border-neutral-300"
                    }`}
                  style={{ backgroundColor: col.hex }}
                />
                <span
                  className={`text-[13px] ${isSelected
                      ? "text-neutral-900 font-medium"
                      : "text-neutral-600 group-hover:text-neutral-900"
                    }`}
                >
                  {col.name}
                </span>
              </label>
            );
          })}
        </div>
      </AccordionSection>

      {/* 7. AVAILABILITY */}
      <AccordionSection
        title="Availability"
        isOpen={!!openSections.availability}
        onToggle={() => toggleSection("availability")}
        badgeCount={currentParams.availability ? 1 : 0}
      >
        {[
          { label: "In Stock", value: "in-stock" },
          { label: "Out of Stock", value: "out-of-stock" },
        ].map((opt) => {
          const isSelected = currentParams.availability === opt.value;
          return (
            <label
              key={opt.value}
              onClick={() =>
                updateFilter("availability", isSelected ? null : opt.value)
              }
              className="flex items-center gap-3 cursor-pointer py-0.5 group"
            >
              <span
                className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${isSelected
                    ? "bg-neutral-900 border-neutral-900 text-white"
                    : "border-neutral-300 group-hover:border-neutral-600"
                  }`}
              >
                {isSelected && (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                )}
              </span>
              <span
                className={`text-[13px] ${isSelected
                    ? "text-neutral-900 font-medium"
                    : "text-neutral-600 group-hover:text-neutral-900"
                  }`}
              >
                {opt.label}
              </span>
            </label>
          );
        })}
      </AccordionSection>
    </div>
  );
}
