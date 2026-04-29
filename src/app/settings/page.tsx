"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { 
  Settings, 
  Save, 
  MessageCircle, 
  Smartphone,
  ShieldCheck,
  Bell,
  Globe,
  Database
} from "lucide-react";

export default function SettingsPage() {
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState<any>({
    whatsapp_number: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    if (isAdmin) {
      fetchSettings();
    }
  }, [isAdmin]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get("/settings");
      setSettings(res.data);
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await api.patch("/settings", { settings });
      setMessage({ type: 'success', text: 'Settings updated successfully!' });
      setTimeout(() => setMessage(null), 5000);
    } catch (error: any) {
      console.error("Error saving settings:", error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to update settings. Please try again.' 
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="h-20 w-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
            <ShieldCheck className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold text-[#323338]">Access Denied</h1>
          <p className="text-[#676879] mt-2">Only Super Admins can access the system settings.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-[#6161ff]/10 text-[#6161ff] flex items-center justify-center">
              <Settings className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#323338]">System Settings</h1>
              <p className="text-sm text-[#676879] mt-0.5">Manage global configuration for Laveso Leads</p>
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#6161ff] text-white text-sm font-semibold hover:bg-[#5050e6] transition-all disabled:opacity-50 shadow-lg shadow-[#6161ff]/20"
          >
            {saving ? (
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Changes
          </button>
        </div>

        {message && (
          <div className={`p-4 rounded-xl flex items-center justify-between border animate-fadeIn ${
            message.type === 'success' 
              ? 'bg-[#e0f8ed] border-[#00c875]/20 text-[#00c875]' 
              : 'bg-[#fde8ec] border-[#df2f4a]/20 text-[#df2f4a]'
          }`}>
            <p className="text-sm font-medium">{message.text}</p>
            <button onClick={() => setMessage(null)} className="opacity-60 hover:opacity-100">&times;</button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sidebar Tabs */}
          <div className="space-y-1">
            <button className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium bg-white border border-[#6161ff]/20 text-[#6161ff]">
              General Settings
            </button>
            <button disabled className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-[#c1c1cf] cursor-not-allowed">
              Notifications
            </button>
            <button disabled className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-[#c1c1cf] cursor-not-allowed">
              Integrations
            </button>
            <button disabled className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-[#c1c1cf] cursor-not-allowed">
              Security
            </button>
            <button disabled className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-[#c1c1cf] cursor-not-allowed">
              Maintenance
            </button>
          </div>

          {/* Content Area */}
          <div className="md:col-span-3 space-y-6">
            {loading ? (
              <div className="bg-white rounded-2xl border border-[#e6e9ef] p-12 flex flex-col items-center justify-center gap-4">
                <div className="h-8 w-8 border-3 border-[#6161ff]/30 border-t-[#6161ff] rounded-full animate-spin" />
                <p className="text-sm text-[#a1a1b5]">Loading settings...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Communications Section */}
                <div className="bg-white rounded-2xl border border-[#e6e9ef] shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-[#f6f7fb] bg-[#fdfdfe]">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-[#6161ff]" />
                      <h2 className="text-sm font-bold text-[#323338]">Communications</h2>
                    </div>
                  </div>
                  <div className="p-6 space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[#323338] flex items-center gap-2">
                        System WhatsApp Number
                        <span className="px-1.5 py-0.5 rounded bg-[#f6f7fb] border border-[#e6e9ef] text-[10px] text-[#a1a1b5]">Required</span>
                      </label>
                      <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a1a1b5]">
                          <Smartphone className="h-4 w-4" />
                        </div>
                        <input
                          type="text"
                          value={settings.whatsapp_number}
                          onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                          placeholder="+971 50 000 0000"
                          className="w-full rounded-xl border border-[#e6e9ef] pl-10 pr-4 py-3 text-sm focus:border-[#6161ff] focus:ring-4 focus:ring-[#6161ff]/5 outline-none transition-all"
                        />
                      </div>
                      <p className="text-xs text-[#a1a1b5]">
                        All automated WhatsApp notifications (leads assignment, status updates) will be sent using this number or as the contact reference.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Placeholder Section (Informational) */}
                <div className="bg-white rounded-2xl border border-[#e6e9ef] shadow-sm opacity-60">
                  <div className="px-6 py-4 border-b border-[#f6f7fb]">
                    <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-[#a1a1b5]" />
                        <h2 className="text-sm font-bold text-[#a1a1b5]">Localization & Regions</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-[#a1a1b5]">Default Currency</p>
                            <p className="text-sm text-[#323338]">AED (UAE Dirham)</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-[#a1a1b5]">Timezone</p>
                            <p className="text-sm text-[#323338]">Asia/Dubai (UTC+4)</p>
                        </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
