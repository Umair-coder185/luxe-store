import SortDropdown from "./SortDropdown";
import MobileFilterWrapper from "./MobileFilterWrapper";

export default function CatalogToolbar({ totalItems, currentParams, filterChildren }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-2">
      <div className="text-[13px] text-neutral-900 font-normal mb-3 sm:mb-0">
        {totalItems === 1 ? "1 Product" : `${totalItems} Products`}
      </div>

      <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto space-x-6">
        {filterChildren && (
          <MobileFilterWrapper>
            {filterChildren}
          </MobileFilterWrapper>
        )}
        <SortDropdown currentSort={currentParams?.sort} />
      </div>
    </div>
  );
}
