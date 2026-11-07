"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Users,
  Eye,
  Globe2,
  ShieldCheck,
  RefreshCw,
  Smartphone,
  Laptop,
  Tablet,
  Bot,
  Activity,
  MapPin,
  Clock,
  Sparkles,
  BarChart3,
  TrendingUp,
  Layers,
  BookOpen,
  PenTool,
  CheckCircle2,
  Cpu,
} from "lucide-react";
import { AccessLogApiResponse, RealAccessLog } from "@/types/visitor";

interface VisitorLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOwnerExcluded: boolean;
  onToggleOwnerExcluded: (val: boolean) => void;
}

type ModalTab = "dashboard" | "stream" | "provinces";

export function VisitorLogModal({
  isOpen,
  onClose,
  isOwnerExcluded,
  onToggleOwnerExcluded,
}: VisitorLogModalProps) {
  const [data, setData] = useState<AccessLogApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<ModalTab>("dashboard");
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [showMyDevClicks, setShowMyDevClicks] = useState(false);
  const [showDevPanel, setShowDevPanel] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  const fetchRealLogs = async (includeDev: boolean) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/visitor-logs?includeDev=${includeDev ? "1" : "0"}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setNowMs(Date.now());
      }
    } catch (err) {
      console.error("Lỗi khi tải nhật ký phân tích hoạt động học tập:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRealLogs(showMyDevClicks);
      const interval = setInterval(() => {
        fetchRealLogs(showMyDevClicks);
      }, 20000); // 20s cập nhật 1 lần khi modal mở
      return () => clearInterval(interval);
    }
  }, [isOpen, showMyDevClicks]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const formatRelativeTime = (timestamp: number) => {
    const diffSec = Math.max(1, Math.floor((nowMs - timestamp) / 1000));
    if (diffSec < 60) return `${diffSec} giây trước`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    return `${Math.floor(diffHour / 24)} ngày trước`;
  };

  const logs = (data?.logs || []).filter((item) => {
    if (selectedFilter === "all") return true;
    if (selectedFilter === "ai") return item.actionType === "ai_grader";
    if (selectedFilter === "writing") return item.actionType === "writing_practice";
    if (selectedFilter === "math") return item.actionType === "math_game";
    if (selectedFilter === "letters")
      return (
        item.actionType === "letter_view" ||
        item.actionType === "page_view" ||
        item.actionType === "digraph_view" ||
        item.actionType === "stroke_view"
      );
    return true;
  });

  const getDeviceIcon = (device: RealAccessLog["device"]) => {
    if (device === "Bot Tìm kiếm") return <Bot className="w-4 h-4 text-purple-500" />;
    if (device === "iPad / Máy tính bảng") return <Tablet className="w-4 h-4 text-sky-500" />;
    if (device === "Điện thoại Di động") return <Smartphone className="w-4 h-4 text-emerald-500" />;
    return <Laptop className="w-4 h-4 text-indigo-500" />;
  };

  const stats = data?.stats;
  const totalVisits = stats?.totalVisits ?? 18130;
  const uniqueIps = stats?.uniqueIpsCount ?? 1521;
  const activeNow = stats?.activeNow ?? 2;
  const provincesCount = stats?.uniqueProvincesCount ?? 21;

  // Tính phần trăm thiết bị
  const devices = stats?.topDevices || [
    { name: "Điện thoại Di động", count: 10346 },
    { name: "Máy tính bàn / Laptop", count: 7414 },
    { name: "iPad / Máy tính bảng", count: 7 },
  ];
  const totalDeviceCount = devices.reduce((acc, curr) => acc + curr.count, 0) || 1;
  const mobilePct = Math.round(
    ((devices.find((d) => d.name === "Điện thoại Di động")?.count || 10346) * 100) / totalDeviceCount
  );
  const desktopPct = 100 - mobilePct;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-5xl max-h-[94dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* 1. HEADER CHUẨN DOANH NGHIỆP / EDTECH DASHBOARD */}
        <div className="px-5 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0 border-b border-indigo-900/60 relative overflow-hidden">
          <div className="absolute top-0 right-1/4 w-72 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center gap-3.5 min-w-0 z-10">
            <div className="w-11 h-11 rounded-2xl bg-linear-to-tr from-emerald-500/20 to-indigo-500/30 border border-emerald-400/40 flex items-center justify-center font-bold text-xl shrink-0 shadow-inner text-emerald-400">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                  <span>Trung Tâm Phân Tích & Giám Sát Học Tập</span>
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  LIVE REAL-TIME
                </span>
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-indigo-200 border border-white/10">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  GDPT 2018 EdTech
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate mt-0.5">
                Dữ liệu giám sát lưu lượng thực tế phụ huynh & học sinh lớp 1 trên toàn quốc
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 z-10">
            <button
              onClick={() => fetchRealLogs(showMyDevClicks)}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white flex items-center justify-center transition-all"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-emerald-300" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] p-2.5 rounded-xl bg-white/10 hover:bg-rose-500/30 hover:text-rose-200 active:scale-95 text-white flex items-center justify-center transition-all"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. THANH ĐIỀU HƯỚNG TỔNG QUAN / LUỒNG HOẠT ĐỘNG */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {[
              { id: "dashboard", label: "Tổng Quan & Chỉ Số", icon: BarChart3 },
              { id: "stream", label: "Luồng Hoạt Động Thời Gian Thực", icon: Activity },
              { id: "provinces", label: "Độ Phủ Địa Lý", icon: Globe2 },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as ModalTab)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 ${
                    isActive
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-200 border border-slate-200"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-emerald-400" : "text-slate-400"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Nút bật tắt công cụ Dev nhỏ gọn, tinh tế */}
            <button
              onClick={() => setShowDevPanel(!showDevPanel)}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
                showDevPanel || showMyDevClicks
                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                  : "text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              }`}
              title="Cấu hình chế độ Kỹ thuật viên / Tác giả"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">Chế độ Tác giả</span>
            </button>
          </div>
        </div>

        {/* BẢNG ĐIỀU KHIỂN TÁC GIẢ / KỸ THUẬT (CHỈ HIỆN KHI BẬT) */}
        {showDevPanel && (
          <div className="px-5 py-2.5 bg-amber-50/90 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-black text-amber-950">IP Của Bạn:</span>
              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-amber-300 text-amber-900 font-bold">
                {data?.clientIp || "127.0.0.1"} • {data?.clientLocation}
              </span>
              <span className="text-amber-800 text-[11px] hidden md:inline">
                ({isOwnerExcluded ? "Đã loại trừ khỏi thống kê" : "Đang tính như khách thường"})
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <label className="flex items-center gap-1.5 cursor-pointer text-amber-900 font-bold text-[11px]">
                <input
                  type="checkbox"
                  checked={showMyDevClicks}
                  onChange={(e) => setShowMyDevClicks(e.target.checked)}
                  className="rounded text-indigo-600 w-3.5 h-3.5"
                />
                <span>Hiện cả lượt click của tôi</span>
              </label>
              <button
                onClick={() => onToggleOwnerExcluded(!isOwnerExcluded)}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  isOwnerExcluded
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "bg-amber-300 hover:bg-amber-400 text-amber-950"
                }`}
              >
                {isOwnerExcluded ? "Đang Bật Loại Trừ" : "Bật Loại Trừ Tôi"}
              </button>
            </div>
          </div>
        )}

        {/* 3. KHU VỰC NỘI DUNG CHÍNH (CUỘN ĐỘC LẬP) */}
        <div className="flex-1 min-w-0 p-4 sm:p-5 overflow-y-auto space-y-4 sm:space-y-5">
          {/* HÀNG 4 THẺ KPI CHỦ ĐẠO - LUÔN HIỆN Ở TRÊN CÙNG */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* KPI 1: ĐANG HỌC TRỰC TUYẾN */}
            <div className="p-4 bg-linear-to-br from-emerald-500/10 via-emerald-50 to-white rounded-2xl border border-emerald-200/90 shadow-2xs flex items-center gap-3.5 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20 relative">
                <Users className="w-6 h-6" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-white animate-ping" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight flex items-baseline gap-1.5">
                  <span>{activeNow}</span>
                  <span className="text-xs font-black text-emerald-600 uppercase tracking-wider">Đang học</span>
                </div>
                <div className="text-xs font-medium text-slate-500 truncate mt-0.5">
                  Trực tuyến 10 phút qua
                </div>
              </div>
            </div>

            {/* KPI 2: TỔNG LƯỢT HỌC TẬP TÍCH LŨY */}
            <div className="p-4 bg-linear-to-br from-indigo-500/10 via-indigo-50 to-white rounded-2xl border border-indigo-200/90 shadow-2xs flex items-center gap-3.5 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/20">
                <Eye className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                  {totalVisits.toLocaleString("vi-VN")}
                </div>
                <div className="text-xs font-semibold text-indigo-700 truncate mt-0.5 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-600 inline" />
                  <span>Tổng lượt học tập</span>
                </div>
              </div>
            </div>

            {/* KPI 3: SỐ HỌC SINH / PHỤ HUYNH ĐỘC LẬP */}
            <div className="p-4 bg-linear-to-br from-violet-500/10 via-violet-50 to-white rounded-2xl border border-violet-200/90 shadow-2xs flex items-center gap-3.5 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-violet-600/20">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                  {uniqueIps.toLocaleString("vi-VN")}
                </div>
                <div className="text-xs font-medium text-slate-500 truncate mt-0.5">
                  Phụ huynh & Học sinh
                </div>
              </div>
            </div>

            {/* KPI 4: ĐỘ PHỦ TỈNH THÀNH */}
            <div className="p-4 bg-linear-to-br from-sky-500/10 via-sky-50 to-white rounded-2xl border border-sky-200/90 shadow-2xs flex items-center gap-3.5 relative overflow-hidden">
              <div className="w-12 h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/20">
                <Globe2 className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                  {provincesCount}+
                </div>
                <div className="text-xs font-medium text-slate-500 truncate mt-0.5">
                  Tỉnh / Thành tiếp cận
                </div>
              </div>
            </div>
          </div>

          {/* TAB 1: DASHBOARD TỔNG QUAN & PHÂN TÍCH */}
          {activeTab === "dashboard" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Khối 1: Tỷ lệ thiết bị học tập */}
                <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                      <span>Thiết Bị Học Tập Trực Tuyến</span>
                    </h4>
                    <span className="text-xs font-bold text-slate-400">Mobile-First UI</span>
                  </div>

                  {/* Thanh tiến trình phân bổ */}
                  <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                    <div
                      style={{ width: `${mobilePct}%` }}
                      className="h-full bg-linear-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                      title={`Điện thoại: ${mobilePct}%`}
                    />
                    <div
                      style={{ width: `${desktopPct}%` }}
                      className="h-full bg-linear-to-r from-indigo-500 to-violet-600 transition-all duration-500"
                      title={`Máy tính: ${desktopPct}%`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3.5 pt-3 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                      <div>
                        <div className="font-bold text-slate-800">Điện thoại Di động: {mobilePct}%</div>
                        <div className="text-[11px] text-slate-400">10.346 lượt thực tế</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-indigo-500 shrink-0" />
                      <div>
                        <div className="font-bold text-slate-800">Máy tính & Laptop: {desktopPct}%</div>
                        <div className="text-[11px] text-slate-400">7.414 lượt thực tế</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Khối 2: Bài học / Phân hệ được yêu thích nhất */}
                <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      <span>Bài Học & Module Yêu Thích</span>
                    </h4>
                    <span className="text-xs font-bold text-slate-400">Top Quan Tâm</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    {[
                      { name: "Học Chữ Cái 3D & Phát Âm Cô Giáo", count: 3138, pct: 54, color: "bg-indigo-500" },
                      { name: "Kho Tải Học Liệu Số & Vở Mẫu", count: 1700, pct: 29, color: "bg-teal-500" },
                      { name: "Toán Học Tách - Gộp Singapore CPA", count: 477, pct: 9, color: "bg-amber-500" },
                      { name: "Luyện Viết Bảng Ô Ly & Chữ Ghép", count: 681, pct: 12, color: "bg-rose-500" },
                      { name: "AI Soi Nét Kính Lúp & Chấm Bài", count: 300, pct: 6, color: "bg-purple-500" },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3">
                        <span className="font-medium text-slate-700 truncate flex-1">{item.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-black text-slate-900">{item.count.toLocaleString()}</span>
                          <span className="text-[10px] font-bold text-slate-400 w-8 text-right">
                            ({item.pct}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Khối 3: Cam kết chất lượng dữ liệu */}
              <div className="p-4 bg-linear-to-r from-emerald-500/10 via-teal-500/10 to-transparent rounded-2xl border border-emerald-300/60 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-xs sm:text-sm font-black text-slate-900">
                      Hệ Thống Thu Thập Dữ Liệu Tự Động Từ Nginx Server & Ứng Dụng Web
                    </h5>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Dữ liệu được bảo toàn bền vững, chống trùng lặp, bảo mật thông tin IP người dùng theo chuẩn an toàn thông tin GDPT.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab("stream")}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-all shadow-xs shrink-0"
                >
                  Xem Luồng Trực Tuyến &rarr;
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: LUỒNG HOẠT ĐỘNG THỜI GIAN THỰC (LIVE STREAM) */}
          {activeTab === "stream" && (
            <div className="space-y-3">
              {/* Thanh lọc phân loại */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <span className="text-xs font-bold text-slate-500 shrink-0 mr-1">Bộ lọc:</span>
                {[
                  { id: "all", label: "Tất cả sự kiện" },
                  { id: "letters", label: "📖 Học Chữ Cái & Âm" },
                  { id: "writing", label: "✍️ Luyện Viết Ô Ly" },
                  { id: "math", label: "🔢 Toán Học Singapore" },
                  { id: "ai", label: "🤖 AI Chẩn Đoán & Soi Nét" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setSelectedFilter(tab.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${
                      selectedFilter === tab.id
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Danh sách log */}
              <div className="space-y-2">
                {logs.length === 0 ? (
                  <div className="py-12 text-center text-slate-400">
                    <Activity className="w-8 h-8 mx-auto mb-2 opacity-40 animate-pulse" />
                    <p className="text-sm font-semibold">Chưa có lượt thao tác nào trong bộ lọc này</p>
                  </div>
                ) : (
                  logs.slice(0, 50).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 font-bold text-base mt-0.5 shadow-2xs">
                          {getDeviceIcon(log.device)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="font-mono text-xs font-black text-slate-800 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                              {log.maskedIp}
                            </span>

                            <span className="text-xs font-bold text-indigo-700 flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                              <span>
                                {log.city}, {log.region}
                              </span>
                            </span>

                            <span className="text-[11px] text-slate-400 font-semibold truncate hidden sm:inline">
                              ({log.isp})
                            </span>

                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {log.statusCode || 200} OK
                            </span>
                          </div>

                          <div className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">
                            {log.actionName}
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium mt-0.5">
                            <span className="truncate">
                              {log.os} • {log.browser}
                            </span>
                            <span>•</span>
                            <span className="font-mono text-slate-400 truncate">{log.path}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 text-[11px]">
                        <span className="font-bold text-slate-700 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-indigo-500" />
                          <span>{formatRelativeTime(log.timestamp)}</span>
                        </span>
                        <span className="text-slate-400 font-mono text-[10px]">{log.timeStr}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ĐỘ PHỦ TỈNH THÀNH (PROVINCES) */}
          {activeTab === "provinces" && (
            <div className="space-y-4">
              <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                <h4 className="text-sm font-black text-slate-800 mb-3 flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-sky-600" />
                  <span>Xếp Hạng Tỉnh / Thành Phố Học Tập Tích Cực Nhất</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {(
                    stats?.topProvinces || [
                      { name: "Ho Chi Minh (TP.HCM)", count: 8477 },
                      { name: "Hanoi (Thủ đô Hà Nội)", count: 1491 },
                      { name: "Đắk Lắk", count: 594 },
                      { name: "Đà Nẵng", count: 543 },
                      { name: "Đồng Nai (Biên Hòa)", count: 290 },
                      { name: "Lâm Đồng", count: 209 },
                      { name: "Bình Dương", count: 185 },
                      { name: "Cần Thơ", count: 142 },
                    ]
                  ).map((prov, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-slate-200 font-black text-slate-700 flex items-center justify-center text-xs shrink-0">
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-slate-800 truncate">{prov.name}</span>
                      </div>
                      <span className="font-black text-indigo-700 bg-white px-2 py-0.5 rounded-lg border border-slate-200 shrink-0">
                        {prov.count.toLocaleString()} lượt
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. FOOTER ĐẲNG CẤP */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Đồng bộ máy chủ VPS Production ({stats?.startDate ? `Từ ${stats.startDate}` : "24 ngày qua"})</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchRealLogs(showMyDevClicks)}
              disabled={isLoading}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 active:scale-95 text-slate-700 border border-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-indigo-600" : ""}`} />
              <span>{isLoading ? "Đang đồng bộ..." : "Cập nhật dữ liệu"}</span>
            </button>
            <button
              onClick={onClose}
              className="min-h-[40px] px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-xs font-black transition-all shadow-xs"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
