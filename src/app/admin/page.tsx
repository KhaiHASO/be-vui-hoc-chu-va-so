"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  Database,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { UserProfile } from "@/types/hk1";
import { OrdersPlansTab } from "@/components/admin/OrdersPlansTab";
import { UsersManagerTab } from "@/components/admin/UsersManagerTab";
import { QuestionsManagerTab } from "@/components/admin/QuestionsManagerTab";
import { SettingsConfigTab, TrafficAuditTab } from "@/components/admin/SettingsAuditTabs";

type AdminSection = "overview" | "orders" | "users" | "questions" | "settings" | "traffic";

interface OverviewResponse {
  admin: UserProfile;
  totalQuestions: number;
  activeQuestions: number;
  questionsBreakdown: Array<{ subject: string; level: number; total: number; active: number }>;
  attemptStats: { totalAttempts: number; avgScore: number; excellentCount: number };
  userStats: { totalUsers: number; studentsCount: number; activeVipUsers: number; lockedUsers: number };
  revenueStats: {
    totalRevenue: number;
    monthRevenue: number;
    todayRevenue: number;
    pendingOrdersCount: number;
    paidOrdersCount: number;
  };
  paymentStatus?: {
    configured: boolean;
    bank_name: string;
    bank_account_no: string;
    bank_account_name: string;
    waitingConfirmCount: number;
  };
  pendingOrders: Array<{
    id: number;
    order_code: string;
    phone: string;
    student_name: string;
    plan_name: string;
    amount_vnd: number;
    status: string;
    created_at: number;
  }>;
  recentAttempts: Array<{
    id: number;
    student_name: string;
    subject: string;
    mode: string;
    total_questions: number;
    correct_count: number;
    score_10: number;
    created_at: number;
  }>;
  dailySeries: Array<{ date: string; revenue: number; registrations: number }>;
  trafficStats: {
    totalVisits: number;
    todayVisits: number;
    activeNow: number;
    uniqueIpsCount: number;
  };
}

