'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SyncSiteCategoriesButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [isError, setIsError] = useState(false);

  async function handleSync() {
    setLoading(true);
    setMessage(null);
    setIsError(false);
    try {
      let res = await fetch('/api/admin/categories/sync', { method: 'POST' });
      if (res.status === 401) {
        const refresh = await fetch('/api/auth/refresh', { method: 'POST' });
        if (refresh.ok) res = await fetch('/api/admin/categories/sync', { method: 'POST' });
      }
      const json = await res.json();
      if (!res.ok) {
        setIsError(true);
        setMessage(json.error || 'Sync failed');
        return;
      }
      const { created, reparented, activated } = json.data;
      setMessage(
        `Created ${created.length}, fixed parent ${reparented.length}, re-activated ${activated.length}.`
      );
      router.refresh();
    } catch {
      setIsError(true);
      setMessage('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleSync}
        disabled={loading}
        className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
      >
        {loading ? 'Syncing...' : 'Add Missing to Database'}
      </button>
      {message && (
        <span className={`text-[11px] ${isError ? 'text-red-600' : 'text-emerald-700'}`}>{message}</span>
      )}
    </div>
  );
}

