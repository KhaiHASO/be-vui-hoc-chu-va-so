"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Crown,
  Database,
  Eye,
  EyeOff,
  GraduationCap,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import type { AdminExamQuestion, UserProfile } from "@/types/hk1";

type AdminTab = "overview" | "questions" | "attempts" | "users";

interface OverviewData {
  admin: UserProfile;
  totalQuestions: number;
  activeQuestions: number;
  questionsBreakdown: Array<{ subject: string; level: number; total: number; active: number }>;
  attemptStats: { totalAttempts: number; avgScore: number; excellentCount: number };
  userStats: { totalUsers: number; paidUsers: number; studentsCount: number };
  recentAttempts: Array<{
    id: number;
    student_name: string;
    subject: string;
    mode: string;
    total_questions: number;
    correct_count: number;
    score_10: number;
    duration_sec: number;
    created_at: number;
  }>;
  trafficStats: {
    totalVisits: number;
    todayVisits: number;
    activeNow: number;
    uniqueIpsCount: number;
    uniqueProvincesCount: number;
  };
}

interface AdminAttemptRow {
  id: number;
  student_name: string;
  subject: string;
  mode: string;
  total_questions: number;
  correct_count: number;
  score_10: number;
  duration_sec: number;
  client_ip: string;
  created_at: number;
  breakdown: Array<{ level: number; label: string; correct: number; total: number; percent: number }>;
}

interface AdminUserRow extends UserProfile {
  attempts_count: number;
  avg_score: number | null;
}

