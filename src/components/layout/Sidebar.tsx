"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  KanbanSquare,
  BarChart3,
  LogOut,
  ChevronLeft,
  ChevronRight,
  UsersRound,
  CheckCircle,
  XCircle,
  Building2,
  Settings,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useState } from "react";

export function Sidebar() {
  const pathname = usePathname();
  const { logout, user, isAdmin } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Leads", href: "/leads", icon: Users },
    { name: "Converted Leads", href: "/converted", icon: CheckCircle },
    { name: "Lost Leads", href: "/lost", icon: XCircle },
    { name: "Showrooms", href: "/showrooms", icon: Building2, adminOnly: true },
    { name: "Managers", href: "/managers", icon: UsersRound, adminOnly: true },
    { name: "Salesmen", href: "/salesmen", icon: UsersRound, adminOnly: true },
    { name: "Pipeline", href: "/pipeline", icon: KanbanSquare },
    { name: "Reports", href: "/reports", icon: BarChart3, adminOnly: true },
    { name: "Settings", href: "/settings", icon: Settings, adminOnly: true },
  ];

  return (
    <div
      className={cn(
        "flex h-screen flex-col bg-[#292f4c] text-white transition-all duration-300 relative",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center px-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 shrink-0 flex items-center justify-center bg-white rounded-lg p-1 shadow-lg shadow-black/10">
            <img src="https://capitalbaths.com/public/assets/img/logo.png" alt="Laveso Leads" className="w-full h-full object-contain" />
          </div>
          {!collapsed && (
            <span className="font-bold text-lg tracking-tight animate-fadeIn">
              Laveso Leads
            </span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
        {navigation.map((item) => {
          if (item.adminOnly && !isAdmin) return null;

          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 relative",
                isActive
                  ? "bg-[#6161ff] text-white shadow-lg shadow-[#6161ff]/25"
                  : "text-gray-300 hover:bg-white/8 hover:text-white"
              )}
            >
              <item.icon
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  isActive ? "text-white" : "text-gray-400 group-hover:text-white",
                  collapsed ? "" : "mr-3"
                )}
              />
              {!collapsed && <span>{item.name}</span>}
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-white rounded-r-full" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User + Logout */}
      <div className="p-3 border-t border-white/10">
        {!collapsed && user && (
          <div className="flex items-center gap-3 px-2 py-2 mb-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-xs font-bold shrink-0">
              {user.firstName?.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-gray-400 capitalize">
                {user.role.replace("_", " ").toLowerCase()}
              </p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className={cn(
            "w-full group flex items-center rounded-lg px-3 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10 hover:text-red-200 transition-colors",
          )}
        >
          <LogOut className={cn("h-5 w-5 text-red-400 group-hover:text-red-300 shrink-0", collapsed ? "" : "mr-3")} />
          {!collapsed && "Log out"}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 h-6 w-6 rounded-full bg-[#292f4c] border-2 border-[#e6e9ef] flex items-center justify-center text-white hover:bg-[#6161ff] transition-colors z-10"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>
    </div>
  );
}