export default function AdminDashboardPage() {
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginUsername, setLoginUsername] = useState("admin");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [section, setSection] = useState<AdminSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [paywallBadge, setPaywallBadge] = useState<{ paywallActive: boolean; demoFreeAll: boolean } | null>(null);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const json = await res.json();
      setAdminUser(json?.user?.role === "admin" ? json.user : null);
    } catch {
      setAdminUser(null);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const loadOverviewAndStatus = useCallback(async () => {
    try {
      const [ovRes, entRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/entitlements", { cache: "no-store" }),
      ]);
      if (ovRes.ok) {
        const ovJson = await ovRes.json();
        if (ovJson.success) setOverview(ovJson);
      }
      if (entRes.ok) {
        const entJson = await entRes.json();
        if (entJson.entitlements) {
          setPaywallBadge({
            paywallActive: entJson.entitlements.paywallActive,
            demoFreeAll: entJson.entitlements.demoFreeAll,
          });
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (adminUser) loadOverviewAndStatus();
  }, [adminUser, loadOverviewAndStatus]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setLoginError(json.error || "Đăng nhập thất bại.");
        return;
      }
      if (json.user?.role !== "admin") {
        setLoginError("Tài khoản này không có quyền Quản trị viên.");
        return;
      }
      setAdminUser(json.user);
      setLoginPassword("");
    } catch {
      setLoginError("Lỗi kết nối máy chủ.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleQuickApproveOrder = async (orderId: number) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve" }),
    });
    if (res.ok) loadOverviewAndStatus();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAdminUser(null);
  };

  if (!authChecked) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-950 text-white text-sm font-bold">
        Đang kiểm tra phiên Quản trị viên...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="min-h-[100dvh] bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-2xl text-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-black">Admin Dashboard</h1>
              <p className="text-xs text-slate-400">Quản trị thương mại &amp; học liệu Bé Vui Học</p>
            </div>
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">Tên đăng nhập Admin</label>
              <input
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">Mật khẩu</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Nhập mật khẩu quản trị"
                className="w-full min-h-[44px] px-4 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <button
              type="submit"
              disabled={loginLoading}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition-all"
            >
              {loginLoading ? "Đang xác thực..." : "Đăng nhập Quản Trị"}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-800 text-center">
            <Link href="/" className="text-xs font-bold text-slate-400 hover:text-white inline-flex items-center gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại ứng dụng học tập</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = overview?.revenueStats?.pendingOrdersCount ?? 0;
  const navItems: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: "overview", label: "Tổng Quan", icon: BarChart3 },
    { id: "orders", label: "Đơn Hàng & Gói", icon: CreditCard, badge: pendingCount },
    { id: "users", label: "Học Sinh & VIP", icon: Users },
    { id: "questions", label: "Kho Đề HK1", icon: BookOpen },
    { id: "settings", label: "Cấu Hình Hệ Thống", icon: Settings },
    { id: "traffic", label: "Lưu Lượng & Nhật Ký", icon: Activity },
  ];

  const currentNavTitle = navItems.find((n) => n.id === section)?.label || "Tổng Quan";

  const SidebarBody = (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black truncate">Bé Vui Học Admin</div>
            <div className="text-[11px] text-slate-400 truncate">SaaS Control Center</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-800 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full min-h-[46px] px-3.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all ${
                active
                  ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black shadow-md"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-2">
        <div className="px-3 py-2 rounded-xl bg-slate-800/70 text-xs">
          <div className="font-bold text-slate-200 truncate">{adminUser.display_name}</div>
          <div className="text-[11px] text-slate-400">@{adminUser.username}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[42px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-slate-100 text-slate-900 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-[100dvh] shadow-xl z-20">{SidebarBody}</aside>

      {/* Sidebar Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">{SidebarBody}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-10 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">{currentNavTitle}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {paywallBadge && (
              <button
                type="button"
                onClick={() => setSection("settings")}
                className={`min-h-[36px] px-3 rounded-full text-xs font-black hidden sm:inline-flex items-center gap-1.5 ${
                  paywallBadge.demoFreeAll
                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                    : paywallBadge.paywallActive
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-current" />
                <span>
                  {paywallBadge.demoFreeAll
                    ? "Chế độ Demo Mở Full"
                    : paywallBadge.paywallActive
                    ? "Freemium Đang Hoạt Động"
                    : "Paywall Đang Tắt"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={loadOverviewAndStatus}
              className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
            <Link
              href="/"
              className="min-h-[40px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trang học</span>
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
          {section === "overview" && overview && (
            <div className="space-y-6">
              {/* 4 KPI Cards ngay ngắn */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>Doanh Thu (Tháng / Tổng)</span>
                    <Wallet className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-2">
                    {overview.revenueStats.monthRevenue.toLocaleString("vi-VN")}đ
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Hôm nay: {overview.revenueStats.todayRevenue.toLocaleString("vi-VN")}đ · Tổng:{" "}
                    {overview.revenueStats.totalRevenue.toLocaleString("vi-VN")}đ
                  </p>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>Đơn Hàng Chờ Duyệt</span>
                    <Clock className="w-4 h-4 text-rose-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-rose-600 mt-2">
                    {overview.revenueStats.pendingOrdersCount}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Đã thanh toán thành công: {overview.revenueStats.paidOrdersCount} đơn
                  </p>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>Thành Viên VIP Đang Chạy</span>
                    <Crown className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-amber-600 mt-2">
                    {overview.userStats.activeVipUsers}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Tổng học sinh đăng ký: {overview.userStats.studentsCount} · Khóa: {overview.userStats.lockedUsers}
                  </p>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>Lưu Lượng &amp; Thi Thử HK1</span>
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-indigo-700 mt-2">
                    {overview.trafficStats.totalVisits.toLocaleString("vi-VN")}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {overview.attemptStats.totalAttempts} lượt nộp bài (TB {overview.attemptStats.avgScore}/10) ·{" "}
                    {overview.activeQuestions}/{overview.totalQuestions} câu
                  </p>
                </div>
              </div>

              {/* Phễu chuyển đổi & Biểu đồ 14 ngày */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
                  <h2 className="text-sm font-black text-slate-800">Phễu Chuyển Đổi Khách Hàng</h2>
                  {[
                    {
                      label: "1. IP Người dùng thực tế tiếp cận",
                      val: overview.trafficStats.uniqueIpsCount,
                      color: "bg-slate-800",
                      pct: 100,
                    },
                    {
                      label: "2. Phụ huynh đăng ký tài khoản",
                      val: overview.userStats.studentsCount,
                      color: "bg-violet-600",
                      pct: Math.min(100, Math.round((overview.userStats.studentsCount / Math.max(1, overview.trafficStats.uniqueIpsCount)) * 100)),
                    },
                    {
                      label: "3. Thành viên VIP trả phí",
                      val: overview.userStats.activeVipUsers,
                      color: "bg-amber-500",
                      pct: Math.min(100, Math.round((overview.userStats.activeVipUsers / Math.max(1, overview.userStats.studentsCount)) * 100)),
                    },
                  ].map((step) => (
                    <div key={step.label} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/60">
                      <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                        <span>{step.label}</span>
                        <span className="font-black">{step.val.toLocaleString("vi-VN")}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className={`h-full rounded-full ${step.color}`} style={{ width: `${Math.max(4, step.pct)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-7 p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="text-sm font-black text-slate-800">Đơn Hàng Cần Duyệt Nhanh</h2>
                    {overview.paymentStatus && (
                      <button
                        type="button"
                        onClick={() => setSection("settings")}
                        className={`px-3 py-1 rounded-full text-[11px] font-black border inline-flex items-center gap-1.5 ${
                          overview.paymentStatus.configured
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>
                          {overview.paymentStatus.configured
                            ? `VietQR: ${overview.paymentStatus.bank_name} · ${overview.paymentStatus.bank_account_no}`
                            : "Chưa cấu hình VietQR"}
                        </span>
                      </button>
                    )}
                  </div>

                  {overview.paymentStatus && (
                    <div className="mb-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-black text-slate-800">Cổng Thu Phí VietQR: </span>
                        <span className="text-slate-600">
                          {overview.paymentStatus.bank_name} · {overview.paymentStatus.bank_account_no} ·{" "}
                          {overview.paymentStatus.bank_account_name}
                        </span>
                      </div>
                      {overview.paymentStatus.waitingConfirmCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setSection("orders")}
                          className="px-2.5 py-1 rounded-full bg-rose-600 text-white font-black text-[11px] animate-pulse"
                        >
                          {overview.paymentStatus.waitingConfirmCount} đơn khách đã báo CK!
                        </button>
                      )}
                    </div>
                  )}

                  {overview.pendingOrders.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      Không có đơn hàng nào đang chờ xử lý.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {overview.pendingOrders.map((o) => (
                        <div
                          key={o.id}
                          className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-black text-indigo-700 mr-2">{o.order_code}</span>
                            <span className="font-bold text-slate-900">{o.student_name}</span> ({o.phone}) ·{" "}
                            <strong className="text-rose-600">{o.amount_vnd.toLocaleString("vi-VN")}đ</strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickApproveOrder(o.id)}
                            className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Duyệt VIP</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Biểu đồ Doanh Thu & Đăng Ký 14 Ngày */}
              {overview.dailySeries && overview.dailySeries.length > 0 && (() => {
                const maxRev = Math.max(1, ...overview.dailySeries.map((d) => d.revenue));
                const maxReg = Math.max(1, ...overview.dailySeries.map((d) => d.registrations));
                return (
                  <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-black text-slate-800">Biểu Đồ Doanh Thu &amp; Đăng Ký 14 Ngày</h2>
                      <div className="flex items-center gap-4 text-[11px] font-bold text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                          Doanh thu (VNĐ)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-violet-500 inline-block" />
                          Đăng ký mới
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-14 gap-1.5 items-end h-36 pt-4 border-b border-slate-100">
                      {overview.dailySeries.map((d) => {
                        const revH = d.revenue > 0 ? Math.max(10, Math.round((d.revenue / maxRev) * 100)) : 4;
                        const regH = d.registrations > 0 ? Math.max(10, Math.round((d.registrations / maxReg) * 100)) : 4;
                        const shortDate = d.date.slice(5);
                        return (
                          <div key={d.date} className="flex flex-col items-center justify-end h-full gap-1 min-w-0">
                            <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                              <div
                                title={`${d.date}: ${d.revenue.toLocaleString("vi-VN")}đ`}
                                className={`w-1/2 rounded-t transition-all ${d.revenue > 0 ? "bg-emerald-500" : "bg-slate-200"}`}
                                style={{ height: `${revH}%` }}
                              />
                              <div
                                title={`${d.date}: ${d.registrations} học sinh mới`}
                                className={`w-1/2 rounded-t transition-all ${d.registrations > 0 ? "bg-violet-500" : "bg-slate-200"}`}
                                style={{ height: `${regH}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 truncate w-full text-center">
                              {shortDate}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Bài thi vừa nộp gần đây */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
                <h2 className="text-sm font-black text-slate-800 mb-3">Bài Thi HK1 Học Sinh Vừa Nộp</h2>
                {overview.recentAttempts.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">Chưa có bài thi nào được nộp.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {overview.recentAttempts.map((a) => (
                      <div
                        key={a.id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-black text-slate-800">
                            {a.student_name} · {a.subject === "toan" ? "Toán" : "Tiếng Việt"} ({a.mode})
                          </div>
                          <div className="text-slate-500">
                            Đúng {a.correct_count}/{a.total_questions} · {new Date(a.created_at).toLocaleString("vi-VN")}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-violet-100 text-violet-800 font-black">
                          {a.score_10}/10
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {section === "orders" && <OrdersPlansTab onOrderChanged={loadOverviewAndStatus} />}
          {section === "users" && <UsersManagerTab currentAdminId={adminUser.id} />}
          {section === "questions" && <QuestionsManagerTab />}
          {section === "settings" && <SettingsConfigTab onSettingsUpdated={loadOverviewAndStatus} />}
          {section === "traffic" && <TrafficAuditTab />}
        </main>
      </div>
    </div>
  );
}
