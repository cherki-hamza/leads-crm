import { useState } from "react";
import { X, Upload, FileText, Check, DollarSign } from "lucide-react";
import { api } from "@/lib/api";

interface Props {
  leadId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (leadId: string, amount: number) => void;
}

export function ConvertedModal({ leadId, isOpen, onClose, onSuccess }: Props) {
  const [amount, setAmount] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;
    
    setLoading(true);
    try {
      // 1. Update lead status and amount
      await api.put(`/leads/${leadId}`, {
        status: "CONVERTED",
        convertedAmount: parseFloat(amount),
      });

      // 2. Upload files if any
      if (files.length > 0) {
        const formData = new FormData();
        files.forEach((file) => formData.append("images[]", file));
        // We use the lead images endpoint but these will be our conversion documents
        await api.post(`/leads/${leadId}/images`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      // 3. Trigger WhatsApp notification to owner
      await api.post(`/leads/${leadId}/notify-conversion`);

      onSuccess(leadId, parseFloat(amount));
      onClose();
      setAmount("");
      setFiles([]);
    } catch (error) {
      console.error("Error during conversion:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center animate-fadeIn" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef]">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#e0f8ed] flex items-center justify-center text-[#00c875]">
              <Check className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold text-[#323338]">Convert Lead</h3>
          </div>
          <button onClick={onClose} className="text-[#a1a1b5] hover:text-[#676879]">
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#676879] flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Conversion Amount *
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-[#e6e9ef] pl-4 pr-12 py-3 text-sm focus:border-[#00c875] focus:ring-4 focus:ring-[#00c875]/5 outline-none transition-all"
                required
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#a1a1b5]">
                AED
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-[#676879] flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Conversion Documents (PDF, Invoices)
            </label>
            <label className="flex flex-col items-center justify-center w-full min-h-[100px] rounded-xl border-2 border-dashed border-[#e6e9ef] hover:border-[#00c875] transition-colors cursor-pointer bg-[#fdfdfd] p-4 text-center">
              <input
                type="file"
                multiple
                accept=".pdf,image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              {files.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap justify-center gap-2">
                    {files.map((f, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#e0f8ed] text-[#00c875] text-[10px] font-medium">
                        <FileText className="h-3 w-3" />
                        <span className="truncate max-w-[100px]">{f.name}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-[#a1a1b5]">Click to change files</p>
                </div>
              ) : (
                <>
                  <Upload className="h-6 w-6 text-[#a1a1b5] mb-2" />
                  <p className="text-xs text-[#a1a1b5]">Click to upload invoices or quotations</p>
                  <p className="text-[10px] text-[#c1c1cf] mt-1">PDF, JPG, PNG up to 10MB</p>
                </>
              )}
            </label>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={!amount || loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00c875] text-white text-sm font-semibold hover:bg-[#00b468] disabled:opacity-40 transition-all shadow-lg shadow-[#00c875]/20"
            >
              {loading ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Confirm Conversion
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
