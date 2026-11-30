'use client';

import { useEffect, useState } from 'react';
import Icon from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';

const DISMISSED_STORAGE_KEY = 'farmfresh_dismissed_notifications';

function readDismissedIds() {
  try {
    const raw = localStorage.getItem(DISMISSED_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AnnouncementBanner() {
  const { user } = useAuth();
  const [banner, setBanner] = useState(null);
  const [maintenance, setMaintenance] = useState(false);
  const [dismissedIds, setDismissedIds] = useState(() =>
    typeof window !== 'undefined' ? readDismissedIds() : []
  );

  useEffect(() => {
    let cancelled = false;
    fetch('/api/announcements', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setMaintenance(Boolean(data?.settings?.maintenanceMode));
        const list = Array.isArray(data?.notifications) ? data.notifications : [];
        const audience =
          user?.accountType === 'farmer'
            ? 'farmers'
            : user?.accountType === 'customer'
            ? 'customers'
            : 'all';
        const storedDismissed = readDismissedIds();
        const matching = list.find(
          (n) => (n.target === 'all' || n.target === audience) && !storedDismissed.includes(n.id)
        );
        setBanner(matching || null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleDismiss = (id) => {
    setDismissedIds((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id].slice(-50);
      try {
        localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setBanner(null);
  };

  const showAnnouncement = banner && !dismissedIds.includes(banner.id);
  if (!maintenance && !showAnnouncement) return null;

  return (
    <div className="w-full">
      {maintenance && (
        <div className="bg-rose-600 text-white text-xs sm:text-sm py-2.5 px-4 text-center font-bold flex items-center justify-center gap-2">
          <Icon name="warning" className="w-4 h-4 shrink-0" />
          <span>Platform Maintenance Mode is active — checkout is temporarily paused while updates complete.</span>
        </div>
      )}
      {showAnnouncement && (
        <div
          className={`text-xs sm:text-sm py-2.5 px-4 border-b ${
            banner.type === 'alert'
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : banner.type === 'system'
              ? 'bg-slate-900 border-slate-800 text-white'
              : 'bg-[#e5f7e8] border-[#155d38]/15 text-[#032515]'
          }`}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Icon
                name={banner.type === 'alert' ? 'warning' : banner.type === 'system' ? 'settings' : 'megaphone'}
                className="w-4 h-4 shrink-0"
              />
              <p className="truncate">
                <strong className="font-black">{banner.title}:</strong> {banner.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDismiss(banner.id)}
              className="p-1 opacity-70 hover:opacity-100 shrink-0"
              aria-label="Dismiss announcement"
              title="Dismiss notification"
            >
              <Icon name="close" className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
