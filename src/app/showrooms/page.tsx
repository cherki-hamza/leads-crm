"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import {
  Plus, Search, X, Building2, Phone, Mail, MapPin, Users, Briefcase,
  Edit2, Trash2, CheckCircle2, AlertTriangle, Eye, ChevronDown, ChevronUp,
  UserCheck, Store
} from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/utils";

interface Showroom {
  id: string;
  name: string;
  city: string;
  address: string | null;
  phone: string | null;
  managerId: string | null;
  manager: { id: string; firstName: string; lastName: string; email: string } | null;
  isActive: boolean;
  salespersonsCount: number;
  leadsCount: number;
  createdAt: string;
}

interface ShowroomDetail extends Showroom {
  salespersons: { id: string; firstName: string; lastName: string; email: string; phone: string; isActive: boolean }[];
}

export default function ShowroomsPage() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [meta, setMeta] = useState<any>({ total: 0, page: 1, totalPages: 1 });
  const [managers, setManagers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingShowroom, setEditingShowroom] = useState<any>(null);
  const [viewingShowroom, setViewingShowroom] = useState<ShowroomDetail | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ title: string; message: string; action: () => void } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const [expandedCity, setExpandedCity] = useState<string | null>(null);

  // Create form
  const [newShowroom, setNewShowroom] = useState({
    name: "", city: "", address: "", phone: "", managerId: ""
  });

  const showToast = (message: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchShowrooms = async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { page, limit: 12 };
      if (search) params.search = search;
      if (cityFilter) params.city = cityFilter;

      const res = await api.get("/showrooms", { params });
      setShowrooms(res.data.data);
      setMeta(res.data.meta);
    } catch (error) {
      console.error("Error fetching showrooms:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      const res = await api.get("/users", { params: { role: "MANAGER" } });
      setManagers(res.data);
    } catch (e) {
      console.error("Failed to fetch managers:", e);
    }
  };

  useEffect(() => {
    if (!isAdmin) {
      router.push("/dashboard");
    } else {
      fetchShowrooms(1);
      fetchManagers();
    }
  }, [isAdmin]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAdmin) fetchShowrooms(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, cityFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/showrooms", {
        ...newShowroom,
        managerId: newShowroom.managerId || null,
      });
      setShowCreateModal(false);
      setNewShowroom({ name: "", city: "", address: "", phone: "", managerId: "" });
      showToast("Showroom created successfully!", "success");
      fetchShowrooms();
    } catch (error: any) {
      console.error("Error creating showroom:", error);
      showToast(error?.response?.data?.message || "Failed to create showroom.", "error");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShowroom) return;
    try {
      await api.put(`/showrooms/${editingShowroom.id}`, {
        name: editingShowroom.name,
        city: editingShowroom.city,
        address: editingShowroom.address || null,
        phone: editingShowroom.phone || null,
        managerId: editingShowroom.managerId || null,
        isActive: editingShowroom.isActive,
      });
      setEditingShowroom(null);
      showToast("Showroom updated successfully!", "success");
      fetchShowrooms();
    } catch (error: any) {
      console.error("Error updating showroom:", error);
      showToast(error?.response?.data?.message || "Failed to update showroom.", "error");
    }
  };

  const handleDelete = (id: string, name: string) => {
    setConfirmDialog({
      title: "Delete Showroom",
      message: `Are you sure you want to delete "${name}"? All users will be unlinked from this showroom. This cannot be undone.`,
      action: async () => {
        try {
          await api.delete(`/showrooms/${id}`);
          showToast("Showroom deleted.", "success");
          fetchShowrooms();
        } catch (error) {
          console.error("Error deleting showroom:", error);
          showToast("Failed to delete showroom.", "error");
        }
      }
    });
  };

  const handleToggleStatus = (id: string, name: string, currentStatus: boolean) => {
    setConfirmDialog({
      title: currentStatus ? "Deactivate Showroom" : "Activate Showroom",
      message: `Are you sure you want to ${currentStatus ? "deactivate" : "activate"} "${name}"?`,
      action: async () => {
        try {
          await api.put(`/showrooms/${id}`, { isActive: !currentStatus });
          showToast(`Showroom ${currentStatus ? "deactivated" : "activated"}.`, "success");
          fetchShowrooms();
        } catch (error) {
          console.error("Error toggling status:", error);
          showToast("Failed to change showroom status.", "error");
        }
      }
    });
  };

  const handleViewShowroom = async (id: string) => {
    try {
      const res = await api.get(`/showrooms/${id}`);
      setViewingShowroom(res.data);
    } catch (error) {
      console.error("Error fetching showroom detail:", error);
      showToast("Failed to load showroom details.", "error");
    }
  };

  // Group showrooms by city (applies to current page results)
  const groupedByCity: Record<string, Showroom[]> = {};
  showrooms.forEach(s => {
    if (!groupedByCity[s.city]) groupedByCity[s.city] = [];
    groupedByCity[s.city].push(s);
  });

  const totalLeads = meta.totalLeadsSum || showrooms.reduce((sum, s) => sum + s.leadsCount, 0); // Note: Simple sum for current page
  const totalSalespersons = meta.salespersonsSum || showrooms.reduce((sum, s) => sum + s.salespersonsCount, 0);

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#323338]">Showrooms</h1>
            <p className="text-sm text-[#676879] mt-0.5">Manage showroom locations, teams and assignments</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#6161ff] to-[#7c4dff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6161ff]/25 hover:shadow-[#6161ff]/40 transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Showroom
            </button>
          )}
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-[#e6e9ef] p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-[#6161ff]/10 to-[#7c4dff]/10 flex items-center justify-center">
                <Store className="h-5 w-5 text-[#6161ff]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[#323338]">{meta.total}</p>
                <p className="text-xs text-[#676879]">Total Showrooms</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-[#e6e9ef] p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-[#00c875]/10 to-[#00c875]/5 flex items-center justify-center">
                <MapPin className="h-5 w-5 text-[#00c875]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[#323338]">{Object.keys(groupedByCity).length}</p>
                <p className="text-xs text-[#676879]">Cities</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-[#e6e9ef] p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-[#fdab3d]/10 to-[#fdab3d]/5 flex items-center justify-center">
                <Users className="h-5 w-5 text-[#fdab3d]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[#323338]">{totalSalespersons}</p>
                <p className="text-xs text-[#676879]">Total Salespersons</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-[#e6e9ef] p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-[#a25ddc]/10 to-[#a25ddc]/5 flex items-center justify-center">
                <Briefcase className="h-5 w-5 text-[#a25ddc]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[#323338]">{totalLeads}</p>
                <p className="text-xs text-[#676879]">Total Leads</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search + Filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#a1a1b5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search showrooms..."
              className="w-full rounded-lg border border-[#e6e9ef] bg-white pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff] focus:border-transparent"
            />
          </div>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-lg border border-[#e6e9ef] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff] min-w-[140px]"
          >
            <option value="">All Cities</option>
            {/* We might need a separate endpoint for unique cities if we want a full filter, but for now we'll use a static or dynamic list if available */}
            <option value="Dubai">Dubai</option>
            <option value="Abu Dhabi">Abu Dhabi</option>
            <option value="Sharjah">Sharjah</option>
            <option value="Ajman">Ajman</option>
          </select>
        </div>

        {/* Showrooms grouped by city */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map(i => (
              <div key={i} className="bg-white rounded-xl border border-[#e6e9ef] p-6 animate-pulse">
                <div className="h-6 bg-gray-100 rounded w-40 mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="h-32 bg-gray-50 rounded-lg" />
                  <div className="h-32 bg-gray-50 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : Object.keys(groupedByCity).length === 0 ? (
          <div className="bg-white rounded-xl border border-[#e6e9ef] p-12 text-center shadow-sm">
            <Building2 className="h-12 w-12 mx-auto text-[#a1a1b5] mb-3" />
            <p className="text-[#676879] font-medium">No showrooms found</p>
            <p className="text-sm text-[#a1a1b5] mt-1">Create your first showroom to get started</p>
          </div>
        ) : (
          Object.entries(groupedByCity).map(([city, cityShowrooms]) => (
            <div key={city} className="bg-white rounded-xl border border-[#e6e9ef] shadow-sm overflow-hidden">
              {/* City Header */}
              <button
                onClick={() => setExpandedCity(expandedCity === city ? null : city)}
                className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#f6f7fb] to-white hover:from-[#eef0f6] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center shadow-sm">
                    <MapPin className="h-4.5 w-4.5 text-white" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-lg font-bold text-[#323338]">{city}</h2>
                    <p className="text-xs text-[#676879]">
                      {cityShowrooms.length} showroom{cityShowrooms.length > 1 ? "s" : ""} · {cityShowrooms.reduce((s, c) => s + c.salespersonsCount, 0)} salespersons · {cityShowrooms.reduce((s, c) => s + c.leadsCount, 0)} leads
                    </p>
                  </div>
                </div>
                {expandedCity === city ? (
                  <ChevronUp className="h-5 w-5 text-[#676879]" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-[#676879]" />
                )}
              </button>

              {/* Showroom Cards */}
              {(expandedCity === city || expandedCity === null) && (
                <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {cityShowrooms.map(showroom => (
                    <div
                      key={showroom.id}
                      className={`relative rounded-xl border transition-all duration-200 hover:shadow-md ${
                        showroom.isActive 
                          ? "border-[#e6e9ef] bg-white hover:border-[#6161ff]/30" 
                          : "border-red-200 bg-red-50/30"
                      }`}
                    >
                      {/* Status badge */}
                      <div className="absolute top-3 right-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          showroom.isActive ? "bg-[#e0f8ed] text-[#00c875]" : "bg-[#fde8ec] text-[#df2f4a]"
                        }`}>
                          {showroom.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <div className="p-5">
                        {/* Showroom Name & Address */}
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Building2 className="h-4.5 w-4.5 text-[#6161ff]" />
                            <h3 className="text-base font-bold text-[#323338]">{showroom.name}</h3>
                          </div>
                          {showroom.address && (
                            <p className="text-xs text-[#676879] ml-6.5 flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#a1a1b5] shrink-0" />
                              {showroom.address}
                            </p>
                          )}
                          {showroom.phone && (
                            <p className="text-xs text-[#676879] ml-6.5 mt-0.5 flex items-center gap-1">
                              <Phone className="h-3 w-3 text-[#a1a1b5] shrink-0" />
                              {showroom.phone}
                            </p>
                          )}
                        </div>

                        {/* Manager */}
                        <div className="mb-4 p-3 rounded-lg bg-[#f6f7fb] border border-[#e6e9ef]/60">
                          <p className="text-[10px] font-semibold text-[#a1a1b5] uppercase tracking-wider mb-1.5">Manager</p>
                          {showroom.manager ? (
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-[10px] font-bold shadow-sm">
                                {showroom.manager.firstName?.charAt(0)}{showroom.manager.lastName?.charAt(0)}
                              </div>
                              <div>
                                <p className="text-xs font-medium text-[#323338]">{showroom.manager.firstName} {showroom.manager.lastName}</p>
                                <p className="text-[10px] text-[#a1a1b5]">{showroom.manager.email}</p>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-[#a1a1b5] italic">No manager assigned</p>
                          )}
                        </div>

                        {/* Stats Row */}
                        <div className="flex gap-3 mb-4">
                          <div className="flex-1 p-2.5 rounded-lg bg-[#e8e8ff]/40 border border-[#6161ff]/10 text-center">
                            <p className="text-lg font-bold text-[#6161ff]">{showroom.salespersonsCount}</p>
                            <p className="text-[10px] text-[#676879] font-medium">Salespersons</p>
                          </div>
                          <div className="flex-1 p-2.5 rounded-lg bg-[#e0f8ed]/40 border border-[#00c875]/10 text-center">
                            <p className="text-lg font-bold text-[#00c875]">{showroom.leadsCount}</p>
                            <p className="text-[10px] text-[#676879] font-medium">Leads</p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 pt-3 border-t border-[#e6e9ef]">
                          <button
                            onClick={() => handleViewShowroom(showroom.id)}
                            title="View Members"
                            className="flex-1 flex items-center justify-center gap-1.5 p-2 rounded-lg text-xs font-medium border border-[#e6e9ef] text-[#676879] hover:text-[#6161ff] hover:bg-[#e8e8ff] hover:border-[#6161ff] transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Team
                          </button>
                          <button
                            onClick={() => setEditingShowroom({
                              id: showroom.id,
                              name: showroom.name,
                              city: showroom.city,
                              address: showroom.address || "",
                              phone: showroom.phone || "",
                              managerId: showroom.managerId || "",
                              isActive: showroom.isActive,
                            })}
                            title="Edit"
                            className="p-2 rounded-lg border border-[#e6e9ef] text-[#676879] hover:text-[#6161ff] hover:bg-[#e8e8ff] hover:border-[#6161ff] transition-colors"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(showroom.id, showroom.name, showroom.isActive)}
                            className={`p-2 rounded-lg border transition-colors text-xs font-medium ${
                              showroom.isActive
                                ? "border-[#e6e9ef] text-[#676879] hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                                : "border-[#e6e9ef] text-[#676879] hover:bg-green-50 hover:text-green-600 hover:border-green-200"
                            }`}
                            title={showroom.isActive ? "Deactivate" : "Activate"}
                          >
                            {showroom.isActive ? <X className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            onClick={() => handleDelete(showroom.id, showroom.name)}
                            title="Delete"
                            className="p-2 rounded-lg border border-[#e6e9ef] text-[#676879] hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        {/* Pagination */}
        <div className="mt-4 bg-white rounded-xl border border-[#e6e9ef] overflow-hidden">
          <Pagination 
            currentPage={meta.page} 
            totalPages={meta.totalPages} 
            onPageChange={fetchShowrooms} 
            totalResults={meta.total}
          />
        </div>
      </div>

      {/* ─── Create Modal ─── */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
              <h2 className="text-lg font-semibold text-[#323338]">Add New Showroom</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#676879] mb-1">Showroom Name *</label>
                  <input
                    required
                    value={newShowroom.name}
                    onChange={(e) => setNewShowroom({...newShowroom, name: e.target.value})}
                    placeholder="e.g. Al Quoz Showroom"
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">City *</label>
                  <input
                    required
                    value={newShowroom.city}
                    onChange={(e) => setNewShowroom({...newShowroom, city: e.target.value})}
                    placeholder="e.g. Dubai"
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Phone</label>
                  <input
                    value={newShowroom.phone}
                    onChange={(e) => setNewShowroom({...newShowroom, phone: e.target.value})}
                    placeholder="+971 ..."
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Address</label>
                <input
                  value={newShowroom.address}
                  onChange={(e) => setNewShowroom({...newShowroom, address: e.target.value})}
                  placeholder="Full address..."
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Assign Manager</label>
                <select
                  value={newShowroom.managerId}
                  onChange={(e) => setNewShowroom({...newShowroom, managerId: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff] bg-white"
                >
                  <option value="">No manager...</option>
                  {managers.map((m: any) => (
                    <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.email})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#e6e9ef]">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-lg border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:bg-[#f6f7fb]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6] shadow-sm">
                  Create Showroom
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Edit Modal ─── */}
      {editingShowroom && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setEditingShowroom(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
              <h2 className="text-lg font-semibold text-[#323338]">Edit Showroom</h2>
              <button onClick={() => setEditingShowroom(null)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEdit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#676879] mb-1">Showroom Name *</label>
                  <input
                    required
                    value={editingShowroom.name}
                    onChange={(e) => setEditingShowroom({...editingShowroom, name: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">City *</label>
                  <input
                    required
                    value={editingShowroom.city}
                    onChange={(e) => setEditingShowroom({...editingShowroom, city: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Phone</label>
                  <input
                    value={editingShowroom.phone}
                    onChange={(e) => setEditingShowroom({...editingShowroom, phone: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Address</label>
                <input
                  value={editingShowroom.address}
                  onChange={(e) => setEditingShowroom({...editingShowroom, address: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Assign Manager</label>
                <select
                  value={editingShowroom.managerId}
                  onChange={(e) => setEditingShowroom({...editingShowroom, managerId: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff] bg-white"
                >
                  <option value="">No manager...</option>
                  {managers.map((m: any) => (
                    <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.email})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#e6e9ef]">
                <button type="button" onClick={() => setEditingShowroom(null)} className="px-4 py-2 rounded-lg border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:bg-[#f6f7fb]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6] shadow-sm">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── View Team Modal ─── */}
      {viewingShowroom && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setViewingShowroom(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef] shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-[#323338]">{viewingShowroom.name}</h2>
                <p className="text-xs text-[#676879]">{viewingShowroom.city} · {viewingShowroom.address || "No address"}</p>
              </div>
              <button onClick={() => setViewingShowroom(null)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Manager Section */}
              <div>
                <h3 className="text-xs font-semibold text-[#a1a1b5] uppercase tracking-wider mb-2">Manager</h3>
                {viewingShowroom.manager ? (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-[#f6f7fb] to-white border border-[#e6e9ef]">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-sm font-bold shadow-sm">
                      {viewingShowroom.manager.firstName?.charAt(0)}{viewingShowroom.manager.lastName?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#323338]">{viewingShowroom.manager.firstName} {viewingShowroom.manager.lastName}</p>
                      <p className="text-xs text-[#a1a1b5]">{viewingShowroom.manager.email}</p>
                    </div>
                    <div className="ml-auto">
                      <span className="bg-[#e8e8ff] text-[#6161ff] text-[10px] font-bold px-2 py-0.5 rounded-full">Manager</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#a1a1b5] italic p-3 bg-[#f6f7fb] rounded-lg border border-[#e6e9ef]">No manager assigned</p>
                )}
              </div>

              {/* Salespersons */}
              <div>
                <h3 className="text-xs font-semibold text-[#a1a1b5] uppercase tracking-wider mb-2">
                  Salespersons ({viewingShowroom.salespersons.length})
                </h3>
                {viewingShowroom.salespersons.length === 0 ? (
                  <p className="text-sm text-[#a1a1b5] italic p-3 bg-[#f6f7fb] rounded-lg border border-[#e6e9ef]">No salespersons assigned</p>
                ) : (
                  <div className="space-y-2">
                    {viewingShowroom.salespersons.map((sp) => (
                      <div key={sp.id} className="flex items-center gap-3 p-3 rounded-lg bg-[#f6f7fb] border border-[#e6e9ef] hover:border-[#6161ff]/20 transition-colors">
                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-[#fdab3d] to-[#ff642e] flex items-center justify-center text-white text-xs font-bold shadow-sm">
                          {sp.firstName?.charAt(0)}{sp.lastName?.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#323338] truncate">{sp.firstName} {sp.lastName}</p>
                          <div className="flex items-center gap-3 text-[10px] text-[#a1a1b5]">
                            <span className="flex items-center gap-0.5"><Mail className="h-2.5 w-2.5" /> {sp.email}</span>
                            {sp.phone && <span className="flex items-center gap-0.5"><Phone className="h-2.5 w-2.5" /> {sp.phone}</span>}
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          sp.isActive ? "bg-[#e0f8ed] text-[#00c875]" : "bg-[#fde8ec] text-[#df2f4a]"
                        }`}>
                          {sp.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex gap-4 pt-2">
                <div className="flex-1 p-3 rounded-lg bg-[#e8e8ff]/50 border border-[#6161ff]/10 text-center">
                  <p className="text-xl font-bold text-[#6161ff]">{viewingShowroom.leadsCount}</p>
                  <p className="text-[11px] text-[#676879] font-medium">Total Leads</p>
                </div>
                <div className="flex-1 p-3 rounded-lg bg-[#e0f8ed]/50 border border-[#00c875]/10 text-center">
                  <p className="text-xl font-bold text-[#00c875]">{viewingShowroom.salespersons.length}</p>
                  <p className="text-[11px] text-[#676879] font-medium">Team Members</p>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-[#f9fafe] rounded-b-2xl border-t border-[#e6e9ef] shrink-0">
              <button
                onClick={() => setViewingShowroom(null)}
                className="w-full rounded-lg bg-[#6161ff] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#5050e6] transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Confirmation Dialog ─── */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setConfirmDialog(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 overflow-hidden animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                </div>
                <h3 className="text-lg font-bold text-[#323338]">{confirmDialog.title}</h3>
              </div>
              <p className="text-sm text-[#676879] pl-13">{confirmDialog.message}</p>
            </div>
            <div className="flex bg-[#f9fafe] px-6 py-4 gap-3 border-t border-[#e6e9ef]">
              <button onClick={() => setConfirmDialog(null)} className="flex-1 py-2 rounded-lg font-medium text-sm text-[#676879] bg-white border border-[#e6e9ef] hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button onClick={() => { confirmDialog.action(); setConfirmDialog(null); }} className="flex-1 py-2 rounded-lg font-medium text-sm text-white bg-[#6161ff] hover:bg-[#5050e6] transition-colors shadow-sm">
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Toast Notification ─── */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] animate-slideInRight">
          <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-xl shadow-2xl border border-[#e6e9ef]">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
              toast.type === "success" ? "bg-green-100" : toast.type === "error" ? "bg-red-100" : "bg-orange-100"
            }`}>
              {toast.type === "success" ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <AlertTriangle className="h-4 w-4 text-orange-600" />}
            </div>
            <p className="text-sm font-medium text-[#323338] mr-2">{toast.message}</p>
            <button onClick={() => setToast(null)} className="text-[#a1a1b5] hover:text-[#676879] ml-2">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
