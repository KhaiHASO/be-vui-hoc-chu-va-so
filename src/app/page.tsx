"use client";

import React, { useState, useEffect } from "react";
import rawNumbersData from "@/data/numbers.json";
import rawLettersData from "@/data/letters.json";
import rawStrokesData from "@/data/strokes.json";
import rawDigraphsData from "@/data/digraphs.json";
import { NumberCardData } from "@/types/number";
import {
  LetterCardData,
  BasicStroke,
  DigraphData,
  MainCategory,
  LetterSubMode,
  NumberSubMode,
  Hk1SubMode,
} from "@/types/letter";
import type { EntitlementsInfo, OAuthProvidersStatus, PricingPlan, UserProfile } from "@/types/hk1";
import Link from "next/link";

import { SidebarNav } from "@/components/SidebarNav";

// Các component của phần HỌC CHỮ
import { LetterFlashcardView } from "@/components/LetterFlashcardView";
import { StrokesPracticeView } from "@/components/StrokesPracticeView";
import { DigraphsPracticeView } from "@/components/DigraphsPracticeView";
import { LetterWritingCanvas } from "@/components/LetterWritingCanvas";
import { AiHandwritingGrader } from "@/components/AiHandwritingGrader";
import { WorkbookTrainingView } from "@/components/WorkbookTrainingView";

// Các component của phần HỌC SỐ (Kế thừa trọn vẹn từ bản cũ)
import { FlashcardView } from "@/components/FlashcardView";
import { CountingGame } from "@/components/CountingGame";
import { WritingCanvas } from "@/components/WritingCanvas";
import { NumberBondsInteractive } from "@/components/NumberBondsInteractive";
import { ParentGuideView } from "@/components/ParentGuideView";

// Component Hỗ trợ HK1 & Tài Khoản
import { Hk1ExamCenter } from "@/components/Hk1ExamCenter";
import { AuthModal } from "@/components/AuthModal";
import { UpgradeModal } from "@/components/UpgradeModal";

import { Sparkles, ArrowRight, ShieldCheck, UserCircle2, LogOut, Crown } from "lucide-react";
import { sound } from "@/utils/speech";

const numbers: NumberCardData[] = rawNumbersData as NumberCardData[];
const letters: LetterCardData[] = (
  Array.isArray(rawLettersData)
    ? rawLettersData
    : (rawLettersData as { letters: LetterCardData[] }).letters
) as LetterCardData[];
const strokes: BasicStroke[] = rawStrokesData as BasicStroke[];
const digraphs: DigraphData[] = rawDigraphsData as DigraphData[];

