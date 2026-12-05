"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Lock, LogIn, Phone, ShieldCheck, UserPlus, X } from "lucide-react";
import type { OAuthProvidersStatus, UserProfile } from "@/types/hk1";

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: "login" | "register";
  reason?: string;
  initialError?: string;
  oauthProviders?: OAuthProvidersStatus;
  onClose: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthModal({
  isOpen,
  initialTab = "register",
  reason,
  initialError = "",
  oauthProviders,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  useEffect(() => {
    if (!isOpen) return;
    if (initialError) {
      setError(initialError);
    } else {
      setError("");
    }
  }, [isOpen, initialError]);

  if (!isOpen) return null;

  const hasOAuth = Boolean(oauthProviders?.google || oauthProviders?.facebook);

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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="p-5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-6 h-6 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-black truncate">Tài Khoản Phụ Huynh</h3>
              <p className="text-xs text-white/85 truncate">
                Lưu tiến độ học &amp; nhận lượt AI chấm chữ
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

          {/* Nút Đăng nhập Google & Facebook (hiển thị khi Admin đã cấu hình Key) */}
          {hasOAuth && (
            <div className="space-y-2.5 mb-4">
              {oauthProviders?.google && (
                <a
                  href="/api/auth/google"
                  className="w-full min-h-[46px] px-4 rounded-2xl border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 bg-white text-slate-800 text-xs sm:text-sm font-black flex items-center justify-center gap-2.5 active:scale-95 transition-all shadow-2xs"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Tiếp tục với Google</span>
                </a>
              )}

              {oauthProviders?.facebook && (
                <a
                  href="/api/auth/facebook"
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2.5 active:scale-95 transition-all shadow-sm"
                >
                  <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
                  </svg>
                  <span>Tiếp tục với Facebook</span>
                </a>
              )}

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[11px] font-bold uppercase">
                  <span className="bg-white px-2.5 text-slate-400">hoặc dùng SĐT phụ huynh</span>
                </div>
              </div>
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
              <span>Đăng ký</span>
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
                ✨ Tặng ngay <strong>2 lượt AI chấm chữ</strong> &amp; ôn tập mỗi ngày.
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

          <p className="mt-4 text-center text-[11px] text-slate-400 leading-relaxed">
            Bằng việc tiếp tục, bạn đồng ý với{" "}
            <Link href="/terms" className="text-violet-600 hover:underline font-semibold">
              Điều khoản sử dụng
            </Link>{" "}
            và{" "}
            <Link href="/privacy" className="text-violet-600 hover:underline font-semibold">
              Chính sách bảo mật
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
