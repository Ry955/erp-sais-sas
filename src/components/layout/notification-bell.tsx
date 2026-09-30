"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface NotificationItem {
  id:        string;
  type:      string;
  title:     string;
  message:   string;
  read:      boolean;
  createdAt: string;
  data?:     { transferId?: string; receptionId?: string } | null;
}

const TYPE_COLORS: Record<string, string> = {
  TRANSFER_PENDING:          "bg-orange-100 text-orange-700",
  TRANSFER_VALIDATED:        "bg-green-100 text-green-700",
  TRANSFER_REFUSED:          "bg-red-100 text-red-700",
  STOCK_TRANSFER_PENDING:    "bg-blue-100 text-blue-700",
  STOCK_TRANSFER_VALIDATED:  "bg-green-100 text-green-700",
  STOCK_TRANSFER_SHIPPED:    "bg-purple-100 text-purple-700",
  RECEPTION_PENDING:         "bg-yellow-100 text-yellow-700",
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1)  return "À l'instant";
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h}h`;
  return `Il y a ${Math.floor(h / 24)}j`;
}

function notifUrl(type: string, data?: NotificationItem["data"]): string | null {
  if (type.startsWith("TRANSFER") || type.startsWith("STOCK_TRANSFER")) {
    return data?.transferId ? `/transferts/${data.transferId}` : "/transferts";
  }
  if (type.startsWith("RECEPTION")) {
    return data?.receptionId ? `/achats/reception/${data.receptionId}` : "/achats/reception";
  }
  return null;
}

export function NotificationBell() {
  const [open,  setOpen]  = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json() as { count: number; items: NotificationItem[] };
      setCount(data.count);
      setItems(data.items);
    } catch {
      // silently fail — network error shouldn't crash the UI
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleMarkAllRead() {
    await fetch("/api/notifications", { method: "POST" });
    setCount(0);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  async function handleNotifClick(notif: NotificationItem) {
    if (!notif.read) {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notif.id }),
      });
      setItems(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
      setCount(prev => Math.max(0, prev - 1));
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
      >
        <Bell size={18} className="text-gray-500" />
        {count > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 top-10 w-80 bg-white rounded-xl border border-gray-200 shadow-lg z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <p className="font-semibold text-sm text-gray-800">Notifications</p>
            <div className="flex items-center gap-1">
              {count > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-gray-500 h-7 gap-1"
                  onClick={handleMarkAllRead}
                >
                  <CheckCheck size={13} />
                  Tout lire
                </Button>
              )}
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(false)}>
                <X size={14} />
              </Button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
            {items.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-400">
                Aucune notification
              </div>
            ) : (
              items.map((n) => {
                const url = notifUrl(n.type, n.data);
                const className = `px-4 py-3 text-sm transition-colors ${n.read ? "bg-white" : "bg-blue-50"}`;
                const inner = (
                  <div className="flex items-start gap-2">
                    {!n.read && (
                      <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 truncate">{n.title}</p>
                      <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-gray-400 text-[11px] mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium flex-shrink-0 ${TYPE_COLORS[n.type] ?? "bg-gray-100 text-gray-600"}`}>
                      {n.type.split("_")[0]}
                    </span>
                  </div>
                );
                return url ? (
                  <Link
                    key={n.id}
                    href={url}
                    className={`block ${className}`}
                    onClick={() => { handleNotifClick(n); setOpen(false); }}
                  >
                    {inner}
                  </Link>
                ) : (
                  <div
                    key={n.id}
                    className={className}
                    onClick={() => handleNotifClick(n)}
                  >
                    {inner}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