export default function HomePage() {
  // Trạng thái điều hướng chính
  const [mainCategory, setMainCategory] = useState<MainCategory>("letters");
  const [letterMode, setLetterMode] = useState<LetterSubMode>("flashcard");
  const [numberMode, setNumberMode] = useState<NumberSubMode>("card");
  const [hk1Mode, setHk1Mode] = useState<Hk1SubMode>("toan");

  // Trạng thái Tài khoản, Quyền lợi Freemium & Nâng cấp VIP (SQLite Real-Time)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementsInfo | null>(null);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [paymentInfo, setPaymentInfo] = useState({
    bank_bin: "970405",
    bank_name: "Agribank",
    bank_account_no: "5900205275181",
    bank_account_name: "NGUYEN THI PHUONG ANH",
    support_zalo: "",
  });
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authErrorMsg, setAuthErrorMsg] = useState("");
  const [oauthProviders, setOauthProviders] = useState<OAuthProvidersStatus>({ google: false, facebook: false });
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");

  const refreshEntitlements = React.useCallback(async () => {
    try {
      const res = await fetch("/api/entitlements", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.success) {
        setCurrentUser(json.user ?? null);
        setEntitlements(json.entitlements ?? null);
        if (Array.isArray(json.plans)) setPlans(json.plans);
        if (json.paymentInfo) setPaymentInfo(json.paymentInfo);
        if (json.oauthProviders) setOauthProviders(json.oauthProviders);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshEntitlements();
  }, [refreshEntitlements]);

  const handleOpenUpgrade = (reason: string = "") => {
    setUpgradeReason(reason);
    setIsUpgradeOpen(true);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setCurrentUser(null);
    refreshEntitlements();
  };

  // Trạng thái loại trừ Dev khi ghi log nền
  const [isOwnerExcluded, setIsOwnerExcluded] = useState(false);

  // Phần tử đang được chọn - lưu giữ trạng thái xuyên suốt quá trình chuyển đổi giữa các tab
  const [currentLetter, setCurrentLetter] = useState<LetterCardData>(letters[0]);
  const [currentNumber, setCurrentNumber] = useState<NumberCardData>(numbers[0]);
  const [currentStroke, setCurrentStroke] = useState<BasicStroke>(strokes[0]);
  const [currentDigraph, setCurrentDigraph] = useState<DigraphData>(digraphs[0]);

  // Khởi tạo điều hướng từ URL query (?cat=...&mode=...) và trạng thái Chủ web / Dev
  useEffect(() => {
    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);

    const catParam = urlParams.get("cat");
    const modeParam = urlParams.get("mode");
    const authStatus = urlParams.get("auth");
    const authError = urlParams.get("authError");

    if (authStatus === "success") {
      refreshEntitlements();
      urlParams.delete("auth");
      const cleanSearch = urlParams.toString();
      window.history.replaceState({}, "", cleanSearch ? `/?${cleanSearch}` : "/");
    } else if (authError) {
      const errorMap: Record<string, string> = {
        google_not_configured: "Đăng nhập Google đang tạm bảo trì, vui lòng dùng Số điện thoại.",
        facebook_not_configured: "Đăng nhập Facebook đang tạm bảo trì, vui lòng dùng Số điện thoại.",
        account_locked: "Tài khoản này đang tạm khóa. Vui lòng liên hệ hỗ trợ.",
        google_cancelled: "Bạn đã hủy đăng nhập Google.",
        facebook_cancelled: "Bạn đã hủy đăng nhập Facebook.",
        oauth_state_invalid: "Phiên đăng nhập chưa hợp lệ, vui lòng thử lại.",
      };
      setAuthErrorMsg(errorMap[authError] || "Đăng nhập không thành công, vui lòng thử lại.");
      setIsAuthOpen(true);
      urlParams.delete("authError");
      const cleanSearch = urlParams.toString();
      window.history.replaceState({}, "", cleanSearch ? `/?${cleanSearch}` : "/");
    }
    if (catParam === "hk1") {
      setMainCategory("hk1");
      if (modeParam === "toan" || modeParam === "tieng_viet") {
        setHk1Mode(modeParam);
      }
    } else if (catParam === "numbers") {
      setMainCategory("numbers");
      if (modeParam && ["card", "counting", "writing", "bonds", "guide"].includes(modeParam)) {
        setNumberMode(modeParam as NumberSubMode);
      }
    } else if (catParam === "letters" || modeParam) {
      setMainCategory("letters");
      if (modeParam && ["flashcard", "strokes", "digraphs", "writing", "workbook", "grader"].includes(modeParam)) {
        setLetterMode(modeParam as LetterSubMode);
      }
    }

    const isLocalhost =
      window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const hasOwnerParam =
      urlParams.get("owner") === "1" ||
      urlParams.get("dev") === "1" ||
      urlParams.get("admin") === "1";
    const storedOwner = localStorage.getItem("bevuihoc_owner_mode");

    const shouldExclude = isLocalhost || hasOwnerParam || storedOwner === "true";
    setIsOwnerExcluded(shouldExclude);
    if (shouldExclude) {
      localStorage.setItem("bevuihoc_owner_mode", "true");
    }
  }, [refreshEntitlements]);

  // Ghi nhận lượt truy cập của người dùng thực tế (Tự động loại trừ dev & chủ web)
  useEffect(() => {
    const logVisit = async () => {
      try {
        let actionType = "page_view";
        let actionName = "Truy cập ứng dụng";

        if (mainCategory === "letters") {
          if (letterMode === "grader") {
            actionType = "ai_grader";
            actionName = "AI Chấm & Soi Nét Bài Viết Lớp 1";
          } else if (letterMode === "workbook") {
            actionType = "workbook_view";
            actionName = "Xem Vở Mẫu Chữ Đẹp (48 Trang)";
          } else if (letterMode === "writing") {
            actionType = "writing_practice";
            actionName = `Bé tập viết chữ "${currentLetter.letter.toLowerCase()}" thường ô ly`;
          } else if (letterMode === "strokes") {
            actionType = "strokes";
            actionName = `Luyện nét viết: ${currentStroke.name}`;
          } else if (letterMode === "digraphs") {
            actionType = "digraphs";
            actionName = `Học âm đôi / vần ghép: âm "${currentDigraph.name}"`;
          } else {
            actionType = "letter_view";
            actionName = `Khám phá Thẻ Chữ Cái 3D: Chữ ${currentLetter.letter}`;
          }
        } else {
          if (numberMode === "writing") {
            actionType = "writing_practice";
            actionName = `Bé tập viết số ${currentNumber.number} ô ly`;
          } else if (numberMode === "counting") {
            actionType = "math_game";
            actionName = `Bé tập đếm con vật tương tác: Số ${currentNumber.number}`;
          } else if (numberMode === "bonds") {
            actionType = "math_game";
            actionName = `Tách - Gộp Số: Số ${currentNumber.number}`;
          } else if (numberMode === "guide") {
            actionType = "parent_guide";
            actionName = "Xem Cẩm Nang Góc Ba Mẹ";
          } else {
            actionType = "page_view";
            actionName = `Khám phá Thẻ Học Số 3D: Số ${currentNumber.number}`;
          }
        }

        await fetch("/api/visitor-logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isDev: isOwnerExcluded,
            actionType,
            actionName,
            path: `/?cat=${mainCategory}&mode=${mainCategory === "letters" ? letterMode : numberMode}`,
          }),
        });
      } catch {
        // Im lặng để không làm gián đoạn trải nghiệm
      }
    };

    const timer = setTimeout(logVisit, 1200);
    return () => clearTimeout(timer);
  }, [
    mainCategory,
    letterMode,
    numberMode,
    currentLetter,
    currentNumber,
    currentStroke,
    currentDigraph,
    isOwnerExcluded,
  ]);

  const isLetterIndexLocked = (idx: number) =>
    Boolean(entitlements?.paywallActive && !entitlements.isVip && idx >= entitlements.allowedLetters);

  const isNumberIndexLocked = (idx: number) =>
    Boolean(entitlements?.paywallActive && !entitlements.isVip && idx >= entitlements.allowedNumbers);

  const isStrokeIndexLocked = (idx: number) =>
    Boolean(entitlements?.paywallActive && !entitlements.isVip && idx >= entitlements.allowedStrokes);

  const isDigraphIndexLocked = (idx: number) =>
    Boolean(entitlements?.paywallActive && !entitlements.isVip && idx >= entitlements.allowedDigraphs);

  // Đưa về phần tử đầu tiên nếu đổi tài khoản / đăng xuất khiến phần tử đang xem bị khóa
  useEffect(() => {
    if (!entitlements?.paywallActive || entitlements.isVip) return;
    const lIdx = letters.findIndex((l) => l.id === currentLetter.id);
    if (lIdx >= entitlements.allowedLetters) setCurrentLetter(letters[0]);
    const nIdx = numbers.findIndex((n) => n.id === currentNumber.id);
    if (nIdx >= entitlements.allowedNumbers) setCurrentNumber(numbers[0]);
    const sIdx = strokes.findIndex((s) => s.id === currentStroke.id);
    if (sIdx >= entitlements.allowedStrokes) setCurrentStroke(strokes[0]);
    const dIdx = digraphs.findIndex((d) => d.id === currentDigraph.id);
    if (dIdx >= entitlements.allowedDigraphs) setCurrentDigraph(digraphs[0]);
  }, [entitlements, currentLetter.id, currentNumber.id, currentStroke.id, currentDigraph.id]);

  // Điều hướng qua lại chữ cái tiếp theo/trước đó
  const handleNextLetter = () => {
    sound.playTone(523.25, 0.08);
    const currIdx = letters.findIndex((l) => l.id === currentLetter.id);
    const nextIdx = (currIdx + 1) % letters.length;
    if (isLetterIndexLocked(nextIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 29 chữ cái 3D & 10 con số cho bé!");
      return;
    }
    setCurrentLetter(letters[nextIdx]);
  };

  const handlePrevLetter = () => {
    sound.playTone(440, 0.08);
    const currIdx = letters.findIndex((l) => l.id === currentLetter.id);
    const prevIdx = (currIdx - 1 + letters.length) % letters.length;
    if (isLetterIndexLocked(prevIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 29 chữ cái 3D & 10 con số cho bé!");
      return;
    }
    setCurrentLetter(letters[prevIdx]);
  };

  // Điều hướng 11 nét viết
  const handleNextStroke = () => {
    sound.playTone(523.25, 0.05);
    const currIdx = strokes.findIndex((s) => s.id === currentStroke.id);
    const nextIdx = (currIdx + 1) % strokes.length;
    if (isStrokeIndexLocked(nextIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 11 nét viết cơ bản cho bé!");
      return;
    }
    setCurrentStroke(strokes[nextIdx]);
  };

  const handlePrevStroke = () => {
    sound.playTone(440, 0.05);
    const currIdx = strokes.findIndex((s) => s.id === currentStroke.id);
    const prevIdx = (currIdx - 1 + strokes.length) % strokes.length;
    if (isStrokeIndexLocked(prevIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 11 nét viết cơ bản cho bé!");
      return;
    }
    setCurrentStroke(strokes[prevIdx]);
  };

  // Điều hướng 14 vần ghép
  const handleNextDigraph = () => {
    sound.playTone(523.25, 0.05);
    const currIdx = digraphs.findIndex((d) => d.id === currentDigraph.id);
    const nextIdx = (currIdx + 1) % digraphs.length;
    if (isDigraphIndexLocked(nextIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 14 vần ghép & âm đôi cho bé!");
      return;
    }
    setCurrentDigraph(digraphs[nextIdx]);
  };

  const handlePrevDigraph = () => {
    sound.playTone(440, 0.05);
    const currIdx = digraphs.findIndex((d) => d.id === currentDigraph.id);
    const prevIdx = (currIdx - 1 + digraphs.length) % digraphs.length;
    if (isDigraphIndexLocked(prevIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 14 vần ghép & âm đôi cho bé!");
      return;
    }
    setCurrentDigraph(digraphs[prevIdx]);
  };

  // Điều hướng qua lại số tiếp theo/trước đó
  const handleNextNumber = () => {
    sound.playTone(587.33, 0.08);
    const currIdx = numbers.findIndex((n) => n.id === currentNumber.id);
    const nextIdx = (currIdx + 1) % numbers.length;
    if (isNumberIndexLocked(nextIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 29 chữ cái 3D & 10 con số cho bé!");
      return;
    }
    setCurrentNumber(numbers[nextIdx]);
  };

  const handlePrevNumber = () => {
    sound.playTone(493.88, 0.08);
    const currIdx = numbers.findIndex((n) => n.id === currentNumber.id);
    const prevIdx = (currIdx - 1 + numbers.length) % numbers.length;
    if (isNumberIndexLocked(prevIdx)) {
      handleOpenUpgrade("Mở khóa trọn bộ 29 chữ cái 3D & 10 con số cho bé!");
      return;
    }
    setCurrentNumber(numbers[prevIdx]);
  };

  // Handler hợp nhất cho nút Trước / Tiếp theo trên thanh Header
  const handleTopPrev = () => {
    if (mainCategory === "numbers") {
      handlePrevNumber();
    } else {
      if (letterMode === "strokes") {
        handlePrevStroke();
      } else if (letterMode === "digraphs") {
        handlePrevDigraph();
      } else {
        handlePrevLetter();
      }
    }
  };

  const handleTopNext = () => {
    if (mainCategory === "numbers") {
      handleNextNumber();
    } else {
      if (letterMode === "strokes") {
        handleNextStroke();
      } else if (letterMode === "digraphs") {
        handleNextDigraph();
      } else {
        handleNextLetter();
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 font-sans text-slate-800 antialiased">
      {/* 1. THANH ĐIỀU HƯỚNG BÊN (SIDEBAR NAVIGATION) */}
      <SidebarNav
        mainCategory={mainCategory}
        onSelectMainCategory={(cat) => setMainCategory(cat)}
        letterMode={letterMode}
        onSelectLetterMode={(mode) => setLetterMode(mode)}
        numberMode={numberMode}
        onSelectNumberMode={(mode) => setNumberMode(mode)}
        hk1Mode={hk1Mode}
        onSelectHk1Mode={(mode) => setHk1Mode(mode)}
        letters={letters}
        currentLetter={currentLetter}
        onSelectLetter={(l) => setCurrentLetter(l)}
        numbers={numbers}
        currentNumber={currentNumber}
        onSelectNumber={(n) => setCurrentNumber(n)}
        strokes={strokes}
        currentStroke={currentStroke}
        onSelectStroke={(st) => setCurrentStroke(st)}
        digraphs={digraphs}
        currentDigraph={currentDigraph}
        onSelectDigraph={(dg) => setCurrentDigraph(dg)}
        entitlements={entitlements}
        onRequestUpgrade={handleOpenUpgrade}
      />

      {/* 2. KHÔNG GIAN TƯƠNG TÁC CHÍNH (MAIN PLAYGROUND AREA) */}
      <main className="flex-1 min-w-0 h-auto lg:h-screen lg:overflow-y-auto flex flex-col bg-gradient-to-b from-white via-slate-50 to-amber-50/20">
        {/* Top Header thanh không gian chơi */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="w-10 h-10 rounded-2xl bg-linear-to-br from-violet-500 to-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-xs shrink-0">
              {mainCategory === "hk1"
                ? "🎓"
                : mainCategory === "numbers"
                ? currentNumber.number
                : letterMode === "strokes"
                ? currentStroke.id
                : letterMode === "digraphs"
                ? currentDigraph.name
                : letterMode === "grader"
                ? "AI"
                : letterMode === "workbook"
                ? "📚"
                : letterMode === "writing"
                ? currentLetter.letter.toLowerCase()
                : currentLetter.letter}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 shrink-0 hidden sm:inline-block">
                  {mainCategory === "hk1"
                    ? "Ôn Thi HK1"
                    : mainCategory === "letters"
                    ? "Học Chữ"
                    : "Học Số"}
                </span>
                <span className="text-xs font-bold text-violet-600 truncate">
                  {mainCategory === "hk1"
                    ? hk1Mode === "toan"
                      ? "Toán Lớp 1"
                      : "Tiếng Việt Lớp 1"
                    : mainCategory === "numbers"
                    ? `Số ${currentNumber.number} (${currentNumber.word})`
                    : letterMode === "strokes"
                    ? `Nét ${currentStroke.id}: ${currentStroke.name}`
                    : letterMode === "digraphs"
                    ? `Âm ${currentDigraph.name} (${currentDigraph.sample})`
                    : letterMode === "grader"
                    ? "Chấm Bài Thông Minh"
                    : letterMode === "workbook"
                    ? "Vở Mẫu Lớp 1"
                    : letterMode === "writing"
                    ? `Chữ "${currentLetter.letter.toLowerCase()}" (${currentLetter.name})`
                    : `Chữ ${currentLetter.letter} (${currentLetter.name})`}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-slate-800 truncate">
                {mainCategory === "hk1"
                  ? "Ôn Thi Cuối Học Kì 1"
                  : mainCategory === "letters"
                  ? letterMode === "flashcard"
                    ? "Thẻ Chữ Cái 3D"
                    : letterMode === "strokes"
                    ? `Luyện 11 Nét Viết (${currentStroke.id}/11)`
                    : letterMode === "digraphs"
                    ? `14 Vần Ghép (${currentDigraph.id - 40}/14)`
                    : letterMode === "writing"
                    ? `Tập viết chữ "${currentLetter.letter.toLowerCase()}"`
                    : letterMode === "workbook"
                    ? "Vở Mẫu Chữ Đẹp (48 Trang)"
                    : "AI Chấm Chữ Viết"
                  : numberMode === "card"
                  ? "Thẻ Học Số 3D"
                  : numberMode === "counting"
                  ? "Bé Tập Đếm"
                  : numberMode === "writing"
                  ? "Tập Viết Số Ô Ly"
                  : numberMode === "bonds"
                  ? "Tách - Gộp Số"
                  : "Góc Ba Mẹ"}
              </h2>
            </div>
          </div>

          {/* Các nút hành động bên phải Header */}
          <div className="flex flex-wrap items-center justify-end gap-2 ml-auto max-w-full">
            {/* Nút Nâng cấp VIP / Tài khoản / Admin Dashboard */}
            {entitlements?.isVip ? (
              <button
                type="button"
                onClick={() => handleOpenUpgrade("")}
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-black flex items-center gap-1.5 active:scale-95 transition-all"
                title="Xem quyền lợi VIP & Gia hạn"
              >
                <Crown className="w-4 h-4 text-amber-600" />
                <span className="hidden md:inline">
                  {entitlements.demoFreeAll
                    ? "Demo Full"
                    : entitlements.tierExpiresAt && entitlements.tierExpiresAt > Date.now()
                    ? `VIP · ${Math.max(1, Math.ceil((entitlements.tierExpiresAt - Date.now()) / 86400000))} ngày`
                    : "VIP"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleOpenUpgrade("")}
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
              >
                <Crown className="w-4 h-4" />
                <span className="hidden sm:inline">Nâng cấp VIP</span>
              </button>
            )}

            {currentUser ? (
              <div className="flex items-center gap-1.5">
                {currentUser.role === "admin" && (
                  <Link
                    href="/admin"
                    className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-black flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span className="hidden md:inline">Admin</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 text-xs font-bold border border-violet-200 flex items-center gap-1.5 active:scale-95"
                  title="Bấm để đăng xuất"
                >
                  {currentUser.avatar_url ? (
                    <img
                      src={currentUser.avatar_url}
                      alt={currentUser.display_name}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <UserCircle2 className="w-4 h-4" />
                  )}
                  <span className="max-w-[90px] truncate hidden sm:inline">{currentUser.display_name}</span>
                  <LogOut className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-black border border-slate-200 flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <UserCircle2 className="w-4 h-4 text-violet-600" />
                <span className="hidden sm:inline">Đăng nhập</span>
              </button>
            )}

            {/* Nút lùi / tới nhanh */}
            {mainCategory !== "hk1" && letterMode !== "grader" && letterMode !== "workbook" && (
              <>
                <button
                  onClick={handleTopPrev}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-xs sm:text-sm font-bold text-slate-700 transition-all"
                >
                  ← Trước
                </button>
                <button
                  onClick={handleTopNext}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 active:scale-95 text-xs sm:text-sm font-black text-white shadow-xs transition-all flex items-center gap-1.5"
                >
                  <span>Tiếp theo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Nội dung tương tác chính (Dynamic Playground) */}
        <section className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col justify-start">
          {mainCategory === "letters" && (
            <>
              {letterMode === "flashcard" && (
                <div className="w-full flex flex-col gap-5">
                  <LetterFlashcardView
                    currentLetter={currentLetter}
                    onNextLetter={handleNextLetter}
                    onPrevLetter={handlePrevLetter}
                    onGoToWriting={() => setLetterMode("writing")}
                    entitlements={entitlements}
                    onRequestUpgrade={handleOpenUpgrade}
                    onRequestAuth={() => setIsAuthOpen(true)}
                  />

                  {/* Gợi ý khám phá nhanh các tính năng nổi bật (tăng tỉ lệ trải nghiệm AI & Toán) */}
                  <div className="w-full max-w-4xl mx-auto">
                    <div className="flex items-center justify-between gap-2 mb-2.5 px-1">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>Khám phá nhanh tính năng nổi bật</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTone(587.33, 0.08);
                          setMainCategory("letters");
                          setLetterMode("grader");
                        }}
                        className="min-h-[56px] min-w-0 p-3.5 rounded-2xl bg-gradient-to-br from-rose-50 to-orange-50 hover:from-rose-100 hover:to-orange-100 border border-rose-200/80 text-left flex items-center justify-between gap-3 active:scale-95 transition-all shadow-2xs"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-black text-rose-800 truncate">✨ AI Chấm Chữ</p>
                          <p className="text-xs text-rose-700/80 truncate">Chụp vở, AI nhận xét ngay</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-rose-600 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playTone(523.25, 0.08);
                          setMainCategory("numbers");
                          setNumberMode("bonds");
                        }}
                        className="min-h-[56px] min-w-0 p-3.5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border border-blue-200/80 text-left flex items-center justify-between gap-3 active:scale-95 transition-all shadow-2xs"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-black text-blue-800 truncate">⚖️ Tách - Gộp Số</p>
                          <p className="text-xs text-blue-700/80 truncate">5 trò chơi toán vui</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playTone(493.88, 0.08);
                          setMainCategory("letters");
                          setLetterMode("workbook");
                        }}
                        className="min-h-[56px] min-w-0 p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 border border-emerald-200/80 text-left flex items-center justify-between gap-3 active:scale-95 transition-all shadow-2xs"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-black text-emerald-800 truncate">📖 Vở Mẫu 48 Trang</p>
                          <p className="text-xs text-emerald-700/80 truncate">Lật xem mẫu chữ lớp 1</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-emerald-600 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {letterMode === "strokes" && (
                <StrokesPracticeView
                  selectedStroke={currentStroke}
                  onSelectStroke={setCurrentStroke}
                  entitlements={entitlements}
                  onRequestUpgrade={handleOpenUpgrade}
                />
              )}

              {letterMode === "digraphs" && (
                <DigraphsPracticeView
                  selectedDigraph={currentDigraph}
                  onSelectDigraph={setCurrentDigraph}
                  entitlements={entitlements}
                  onRequestUpgrade={handleOpenUpgrade}
                />
              )}

              {letterMode === "writing" && (
                <LetterWritingCanvas currentLetter={currentLetter} />
              )}

              {letterMode === "grader" && (
                <AiHandwritingGrader
                  entitlements={entitlements}
                  onRequestAuth={() => setIsAuthOpen(true)}
                  onRequestUpgrade={handleOpenUpgrade}
                  onUsageUpdated={refreshEntitlements}
                />
              )}

              {letterMode === "workbook" && (
                <WorkbookTrainingView
                  allowedPages={entitlements?.allowedWorkbookPages ?? 48}
                  onRequestUpgrade={handleOpenUpgrade}
                  onGoToWriting={(targetLetter) => {
                    if (targetLetter) {
                      const idx = letters.findIndex(
                        (l) => l.letter.toLowerCase() === targetLetter.toLowerCase()
                      );
                      if (idx >= 0) {
                        if (isLetterIndexLocked(idx)) {
                          handleOpenUpgrade("Mở khóa trọn bộ 29 chữ cái 3D & tập viết cho bé!");
                          return;
                        }
                        setCurrentLetter(letters[idx]);
                      }
                    }
                    setLetterMode("writing");
                  }}
                  onGoToGrader={() => {
                    setLetterMode("grader");
                  }}
                  onGoToStrokes={(strokeId) => {
                    if (strokeId && strokes) {
                      const idx = strokes.findIndex((s) => s.id === strokeId);
                      if (idx >= 0) {
                        if (isStrokeIndexLocked(idx)) {
                          handleOpenUpgrade("Mở khóa trọn bộ 11 nét viết cơ bản cho bé!");
                          return;
                        }
                        setCurrentStroke(strokes[idx]);
                      }
                    }
                    setLetterMode("strokes");
                  }}
                  onGoToDigraphs={() => {
                    setLetterMode("digraphs");
                  }}
                />
              )}
            </>
          )}

          {mainCategory === "numbers" && (
            <>
              {numberMode === "card" && (
                <FlashcardView
                  card={currentNumber}
                  entitlements={entitlements}
                  onRequestUpgrade={handleOpenUpgrade}
                  onRequestAuth={() => setIsAuthOpen(true)}
                />
              )}

              {numberMode === "counting" && (
                <CountingGame card={currentNumber} />
              )}

              {numberMode === "writing" && (
                <WritingCanvas card={currentNumber} />
              )}

              {numberMode === "bonds" && (
                <NumberBondsInteractive
                  card={currentNumber}
                  entitlements={entitlements}
                  onRequestUpgrade={handleOpenUpgrade}
                />
              )}

              {numberMode === "guide" && (
                <ParentGuideView numbers={numbers} currentNumber={currentNumber} />
              )}
            </>
          )}
          {mainCategory === "hk1" && (
            <Hk1ExamCenter
              subject={hk1Mode}
              onChangeSubject={(s) => setHk1Mode(s)}
              currentUser={currentUser}
              entitlements={entitlements}
              onOpenAuth={() => setIsAuthOpen(true)}
              onRequestUpgrade={handleOpenUpgrade}
              onAttemptSaved={refreshEntitlements}
            />
          )}
        </section>
      </main>

      {/* 3. MODAL ĐĂNG NHẬP / ĐĂNG KÝ TÀI KHOẢN */}
      <AuthModal
        isOpen={isAuthOpen}
        reason={upgradeReason}
        initialError={authErrorMsg}
        oauthProviders={oauthProviders}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthErrorMsg("");
        }}
        onAuthenticated={(u) => {
          setCurrentUser(u);
          setAuthErrorMsg("");
          refreshEntitlements();
        }}
      />

      {/* 4. MODAL NÂNG CẤP VIP VIETQR & MÃ KÍCH HOẠT */}
      <UpgradeModal
        isOpen={isUpgradeOpen}
        reason={upgradeReason}
        plans={plans}
        paymentInfo={paymentInfo}
        currentUser={currentUser}
        entitlements={entitlements}
        onClose={() => setIsUpgradeOpen(false)}
        onRequireLogin={() => setIsAuthOpen(true)}
        onUpgraded={refreshEntitlements}
      />
    </div>
  );
}
