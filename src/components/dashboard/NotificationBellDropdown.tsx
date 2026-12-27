"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useNotificationCenter } from "@/components/providers/NotificationProvider";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function formatShortWhen(when: string): string {
  if (!when) return "";
  // Strip noisy trailing trigger labels like "· Client UI" or "· System"
  const cleaned = when.split("·")[0]?.trim() || when.trim();
  return cleaned;
}

export function NotificationBellDropdown() {
  const { t } = useDashboardI18n();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { notifications } = useNotificationCenter();

  const recentNotifications = notifications.slice(0, 10);
  const unreadCount = recentNotifications.filter((n) => !readIds.has(n.id)).length;

  const markAllRead = () => {
    setReadIds(new Set(recentNotifications.map((n) => n.id)));
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setDropdownOpen((prev) => !prev)}
        className={`relative inline-flex items-center justify-center transition cursor-pointer ${
          dropdownOpen ? "a8s-glass-elevated text-content" : "a8s-btn-glass text-muted hover:text-content"
        }`}
        style={{
          width: 36,
          height: 36,
          borderRadius: 9999,
        }}
        aria-label={t("Notifications")}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            className="absolute top-2 right-2 h-2 w-2 rounded-full ring-2 ring-[var(--app-surface-solid)]"
            style={{ background: "var(--primary-fill)" }}
          />
        )}
      </button>

      {dropdownOpen && (
        <div
          className="absolute right-0 top-full mt-2.5 z-70 overflow-hidden a8s-pop origin-top-right"
          style={{
            width: "min(360px, calc(100vw - 24px))",
            background: "var(--frost-panel-bg)",
            backdropFilter: "var(--frost-panel-blur)",
            WebkitBackdropFilter: "var(--frost-panel-blur)",
            border: "1px solid var(--glass-panel-border)",
            borderRadius: 16,
            boxShadow: "var(--glass-panel-shadow)",
          }}
        >
          {/* Header — matches Admin System Alerts */}
          <div
            className="flex items-center justify-between px-4 py-3.5"
            style={{ borderBottom: "1px solid var(--app-border)" }}
          >
            <span
              className="font-semibold"
              style={{ fontSize: "0.875rem", color: "var(--app-text)" }}
            >
              {t("Notifications")}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="cursor-pointer select-none font-semibold transition hover:opacity-80"
                style={{ fontSize: "0.75rem", color: "var(--primary)" }}
              >
                {t("Mark all read")}
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto a8s-dropdown-scroll">
            {recentNotifications.length === 0 ? (
              <div
                className="px-4 py-8 text-center"
                style={{ fontSize: "0.8125rem", color: "var(--app-text-muted)" }}
              >
                {t("No recent notifications")}
              </div>
            ) : (
              recentNotifications.map((n) => {
                const isRead = readIds.has(n.id);
                const dotColor = isRead
                  ? "transparent"
                  : n.tone === "alert"
                    ? "#e11d48"
                    : "var(--primary)";

                return (
                  <div
                    key={n.id}
                    onClick={() =>
                      setReadIds((prev) => {
                        const next = new Set(prev);
                        next.add(n.id);
                        return next;
                      })
                    }
                    className="cursor-pointer transition-colors"
                    style={{
                      padding: "13px 16px",
                      borderBottom: "1px solid var(--app-border)",
                      background: isRead
                        ? "transparent"
                        : "rgb(var(--primary-rgb) / 0.07)",
                    }}
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: dotColor }}
                      />
                      <span
                        className="truncate font-semibold"
                        style={{ fontSize: "0.8125rem", color: "var(--app-text)" }}
                      >
                        {t(n.title)}
                      </span>
                      <span
                        className="ml-auto shrink-0"
                        style={{ fontSize: "0.6875rem", color: "var(--app-text-muted)" }}
                      >
                        {t(formatShortWhen(n.when))}
                      </span>
                    </div>
                    {n.body && (
                      <p
                        className="m-0 pl-3.5 break-words"
                        style={{
                          fontSize: "0.75rem",
                          lineHeight: 1.5,
                          color: "var(--app-text-muted)",
                        }}
                      >
                        {n.body}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div
            className="px-4 py-2.5 text-center"
            style={{ borderTop: "1px solid var(--app-border)" }}
          >
            <Link
              href="/notifications"
              onClick={() => setDropdownOpen(false)}
              className="text-xs font-semibold hover:underline"
              style={{ color: "var(--primary)" }}
            >
              {t("View all notifications")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
