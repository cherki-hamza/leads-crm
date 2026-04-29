"use client";

import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import { Bell, Search, Check, ExternalLink } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { formatDateTime } from "@/lib/utils";
import { useRouter } from "next/navigation";

export function TopNav() {
  const { user } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="flex h-16 items-center justify-between border-b border-[#e6e9ef] bg-white px-6 z-10">
      {/* Search */}
      <div className="flex flex-1 items-center">
        <div className="w-full max-w-md">
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 left-3 h-full w-4 text-[#a1a1b5]" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="block w-full rounded-lg border border-[#e6e9ef] bg-[#f6f7fb] py-2 pl-10 pr-4 text-sm text-[#323338] placeholder:text-[#a1a1b5] transition-colors focus:bg-white"
              placeholder="Search leads, tasks..."
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg text-[#676879] hover:bg-[#f6f7fb] hover:text-[#323338] transition-colors"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-5 w-5 flex items-center justify-center rounded-full bg-[#e2445c] text-[10px] font-bold text-white animate-scaleIn">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-12 w-96 bg-white rounded-xl shadow-2xl border border-[#e6e9ef] z-50 animate-scaleIn overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#e6e9ef]">
                <h3 className="font-semibold text-[#323338]">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-[#6161ff] hover:text-[#5050e6] font-medium flex items-center gap-1"
                  >
                    <Check className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.filter(n => !n.readStatus).length === 0 ? (
                  <div className="py-12 text-center text-[#a1a1b5]">
                    <Bell className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">You're all caught up!</p>
                  </div>
                ) : (
                  notifications.filter(n => !n.readStatus).slice(0, 15).map((notif) => (
                    <div
                      key={notif.id}
                      className={`px-4 py-3 border-b border-[#f6f7fb] hover:bg-[#f6f7fb] cursor-pointer transition-colors ${
                        !notif.readStatus ? "bg-[#f0f0ff]" : ""
                      }`}
                        onClick={() => {
                        if (notif.type !== 'ASSIGNMENT') {
                          markAsRead(notif.id);
                        }
                        if (notif.leadId) {
                          router.push(`/leads/${notif.leadId}`);
                        }
                        setShowNotifications(false);
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#323338] truncate">
                            {notif.title}
                          </p>
                          <p className="text-xs text-[#676879] mt-0.5 line-clamp-2">
                            {notif.message}
                          </p>
                          <p className="text-[10px] text-[#a1a1b5] mt-1">
                            {formatDateTime(notif.createdAt)}
                          </p>
                        </div>
                        {!notif.readStatus && (
                          <div className="h-2 w-2 rounded-full bg-[#6161ff] mt-1.5 shrink-0" />
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-[#e6e9ef]" />

        {/* User */}
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-xs font-bold">
            {user?.firstName?.charAt(0)}
          </div>
          <div className="hidden lg:block">
            <p className="text-sm font-medium text-[#323338]">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-[#a1a1b5] capitalize">
              {user?.role?.replace("_", " ").toLowerCase()}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
