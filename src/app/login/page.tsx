"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", { email, password });
      login(response.data.access_token, response.data.user);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#292f4c] via-[#1a1f3a] to-[#0f1128]" />
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-[#6161ff] blur-[128px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-[#7c4dff] blur-[128px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4 animate-fadeIn">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-20 w-20 rounded-2xl bg-white shadow-2xl shadow-black/20 mb-4 p-2">
            <img src="https://capitalbaths.com/public/assets/img/logo.png" alt="Capitalbaths & Laveso Leads" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-3xl font-bold text-white"> Capitalbaths & Laveso Leads</h1>
          <p className="text-gray-400 mt-1">Lead Management & Sales Tracking</p>
        </div>

        {/* Login Card */}
        <div className="glass rounded-2xl shadow-2xl border border-white/10 p-8">
          <h2 className="text-xl font-semibold text-[#323338] mb-6">Sign in to your account</h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm animate-scaleIn">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#a1a1b5]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#e6e9ef] bg-white px-10 py-2.5 text-sm text-[#323338] placeholder:text-[#a1a1b5]"
                  placeholder="admin@crm.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#676879] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#a1a1b5]" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#e6e9ef] bg-white px-10 py-2.5 text-sm text-[#323338] placeholder:text-[#a1a1b5]"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a1a1b5] hover:text-[#676879]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gradient-to-r from-[#6161ff] to-[#7c4dff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6161ff]/30 hover:shadow-[#6161ff]/50 transition-all duration-300 disabled:opacity-60 flex items-center justify-center"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          
        </div>
      </div>
    </div>
  );
}
