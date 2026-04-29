"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency, STATUS_CONFIG, LOST_REASONS } from "@/lib/utils";
import {
  Users, UserPlus, UserCheck, UserX, TrendingUp,
  Clock, AlertTriangle,
} from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar, Legend,
} from "recharts";

interface KPIs {
  totalLeads: number;
  newLeads: number;
  convertedLeads: number;
  lostLeads: number;
  conversionRate: number;
  pendingAssignments: number;
  priceSensitiveLeads: number;
}

export default function DashboardPage() {
  const { isAdmin, isManager, isStaff } = useAuth();
  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [statusDist, setStatusDist] = useState<any[]>([]);
  const [leadsOverTime, setLeadsOverTime] = useState<any[]>([]);
  const [salesPerf, setSalesPerf] = useState<any[]>([]);
  const [lostReasons, setLostReasons] = useState<any[]>([]);
  const [showroomPerf, setShowroomPerf] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [kpiRes, statusRes, timeRes, lostRes, ...rest] = await Promise.all([
          api.get("/dashboard/kpis"),
          api.get("/dashboard/lead-status-distribution"),
          api.get("/dashboard/leads-over-time"),
          api.get("/dashboard/lost-reasons"),
          ...(isStaff ? [api.get("/dashboard/salesperson-performance")] : []),
          ...(isAdmin ? [api.get("/dashboard/showroom-performance")] : []),
        ]);

        setKpis(kpiRes.data);
        setStatusDist(statusRes.data);
        setLeadsOverTime(timeRes.data);
        setLostReasons(lostRes.data);
        if (isStaff && rest[0]) setSalesPerf(rest[0].data);
        if (isAdmin && rest[1]) setShowroomPerf(rest[1].data);
      } catch (error) {
        console.error("Dashboard error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isAdmin, isStaff]);

  const kpiCards = kpis
    ? [
        { label: "Total Leads", value: kpis.totalLeads, icon: Users, color: "#6161ff", bg: "#e8e8ff" },
        { label: "New Leads", value: kpis.newLeads, icon: UserPlus, color: "#579bfc", bg: "#e8f4ff" },
        { label: "Converted", value: kpis.convertedLeads, icon: UserCheck, color: "#00c875", bg: "#e0f8ed" },
        { label: "Lost", value: kpis.lostLeads, icon: UserX, color: "#df2f4a", bg: "#fde8ec" },
        { label: "Conversion Rate", value: `${kpis.conversionRate}%`, icon: TrendingUp, color: "#fdab3d", bg: "#fff3e0" },
        { label: "Pending Assignments", value: kpis.pendingAssignments, icon: Clock, color: "#a25ddc", bg: "#f0e3ff" },
        { label: "Price Sensitive", value: kpis.priceSensitiveLeads, icon: AlertTriangle, color: "#ff642e", bg: "#fff0e8" },
      ]
    : [];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-6">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="rounded-xl bg-white p-4 animate-pulse">
              <div className="h-8 w-8 rounded-lg bg-gray-100 mb-3" />
              <div className="h-4 w-16 bg-gray-100 rounded mb-2" />
              <div className="h-6 w-12 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-[#323338]">Dashboard</h1>
          <p className="text-sm text-[#676879] mt-1">
            {isAdmin ? "Overview of all team performance across all showrooms" : isManager ? "Overview of your team's performance" : "Your personal performance overview"}
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {kpiCards.map((card, i) => (
            <div
              key={card.label}
              className="rounded-xl bg-white p-4 shadow-sm border border-[#e6e9ef] card-hover animate-fadeIn"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div
                className="h-9 w-9 rounded-lg flex items-center justify-center mb-3"
                style={{ background: card.bg }}
              >
                <card.icon className="h-4.5 w-4.5" style={{ color: card.color }} />
              </div>
              <p className="text-xs text-[#a1a1b5] font-medium">{card.label}</p>
              <p className="text-xl font-bold text-[#323338] mt-0.5">{card.value}</p>
            </div>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Lead Status Distribution */}
          <div className="rounded-xl bg-white p-6 shadow-sm border border-[#e6e9ef] animate-fadeIn">
            <h3 className="text-lg font-semibold text-[#323338] mb-4">Lead Status Distribution</h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={statusDist?.filter((d: any) => d.count > 0) || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="count"
                  nameKey="status"
                  paddingAngle={3}
                  stroke="none"
                >
                  {statusDist?.map((entry: any) => (
                    <Cell key={entry.status} fill={STATUS_CONFIG[entry.status]?.color || "#ccc"} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
                  formatter={(value: any, name: any) => [value, STATUS_CONFIG[name]?.label || name]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 mt-2 justify-center">
              {statusDist?.filter((d: any) => d.count > 0).map((d: any) => (
                <div key={d.status} className="flex items-center gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_CONFIG[d.status]?.color || '#ccc' }} />
                  <span className="text-xs text-[#676879]">{STATUS_CONFIG[d.status]?.label || d.status} ({d.count})</span>
                </div>
              ))}
            </div>
          </div>

          {/* Leads Over Time */}
          <div className="rounded-xl bg-white p-6 shadow-sm border border-[#e6e9ef] animate-fadeIn">
            <h3 className="text-lg font-semibold text-[#323338] mb-4">Leads Over Time</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={leadsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#a1a1b5" }} tickFormatter={(t) => t.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                <Line type="monotone" dataKey="total" stroke="#6161ff" strokeWidth={2.5} dot={{ r: 4 }} name="Total" />
                <Line type="monotone" dataKey="converted" stroke="#00c875" strokeWidth={2} dot={{ r: 3 }} name="Converted" />
                <Line type="monotone" dataKey="lost" stroke="#df2f4a" strokeWidth={2} dot={{ r: 3 }} name="Lost" />
                <Legend />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Showroom Performance (Admin only) */}
          {isAdmin && (
            <div className="rounded-xl bg-white p-6 shadow-sm border border-[#e6e9ef] animate-fadeIn">
              <h3 className="text-lg font-semibold text-[#323338] mb-4">Showroom Performance</h3>
              {showroomPerf.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                   <BarChart data={showroomPerf}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#676879" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                    <Bar dataKey="totalLeads" fill="#6161ff" radius={[4, 4, 0, 0]} name="Total Leads" barSize={28} />
                    <Bar dataKey="convertedLeads" fill="#00c875" radius={[4, 4, 0, 0]} name="Converted" barSize={28} />
                    <Bar dataKey="lostLeads" fill="#df2f4a" radius={[4, 4, 0, 0]} name="Lost" barSize={28} />
                    <Legend />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[280px] flex items-center justify-center text-[#a1a1b5] text-sm">No showroom data</div>
              )}
            </div>
          )}

          {/* Salesperson Performance (Admin/Manager) */}
          {isStaff && (
            <div className={`rounded-xl bg-white p-6 shadow-sm border border-[#e6e9ef] animate-fadeIn ${!isAdmin ? 'lg:col-span-2' : ''}`}>
              <h3 className="text-lg font-semibold text-[#323338] mb-4">
                {isAdmin ? "Salesperson Performance" : "My Team Performance"}
              </h3>
              {salesPerf.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={salesPerf}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#676879" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                    <Bar dataKey="totalLeads" fill="#6161ff" radius={[4, 4, 0, 0]} name="Total Leads" barSize={28} />
                    <Bar dataKey="converted" fill="#00c875" radius={[4, 4, 0, 0]} name="Converted" barSize={28} />
                    <Bar dataKey="lost" fill="#df2f4a" radius={[4, 4, 0, 0]} name="Lost" barSize={28} />
                    <Legend />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[280px] flex items-center justify-center text-[#a1a1b5] text-sm">No performance data</div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