export default function AdminDashboardPage() {
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginUsername, setLoginUsername] = useState("admin");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [questions, setQuestions] = useState<AdminExamQuestion[]>([]);
  const [attempts, setAttempts] = useState<AdminAttemptRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);

  // Filters for questions
  const [qSubject, setQSubject] = useState("all");
  const [qLevel, setQLevel] = useState("all");
  const [qSearch, setQSearch] = useState("");

  // New question form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newQ, setNewQ] = useState({
    subject: "toan",
    level: 1,
    topic: "Phép tính phạm vi 10",
    prompt: "",
    visual_hint: "",
    opt1: "",
    opt2: "",
    opt3: "",
    correct_idx: 0,
    explanation: "",
    tier: "free",
  });
  const [formMsg, setFormMsg] = useState("");

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const json = await res.json();
      if (json?.user && json.user.role === "admin") {
        setAdminUser(json.user);
      } else {
        setAdminUser(null);
      }
    } catch {
      setAdminUser(null);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const loadOverview = useCallback(async () => {
    setLoadingTab(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success) setOverview(json);
      }
    } finally {
      setLoadingTab(false);
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoadingTab(true);
    try {
      const params = new URLSearchParams({ subject: qSubject, level: qLevel, q: qSearch });
      const res = await fetch(`/api/admin/questions?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success) setQuestions(json.questions);
      }
    } finally {
      setLoadingTab(false);
    }
  }, [qSubject, qLevel, qSearch]);

  const loadAttempts = useCallback(async () => {
    setLoadingTab(true);
    try {
      const res = await fetch("/api/admin/attempts?limit=150", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success) setAttempts(json.attempts);
      }
    } finally {
      setLoadingTab(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoadingTab(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success) setUsers(json.users);
      }
    } finally {
      setLoadingTab(false);
    }
  }, []);

  useEffect(() => {
    if (!adminUser) return;
    if (activeTab === "overview") loadOverview();
    else if (activeTab === "questions") loadQuestions();
    else if (activeTab === "attempts") loadAttempts();
    else if (activeTab === "users") loadUsers();
  }, [adminUser, activeTab, loadOverview, loadQuestions, loadAttempts, loadUsers]);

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

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAdminUser(null);
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg("");
    const options = [newQ.opt1, newQ.opt2, newQ.opt3].map((s) => s.trim()).filter(Boolean);
    const correctAnswer = options[newQ.correct_idx] || options[0] || "";
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: newQ.subject,
        level: Number(newQ.level),
        topic: newQ.topic,
        prompt: newQ.prompt,
        visual_hint: newQ.visual_hint,
        options,
        correct_answer: correctAnswer,
        explanation: newQ.explanation,
        tier: newQ.tier,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setFormMsg(json.error || "Lỗi thêm câu hỏi.");
      return;
    }
    setShowAddForm(false);
    setNewQ({
      subject: newQ.subject,
      level: newQ.level,
      topic: newQ.topic,
      prompt: "",
      visual_hint: "",
      opt1: "",
      opt2: "",
      opt3: "",
      correct_idx: 0,
      explanation: "",
      tier: "free",
    });
    loadQuestions();
  };

  const toggleQuestionField = async (q: AdminExamQuestion, patch: Record<string, unknown>) => {
    await fetch(`/api/admin/questions/${q.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    loadQuestions();
  };

  const deleteQuestion = async (id: number) => {
    if (!confirm("Xóa vĩnh viễn câu hỏi này khỏi cơ sở dữ liệu?")) return;
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    loadQuestions();
  };

  const updateUser = async (id: number, patch: { tier?: string; role?: string }) => {
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    loadUsers();
  };

  const formatDate = (ms: number) => {
    if (!ms) return "—";
    return new Date(ms).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (!authChecked) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-950 text-white text-sm font-bold">
        Đang kiểm tra phiên Quản trị viên...
      </div>
    );
  }

  // Màn hình đăng nhập Admin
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
              <p className="text-xs text-slate-400">Hệ thống Quản trị Bé Vui Học Chữ Và Số</p>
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
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition-all"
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

  return (
    <div className="min-h-[100dvh] bg-slate-100 text-slate-900 flex flex-col">
      {/* Header Admin */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white px-4 sm:px-6 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-black truncate">Quản Trị Bé Vui Học (SQLite Real-Time)</h1>
            <p className="text-xs text-slate-400 truncate">
              Xin chào, {adminUser.display_name} ({adminUser.username})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Trang học</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center gap-2 min-w-max">
          {[
            { id: "overview" as AdminTab, label: "Tổng Quan & Lưu Lượng", icon: BarChart3 },
            { id: "questions" as AdminTab, label: "Ngân Hàng Câu Hỏi HK1 (CRUD)", icon: BookOpen },
            { id: "attempts" as AdminTab, label: "Lịch Sử Bài Thi Học Sinh", icon: Trophy },
            { id: "users" as AdminTab, label: "Người Dùng & Gói Thương Mại", icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all active:scale-95 ${
                  active ? "bg-slate-900 text-amber-300 shadow-xs" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Tổng Lượt Học (Live)</span>
                  <Activity className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl font-black text-slate-900 mt-2">
                  {overview.trafficStats.totalVisits.toLocaleString("vi-VN")}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {overview.trafficStats.uniqueIpsCount.toLocaleString("vi-VN")} IP · {overview.trafficStats.activeNow} đang online
                </p>
              </div>

              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Ngân Hàng Câu Hỏi SQLite</span>
                  <GraduationCap className="w-4 h-4 text-violet-600" />
                </div>
                <div className="text-3xl font-black text-violet-700 mt-2">{overview.totalQuestions}</div>
                <p className="text-xs text-slate-500 mt-1">Đang kích hoạt: {overview.activeQuestions} câu (3 mức độ)</p>
              </div>

              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Lượt Nộp Bài Thi HK1</span>
                  <Trophy className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-3xl font-black text-amber-600 mt-2">{overview.attemptStats.totalAttempts}</div>
                <p className="text-xs text-slate-500 mt-1">
                  Điểm TB: <strong>{overview.attemptStats.avgScore}/10</strong> · Giỏi (≥8): {overview.attemptStats.excellentCount}
                </p>
              </div>

              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Tài Khoản &amp; Gói Thương Mại</span>
                  <Crown className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="text-3xl font-black text-indigo-700 mt-2">{overview.userStats.totalUsers}</div>
                <p className="text-xs text-slate-500 mt-1">
                  Học sinh: {overview.userStats.studentsCount} · Pro/School: {overview.userStats.paidUsers}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Phân bổ ngân hàng câu hỏi */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <h2 className="text-sm font-black text-slate-800 mb-3">Phân Bổ Ngân Hàng Đề HK1 Theo Mức Độ</h2>
                <div className="space-y-2.5">
                  {overview.questionsBreakdown.map((row) => (
                    <div
                      key={`${row.subject}-${row.level}`}
                      className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs sm:text-sm"
                    >
                      <span className="font-bold text-slate-700">
                        {row.subject === "toan" ? "📐 Toán HK1" : "📚 Tiếng Việt HK1"} —{" "}
                        {row.level === 1 ? "Mức 1 (Nhận biết)" : row.level === 2 ? "Mức 2 (Thông hiểu)" : "Mức 3 (Vận dụng)"}
                      </span>
                      <span className="font-black text-indigo-700">
                        {row.active}/{row.total} câu
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bài làm gần đây */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-black text-slate-800">Bài Thi Vừa Nộp Gần Đây</h2>
                  <button
                    type="button"
                    onClick={loadOverview}
                    className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Làm mới</span>
                  </button>
                </div>
                {overview.recentAttempts.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">Chưa có bài thi nào được nộp.</p>
                ) : (
                  <div className="space-y-2">
                    {overview.recentAttempts.map((a) => (
                      <div
                        key={a.id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-black text-slate-800 truncate">
                            {a.student_name} · {a.subject === "toan" ? "Toán" : "Tiếng Việt"} ({a.mode})
                          </p>
                          <p className="text-slate-500">
                            Đúng {a.correct_count}/{a.total_questions} · {formatDate(a.created_at)}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-violet-100 text-violet-800 font-black shrink-0">
                          {a.score_10}/10
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QUESTIONS CRUD */}
        {activeTab === "questions" && (
          <div className="space-y-4">
            <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    placeholder="Tìm đề bài, chuyên đề..."
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold"
                  />
                </div>
                <select
                  value={qSubject}
                  onChange={(e) => setQSubject(e.target.value)}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
                >
                  <option value="all">Tất cả môn</option>
                  <option value="toan">Toán HK1</option>
                  <option value="tieng_viet">Tiếng Việt HK1</option>
                </select>
                <select
                  value={qLevel}
                  onChange={(e) => setQLevel(e.target.value)}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
                >
                  <option value="all">Tất cả mức</option>
                  <option value="1">Mức 1 — Nhận biết</option>
                  <option value="2">Mức 2 — Thông hiểu</option>
                  <option value="3">Mức 3 — Vận dụng</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm câu hỏi mới</span>
              </button>
            </div>

            {/* Form thêm câu hỏi mới */}
            {showAddForm && (
              <form onSubmit={handleCreateQuestion} className="p-5 rounded-3xl bg-white border-2 border-violet-300 shadow-md space-y-3">
                <h3 className="text-sm font-black text-violet-900">Thêm Câu Hỏi Mới Vào SQLite</h3>
                {formMsg && <p className="text-xs font-bold text-rose-600">{formMsg}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={newQ.subject}
                    onChange={(e) => setNewQ({ ...newQ, subject: e.target.value })}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="toan">Toán HK1</option>
                    <option value="tieng_viet">Tiếng Việt HK1</option>
                  </select>
                  <select
                    value={newQ.level}
                    onChange={(e) => setNewQ({ ...newQ, level: Number(e.target.value) })}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value={1}>Mức 1 — Nhận biết</option>
                    <option value={2}>Mức 2 — Thông hiểu</option>
                    <option value={3}>Mức 3 — Vận dụng</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={newQ.topic}
                    onChange={(e) => setNewQ({ ...newQ, topic: e.target.value })}
                    placeholder="Chuyên đề (vd: Đếm số)"
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                  />
                  <select
                    value={newQ.tier}
                    onChange={(e) => setNewQ({ ...newQ, tier: e.target.value })}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="free">Gói Free</option>
                    <option value="pro">Gói Pro</option>
                  </select>
                </div>

                <textarea
                  required
                  rows={2}
                  value={newQ.prompt}
                  onChange={(e) => setNewQ({ ...newQ, prompt: e.target.value })}
                  placeholder="Nội dung câu hỏi..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm font-semibold"
                />
                <input
                  type="text"
                  value={newQ.visual_hint}
                  onChange={(e) => setNewQ({ ...newQ, visual_hint: e.target.value })}
                  placeholder="Minh họa trực quan / Emoji (tùy chọn, vd: 🍎 🍎 🍎)"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { key: "opt1" as const, idx: 0, label: "Đáp án A" },
                    { key: "opt2" as const, idx: 1, label: "Đáp án B" },
                    { key: "opt3" as const, idx: 2, label: "Đáp án C" },
                  ].map((o) => (
                    <div key={o.key} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct_idx"
                        checked={newQ.correct_idx === o.idx}
                        onChange={() => setNewQ({ ...newQ, correct_idx: o.idx })}
                        title="Chọn làm đáp án đúng"
                      />
                      <input
                        type="text"
                        required
                        value={newQ[o.key]}
                        onChange={(e) => setNewQ({ ...newQ, [o.key]: e.target.value })}
                        placeholder={o.label}
                        className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                      />
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={newQ.explanation}
                  onChange={(e) => setNewQ({ ...newQ, explanation: e.target.value })}
                  placeholder="Lời giải thích cho bé sau khi nộp bài..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
                />

                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-xs font-bold text-slate-600"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
                  >
                    Lưu vào Database
                  </button>
                </div>
              </form>
            )}

            {/* Danh sách câu hỏi */}
            <div className="space-y-2.5">
              {loadingTab ? (
                <p className="text-center text-sm text-slate-500 py-8">Đang tải ngân hàng câu hỏi...</p>
              ) : (
                questions.map((q) => (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl bg-white border ${
                      q.is_active ? "border-slate-200" : "border-slate-200 opacity-60"
                    } flex flex-wrap items-start justify-between gap-3`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-black">
                          #{q.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-black">
                          {q.subject === "toan" ? "Toán" : "Tiếng Việt"}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 text-[11px] font-black">
                          Mức {q.level}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500">{q.topic}</span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-black ${
                            q.tier === "pro" ? "bg-fuchsia-100 text-fuchsia-800" : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {q.tier.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm font-black text-slate-900">{q.prompt}</p>
                      <p className="text-xs text-slate-600 mt-1">
                        Đáp án: {q.options.join(" | ")} ·{" "}
                        <strong className="text-emerald-700">Đúng: {q.correct_answer}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleQuestionField(q, { tier: q.tier === "pro" ? "free" : "pro" })}
                        className="min-h-[40px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                        title="Đổi gói Free / Pro"
                      >
                        {q.tier === "pro" ? "Chuyển Free" : "Gắn Pro"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleQuestionField(q, { is_active: !q.is_active })}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                        title={q.is_active ? "Ẩn câu hỏi" : "Hiện câu hỏi"}
                      >
                        {q.is_active ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteQuestion(q.id)}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 hover:bg-rose-100 flex items-center justify-center text-rose-600"
                        title="Xóa câu hỏi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ATTEMPTS */}
        {activeTab === "attempts" && (
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-800">Toàn Bộ Lịch Sử Bài Thi HK1 ({attempts.length} lượt)</h2>
              <button
                type="button"
                onClick={loadAttempts}
                className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm mới</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="p-3">Học sinh</th>
                    <th className="p-3">Môn / Chế độ</th>
                    <th className="p-3">Kết quả</th>
                    <th className="p-3">Phân tích 3 mức</th>
                    <th className="p-3">Thời gian nộp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="p-3 font-bold text-slate-800">{a.student_name}</td>
                      <td className="p-3">
                        <span className="font-bold">{a.subject === "toan" ? "📐 Toán" : "📚 Tiếng Việt"}</span>{" "}
                        <span className="text-xs text-slate-500">({a.mode})</span>
                      </td>
                      <td className="p-3">
                        <span className="px-2.5 py-1 rounded-lg bg-violet-100 text-violet-800 font-black">
                          {a.score_10}/10
                        </span>{" "}
                        <span className="text-xs text-slate-500">
                          ({a.correct_count}/{a.total_questions})
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {a.breakdown.map((b) => (
                            <span
                              key={b.level}
                              className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-bold text-slate-700"
                            >
                              M{b.level}: {b.correct}/{b.total}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3 text-xs text-slate-500">{formatDate(a.created_at)}</td>
                    </tr>
                  ))}
                  {attempts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-xs text-slate-500">
                        Chưa có bài thi nào được lưu trong Database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: USERS & TIERS */}
        {activeTab === "users" && (
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-800">Quản Lý Người Dùng &amp; Gói Thương Mại ({users.length})</h2>
              <button
                type="button"
                onClick={loadUsers}
                className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm mới</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="p-3">Tài khoản</th>
                    <th className="p-3">Trường / Lớp</th>
                    <th className="p-3">Bài thi / TB</th>
                    <th className="p-3">Gói Thương Mại</th>
                    <th className="p-3">Phân Quyền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="p-3">
                        <div className="font-black text-slate-900">{u.display_name}</div>
                        <div className="text-xs text-slate-500">@{u.username}</div>
                      </td>
                      <td className="p-3 text-xs text-slate-600">
                        {u.grade} {u.school_name ? `· ${u.school_name}` : ""}
                      </td>
                      <td className="p-3 text-xs font-bold text-slate-700">
                        {u.attempts_count} bài {u.avg_score !== null ? `· TB ${u.avg_score}` : ""}
                      </td>
                      <td className="p-3">
                        <select
                          value={u.tier}
                          onChange={(e) => updateUser(u.id, { tier: e.target.value })}
                          className="min-h-[40px] px-2.5 rounded-xl border border-slate-300 text-xs font-black bg-white"
                        >
                          <option value="free">FREE</option>
                          <option value="pro">PRO ⭐</option>
                          <option value="school">SCHOOL 🏫</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <select
                          value={u.role}
                          disabled={u.id === adminUser.id}
                          onChange={(e) => updateUser(u.id, { role: e.target.value })}
                          className="min-h-[40px] px-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white disabled:opacity-50"
                        >
                          <option value="student">Học sinh / Phụ huynh</option>
                          <option value="teacher">Giáo viên</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
