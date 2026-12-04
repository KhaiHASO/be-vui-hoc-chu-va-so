"use client";

import React, { useState } from "react";
import { Lock, LogIn, Phone, ShieldCheck, UserPlus, X } from "lucide-react";
import type { UserProfile } from "@/types/hk1";

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: "login" | "register";
  reason?: string;
  onClose: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthModal({
  isOpen,
  initialTab = "register",
  reason,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = tab === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        tab === "login"
          ? { phone, password }
          : { phone, password, displayName, schoolName, grade: "Lớp 1" };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Xác thực thất bại.");
        return;
      }
      onAuthenticated(json.user);
      onClose();
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-6 h-6 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-black truncate">Tài Khoản Phụ Huynh &amp; Bé</h3>
              <p className="text-xs text-white/85 truncate">
                Đăng ký bằng SĐT để lưu điểm &amp; nhận lượt AI chấm bài
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-white/15 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {reason && (
            <div className="mb-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
              🎁 {reason}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 mb-4">
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError("");
              }}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 ${
                tab === "register" ? "bg-white text-violet-700 shadow-xs" : "text-slate-500"
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Đăng ký SĐT</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError("");
              }}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 ${
                tab === "login" ? "bg-white text-violet-700 shadow-xs" : "text-slate-500"
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập</span>
            </button>
          </div>

          {error && (
            <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {tab === "register" ? "Số điện thoại phụ huynh *" : "Số điện thoại (hoặc tên đăng nhập) *"}
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={tab === "register" ? "vd: 0912345678" : "vd: 0912345678"}
                  className="w-full min-h-[44px] pl-3.5 pr-10 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {tab === "register" && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Tên hiển thị của bé *</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="vd: Bé Minh Anh - Lớp 1A"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Trường Tiểu học (tùy chọn)</label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="vd: TH Nguyễn Thái Học"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Mật khẩu *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full min-h-[44px] pl-3.5 pr-10 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {tab === "register" && (
              <p className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                ✨ Đăng ký xong được tặng ngay <strong>2 lượt AI chấm vở viết</strong>, mở 10 chữ cái đầu &amp; ôn tập HK1 mỗi ngày!
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] mt-2 rounded-2xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-black shadow-md active:scale-95 transition-all"
            >
              {loading ? "Đang xử lý..." : tab === "login" ? "Đăng nhập ngay" : "Tạo tài khoản miễn phí"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
