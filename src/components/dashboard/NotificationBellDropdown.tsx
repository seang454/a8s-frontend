"use client";

import { useState, useRef, useEffect } from "react";
import { Bell } from "lucide-react";
import { useNotificationCenter } from "@/components/providers/NotificationProvider";
import { NotificationActivityFeed } from "@/components/dashboard/workspace-pages/NotificationsSections";
import { borderRadius } from "@/styles/border";

export function NotificationBellDropdown() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { notifications } = useNotificationCenter();

  // Sort and limit notifications to the most recent 10 for the dropdown
  const recentNotifications = [...notifications]
    .sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime())
    .slice(0, 10);

  const hasUnread = notifications.length > 0;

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
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="relative inline-flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/5"
        style={{
          width: 44,
          height: 44,
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          background: dropdownOpen ? "var(--dashboard-panel-soft)" : "var(--dashboard-panel)",
          color: dropdownOpen ? "var(--dashboard-text)" : "var(--dashboard-muted)",
        }}
        aria-label="Notifications"
      >
        <Bell size={20} />
        {hasUnread && (
          <span 
            className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-[var(--dashboard-panel)]"
          />
        )}
      </button>

      {dropdownOpen && (
        <div
          className="absolute right-0 top-full mt-2 z-50 overflow-hidden shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
          style={{
            width: 480,
            maxHeight: 500,
            display: "flex",
            flexDirection: "column",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
          }}
        >
          <div 
            className="flex items-center justify-between p-4 border-b border-[var(--dashboard-border)]"
            style={{ background: "var(--dashboard-panel-soft)" }}
          >
            <h3 className="m-0 type-body-strong" style={{ fontSize: 16 }}>Recent Notifications</h3>
          </div>
          
          <div className="p-4 overflow-y-auto overflow-x-hidden flex-1">
            {recentNotifications.length > 0 ? (
              <NotificationActivityFeed entries={recentNotifications} />
            ) : (
              <div className="py-8 text-center">
                <p className="type-body-sm m-0" style={{ color: "var(--dashboard-muted)", fontSize: 16 }}>
                  No recent activity
                </p>
              </div>
            )}
          </div>
          
          <div className="p-3 border-t border-[var(--dashboard-border)] bg-[var(--dashboard-panel-soft)] text-center">
            <a 
              href="/notifications" 
              className="type-body-sm hover:underline"
              style={{ color: "var(--primary)", fontSize: 14, fontWeight: "bold" }}
            >
              View all notifications
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
