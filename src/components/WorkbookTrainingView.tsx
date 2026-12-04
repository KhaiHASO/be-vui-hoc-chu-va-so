"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  WORKBOOK_CATEGORIES,
  WORKBOOK_PAGES,
  WorkbookCategoryKey,
  WorkbookPageItem,
  getWorkbookPagesByCategory,
} from "@/data/workbookPagesData";
import {
  BookOpen,
  Sparkles,
  Award,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Download,
  ExternalLink,
  Layers,
  Grid,
  CheckCircle2,
  PenTool,
  HelpCircle,
  FileText,
  Sliders,
  Lock,
  Crown,
} from "lucide-react";
import { sound } from "@/utils/speech";

interface WorkbookTrainingViewProps {
  onGoToWriting?: (letter?: string) => void;
  onGoToGrader?: (lessonPreset?: string) => void;
  onGoToStrokes?: (strokeId?: number) => void;
  onGoToDigraphs?: (digraphId?: number) => void;
  allowedPages?: number;
  onRequestUpgrade?: (reason: string) => void;
}

export function WorkbookTrainingView({
  onGoToWriting,
  onGoToGrader,
  onGoToStrokes,
  onGoToDigraphs,
  allowedPages = 48,
  onRequestUpgrade,
}: WorkbookTrainingViewProps) {
  // Trạng thái danh mục lọc
  const [selectedCategory, setSelectedCategory] = useState<WorkbookCategoryKey>("all");

  // Trang đang xem hiện tại (nếu đang giới hạn dùng thử thì mở Trang 1 trước)
  const [currentPageNum, setCurrentPageNum] = useState<number>(allowedPages < 10 ? 1 : 10);

  useEffect(() => {
    if (allowedPages < 10 && currentPageNum > allowedPages) {
      setCurrentPageNum(1);
    }
  }, [allowedPages]);

  // Chế độ xem: 'reader' (Lật từng trang) | 'grid' (Lưới toàn bộ trang)
  const [viewMode, setViewMode] = useState<"reader" | "grid">("reader");

  // Mức phóng to (Zoom) trong chế độ xem trang
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Danh sách trang theo category được chọn
  const filteredPages = getWorkbookPagesByCategory(selectedCategory);

  // Trang hiện tại
  const currentPage: WorkbookPageItem =
    WORKBOOK_PAGES.find((p) => p.pageNumber === currentPageNum) || WORKBOOK_PAGES[0];

  // Chuyển trang lùi / tới
  const handlePrevPage = () => {
    sound.playTone(440, 0.05);
    setCurrentPageNum((prev) => (prev > 1 ? prev - 1 : 48));
  };

  const handleNextPage = () => {
    sound.playTone(523.25, 0.05);
    setCurrentPageNum((prev) => (prev < 48 ? prev + 1 : 1));
  };

  // Phím tắt điều hướng bàn phím
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== "reader") return;
      if (e.key === "ArrowLeft") {
        handlePrevPage();
      } else if (e.key === "ArrowRight") {
        handleNextPage();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewMode, currentPageNum]);

  return (
    <div className="w-full flex flex-col gap-6 select-none animate-fadeIn">
      {/* 1. HERO HEADER: VAI TRÒ DỮ LIỆU HUẤN LUYỆN AI & GROUND TRUTH */}
      <div className="p-5 sm:p-6 rounded-3xl bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl border border-indigo-800/40 relative overflow-hidden">
        {/* Họa tiết trang trí chìm */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -top-10 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-violet-500/30 text-violet-200 border border-violet-400/40 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Dữ Liệu Huấn Luyện AI • Ground Truth Sư Phạm
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                48 Trang Chuẩn Khổ Dọc
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                311 Vector Nét Đỏ #dc2626
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white flex items-center gap-2.5">
              <span>📚 Vở Học Sinh Chữ Đẹp 1</span>
              <span className="text-xs sm:text-sm font-bold text-violet-300 font-mono bg-violet-950/80 px-2.5 py-1 rounded-xl border border-violet-700/60">
                Bản Điện Tử 48 Trang
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Tập hợp toàn bộ 48 trang sách chuẩn mực từ giáo trình thực nghiệm của cô giáo{" "}
              <strong className="text-amber-300">Nguyễn Thị Phương Anh</strong>. Đây là bộ dữ liệu
              nguyên bản (Ground Truth) dùng để huấn luyện mô hình Thị giác máy tính AI chấm nét chữ
              viết tay, căn chỉnh 4 dòng kẻ ô ly và đối sánh độ cong, độ rộng vi sai từng nét mực.
            </p>
          </div>

          {/* Nút thao tác nhanh */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {allowedPages >= 48 ? (
              <a
                href="/docs/HocSinhChuDep1_BanDienTu.pdf"
                download
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-xs sm:text-sm font-bold text-white border border-slate-700 transition-all flex items-center gap-2 shadow-sm"
                title="Tải toàn bộ file PDF gốc 48 trang (22 MB)"
              >
                <Download className="w-4 h-4 text-amber-400" />
                <span>Tải PDF Gốc (22 MB)</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onRequestUpgrade?.("Tài khoản VIP được mở trọn 48 trang Vở Chữ Đẹp & tải file PDF gốc 22MB để in cho bé!")
                }
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 text-xs sm:text-sm font-bold text-amber-200 border border-amber-400/40 transition-all flex items-center gap-2 shadow-sm"
              >
                <Lock className="w-4 h-4 text-amber-300" />
                <span>Tải PDF Gốc (VIP)</span>
              </button>
            )}

            <button
              onClick={() => onGoToGrader?.()}
              className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-95 text-xs sm:text-sm font-black text-white shadow-md transition-all flex items-center gap-2"
            >
              <Award className="w-4 h-4 text-yellow-300" />
              <span>Thử AI Chấm Bài ⭐</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. THANH PHÂN LOẠI CATEGORY & CHUYỂN CHẾ ĐỘ XEM */}
      <div className="flex flex-col gap-3">
        {/* Hàng Tabs Category */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin max-w-full">
            {WORKBOOK_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.key;
              const count = getWorkbookPagesByCategory(cat.key).length;
              return (
                <button
                  key={cat.key}
                  onClick={() => {
                    sound.playTone(480, 0.05);
                    setSelectedCategory(cat.key);
                    // Tự động nhảy đến trang đầu tiên của category nếu đang ở reader mode
                    const pagesInCat = getWorkbookPagesByCategory(cat.key);
                    if (pagesInCat.length > 0) {
                      setCurrentPageNum(pagesInCat[0].pageNumber);
                    }
                  }}
                  className={`min-h-[42px] px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 active:scale-95 shrink-0 ${
                    isSelected
                      ? "bg-violet-600 text-white shadow-md font-black"
                      : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-200"
                  }`}
                  title={cat.description}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-full font-bold ${
                      isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Nút chuyển đổi Chế độ xem: Lật Sách vs Lưới Trang */}
          <div className="flex items-center gap-1.5 p-1 bg-white rounded-2xl border border-slate-200/90 shadow-2xs self-end">
            <button
              onClick={() => {
                sound.playTone(500, 0.04);
                setViewMode("reader");
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === "reader"
                  ? "bg-slate-900 text-white font-black shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Lật Cuốn Xem</span>
            </button>
            <button
              onClick={() => {
                sound.playTone(500, 0.04);
                setViewMode("grid");
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === "grid"
                  ? "bg-slate-900 text-white font-black shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Lưới 48 Trang</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. KHÔNG GIAN HIỂN THỊ CHÍNH (THEO CHẾ ĐỘ VIEW) */}
      {viewMode === "reader" ? (
        /* ================= CHẾ ĐỘ 1: LẬT CUỐN TƯƠNG TÁC (READER MODE) ================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI (7/12): KHUNG HIỂN THỊ TRANG SÁCH & THANH ĐIỀU HƯỚNG */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Thanh công cụ phóng to / thu nhỏ / toàn màn hình */}
            <div className="flex items-center justify-between px-3 py-2 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-800 bg-amber-100 text-amber-900 px-2.5 py-1 rounded-xl">
                  Trang {currentPage.pageNumber} / 48
                </span>
                <span className="text-xs font-bold text-slate-500 truncate max-w-[200px] sm:max-w-xs">
                  {currentPage.title}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  title="Thu nhỏ (-)"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold text-slate-500 w-10 text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.2))}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  title="Phóng to (+)"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setZoomLevel(1)}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  title="Về kích thước chuẩn (100%)"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Khung Trang Sách (Book Stage) */}
            <div className="relative w-full aspect-[1/1.55] bg-slate-900/95 rounded-3xl p-3 sm:p-4 shadow-2xl border border-slate-800 flex items-center justify-center overflow-hidden group">
              {/* Ảnh Trang Sách (WebP tối ưu với fallback) */}
              <div
                className="relative w-full h-full rounded-2xl overflow-hidden shadow-inner flex items-center justify-center transition-transform duration-200 ease-out"
                style={{ transform: `scale(${zoomLevel})` }}
              >
                <img
                  src={currentPage.imageWebp}
                  alt={currentPage.title}
                  className={`w-full h-full object-contain rounded-2xl select-none ${
                    currentPage.pageNumber > allowedPages ? "blur-md opacity-40" : ""
                  }`}
                  loading="eager"
                  onError={(e) => {
                    // Fallback sang file jpg nếu webp không load được
                    (e.target as HTMLImageElement).src = currentPage.imageJpg;
                  }}
                />
                {currentPage.pageNumber > allowedPages && (
                  <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-10">
                    <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center mb-3">
                      <Lock className="w-7 h-7 text-amber-300" />
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-white">
                      Trang {currentPage.pageNumber}/48 Dành Cho Thành Viên VIP
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-sm">
                      Tài khoản hiện tại được xem thử {allowedPages} trang đầu. Nâng cấp VIP để mở trọn bộ 48 trang &amp; tải PDF in ra giấy!
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onRequestUpgrade?.("Mở khóa trọn bộ 48 trang Vở Học Sinh Chữ Đẹp 1 & tải PDF in tại nhà!")
                      }
                      className="mt-4 min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-2 shadow-lg active:scale-95"
                    >
                      <Crown className="w-4 h-4" />
                      <span>Mở khóa trọn 48 trang</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Nút lùi trang nổi bên trái */}
              <button
                onClick={handlePrevPage}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-2xl bg-white/90 hover:bg-white text-slate-900 shadow-xl flex items-center justify-center active:scale-90 transition-all opacity-80 hover:opacity-100 border border-slate-300"
                title="Trang trước (Phím mũi tên trái ←)"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              {/* Nút tới trang nổi bên phải */}
              <button
                onClick={handleNextPage}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-2xl bg-white/90 hover:bg-white text-slate-900 shadow-xl flex items-center justify-center active:scale-90 transition-all opacity-80 hover:opacity-100 border border-slate-300"
                title="Trang tiếp theo (Phím mũi tên phải →)"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Thanh trượt lướt nhanh 48 trang (Slider) */}
            <div className="p-3 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3">
              <button
                onClick={handlePrevPage}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors"
              >
                ← Trước
              </button>

              <input
                type="range"
                min={1}
                max={48}
                value={currentPage.pageNumber}
                onChange={(e) => setCurrentPageNum(parseInt(e.target.value))}
                className="flex-1 accent-violet-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />

              <button
                onClick={handleNextPage}
                className="px-2.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-bold text-white transition-colors"
              >
                Tiếp →
              </button>
            </div>
          </div>

          {/* CỘT PHẢI (5/12): BẢNG PHÂN TÍCH DỮ LIỆU HUẤN LUYỆN AI & GHI CHÚ SƯ PHẠM */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Thẻ Thông Tin Bài Học & Vai Trò AI */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-violet-100 text-violet-800 border border-violet-200">
                  {currentPage.categoryLabel}
                </span>

                {currentPage.isGroundTruthHighlight && (
                  <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 shadow-2xs flex items-center gap-1">
                    ⭐ AI Ground Truth Vàng
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-lg font-black text-slate-900 leading-snug">
                  {currentPage.title}
                </h2>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {currentPage.lessons.map((ls, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      {ls}
                    </span>
                  ))}
                  {currentPage.focusLetters.map((fl, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-black px-2 py-0.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 font-mono"
                    >
                      {fl}
                    </span>
                  ))}
                </div>
              </div>

              {/* Vai trò trong Huấn Luyện AI */}
              <div className="p-3.5 rounded-2xl bg-linear-to-r from-violet-50 to-indigo-50 border border-violet-200/70 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-violet-900">
                  <Sparkles className="w-4 h-4 text-violet-600" />
                  <span>Vai Trò Trong Huấn Luyện Thị Giác Máy Tính AI:</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {currentPage.aiRole}
                </p>
              </div>

              {/* Góc Bàn Bạc Sư Phạm Cùng Phụ Huynh */}
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  <span>Góc Bàn Bạc Sư Phạm (Cô Giáo Nguyễn Thị Phương Anh):</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {currentPage.pedagogicalNote}
                </p>
              </div>

              {/* Mẫu Vector Chữ Đỏ Chuẩn Mực (#dc2626) liên quan */}
              {currentPage.relatedMasters.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-600 flex items-center justify-between">
                    <span>Mẫu Vector Chữ Đỏ Đối Soát (#dc2626):</span>
                    <span className="text-[10px] text-violet-600 font-bold">
                      {currentPage.relatedMasters.length} mẫu có sẵn
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {currentPage.relatedMasters.map((m, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-black font-mono flex items-center gap-1"
                      >
                        <span className="w-2 h-2 rounded-full bg-rose-600 inline-block" />
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Các nút hành động 1-Click chuyển tiếp sang tính năng khác */}
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                {currentPage.quickAction?.type === "writing" && (
                  <button
                    onClick={() => onGoToWriting?.(currentPage.quickAction?.targetLetter)}
                    className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-700 active:scale-95 text-xs font-black text-white shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <PenTool className="w-4 h-4" />
                    <span>Tập Viết Chữ Này Trên Ô Ly</span>
                  </button>
                )}

                {currentPage.quickAction?.type === "grader" && (
                  <button
                    onClick={() => onGoToGrader?.(currentPage.quickAction?.targetLetter)}
                    className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-95 text-xs font-black text-white shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Award className="w-4 h-4 text-yellow-300" />
                    <span>Chấm Điểm Bài Này Với AI ⭐</span>
                  </button>
                )}

                {currentPage.quickAction?.type === "strokes" && (
                  <button
                    onClick={() => onGoToStrokes?.(1)}
                    className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-xs font-black text-white shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Luyện 11 Nét Cơ Bản</span>
                  </button>
                )}

                {currentPage.quickAction?.type === "digraphs" && (
                  <button
                    onClick={() => onGoToDigraphs?.()}
                    className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-xs font-black text-white shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Luyện 14 Vần Ghép</span>
                  </button>
                )}

                <a
                  href={currentPage.imageJpg}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors flex items-center justify-center gap-1.5"
                  title="Mở ảnh trang sách độ phân giải gốc để in hoặc soi nét"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở Ảnh Gốc</span>
                </a>
              </div>
            </div>

            {/* Dải thumbnail xem nhanh các trang lân cận */}
            <div className="p-4 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5">
              <div className="text-xs font-bold text-slate-500 flex items-center justify-between">
                <span>Các Trang Trong Chuyên Đề ({filteredPages.length} trang):</span>
                <span className="text-[11px] font-mono text-violet-600 font-bold">
                  Bấm để chuyển nhanh
                </span>
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-48 overflow-y-auto p-1 scrollbar-thin">
                {filteredPages.map((p) => {
                  const isCurrent = p.pageNumber === currentPage.pageNumber;
                  return (
                    <button
                      key={p.pageNumber}
                      onClick={() => {
                        sound.playTone(520, 0.04);
                        setCurrentPageNum(p.pageNumber);
                      }}
                      className={`aspect-[1/1.5] rounded-xl overflow-hidden relative border transition-all active:scale-95 ${
                        isCurrent
                          ? "ring-2 ring-violet-600 ring-offset-2 border-violet-600 shadow-md scale-105"
                          : "border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100"
                      }`}
                      title={p.title}
                    >
                      <img
                        src={p.imageWebp}
                        alt={`Trang ${p.pageNumber}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-white text-[9px] font-black text-center py-0.5">
                        {p.pageNumber}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================= CHẾ ĐỘ 2: LƯỚI TRANG TRỰC QUAN (GRID INSPECTOR) ================= */
        <div className="space-y-4">
          <div className="flex items-center justify-between px-4 py-2 bg-slate-100 rounded-2xl text-xs font-bold text-slate-600">
            <span>
              Đang hiển thị {filteredPages.length} trang thuộc chuyên đề:{" "}
              <strong className="text-violet-700">
                {WORKBOOK_CATEGORIES.find((c) => c.key === selectedCategory)?.label}
              </strong>
            </span>
            <span className="text-slate-400">Bấm vào bất kỳ trang nào để mở to và lật sách</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {filteredPages.map((page) => {
              const isSelected = page.pageNumber === currentPageNum;
              return (
                <div
                  key={page.pageNumber}
                  onClick={() => {
                    sound.playTone(523.25, 0.05);
                    setCurrentPageNum(page.pageNumber);
                    setViewMode("reader");
                  }}
                  className={`bg-white rounded-2xl border overflow-hidden cursor-pointer group hover:shadow-lg transition-all flex flex-col ${
                    isSelected
                      ? "ring-2 ring-violet-600 border-violet-600 shadow-md"
                      : "border-slate-200/90 hover:border-violet-300"
                  }`}
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-[1/1.5] bg-slate-100 overflow-hidden">
                    <img
                      src={page.imageWebp}
                      alt={page.title}
                      className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />

                    {/* Badge số trang */}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-slate-900/85 text-white font-mono text-[10px] font-black shadow-xs">
                      P.{page.pageNumber}
                    </span>

                    {/* Badge Ground Truth Vàng */}
                    {page.isGroundTruthHighlight && (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-lg bg-amber-400 text-slate-900 font-bold text-[9px] shadow-xs">
                        ⭐ AI Gold
                      </span>
                    )}
                  </div>

                  {/* Thông tin vắn tắt */}
                  <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1">
                    <h3 className="text-xs font-black text-slate-800 line-clamp-2 leading-snug group-hover:text-violet-600 transition-colors">
                      {page.title}
                    </h3>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-400">
                      <span className="truncate max-w-[80px]">{page.categoryLabel}</span>
                      <span className="text-violet-600 font-bold group-hover:underline">Xem &gt;</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. KHU VỰC BÀN BẠC SƯ PHẠM & CƠ SỞ KHOA HỌC DỮ LIỆU */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
            💡
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              Cơ Sở Khoa Học & Mối Liên Kết Giữa Sách In Và Trí Tuệ Nhân Tạo
            </h3>
            <p className="text-xs text-slate-500">
              Giải thích vì sao Vở Học Sinh Chữ Đẹp 1 là trái tim của hệ thống công nghệ
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-800">
              <span className="w-5 h-5 rounded-full bg-violet-600 text-white flex items-center justify-center text-[10px]">
                1
              </span>
              <span>Sách In & Vở Viết Tay Thật</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Trẻ em lớp Một bắt buộc phải viết thật trên giấy ô ly bằng bút chì/bút mực để phát triển
              cơ ngón tay và xúc giác. Công nghệ không bao giờ thay thế trang giấy trắng và chiếc bút.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-800">
              <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px]">
                2
              </span>
              <span>311 Vector Nét Đỏ (#dc2626)</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Toàn bộ chữ mẫu của giáo viên được số hóa thành vector màu đỏ độc quyền. Đây là thước đo
              ma trận chuẩn mực tuyệt đối để đối sánh vi sai với chữ viết tay của bé.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-800">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">
                3
              </span>
              <span>AI Thị Giác & Cẩm Nang Cha Mẹ</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Điện thoại chụp ảnh trang vở ➜ AI nhận diện chính xác từng nét, soi kính lúp 4 ô ly và
              hướng dẫn phụ huynh uốn nắn kịp thời mà không cần kiến thức sư phạm chuyên sâu.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
