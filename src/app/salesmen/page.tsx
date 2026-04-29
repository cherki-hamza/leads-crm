"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import {
  Plus, Search, X, UserPlus, Phone, Mail, Award, AlertTriangle, Briefcase, Key, Copy, CheckCircle2, Edit2
} from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/utils";

export default function SalesmenPage() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [salesmen, setSalesmen] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ total: 0, page: 1, totalPages: 1 });
  const [showrooms, setShowrooms] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [resetData, setResetData] = useState<{name: string, password: string} | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ title: string; message: string; action: () => void } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Create form
  const [newUser, setNewUser] = useState({
    firstName: "", lastName: "", email: "", phone: "", password: "", showroomId: "", managerId: ""
  });

  const fetchSalesmen = async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { role: "SALESPERSON", page, limit: 12 };
      if (search) params.search = search;
      
      const res = await api.get("/users", { params });
      setSalesmen(res.data.data);
      setMeta(res.data.meta);
    } catch (error) {
      console.error("Error fetching salesmen:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxData = async () => {
    try {
      const [resShowrooms, resManagers] = await Promise.all([
        api.get("/showrooms"),
        api.get("/users", { params: { role: "MANAGER" } })
      ]);
      setShowrooms(resShowrooms.data);
      setManagers(resManagers.data);
    } catch (e) {
      console.error("Failed to fetch auxiliary data:", e);
    }
  };

  useEffect(() => {
    if (!isAdmin) {
      router.push("/dashboard");
    } else {
      fetchSalesmen(1);
      fetchAuxData();
    }
  }, [isAdmin]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAdmin) fetchSalesmen(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleCreateSalesman = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/users", { ...newUser, role: "SALESPERSON" });
      setShowCreateModal(false);
      setNewUser({ firstName: "", lastName: "", email: "", phone: "", password: "", showroomId: "", managerId: "" });
      showToast("Salesperson created successfully!", "success");
      fetchSalesmen();
    } catch (error) {
      console.error("Error creating salesperson:", error);
      showToast("Failed to create salesperson. Ensure your email is unique.", "error");
    }
  };

  const handleEditSalesman = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await api.put(`/users/${editingUser.id}`, {
        firstName: editingUser.firstName,
        lastName: editingUser.lastName,
        email: editingUser.email,
        phone: editingUser.phone,
        showroomId: editingUser.showroomId || null,
        managerId: editingUser.managerId || null,
      });
      setEditingUser(null);
      showToast("Salesperson updated successfully!", "success");
      fetchSalesmen();
    } catch (error) {
      console.error("Error updating salesperson:", error);
      showToast("Failed to update salesperson.", "error");
    }
  };

  const handleToggleStatus = (id: string, currentStatus: boolean) => {
    setConfirmDialog({
      title: currentStatus ? "Deactivate Salesperson" : "Activate Salesperson",
      message: `Are you sure you want to ${currentStatus ? "deactivate" : "activate"} this salesperson's account?`,
      action: async () => {
        try {
          await api.put(`/users/${id}`, { isActive: !currentStatus });
          showToast(`Salesperson successfully ${currentStatus ? "deactivated" : "activated"}.`, "success");
          fetchSalesmen();
        } catch (error) {
          console.error("Error toggling status:", error);
          showToast("Failed to change salesperson status.", "error");
        }
      }
    });
  };

  const handleResetPassword = (id: string, name: string) => {
    setConfirmDialog({
      title: "Reset Security Key",
      message: `Are you sure you want to permanently reset the security password for ${name}?`,
      action: async () => {
        try {
          const res = await api.post(`/users/${id}/reset-password`);
          setCopied(false);
          setResetData({ name, password: res.data.newPassword });
        } catch (error) {
          console.error("Error resetting password:", error);
          showToast("Failed to reset security password.", "error");
        }
      }
    });
  };

  const handleCopyPassword = () => {
    if (resetData) {
      navigator.clipboard.writeText(resetData.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDirectCopyPassword = (userId: string, rawPassword?: string) => {
    if (rawPassword) {
      navigator.clipboard.writeText(rawPassword);
      setCopyingId(userId);
      showToast("Security Key natively copied to clipboard!", "success");
      setTimeout(() => setCopyingId(null), 2000);
    } else {
      showToast("Older account encryption block. Please reset password to cache a new readable string.", "warning");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#323338]">Salesmen Directory</h1>
            <p className="text-sm text-[#676879] mt-0.5">Manage your sales team and view their pipeline performance metrics</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#6161ff] to-[#7c4dff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6161ff]/25 hover:shadow-[#6161ff]/40 transition-all"
            >
              <UserPlus className="h-4 w-4" />
              Add Salesman
            </button>
          )}
        </div>

        {/* Search */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#a1a1b5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-lg border border-[#e6e9ef] bg-white pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff] focus:border-transparent"
            />
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl bg-white border border-[#e6e9ef] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e6e9ef] bg-[#f6f7fb]">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Salesperson</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Contact Info</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Location / Mgr</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-[#676879] uppercase tracking-wider">Assigned Leads</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-[#676879] uppercase tracking-wider">Converted</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-[#676879] uppercase tracking-wider">Lost / Rejected</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Joined Date</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-[#676879] uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-[#676879] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-[#f6f7fb]">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-4 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : salesmen.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-[#a1a1b5]">No salesmen found</td>
                  </tr>
                ) : (
                  salesmen.map((user: any) => (
                    <tr key={user.id} className="border-b border-[#f6f7fb] hover:bg-[#f9fafe] transition-colors">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-sm font-bold shadow-sm">
                            {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[#323338]">{user.firstName} {user.lastName}</p>
                            <p className="text-xs text-[#a1a1b5]">Salesperson</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5 text-xs text-[#676879]">
                            <Mail className="h-3.5 w-3.5 text-[#a1a1b5]" />
                            {user.email}
                          </div>
                          {user.phone && (
                            <div className="flex items-center gap-1.5 text-xs text-[#676879]">
                              <Phone className="h-3.5 w-3.5 text-[#a1a1b5]" />
                              {user.phone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-xs font-medium text-[#323338]">{user.showroom?.name || "No Showroom"}</span>
                          <span className="text-xs text-[#676879]">{user.manager ? `Rep: ${user.manager.firstName} ${user.manager.lastName}` : "No Manager"}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="inline-flex items-center gap-1.5 bg-[#e8e8ff] px-2.5 py-1 rounded-full border border-[#6161ff]/10">
                          <Briefcase className="h-3.5 w-3.5 text-[#6161ff]" />
                          <span className="text-sm font-bold text-[#6161ff]">{user.metrics?.totalLeads || 0}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="inline-flex items-center gap-1.5 bg-[#e0f8ed] px-2.5 py-1 rounded-full border border-[#00c875]/10">
                          <Award className="h-3.5 w-3.5 text-[#00c875]" />
                          <span className="text-sm font-bold text-[#00c875]">{user.metrics?.convertedLeads || 0}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="inline-flex items-center gap-1.5 bg-[#fde8ec] px-2.5 py-1 rounded-full border border-[#df2f4a]/10">
                          <AlertTriangle className="h-3.5 w-3.5 text-[#df2f4a]" />
                          <span className="text-sm font-bold text-[#df2f4a]">{user.metrics?.lostLeads || 0}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-[#676879]">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          user.isActive ? "bg-[#e0f8ed] text-[#00c875]" : "bg-[#fde8ec] text-[#df2f4a]"
                        }`}>
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingUser({ ...user })}
                            title="Edit Info"
                            className="p-1.5 rounded-lg border border-[#e6e9ef] text-[#676879] hover:text-[#6161ff] hover:bg-[#e8e8ff] hover:border-[#6161ff] transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDirectCopyPassword(user.id, user.rawPassword)}
                            title="Copy Original Password"
                            className="p-1.5 rounded-lg border border-[#e6e9ef] text-[#676879] hover:text-[#6161ff] hover:bg-[#e8e8ff] hover:border-[#6161ff] transition-colors relative"
                          >
                            {copyingId === user.id ? <CheckCircle2 className="h-4 w-4 text-[#00c875]" /> : <Copy className="h-4 w-4" />}
                          </button>
                          <button
                            onClick={() => handleResetPassword(user.id, `${user.firstName} ${user.lastName}`)}
                            title="Reset Password"
                            className="p-1.5 rounded-lg border border-[#e6e9ef] text-[#676879] hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 transition-colors"
                          >
                            <Key className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(user.id, user.isActive)}
                            className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                              user.isActive 
                                ? "border-[#e6e9ef] text-[#676879] hover:bg-red-50 hover:text-red-600 hover:border-red-200" 
                                : "border-[#e6e9ef] text-[#676879] hover:bg-green-50 hover:text-green-600 hover:border-green-200"
                            }`}
                          >
                            {user.isActive ? "Deactivate" : "Activate"}
                          </button>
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
            currentPage={meta.page} 
            totalPages={meta.totalPages} 
            onPageChange={fetchSalesmen} 
            totalResults={meta.total}
          />
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
              <h2 className="text-lg font-semibold text-[#323338]">Add New Salesman</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSalesman} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">First Name *</label>
                  <input
                    required
                    value={newUser.firstName}
                    onChange={(e) => setNewUser({...newUser, firstName: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Last Name *</label>
                  <input
                    required
                    value={newUser.lastName}
                    onChange={(e) => setNewUser({...newUser, lastName: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Phone Number</label>
                <input
                  value={newUser.phone}
                  onChange={(e) => setNewUser({...newUser, phone: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Showroom</label>
                  <select
                    value={newUser.showroomId}
                    onChange={(e) => setNewUser({...newUser, showroomId: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  >
                    <option value="">Select Showroom...</option>
                    {showrooms.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Manager</label>
                  <select
                    value={newUser.managerId}
                    onChange={(e) => setNewUser({...newUser, managerId: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  >
                    <option value="">Select Manager...</option>
                    {managers.map(m => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Temporary Password *</label>
                <input
                  type="password"
                  required
                  value={newUser.password}
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#e6e9ef]">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-lg border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:bg-[#f6f7fb]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6]">
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setEditingUser(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
              <h2 className="text-lg font-semibold text-[#323338]">Edit Salesman Info</h2>
              <button onClick={() => setEditingUser(null)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditSalesman} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">First Name *</label>
                  <input
                    required
                    value={editingUser.firstName}
                    onChange={(e) => setEditingUser({...editingUser, firstName: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Last Name *</label>
                  <input
                    required
                    value={editingUser.lastName}
                    onChange={(e) => setEditingUser({...editingUser, lastName: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({...editingUser, email: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Phone Number</label>
                <input
                  value={editingUser.phone}
                  onChange={(e) => setEditingUser({...editingUser, phone: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Showroom</label>
                  <select
                    value={editingUser.showroomId || ""}
                    onChange={(e) => setEditingUser({...editingUser, showroomId: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  >
                    <option value="">Select Showroom...</option>
                    {showrooms.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Manager</label>
                  <select
                    value={editingUser.managerId || ""}
                    onChange={(e) => setEditingUser({...editingUser, managerId: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  >
                    <option value="">Select Manager...</option>
                    {managers.map(m => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#e6e9ef]">
                <button type="button" onClick={() => setEditingUser(null)} className="px-4 py-2 rounded-lg border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:bg-[#f6f7fb]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6]">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Success Modal */}
      {resetData && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setResetData(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 animate-scaleIn text-center" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-6 border-b border-[#e6e9ef]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 mb-4">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-[#323338] mb-1">Password Reset Successful</h3>
              <p className="text-sm text-[#676879] mb-6">
                The password for <strong>{resetData.name}</strong> has been regenerated uniquely. Save it immediately, it will not be shown again.
              </p>
              
              <div className="flex items-center gap-2 p-3 bg-[#f6f7fb] rounded-lg border border-[#e6e9ef] mb-4">
                <code className="text-[#323338] font-mono text-base flex-1 tracking-wider text-center">{resetData.password}</code>
                <button
                  onClick={handleCopyPassword}
                  className="p-2 rounded-lg bg-white border border-[#e6e9ef] text-[#676879] hover:text-[#6161ff] hover:border-[#6161ff] transition-all"
                  title="Copy to clipboard"
                >
                  {copied ? <CheckCircle2 className="h-4 w-4 text-[#00c875]" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="px-6 py-4 bg-[#f9fafe] rounded-b-2xl">
              <button
                onClick={() => setResetData(null)}
                className="w-full rounded-lg bg-[#6161ff] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#5050e6] transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog Modal */}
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

      {/* Toast Notification */}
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
