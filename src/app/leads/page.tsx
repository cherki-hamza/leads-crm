"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Pagination } from "@/components/ui/Pagination";
import { STATUS_CONFIG, SOURCES, LOST_REASONS, formatDate, formatCurrency } from "@/lib/utils";
import { useRouter } from "next/navigation";
import {
  Plus, Search, Filter, ChevronDown, X, Download,
  Eye, Trash2, UserPlus, Edit2,
} from "lucide-react";
import { LostReasonModal } from "@/components/modals/LostReasonModal";
import { EditLeadModal } from "@/components/modals/EditLeadModal";
import { LanguageTagInput } from "@/components/ui/LanguageTagInput";

export default function LeadsPage() {
  const { user, isAdmin, isManager, isStaff } = useAuth();
  const router = useRouter();
  const [leads, setLeads] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ next_cursor: null, prev_cursor: null, has_more: false, total: 0, limit: 12 });
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [isFetchingPage, setIsFetchingPage] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [lostReasonFilter, setLostReasonFilter] = useState("");
  const [priceSensitive, setPriceSensitive] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [salespersons, setSalespersons] = useState<any[]>([]);
  const [assignFilter, setAssignFilter] = useState("");
  const [lostModalLeadId, setLostModalLeadId] = useState("");
  const [editingLead, setEditingLead] = useState<any>(null);
  const [showrooms, setShowrooms] = useState<any[]>([]);
  const [showroomFilter, setShowroomFilter] = useState("");
  const [createImages, setCreateImages] = useState<File[]>([]);

  // Create lead form
  const [newLead, setNewLead] = useState({
    customerName: "", phone: "", email: "", projectType: "",
    location: "", budget: "", source: "OTHER", languages: [] as string[],
    showroomId: ""
  });

  const fetchLeads = async (cursor: string | null = null, newPage?: number) => {
    if (!cursor) setLoading(true);
    else setIsFetchingPage(true);
    
    if (newPage) setCurrentPage(newPage);
    else if (!cursor) setCurrentPage(1);

    try {
      const params: any = { limit: 12 };
      if (cursor) params.cursor = cursor;
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (sourceFilter) params.source = sourceFilter;
      if (lostReasonFilter) params.lostReason = lostReasonFilter;
      if (priceSensitive) params.priceSensitive = "true";
      if (assignFilter) params.assignedToId = assignFilter;
      if (showroomFilter) params.showroomId = showroomFilter;
      
      // Default to excluding CONVERTED and LOST unless a specific status filter is active
      if (!statusFilter) {
        params.excludeStatuses = "CONVERTED,LOST";
      }

      const res = await api.get("/leads", { params });
      setLeads(res.data.data);
      setMeta(res.data.meta);
    } catch (error) {
      console.error("Error fetching leads:", error);
    } finally {
      setLoading(false);
      setIsFetchingPage(false);
    }
  };

  useEffect(() => {
    fetchLeads();
    if (isStaff) {
      api.get("/users/salespersons").then((r) => setSalespersons(r.data)).catch(() => {});
      api.get("/showrooms").then((r) => setShowrooms(r.data)).catch(() => {});
    }
  }, [isStaff]);

  useEffect(() => {
    const timer = setTimeout(() => fetchLeads(), 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter, sourceFilter, lostReasonFilter, priceSensitive, assignFilter, showroomFilter]);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post("/leads", newLead);
      const created = res.data;
      if (createImages.length > 0 && created?.id) {
        const fd = new FormData();
        createImages.forEach((f) => fd.append("images[]", f));
        await api.post(`/leads/${created.id}/images`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      }
      setShowCreateModal(false);
      setNewLead({ customerName: "", phone: "", email: "", projectType: "", location: "", budget: "", source: "OTHER", languages: [], showroomId: "" });
      setCreateImages([]);
      fetchLeads();
    } catch (error) {
      console.error("Error creating lead:", error);
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!confirm("Are you sure you want to delete this lead?")) return;
    try {
      await api.delete(`/leads/${id}`);
      fetchLeads();
    } catch (error) {
      console.error("Error deleting lead:", error);
    }
  };

  const handleStatusChange = async (leadId: string, newStatus: string) => {
    if (newStatus === "LOST") {
      setLostModalLeadId(leadId);
      return;
    }
    try {
      await api.put(`/leads/${leadId}`, { status: newStatus });
      fetchLeads();
    } catch (error) {
      console.error(error);
    }
  };

  const handleLostSuccess = (leadId: string, reason: string) => {
    fetchLeads();
  };

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  const clearFilters = () => {
    setStatusFilter("");
    setSourceFilter("");
    setLostReasonFilter("");
    setPriceSensitive(false);
    setAssignFilter("");
    setShowroomFilter("");
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map(l => l.id));
    }
  };

  const toggleSelectLead = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleExport = async (format: string) => {
    try {
      setIsExporting(true);
      const params: any = { format };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (sourceFilter) params.source = sourceFilter;
      if (lostReasonFilter) params.lostReason = lostReasonFilter;
      if (priceSensitive) params.priceSensitive = "true";
      if (assignFilter) params.assignedToId = assignFilter;
      if (!statusFilter) params.excludeStatuses = "CONVERTED,LOST";
      
      if (selectedIds.length > 0) {
        params.ids = selectedIds.join(",");
      }

      const response = await api.get("/leads/export", {
        params,
        responseType: "blob",
      });

      // Create a URL for the blob
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      
      // Get filename from header or use default
      const date = new Date().toISOString().split("T")[0];
      const extension = format === "excel" ? "xlsx" : format === "word" ? "docx" : format;
      link.setAttribute("download", `leads_export_${date}.${extension}`);
      
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
      alert("Failed to export leads. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const hasFilters = statusFilter || sourceFilter || lostReasonFilter || priceSensitive || assignFilter || showroomFilter;

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#323338]">Leads</h1>
          </div>
          {isStaff && (
            <button
              onClick={() => {
                setShowCreateModal(true);
                if (isManager && user) {
                  setNewLead(prev => ({ ...prev, showroomId: user.showroomId || "" }));
                }
              }}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#6161ff] to-[#7c4dff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6161ff]/25 hover:shadow-[#6161ff]/40 transition-all"
            >
              <Plus className="h-4 w-4" />
              New Lead
            </button>
          )}
        </div>

        {/* Search + Filters */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#a1a1b5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads..."
              className="w-full rounded-lg border border-[#e6e9ef] bg-white pl-10 pr-4 py-2 text-sm"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              showFilters || hasFilters
                ? "border-[#6161ff] bg-[#e8e8ff] text-[#6161ff]"
                : "border-[#e6e9ef] bg-white text-[#676879] hover:bg-[#f6f7fb]"
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {hasFilters && (
              <span className="h-5 w-5 rounded-full bg-[#6161ff] text-white text-[10px] flex items-center justify-center">
                {[statusFilter, sourceFilter, lostReasonFilter, priceSensitive, assignFilter, showroomFilter].filter(Boolean).length}
              </span>
            )}
          </button>
          {hasFilters && (
            <button onClick={clearFilters} className="text-sm text-[#a1a1b5] hover:text-[#676879] flex items-center gap-1">
              <X className="h-3 w-3" /> Clear
            </button>
          )}

          <div className="flex-1" />

          {/* Export Dropdown */}
          <div className="relative group/export">
            <button className="flex items-center gap-2 rounded-lg border border-[#e6e9ef] bg-white px-3 py-2 text-sm font-medium text-[#676879] hover:bg-[#f6f7fb] hover:border-[#6161ff] hover:text-[#6161ff] transition-all">
              <Download className="h-4 w-4" />
              Export {selectedIds.length > 0 ? `(${selectedIds.length})` : ""}
              <ChevronDown className="h-4 w-4" />
            </button>
            <div className="absolute right-0 mt-1 w-48 rounded-xl bg-white border border-[#e6e9ef] shadow-xl opacity-0 invisible group-hover/export:opacity-100 group-hover/export:visible transition-all z-20 overflow-hidden">
              <button 
                onClick={() => handleExport("excel")}
                className="w-full text-left px-4 py-2.5 text-sm text-[#323338] hover:bg-[#f6f7fb] hover:text-[#6161ff] flex items-center gap-2"
              >
                <div className="h-2 w-2 rounded-full bg-green-500" /> Excel (.xlsx)
              </button>
              <button 
                onClick={() => handleExport("csv")}
                className="w-full text-left px-4 py-2.5 text-sm text-[#323338] hover:bg-[#f6f7fb] hover:text-[#6161ff] flex items-center gap-2"
              >
                <div className="h-2 w-2 rounded-full bg-blue-500" /> CSV (.csv)
              </button>
              <button 
                onClick={() => handleExport("pdf")}
                className="w-full text-left px-4 py-2.5 text-sm text-[#323338] hover:bg-[#f6f7fb] hover:text-[#6161ff] flex items-center gap-2"
              >
                <div className="h-2 w-2 rounded-full bg-red-500" /> PDF (.pdf)
              </button>
              <button 
                onClick={() => handleExport("word")}
                className="w-full text-left px-4 py-2.5 text-sm text-[#323338] hover:bg-[#f6f7fb] hover:text-[#6161ff] flex items-center gap-2"
              >
                <div className="h-2 w-2 rounded-full bg-indigo-500" /> Word (.docx)
              </button>
            </div>
          </div>
        </div>

        {/* Filter Row */}
        {showFilters && (
          <div className="flex flex-wrap gap-3 p-4 rounded-xl bg-white border border-[#e6e9ef] animate-fadeIn">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white">
              <option value="">Active Statuses</option>
              {Object.entries(STATUS_CONFIG)
                .filter(([k]) => k !== "CONVERTED" && k !== "LOST")
                .map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
            </select>
            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white">
              <option value="">All Sources</option>
              {Object.entries(SOURCES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
            <select value={lostReasonFilter} onChange={(e) => setLostReasonFilter(e.target.value)} className="rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white">
              <option value="">All Lost Reasons</option>
              {Object.entries(LOST_REASONS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
            {isStaff && (
              <select value={assignFilter} onChange={(e) => setAssignFilter(e.target.value)} className="rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white">
                <option value="">All Salespersons</option>
                {Array.from(new Set(salespersons.map(sp => sp.showroomName))).map(srName => (
                  <optgroup key={srName} label={srName}>
                    {salespersons.filter(sp => sp.showroomName === srName).map((sp: any) => (
                      <option key={sp.id} value={sp.id}>{sp.firstName} {sp.lastName}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
            {isAdmin && (
              <select value={showroomFilter} onChange={(e) => setShowroomFilter(e.target.value)} className="rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white">
                <option value="">All Showrooms</option>
                <option value="none">No Showroom</option>
                {showrooms.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#e6e9ef] text-sm cursor-pointer hover:bg-[#f6f7fb]">
              <input type="checkbox" checked={priceSensitive} onChange={(e) => setPriceSensitive(e.target.checked)} className="rounded" />
              <AlertTriangleIcon /> Price Sensitive
            </label>
          </div>
        )}

        {/* Table */}
        <div className="rounded-xl bg-white border border-[#e6e9ef] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e6e9ef] bg-[#f6f7fb]">
                  <th className="px-4 py-3 text-left">
                    <input 
                      type="checkbox" 
                      className="rounded border-[#e6e9ef] text-[#6161ff] focus:ring-[#6161ff]"
                      checked={leads.length > 0 && selectedIds.length === leads.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Contact</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Language</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Project</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Budget</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Status</th>
                  {isAdmin && <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Showroom</th>}
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Assigned To</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Source</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-[#676879] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className={isFetchingPage ? "opacity-50 transition-opacity pointer-events-none" : "transition-opacity"}>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-[#f6f7fb]">
                      {Array.from({ length: 10 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : leads.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-[#a1a1b5]">No leads found</td>
                  </tr>
                ) : (
                  leads.map((lead: any) => (
                    <tr
                      key={lead.id}
                      className="border-b border-[#f6f7fb] table-row-hover cursor-pointer transition-colors"
                      onClick={() => router.push(`/leads/${lead.id}`)}
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          className="rounded border-[#e6e9ef] text-[#6161ff] focus:ring-[#6161ff]"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelectLead(lead.id)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-[#323338]">{lead.customerName}</p>
                        {lead.location && <p className="text-xs text-[#a1a1b5]">{lead.location}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-[#323338]">{lead.phone}</p>
                        {lead.email && <p className="text-xs text-[#a1a1b5]">{lead.email}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[150px]">
                          {lead.languages && lead.languages.length > 0 ? (
                            lead.languages.map((lang: string) => (
                              <span key={lang} className="px-1.5 py-0.5 rounded border border-[#e6e9ef] text-[10px] font-medium text-[#676879] bg-[#f6f7fb]">
                                {lang}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-[#a1a1b5]">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-[#676879]">{lead.projectType || "-"}</td>
                      <td className="px-4 py-3 text-sm font-medium text-[#323338]">{formatCurrency(lead.budget)}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={lead.status}
                          onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                          className="text-xs font-semibold rounded-full px-2.5 py-1 border-0 cursor-pointer"
                          style={{
                            background: STATUS_CONFIG[lead.status]?.bg,
                            color: STATUS_CONFIG[lead.status]?.color,
                          }}
                        >
                          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                            <option key={k} value={k}>{v.label}</option>
                          ))}
                        </select>
                        {lead.lostReason && (
                          <div className="mt-1 flex flex-col items-start gap-0.5">
                            <p className="text-[10px] text-[#df2f4a] font-medium leading-tight">
                              {LOST_REASONS[lead.lostReason]}
                            </p>
                            {lead.lostNote && (
                              <p className="text-[10px] text-[#676879] italic max-w-[150px] truncate leading-tight">
                                &quot;{lead.lostNote}&quot;
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {lead.showroom ? (
                            <span className="text-xs font-medium text-[#6161ff] bg-[#e8e8ff] px-2 py-0.5 rounded-full">
                              {lead.showroom.name}
                            </span>
                          ) : (
                            <span className="text-xs text-[#a1a1b5] italic">No Showroom</span>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        {lead.assignedTo ? (
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-[10px] font-bold">
                              {lead.assignedTo.firstName?.charAt(0)}
                            </div>
                            <span className="text-sm text-[#323338]">{lead.assignedTo.firstName}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-[#a1a1b5]">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#676879]">{SOURCES[lead.source] || lead.source}</td>
                      <td className="px-4 py-3 text-xs text-[#a1a1b5]">{formatDate(lead.createdAt)}</td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => router.push(`/leads/${lead.id}`)}
                            className="p-1.5 rounded-lg text-[#a1a1b5] hover:bg-[#f6f7fb] hover:text-[#6161ff] transition-colors flex-shrink-0"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {isStaff && (
                            <>
                              <button
                                onClick={() => setEditingLead(lead)}
                                className="p-1.5 rounded-lg text-[#a1a1b5] hover:bg-blue-50 hover:text-blue-500 transition-colors flex-shrink-0"
                                title="Edit Lead"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeleteLead(lead.id)}
                                  className="p-1.5 rounded-lg text-[#a1a1b5] hover:bg-red-50 hover:text-[#df2f4a] transition-colors flex-shrink-0"
                                  title="Delete Lead"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <Pagination 
            onNext={() => { if (meta.next_cursor) fetchLeads(meta.next_cursor, currentPage + 1); }}
            onPrev={() => { if (meta.prev_cursor) fetchLeads(meta.prev_cursor, currentPage - 1); }}
            hasNext={!!meta.next_cursor}
            hasPrev={!!meta.prev_cursor}
            currentPage={currentPage}
            totalResults={meta.total}
            pageSize={meta.limit}
          />
        </div>
      </div>

      {/* Create Lead Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
              <h2 className="text-lg font-semibold text-[#323338]">Create New Lead</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Customer Name *</label>
                  <input
                    value={newLead.customerName}
                    onChange={(e) => setNewLead({ ...newLead, customerName: e.target.value })}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Phone *</label>
                  <input
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Email</label>
                  <input
                    type="email"
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Project Type</label>
                  <input
                    value={newLead.projectType}
                    onChange={(e) => setNewLead({ ...newLead, projectType: e.target.value })}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Location</label>
                  <input
                    value={newLead.location}
                    onChange={(e) => setNewLead({ ...newLead, location: e.target.value })}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Budget</label>
                  <input
                    type="number"
                    value={newLead.budget}
                    onChange={(e) => setNewLead({ ...newLead, budget: e.target.value })}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Source</label>
                <select
                  value={newLead.source}
                  onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white"
                >
                  {Object.entries(SOURCES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
                </select>
              </div>
              <div className="pt-2">
                <label className="block text-sm font-medium text-[#676879] mb-1">Customer Languages</label>
                <LanguageTagInput 
                  value={newLead.languages} 
                  onChange={(languages) => setNewLead({ ...newLead, languages })} 
                />
              </div>
              {isAdmin && (
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Assigned Showroom (Admin Only)</label>
                  <select
                    value={newLead.showroomId}
                    onChange={(e) => setNewLead({ ...newLead, showroomId: e.target.value })}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">No Showroom</option>
                    {showrooms.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Lead Images (optional)</label>
                <label className="flex items-center justify-between gap-3 w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white cursor-pointer hover:border-[#6161ff] hover:text-[#6161ff]">
                  <span className="truncate text-[#676879]">{createImages.length > 0 ? `${createImages.length} file(s) selected` : "Select images (JPG, PNG, WEBP, GIF, PDF)"}</span>
                  <div className="px-2 py-1 rounded bg-[#f6f7fb] text-xs text-[#676879]">Browse</div>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => setCreateImages(e.target.files ? Array.from(e.target.files) : [])}
                  />
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[#e6e9ef]">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-lg border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:bg-[#f6f7fb]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6] transition-colors">
                  Create Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <LostReasonModal
        leadId={lostModalLeadId}
        isOpen={!!lostModalLeadId}
        onClose={() => setLostModalLeadId("")}
        onSuccess={handleLostSuccess}
      />

      <EditLeadModal
        lead={editingLead}
        isOpen={!!editingLead}
        onClose={() => setEditingLead(null)}
        onSuccess={() => {
          setEditingLead(null);
          fetchLeads();
        }}
      />
    </DashboardLayout>
  );
}

function AlertTriangleIcon() {
  return <svg className="h-3.5 w-3.5 text-[#ff642e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>;
}
