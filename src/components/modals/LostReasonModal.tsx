import { useState } from "react";
import { X } from "lucide-react";
import { LOST_REASONS } from "@/lib/utils";
import { api } from "@/lib/api";

interface Props {
  leadId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (leadId: string, reason: string) => void;
}

export function LostReasonModal({ leadId, isOpen, onClose, onSuccess }: Props) {
  const [selectedReason, setSelectedReason] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!selectedReason) return;
    setLoading(true);
    try {
      await api.put(`/leads/${leadId}`, {
        status: "LOST",
        lostReason: selectedReason,
        lostNote: note.trim() ? note : null,
      });
      if (note.trim()) {
        await api.post("/notes", {
          content: `Lost Reason: ${LOST_REASONS[selectedReason as keyof typeof LOST_REASONS] || selectedReason}\nNote: ${note}`,
          leadId,
        });
      }
      onSuccess(leadId, selectedReason);
      onClose();
      setSelectedReason("");
      setNote("");
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
          <h3 className="text-lg font-semibold text-[#323338]">Mark as Lost</h3>
          <button onClick={onClose} className="text-[#a1a1b5] hover:text-[#676879]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <p className="text-sm font-medium text-[#676879] mb-3">Why was this lead lost? *</p>
            <div className="space-y-2">
              {Object.entries(LOST_REASONS).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedReason === key
                      ? "border-[#6161ff] bg-[#e8e8ff]"
                      : "border-[#e6e9ef] hover:bg-[#f6f7fb]"
                  }`}
                >
                  <input
                    type="radio"
                    name="lostReason"
                    value={key}
                    checked={selectedReason === key}
                    onChange={() => setSelectedReason(key)}
                    className="accent-[#6161ff]"
                  />
                  <span className="text-sm text-[#323338] font-medium">{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-[#676879] mb-2">Additional Notes (Optional)</p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Provide more details about why we lost this deal..."
              className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6161ff] focus:border-transparent"
              rows={3}
            />
          </div>
          <button
            onClick={handleSubmit}
            disabled={!selectedReason || loading}
            className="w-full mt-2 px-4 py-2.5 rounded-lg bg-[#df2f4a] text-white text-sm font-semibold hover:bg-[#c9283f] disabled:opacity-40 transition-colors"
          >
            {loading ? "Saving..." : "Confirm Lost"}
          </button>
        </div>
      </div>
    </div>
  );
}
