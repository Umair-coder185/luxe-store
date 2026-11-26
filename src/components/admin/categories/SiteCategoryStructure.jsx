import Link from 'next/link';
import SyncSiteCategoriesButton from './SyncSiteCategoriesButton';

function ChildRow({ item }) {
  if (!item.exists) {
    return (
      <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
        <span className="text-gray-400 line-through">{item.name}</span>
        <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 text-[10px] font-semibold">
          Missing in DB
        </span>
      </li>
    );
  }

  return (
    <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
      <Link href={`/admin/categories/${item._id}/edit`} className="text-gray-800 hover:text-indigo-700 hover:underline truncate">
        {item.name}
      </Link>
      <span className="flex items-center gap-1.5 shrink-0">
        {item.parentMismatch && (
          <span
            title={`Database parent: ${item.parentName || 'none'}`}
            className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-semibold"
          >
            Parent: {item.parentName || 'none'}
          </span>
        )}
        {!item.isActive && (
          <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 text-[10px] font-semibold">Inactive</span>
        )}
        <span className="text-[10px] text-gray-400">{item.productCount} products</span>
      </span>
    </li>
  );
}

export default function SiteCategoryStructure({ structure = [] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Storefront Navbar Categories</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            These are the categories shown in the site navbar (BAGS, SHOES, ACCESSORIES, CLOTHING &rarr; CATEGORIES column).
            Product counts are products assigned directly to that category.
          </p>
        </div>
        <SyncSiteCategoriesButton />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {structure.map((parent) => (
          <div key={parent.slug} className="rounded-lg border border-gray-200 bg-gray-50/60 p-3">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-1">
              {parent.exists ? (
                <Link
                  href={`/admin/categories/${parent._id}/edit`}
                  className="text-xs font-bold tracking-[0.15em] text-gray-900 hover:text-indigo-700"
                >
                  {parent.navLabel}
                </Link>
              ) : (
                <span className="text-xs font-bold tracking-[0.15em] text-red-600">{parent.navLabel} (missing)</span>
              )}
              <a
                href={parent.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-indigo-600 hover:underline"
              >
                View on site &rarr;
              </a>
            </div>
            <ul className="divide-y divide-gray-100">
              {parent.children.map((child) => (
                <ChildRow key={child.slug} item={child} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

