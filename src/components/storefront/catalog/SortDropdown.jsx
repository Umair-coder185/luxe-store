"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";

export default function SortDropdown({ currentSort }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleSortChange = (e) => {
    const params = new URLSearchParams(searchParams.toString());
    if (e.target.value === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", e.target.value);
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="flex items-center space-x-2.5">
      <label htmlFor="sort" className="text-[13px] text-neutral-400 font-normal">
        Sort by
      </label>
      <div className="relative flex items-center">
        <select
          id="sort"
          value={currentSort || "newest"}
          onChange={handleSortChange}
          suppressHydrationWarning
          className="appearance-none text-[13px] text-neutral-900 font-normal py-1 pr-5 bg-transparent cursor-pointer focus:outline-none"
        >
          <option value="newest">Date, new to old</option>
          <option value="date-asc">Date, old to new</option>
          <option value="price-asc">Price, low to high</option>
          <option value="price-desc">Price, high to low</option>
          <option value="name-asc">Alphabetically, A-Z</option>
        </select>
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none absolute right-0 text-neutral-700"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </div>
    </div>
  );
}
