"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import {
  Plus, Search, X, UserPlus, Phone, Mail, Trash2, Edit2, Building2, CheckCircle2, AlertTriangle
} from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/utils";

export default function ManagersPage() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [managers, setManagers] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ total: 0, page: 1, totalPages: 1 });
  const [showrooms, setShowrooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ title: string; message: string; action: () => void } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);

  const [newManager, setNewManager] = useState({
    firstName: "", lastName: "", email: "", phone: "", password: "", showroomId: ""
  });

  const showToast = (message: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchManagers = async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { role: "MANAGER", page, limit: 12 };
      if (search) params.search = search;
      
      const res = await api.get("/users", { params });
      setManagers(res.data.data);
      setMeta(res.data.meta);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxData = async () => {
    try {
      const res = await api.get("/showrooms");
      setShowrooms(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    await Promise.all([fetchManagers(1), fetchAuxData()]);
  };

  useEffect(() => {
    if (!isAdmin) {
      router.push("/dashboard");
    } else {
      fetchAuxData();
      fetchManagers(1);
    }
  }, [isAdmin]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAdmin) fetchManagers(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newManager.showroomId) {
      showToast("Please select a showroom.", "warning");
      return;
    }
    try {
      await api.post("/users", { ...newManager, role: "MANAGER" });
      setShowCreateModal(false);
      setNewManager({ firstName: "", lastName: "", email: "", phone: "", password: "", showroomId: "" });
      showToast("Manager created successfully!", "success");
      fetchData();
    } catch (e) {
      console.error(e);
      showToast("Failed to create manager.", "error");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await api.put(`/users/${editingUser.id}`, {
        firstName: editingUser.firstName,
        lastName: editingUser.lastName,
        phone: editingUser.phone,
        showroomId: editingUser.showroomId,
      });
      setEditingUser(null);
      showToast("Manager updated successfully!", "success");
      fetchData();
    } catch (e) {
      console.error(e);
      showToast("Failed to update manager.", "error");
    }
  };

  const handleDelete = (id: string, name: string) => {
    setConfirmDialog({
      title: "Delete Manager",
      message: `Are you sure you want to delete ${name}? This cannot be undone.`,
      action: async () => {
        try {
          await api.delete(`/users/${id}`);
          showToast("Manager deleted.", "success");
          fetchData();
        } catch (e) {
          console.error(e);
          showToast("Failed to delete manager.", "error");
        }
      }
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#323338]">Managers</h1>
            <p className="text-sm text-[#676879] mt-0.5">Create and manage showroom managers</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#6161ff] to-[#7c4dff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6161ff]/25 hover:shadow-[#6161ff]/40 transition-all"
            >
              <UserPlus className="h-4 w-4" />
              Add Manager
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
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Manager</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Contact Info</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Showroom</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879] uppercase tracking-wider">Joined</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-[#676879] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-[#f6f7fb]">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="px-4 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : managers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-[#a1a1b5]">No managers found</td>
                  </tr>
                ) : (
                  managers.map((user: any) => (
                    <tr key={user.id} className="border-b border-[#f6f7fb] hover:bg-[#f9fafe] transition-colors">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-sm font-bold shadow-sm">
                            {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[#323338]">{user.firstName} {user.lastName}</p>
                            <p className="text-xs text-[#a1a1b5]">Manager</p>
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
                      <td className="px-4 py-4 text-sm text-[#676879]">
                        <div className="inline-flex items-center gap-1.5 bg-[#e8e8ff] px-2.5 py-1 rounded-full border border-[#6161ff]/10">
                          <Building2 className="h-3.5 w-3.5 text-[#6161ff]" />
                          <span className="text-sm font-medium text-[#6161ff]">{user.showroom?.name || "-"} {user.showroom?.city ? `(${user.showroom.city})` : ""}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-[#676879]">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingUser({ ...user, showroomId: user.showroomId })}
                            title="Edit"
                            className="p-1.5 rounded-lg border border-[#e6e9ef] text-[#676879] hover:text-[#6161ff] hover:bg-[#e8e8ff] hover:border-[#6161ff] transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(user.id, `${user.firstName} ${user.lastName}`)}
                            title="Delete"
                            className="p-1.5 rounded-lg border border-[#e6e9ef] text-[#676879] hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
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
            onPageChange={fetchManagers} 
            totalResults={meta.total}
          />
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
              <h2 className="text-lg font-semibold text-[#323338]">Add New Manager</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">First Name *</label>
                  <input
                    required
                    value={newManager.firstName}
                    onChange={(e) => setNewManager({...newManager, firstName: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#676879] mb-1">Last Name *</label>
                  <input
                    required
                    value={newManager.lastName}
                    onChange={(e) => setNewManager({...newManager, lastName: e.target.value})}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newManager.email}
                  onChange={(e) => setNewManager({...newManager, email: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Phone Number</label>
                <input
                  value={newManager.phone}
                  onChange={(e) => setNewManager({...newManager, phone: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Temporary Password *</label>
                <input
                  type="password"
                  required
                  value={newManager.password}
                  onChange={(e) => setNewManager({...newManager, password: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Showroom *</label>
                <select
                  required
                  value={newManager.showroomId}
                  onChange={(e) => setNewManager({...newManager, showroomId: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff] bg-white"
                >
                  <option value="">Select showroom...</option>
                  {showrooms.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.city})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#e6e9ef]">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 rounded-lg border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:bg-[#f6f7fb]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6]">
                  Create Manager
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
              <h2 className="text-lg font-semibold text-[#323338]">Edit Manager</h2>
              <button onClick={() => setEditingUser(null)} className="text-[#a1a1b5] hover:text-[#676879]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEdit} className="p-6 space-y-4">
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
                <label className="block text-sm font-medium text-[#676879] mb-1">Phone Number</label>
                <input
                  value={editingUser.phone}
                  onChange={(e) => setEditingUser({...editingUser, phone: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#676879] mb-1">Showroom *</label>
                <select
                  required
                  value={editingUser.showroomId || ""}
                  onChange={(e) => setEditingUser({...editingUser, showroomId: e.target.value})}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6161ff] bg-white"
                >
                  <option value="">Select showroom...</option>
                  {showrooms.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.city})</option>
                  ))}
                </select>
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
              <CheckCircle2 className={`h-4 w-4 ${toast.type === "success" ? "text-green-600" : toast.type === "error" ? "text-red-600" : "text-orange-600"}`} />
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
