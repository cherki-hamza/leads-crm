"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { STATUS_CONFIG, SOURCES, LOST_REASONS, formatCurrency, formatDate } from "@/lib/utils";
import { Download, BarChart3, TrendingUp, AlertTriangle, Users, MapPin } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

export default function ReportsPage() {
  const { isAdmin, isStaff } = useAuth();
  const [salesPerf, setSalesPerf] = useState<any[]>([]);
  const [conversionReport, setConversionReport] = useState<any>(null);
  const [lostReport, setLostReport] = useState<any>(null);
  const [priceSensitivity, setPriceSensitivity] = useState<any>(null);
  const [showroomPerf, setShowroomPerf] = useState<any[]>([]);
  
  const [showrooms, setShowrooms] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);
  
  const [filterShowroom, setFilterShowroom] = useState("");
  const [filterManager, setFilterManager] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeReport, setActiveReport] = useState("sales");

  useEffect(() => {
    if (!isStaff) return;
    const fetchReports = async () => {
      setLoading(true);
      try {
        const params = { showroomId: filterShowroom, managerId: filterManager };
        const query = new URLSearchParams(params).toString();
        
        const [salesRes, convRes, lostRes, priceRes, ...rest] = await Promise.all([
          api.get(`/reports/sales-performance?${query}`),
          api.get(`/reports/lead-conversion?${query}`),
          api.get(`/reports/lost-reasons?${query}`),
          api.get(`/dashboard/price-sensitivity?${query}`),
          ...(isAdmin ? [api.get("/reports/showroom-performance")] : []),
        ]);
        setSalesPerf(salesRes.data);
        setConversionReport(convRes.data);
        setLostReport(lostRes.data);
        setPriceSensitivity(priceRes.data);
        if (isAdmin && rest[0]) setShowroomPerf(rest[0].data);
      } catch (error) {
        console.error("Error fetching reports:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [isStaff, isAdmin, filterShowroom, filterManager]);

  useEffect(() => {
    if (isAdmin) {
      api.get("/showrooms").then(r => setShowrooms(r.data)).catch(() => {});
      api.get("/users?role=MANAGER").then(r => setManagers(r.data)).catch(() => {});
    }
  }, [isAdmin]);

  const handleExportPDF = async (type: string, params: Record<string, string> = {}) => {
    try {
      const queryString = new URLSearchParams({ type, format: 'pdf', ...params }).toString();
      const response = await api.get(`/reports/export?${queryString}`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const filename = params.status ? `report_${type}_${params.status.toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf` : `${type}-report.pdf`;
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Export error:", error);
    }
  };

  const reportTabs = [
    { id: "sales", label: "Sales Performance", icon: Users },
    { id: "conversion", label: "Lead Conversion", icon: TrendingUp },
    { id: "lost", label: "Lost Reasons", icon: AlertTriangle },
    { id: "price", label: "Price Sensitivity", icon: BarChart3 },
    ...(isAdmin ? [{ id: "showroom", label: "Showroom Performance", icon: MapPin }] : []),
  ];

  const COLORS = ["#6161ff", "#00c875", "#fdab3d", "#e2445c", "#579bfc", "#a25ddc", "#ff642e"];

  if (!isStaff) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <p className="text-[#a1a1b5]">Reports are only available for administrators.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#323338]">Reports</h1>
            <p className="text-sm text-[#676879] mt-0.5">Analytics and performance insights</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleExportPDF("leads")}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#e6e9ef] bg-white text-sm font-medium text-[#676879] hover:bg-[#f6f7fb] transition-colors"
            >
              <Download className="h-4 w-4" /> Export Leads PDF
            </button>
            <button
              onClick={() => handleExportPDF("performance")}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6] transition-colors"
            >
              <Download className="h-4 w-4" /> Export Performance PDF
            </button>
          </div>
        </div>

        {/* Global Filters */}
        {isAdmin && (
          <div className="flex gap-4 p-4 bg-white rounded-xl border border-[#e6e9ef] shadow-sm">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#a1a1b5] uppercase tracking-wider mb-2">Filter by Showroom</label>
              <select 
                value={filterShowroom} 
                onChange={(e) => setFilterShowroom(e.target.value)}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white"
              >
                <option value="">All Showrooms</option>
                {showrooms.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#a1a1b5] uppercase tracking-wider mb-2">Filter by Manager</label>
              <select 
                value={filterManager} 
                onChange={(e) => setFilterManager(e.target.value)}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white"
              >
                <option value="">All Managers</option>
                {managers.map(m => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Report Tabs */}
        <div className="flex gap-1 bg-white rounded-xl border border-[#e6e9ef] p-1">
          {reportTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex-1 justify-center ${
                activeReport === tab.id
                  ? "bg-[#6161ff] text-white shadow-lg shadow-[#6161ff]/20"
                  : "text-[#676879] hover:bg-[#f6f7fb]"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-80 rounded-xl bg-white animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Sales Performance */}
            {activeReport === "sales" && (
              <div className="space-y-6">
                <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-[#323338] mb-4">Salesperson Performance</h3>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={salesPerf}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#676879" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                      <Bar dataKey="totalLeads" fill="#6161ff" name="Total Leads" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="convertedLeads" fill="#00c875" name="Converted" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="lostLeads" fill="#df2f4a" name="Lost" radius={[4, 4, 0, 0]} />
                      <Legend />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="rounded-xl bg-white border border-[#e6e9ef] overflow-hidden shadow-sm">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-[#f6f7fb] border-b border-[#e6e9ef]">
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Name</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Total</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Active</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Converted</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Lost</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Rate</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Budget</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesPerf?.map((sp: any) => (
                        <tr key={sp.name} className="border-b border-[#f6f7fb] table-row-hover">
                          <td className="px-5 py-3 text-sm font-medium text-[#323338]">{sp.name}</td>
                          <td className="px-5 py-3 text-sm text-[#676879]">{sp.totalLeads}</td>
                          <td className="px-5 py-3 text-sm text-[#676879]">{sp.activeLeads}</td>
                          <td className="px-5 py-3 text-sm text-[#00c875] font-medium">{sp.convertedLeads}</td>
                          <td className="px-5 py-3 text-sm text-[#df2f4a] font-medium">{sp.lostLeads}</td>
                          <td className="px-5 py-3 text-sm font-semibold text-[#323338]">{sp.conversionRate}%</td>
                          <td className="px-5 py-3 text-sm text-[#676879]">{formatCurrency(sp.totalBudget)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Lead Conversion */}
            {activeReport === "conversion" && conversionReport && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm text-center">
                    <p className="text-3xl font-bold text-[#323338]">{conversionReport.totalLeads}</p>
                    <p className="text-sm text-[#a1a1b5] mt-1">Total Leads</p>
                  </div>
                  <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm text-center">
                    <p className="text-3xl font-bold text-[#00c875]">{conversionReport.convertedLeads}</p>
                    <p className="text-sm text-[#a1a1b5] mt-1">Converted</p>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-[#323338] mb-4">Conversion by Source</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={conversionReport?.bySource || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" />
                      <XAxis dataKey="source" tick={{ fontSize: 11, fill: "#676879" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                      <Bar dataKey="total" fill="#6161ff" name="Total" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="converted" fill="#00c875" name="Converted" radius={[4, 4, 0, 0]} />
                      <Legend />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Lost Reasons */}
            {activeReport === "lost" && lostReport && (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <button
                    onClick={() => handleExportPDF("leads", { status: "LOST" })}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#df2f4a] text-sm font-semibold text-white hover:bg-[#c92a42] transition-colors shadow-sm"
                  >
                    <Download className="h-4 w-4" /> Export Lost Leads PDF
                  </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-[#323338] mb-4">Lost Reasons Distribution</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={lostReport?.byReason || []}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          dataKey="count"
                          nameKey="reason"
                          paddingAngle={3}
                          stroke="none"
                        >
                          {lostReport?.byReason?.map((entry: any, index: number) => (
                            <Cell key={entry.reason} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }}
                          formatter={(value: any, name: any) => [value, LOST_REASONS[name] || name]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap gap-3 mt-2 justify-center">
                      {lostReport?.byReason?.map((d: any, i: number) => (
                        <div key={d.reason} className="flex items-center gap-1.5">
                          <div className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                          <span className="text-xs text-[#676879]">{LOST_REASONS[d.reason] || d.reason} ({d.count})</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-[#323338] mb-4">Lost Leads Summary</h3>
                    <div className="space-y-3">
                      {lostReport?.byReason?.map((r: any) => (
                        <div key={r.reason} className="flex items-center justify-between p-3 rounded-lg bg-[#f6f7fb]">
                          <div>
                            <p className="text-sm font-medium text-[#323338]">{LOST_REASONS[r.reason] || r.reason}</p>
                            <p className="text-xs text-[#a1a1b5]">{r.percentage}% of lost leads</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-[#323338]">{r.count}</p>
                            <p className="text-xs text-[#a1a1b5]">{formatCurrency(r.totalBudget)} lost</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Price Sensitivity */}
            {activeReport === "price" && priceSensitivity && (
              <div className="space-y-6">
                <div className="rounded-xl bg-gradient-to-r from-[#ff642e]/10 to-[#e2445c]/10 border border-[#ff642e]/20 p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-xl bg-[#ff642e] flex items-center justify-center">
                      <AlertTriangle className="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-[#323338]">{priceSensitivity.total}</p>
                      <p className="text-sm text-[#676879]">Leads lost due to pricing</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-[#323338] mb-4">By Salesperson</h3>
                    {priceSensitivity.bySalesperson?.length > 0 ? (
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={priceSensitivity.bySalesperson} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                          <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#676879" }} width={100} />
                          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                          <Bar dataKey="count" fill="#ff642e" radius={[0, 6, 6, 0]} barSize={24} name="Price Sensitive" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-sm text-[#a1a1b5] text-center py-8">No data</p>
                    )}
                  </div>

                  <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-[#323338] mb-4">Monthly Trend</h3>
                    {priceSensitivity.monthlyTrend?.length > 0 ? (
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={priceSensitivity.monthlyTrend}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" />
                          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#676879" }} />
                          <YAxis tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                          <Bar dataKey="count" fill="#e2445c" radius={[4, 4, 0, 0]} name="Price Sensitive Leads" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-sm text-[#a1a1b5] text-center py-8">No data</p>
                    )}
                  </div>
                </div>

                {/* Price sensitive leads list */}
                <div className="rounded-xl bg-white border border-[#e6e9ef] overflow-hidden shadow-sm">
                  <div className="px-5 py-3 border-b border-[#e6e9ef] bg-[#f6f7fb]">
                    <h3 className="text-sm font-semibold text-[#323338]">Price-Sensitive Leads</h3>
                  </div>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#e6e9ef]">
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879]">Customer</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879]">Budget</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879]">Assigned To</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879]">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {priceSensitivity.leads?.map((lead: any) => (
                        <tr key={lead.id} className="border-b border-[#f6f7fb] table-row-hover">
                          <td className="px-5 py-3 text-sm font-medium text-[#323338]">{lead.customerName}</td>
                          <td className="px-5 py-3 text-sm text-[#676879]">{formatCurrency(lead.budget)}</td>
                          <td className="px-5 py-3 text-sm text-[#676879]">
                            {lead.assignedTo ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}` : "-"}
                          </td>
                          <td className="px-5 py-3 text-xs text-[#a1a1b5]">{formatDate(lead.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Showroom Performance (Admins Only) */}
            {activeReport === "showroom" && isAdmin && (
              <div className="space-y-6">
                <div className="rounded-xl bg-white border border-[#e6e9ef] p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-[#323338] mb-4">Showroom Comparison</h3>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={showroomPerf}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6e9ef" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#676879" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#a1a1b5" }} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e6e9ef" }} />
                      <Bar dataKey="totalLeads" fill="#6161ff" name="Total Leads" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="convertedLeads" fill="#00c875" name="Converted" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="lostLeads" fill="#df2f4a" name="Lost" radius={[4, 4, 0, 0]} />
                      <Legend />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="rounded-xl bg-white border border-[#e6e9ef] overflow-hidden shadow-sm">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-[#f6f7fb] border-b border-[#e6e9ef]">
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Showroom Name</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Total Leads</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Converted</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Lost</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Conv. Rate</th>
                        <th className="px-5 py-3 text-left text-xs font-semibold text-[#676879] uppercase">Total Budget</th>
                      </tr>
                    </thead>
                    <tbody>
                      {showroomPerf?.map((sr: any) => (
                        <tr key={sr.name} className="border-b border-[#f6f7fb] table-row-hover">
                          <td className="px-5 py-3 text-sm font-medium text-[#323338]">{sr.name}</td>
                          <td className="px-5 py-3 text-sm text-[#676879]">{sr.totalLeads}</td>
                          <td className="px-5 py-3 text-sm text-[#00c875] font-medium">{sr.convertedLeads}</td>
                          <td className="px-5 py-3 text-sm text-[#df2f4a] font-medium">{sr.lostLeads}</td>
                          <td className="px-5 py-3 text-sm font-semibold text-[#323338]">{sr.conversionRate}%</td>
                          <td className="px-5 py-3 text-sm text-[#676879]">{formatCurrency(sr.totalBudget)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
