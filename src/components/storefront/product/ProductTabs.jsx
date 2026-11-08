"use client";

import { useState } from "react";
import ProductDescriptionRenderer from "./ProductDescriptionRenderer";

function ChevronIcon({ isOpen }) {
  return (
    <svg
      className={`w-4 h-4 text-neutral-900 shrink-0 transition-transform duration-200 ${
        isOpen ? "rotate-180" : ""
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export default function ProductTabs({
  productName,
  description,
  attributes,
  variants,
}) {
  // Open DESCRIPTION by default (matches Screenshot 2); user can collapse/expand any row
  const [openSections, setOpenSections] = useState({
    description: true,
    condition: false,
    authenticity: false,
    shipping: false,
  });

  const toggleSection = (key) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const hasAttributes = attributes && Object.keys(attributes).length > 0;
  const hasVariants = variants && variants.length > 0;

  const sizes = hasVariants
    ? Array.from(new Set(variants.map((v) => v.size).filter(Boolean)))
    : [];
  const colors = hasVariants
    ? Array.from(new Set(variants.map((v) => v.color).filter(Boolean)))
    : [];

  return (
    <div
      id="product-tabs"
      className="mt-8 border-t border-b border-neutral-300 divide-y divide-neutral-300"
    >
      {/* 1. DESCRIPTION */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("description")}
          aria-expanded={openSections.description}
          className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-sans font-bold tracking-[0.22em] uppercase text-neutral-950">
            Description
          </span>
          <ChevronIcon isOpen={openSections.description} />
        </button>

        {openSections.description && (
          <div className="pb-6 pt-1 text-[14px] md:text-[15px] font-sans text-neutral-900 leading-[1.75] space-y-4">
            {description ? (
              <ProductDescriptionRenderer
                content={description}
                productName={productName}
              />
            ) : (
              <p className="text-neutral-600">
                {productName || "Authenticated luxury item."}
              </p>
            )}

            {/* Inline Spec Lines (Material / Length / Dimensions if present in attributes) */}
            {hasAttributes && (
              <div className="space-y-2.5 pt-1">
                {Object.entries(attributes).map(([key, value]) => {
                  if (!value) return null;
                  return (
                    <p key={key} className="text-[14px] md:text-[15px] text-neutral-900">
                      <span className="capitalize">{key}</span>: {value}
                    </p>
                  );
                })}
              </div>
            )}

            <div className="space-y-3 pt-1 text-[14px] md:text-[15px] text-neutral-900">
              <p>
                All measurements are approximate.
                <br />
                Includes certificate of authenticity.
              </p>
              <p>Authenticated in pristine / very good condition.</p>
              <p className="leading-[1.7]">
                Please note each piece in our curated collection undergoes rigorous multi-point inspection, the condition and specifications have been clearly noted, and the price reflects this.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 2. CONDITION */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("condition")}
          aria-expanded={openSections.condition}
          className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-sans font-bold tracking-[0.22em] uppercase text-neutral-950">
            Condition
          </span>
          <ChevronIcon isOpen={openSections.condition} />
        </button>

        {openSections.condition && (
          <div className="pb-6 pt-1 text-[14px] md:text-[15px] font-sans text-neutral-900 leading-[1.75] space-y-3">
            <p>
              <strong>Condition Rating:</strong> Excellent / Very Good Condition.
            </p>
            <p>
              Carefully inspected by our luxury specialists. Structure, hardware, and exterior finish are well-preserved with minimal signs of handling.
            </p>
            {sizes.length > 0 && (
              <p>
                <strong>Available Sizes:</strong> {sizes.join(", ")}
              </p>
            )}
            {colors.length > 0 && (
              <p>
                <strong>Colorway:</strong> {colors.join(", ")}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 3. COMES WITH CERTIFICATE OF AUTHENTICITY */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("authenticity")}
          aria-expanded={openSections.authenticity}
          className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-sans font-bold tracking-[0.22em] uppercase text-neutral-950 pr-4">
            Comes With Certificate Of Authenticity
          </span>
          <ChevronIcon isOpen={openSections.authenticity} />
        </button>

        {openSections.authenticity && (
          <div className="pb-6 pt-1 text-[14px] md:text-[15px] font-sans text-neutral-900 leading-[1.75] space-y-3">
            <p>
              Every designer item is 100% guaranteed authentic and comes accompanied by an official Certificate of Authenticity.
            </p>
            <p>
              Our in-house luxury authenticators verify materials, serial stamps, typography, stitching, and hardware engravings before any piece is listed, backed by a lifetime money-back authenticity guarantee.
            </p>
          </div>
        )}
      </div>

      {/* 4. SHIPPING & RETURNS */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection("shipping")}
          aria-expanded={openSections.shipping}
          className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-sans font-bold tracking-[0.22em] uppercase text-neutral-950">
            Shipping &amp; Returns
          </span>
          <ChevronIcon isOpen={openSections.shipping} />
        </button>

        {openSections.shipping && (
          <div className="pb-6 pt-1 text-[14px] md:text-[15px] font-sans text-neutral-900 leading-[1.75] space-y-3">
            <p>
              <strong>Dispatch &amp; Express Delivery:</strong> All orders are carefully hand-packed and dispatched within 1–3 business days via insured express courier with full tracking and signature on delivery.
            </p>
            <p>
              <strong>Returns &amp; Exchanges:</strong> We offer a 14-day return and exchange policy from the date of delivery, provided the item is returned unworn in its original condition with all security tags and certificates attached.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
