import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { SOURCES } from "@/lib/utils";
import { LanguageTagInput } from "@/components/ui/LanguageTagInput";
import { useAuth } from "@/context/AuthContext";

interface Props {
  lead: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditLeadModal({ lead, isOpen, onClose, onSuccess }: Props) {
  const { isAdmin } = useAuth();
  const [formData, setFormData] = useState({
    customerName: "", phone: "", email: "", projectType: "", location: "", budget: "", source: "OTHER", languages: [] as string[],
    showroomId: ""
  });
  const [showrooms, setShowrooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && isAdmin) {
      api.get("/showrooms").then(r => setShowrooms(r.data)).catch(() => {});
    }
  }, [isOpen, isAdmin]);

  useEffect(() => {
    if (lead) {
      setFormData({
        customerName: lead.customerName || "",
        phone: lead.phone || "",
        email: lead.email || "",
        projectType: lead.projectType || "",
        location: lead.location || "",
        budget: lead.budget ? String(lead.budget) : "",
        source: lead.source || "OTHER",
        languages: lead.languages || [],
        showroomId: lead.showroomId || "",
      });
    }
  }, [lead]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put(`/leads/${lead.id}`, formData);
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Error updating lead:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
          <h2 className="text-lg font-semibold text-[#323338]">Edit Lead</h2>
          <button onClick={onClose} className="text-[#a1a1b5] hover:text-[#676879]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1">Customer Name *</label>
              <input
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1">Phone *</label>
              <input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1">Project Type</label>
              <input
                value={formData.projectType}
                onChange={(e) => setFormData({ ...formData, projectType: e.target.value })}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1">Location</label>
              <input
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1">Budget</label>
              <input
                type="number"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#676879] mb-1">Source</label>
            <select
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
            >
              {Object.entries(SOURCES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div className="pt-2">
            <label className="block text-sm font-medium text-[#676879] mb-1">Customer Languages</label>
            <LanguageTagInput 
              value={formData.languages} 
              onChange={(languages) => setFormData({ ...formData, languages })} 
            />
          </div>
          
          {isAdmin && (
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1">Pass to Showroom (Admin Only)</label>
              <select
                value={formData.showroomId}
                onChange={(e) => setFormData({ ...formData, showroomId: e.target.value })}
                className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-[#6161ff] focus:outline-none"
              >
                <option value="">No Showroom</option>
                {showrooms.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
          
          <div className="flex justify-end gap-3 pt-4 border-t border-[#e6e9ef]">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:bg-[#f6f7fb]">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-[#6161ff] text-sm font-semibold text-white hover:bg-[#5050e6] transition-colors disabled:opacity-50">
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
