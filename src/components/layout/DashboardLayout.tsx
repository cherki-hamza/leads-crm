"use client";

import { useAuth } from "@/context/AuthContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-14 w-14 shrink-0 flex items-center justify-center bg-white rounded-lg p-1.5 shadow-lg shadow-black/10 animate-pulse">
            <img src="https://capitalbaths.com/public/assets/img/logo.png" alt="Laveso Leads" className="w-full h-full object-contain" />
          </div>
          <div className="flex gap-1">
            <div className="h-2 w-2 rounded-full bg-[#6161ff] animate-bounce" style={{ animationDelay: "0ms" }} />
            <div className="h-2 w-2 rounded-full bg-[#6161ff] animate-bounce" style={{ animationDelay: "150ms" }} />
            <div className="h-2 w-2 rounded-full bg-[#6161ff] animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <NotificationProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <TopNav />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </NotificationProvider>
  );
}
