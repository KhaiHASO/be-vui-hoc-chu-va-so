"use client";

import React, { useState, useEffect, useCallback } from "react";
import confetti from "canvas-confetti";
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Crown,
  GraduationCap,
  History,
  Lock,
  Play,
  RefreshCw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import { sound } from "@/utils/speech";
import type {
  EntitlementsInfo,
  ExamMode,
  ExamSubject,
  ExamAttemptSummary,
  GradedAnswerDetail,
  LevelBreakdown,
  PublicExamQuestion,
  UserProfile,
} from "@/types/hk1";

interface Hk1ExamCenterProps {
  subject: ExamSubject;
  onChangeSubject: (s: ExamSubject) => void;
  currentUser: UserProfile | null;
  entitlements?: EntitlementsInfo | null;
  onOpenAuth: () => void;
  onRequestUpgrade?: (reason: string) => void;
  onAttemptSaved?: () => void;
}

const MODE_CONFIG: Array<{
  mode: ExamMode;
  title: string;
  subtitle: string;
  badge: string;
  gradient: string;
  border: string;
  textColor: string;
  requiresVip: boolean;
}> = [
  {
    mode: "level_1",
    title: "Mức 1 — Nhận biết",
    subtitle: "Ghi nhớ, đọc viết, đếm số & nhận diện âm vần cơ bản",
    badge: "🌱 Dùng thử miễn phí",
    gradient: "from-emerald-50 to-teal-50",
    border: "border-emerald-200 hover:border-emerald-400",
    textColor: "text-emerald-800",
    requiresVip: false,
  },
  {
    mode: "level_2",
    title: "Mức 2 — Thông hiểu",
    subtitle: "So sánh, điền số, chính tả g/gh, ng/ngh & dấu thanh",
    badge: "🚀 Khá giỏi",
    gradient: "from-sky-50 to-blue-50",
    border: "border-sky-200 hover:border-sky-400",
    textColor: "text-sky-800",
    requiresVip: true,
  },
  {
    mode: "level_3",
    title: "Mức 3 — Vận dụng",
    subtitle: "Tính 2 bước, tìm số ẩn, đọc hiểu đoạn văn & sửa lỗi",
    badge: "🏆 Nâng cao",
    gradient: "from-amber-50 to-orange-50",
    border: "border-amber-200 hover:border-amber-400",
    textColor: "text-amber-900",
    requiresVip: true,
  },
  {
    mode: "mock_exam",
    title: "Thi Thử Đề Tổng Hợp HK1",
    subtitle: "10 câu trộn chuẩn ma trận: 40% Mức 1 · 40% Mức 2 · 20% Mức 3",
    badge: "⭐ Chuẩn Thông tư 27",
    gradient: "from-violet-50 to-fuchsia-50",
    border: "border-violet-300 hover:border-violet-500",
    textColor: "text-violet-900",
    requiresVip: true,
  },
];

export function Hk1ExamCenter({
  subject,
  onChangeSubject,
  currentUser,
  entitlements,
  onOpenAuth,
  onRequestUpgrade,
  onAttemptSaved,
}: Hk1ExamCenterProps) {
  const [phase, setPhase] = useState<"lobby" | "taking" | "result">("lobby");
  const [selectedMode, setSelectedMode] = useState<ExamMode>("level_1");
  const [studentName, setStudentName] = useState<string>(currentUser?.display_name || "");
  const [bankCounts, setBankCounts] = useState({ level1: 20, level2: 20, level3: 20, total: 60 });

  const [questions, setQuestions] = useState<PublicExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [resultData, setResultData] = useState<{
    id: number;
    student_name: string;
    score_10: number;
    correct_count: number;
    total_questions: number;
    duration_sec: number;
    explanationsLocked?: boolean;
    breakdown: LevelBreakdown[];
    details: GradedAnswerDetail[];
  } | null>(null);

  const [recentHistory, setRecentHistory] = useState<ExamAttemptSummary[]>([]);

  const isVip = entitlements?.isVip ?? false;
  const paywallActive = entitlements?.paywallActive ?? true;
  const isLockedMode = (requiresVip: boolean) => paywallActive && !isVip && requiresVip;

  useEffect(() => {
    if (currentUser?.display_name) {
      setStudentName(currentUser.display_name);
    }
  }, [currentUser]);

  const loadLobbyMeta = useCallback(async () => {
    try {
      const [qRes, hRes] = await Promise.all([
        fetch(`/api/hk1/questions?subject=${subject}&metaOnly=1`, { cache: "no-store" }),
        fetch(`/api/hk1/attempts?limit=8`, { cache: "no-store" }),
      ]);
      if (qRes.ok) {
        const qJson = await qRes.json();
        if (qJson.bankCounts) setBankCounts(qJson.bankCounts);
      }
      if (hRes.ok) {
        const hJson = await hRes.json();
        if (Array.isArray(hJson.attempts)) setRecentHistory(hJson.attempts);
      }
    } catch {
      // ignore
    }
  }, [subject]);

  useEffect(() => {
    setPhase("lobby");
    setResultData(null);
    loadLobbyMeta();
  }, [subject, loadLobbyMeta]);

  useEffect(() => {
    if (phase !== "taking") return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const speakPrompt = (text: string) => {
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "vi-VN";
        utter.rate = 0.92;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // ignore
    }
  };

  const startExam = async (mode: ExamMode, requiresVip: boolean) => {
    if (isLockedMode(requiresVip)) {
      onRequestUpgrade?.("Mức 2, Mức 3 và Đề Thi Thử Tổng Hợp 10 câu dành cho tài khoản VIP!");
      return;
    }

    sound.playTone(523.25, 0.08);
    setSelectedMode(mode);
    setIsLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/hk1/questions?subject=${subject}&mode=${mode}&limit=10`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.questions?.length) {
        if (json.code === "VIP_REQUIRED") {
          onRequestUpgrade?.(json.error || "Nâng cấp VIP để luyện thi không giới hạn!");
          return;
        }
        if (json.code === "LOGIN_REQUIRED") {
          setErrorMsg(json.error || "Vui lòng đăng ký/đăng nhập hoặc nâng cấp VIP để làm tiếp.");
          onOpenAuth();
          return;
        }
        setErrorMsg(json.error || "Không tải được đề ôn tập.");
        return;
      }
      setQuestions(json.questions);
      setAnswers({});
      setCurrentIdx(0);
      setElapsedSec(0);
      setResultData(null);
      setPhase("taking");
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, opt: string) => {
    sound.playTone(587.33, 0.05);
    setAnswers((prev) => ({ ...prev, [questionId]: opt }));
  };

  const handleSubmitExam = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg("");
    try {
      const payload = {
        subject,
        mode: selectedMode,
        studentName: studentName.trim() || currentUser?.display_name || "Bé Lớp 1",
        durationSec: elapsedSec,
        answers: questions.map((q) => ({
          questionId: q.id,
          selected: answers[q.id] || "",
        })),
      };

      const res = await fetch("/api/hk1/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Không thể nộp bài.");
        return;
      }

      setResultData({ ...json.attempt, explanationsLocked: Boolean(json.explanationsLocked) });
      setPhase("result");
      loadLobbyMeta();
      onAttemptSaved?.();

      if (json.attempt.score_10 >= 8) {
        sound.playTone(783.99, 0.12);
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      }
    } catch {
      setErrorMsg("Lỗi kết nối khi nộp bài.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const answeredCount = Object.keys(answers).length;
  const currentQ = questions[currentIdx];

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-5">
      {/* Header Banner chọn Môn Học */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white p-4 sm:p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold mb-2">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Ngân Hàng Đề Chuẩn HK1 Khối 1 (2026–2027)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Ôn Tập &amp; Kiểm Tra Cuối Học Kì 1
            </h2>
            <p className="text-xs sm:text-sm text-white/90 mt-1">
              Luyện tập 3 mức độ (Nhận biết · Thông hiểu · Vận dụng) — Chấm điểm thật &amp; lưu Database tức thì
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white/15 p-1.5 rounded-2xl backdrop-blur-xs">
            <button
              type="button"
              onClick={() => onChangeSubject("toan")}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all active:scale-95 ${
                subject === "toan" ? "bg-white text-indigo-700 shadow-md" : "text-white hover:bg-white/10"
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>Toán HK1</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSubject("tieng_viet")}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all active:scale-95 ${
                subject === "tieng_viet" ? "bg-white text-violet-700 shadow-md" : "text-white hover:bg-white/10"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Tiếng Việt HK1</span>
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">
          {errorMsg}
        </div>
      )}

      {/* PHASE 1: LOBBY CHỌN MỨC ĐỘ */}
      {phase === "lobby" && (
        <div className="flex flex-col gap-5">
          {/* Tên bé & trạng thái gói/lượt dùng thử */}
          <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Tên học sinh làm bài
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Nhập tên của bé (vd: Bé Minh Anh - Lớp 1A)..."
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-2xl bg-slate-100 text-xs font-bold text-slate-700">
                Kho đề {subject === "toan" ? "Toán" : "Tiếng Việt"}:{" "}
                <span className="font-black text-indigo-700">{bankCounts.total} câu</span>{" "}
                (M1: {bankCounts.level1} · M2: {bankCounts.level2} · M3: {bankCounts.level3})
              </div>

              {paywallActive && !isVip && entitlements && (
                <button
                  type="button"
                  onClick={() => onRequestUpgrade?.("Mở khóa luyện thi không giới hạn & xem lời giải chi tiết từng câu!")}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black flex items-center gap-1.5 active:scale-95"
                >
                  <Crown className="w-4 h-4 text-amber-600" />
                  <span>
                    Dùng thử hôm nay: {entitlements.hk1DailyUsed}/{entitlements.hk1DailyLimit} lượt ({entitlements.hk1QuestionLimit} câu) · Nâng cấp VIP
                  </span>
                </button>
              )}

              {!currentUser && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-800 text-xs font-black active:scale-95 transition-all"
                >
                  Đăng ký / Đăng nhập SĐT
                </button>
              )}
            </div>
          </div>

          {/* 4 thẻ chọn Chế độ ôn tập */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MODE_CONFIG.map((item) => {
              const locked = isLockedMode(item.requiresVip);
              return (
                <button
                  key={item.mode}
                  type="button"
                  disabled={isLoading}
                  onClick={() => startExam(item.mode, item.requiresVip)}
                  className={`min-h-[124px] p-5 rounded-3xl bg-gradient-to-br ${item.gradient} border-2 ${item.border} text-left flex flex-col justify-between gap-3 active:scale-[0.98] transition-all shadow-xs hover:shadow-md ${
                    locked ? "opacity-90" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-1 rounded-full bg-white/85 text-xs font-black text-slate-700 shadow-2xs">
                        {item.badge}
                      </span>
                      {locked && (
                        <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-[11px] font-black flex items-center gap-1 shadow-2xs">
                          <Lock className="w-3 h-3" />
                          <span>VIP</span>
                        </span>
                      )}
                    </div>
                    <span className="min-h-[36px] min-w-[36px] rounded-full bg-white text-slate-800 flex items-center justify-center shadow-xs">
                      {locked ? <Lock className="w-4 h-4 text-amber-600" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className={`text-base sm:text-lg font-black ${item.textColor}`}>{item.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      {locked ? `${item.subtitle} (Mở khóa với gói VIP)` : item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Lịch sử làm bài gần đây từ SQLite Database */}
          {recentHistory.length > 0 && (
            <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <History className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-black text-slate-800">Lịch Sử Làm Bài Gần Đây (Lưu Từ Database)</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recentHistory.slice(0, 6).map((att) => (
                  <div
                    key={att.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-slate-800 truncate">
                        {att.subject === "toan" ? "📐 Toán HK1" : "📚 Tiếng Việt HK1"} ·{" "}
                        {att.mode === "mock_exam"
                          ? "Thi Thử Tổng Hợp"
                          : att.mode === "level_1"
                          ? "Mức 1"
                          : att.mode === "level_2"
                          ? "Mức 2"
                          : "Mức 3"}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {att.student_name} · Đúng {att.correct_count}/{att.total_questions} · {formatTime(att.duration_sec)}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-xl text-sm font-black shrink-0 ${
                        att.score_10 >= 8
                          ? "bg-emerald-100 text-emerald-800"
                          : att.score_10 >= 5
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {att.score_10}/10
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: ĐANG LÀM BÀI */}
      {phase === "taking" && currentQ && (
        <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-6 shadow-md flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-xl bg-violet-100 text-violet-800 text-xs font-black">
                Câu {currentIdx + 1} / {questions.length}
              </span>
              <span
                className={`px-3 py-1 rounded-xl text-xs font-black ${
                  currentQ.level === 1
                    ? "bg-emerald-100 text-emerald-800"
                    : currentQ.level === 2
                    ? "bg-sky-100 text-sky-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {currentQ.level === 1
                  ? "Mức 1: Nhận biết"
                  : currentQ.level === 2
                  ? "Mức 2: Thông hiểu"
                  : "Mức 3: Vận dụng"}
              </span>
              <span className="text-xs font-bold text-slate-500">{currentQ.topic}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-black flex items-center gap-1.5 font-mono">
                <Clock className="w-3.5 h-3.5" />
                {formatTime(elapsedSec)}
              </span>
              <button
                type="button"
                onClick={() => setPhase("lobby")}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600"
              >
                Thoát
              </button>
            </div>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-300"
              style={{ width: `${Math.round((answeredCount / questions.length) * 100)}%` }}
            />
          </div>

          <div className="p-4 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-lg sm:text-xl font-black text-slate-900 leading-relaxed">{currentQ.prompt}</p>
              <button
                type="button"
                onClick={() => speakPrompt(currentQ.prompt)}
                className="min-h-[44px] min-w-[44px] rounded-2xl bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center shrink-0 active:scale-95 shadow-xs"
                title="Nghe đọc câu hỏi"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {currentQ.visual_hint && (
              <div className="p-4 rounded-2xl bg-white border border-indigo-100 text-center text-2xl sm:text-3xl tracking-widest select-none shadow-2xs">
                {currentQ.visual_hint}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {currentQ.options.map((opt, idx) => {
              const isChosen = answers[currentQ.id] === opt;
              const letterLabel = String.fromCharCode(65 + idx);
              return (
                <button
                  key={`${currentQ.id}-${idx}`}
                  type="button"
                  onClick={() => handleSelectOption(currentQ.id, opt)}
                  className={`min-h-[60px] p-4 rounded-2xl border-2 text-left flex items-center gap-3 active:scale-95 transition-all ${
                    isChosen
                      ? "bg-violet-600 border-violet-600 text-white shadow-md"
                      : "bg-white border-slate-200 hover:border-violet-400 text-slate-800"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                      isChosen ? "bg-white text-violet-700" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {letterLabel}
                  </span>
                  <span className="text-base font-extrabold break-words">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-sm font-bold text-slate-700 active:scale-95"
              >
                ← Câu trước
              </button>
              {currentIdx < questions.length - 1 && (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-black text-white active:scale-95"
                >
                  Câu tiếp theo →
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitExam}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm font-black shadow-md active:scale-95 transition-all flex items-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {isSubmitting ? "Đang chấm bài..." : `Nộp bài (${answeredCount}/${questions.length})`}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {questions.map((q, idx) => {
              const done = Boolean(answers[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`min-h-[38px] min-w-[38px] rounded-xl text-xs font-black transition-all ${
                    idx === currentIdx
                      ? "bg-violet-600 text-white ring-2 ring-violet-300"
                      : done
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 3: KẾT QUẢ & PHÂN TÍCH 3 MỨC ĐỘ */}
      {phase === "result" && resultData && (
        <div className="flex flex-col gap-5">
          <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shrink-0">
                  {resultData.score_10 >= 8 ? <Trophy className="w-9 h-9" /> : <Award className="w-9 h-9" />}
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                    {resultData.score_10 >= 9
                      ? "Xuất sắc lắm bé ơi! 🌟"
                      : resultData.score_10 >= 7
                      ? "Làm bài rất tốt! 👏"
                      : "Cố gắng thêm chút nữa nhé! 💪"}
                  </h3>
                  <p className="text-sm text-slate-600 font-semibold">
                    {resultData.student_name} · Đúng{" "}
                    <span className="font-black text-emerald-700">
                      {resultData.correct_count}/{resultData.total_questions}
                    </span>{" "}
                    câu · Thời gian {formatTime(resultData.duration_sec)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-5 py-3 rounded-2xl bg-violet-50 border border-violet-200 text-center">
                  <div className="text-xs font-bold text-violet-600 uppercase">Điểm số</div>
                  <div className="text-3xl font-black text-violet-800">{resultData.score_10}</div>
                </div>
                <button
                  type="button"
                  onClick={() => startExam(selectedMode, false)}
                  className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-black flex items-center gap-2 active:scale-95"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Làm đề mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("lobby")}
                  className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold active:scale-95"
                >
                  Đổi mức độ
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-slate-100">
              {resultData.breakdown.map((b) => (
                <div key={b.level} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center justify-between text-xs font-black text-slate-700 mb-1.5">
                    <span>{b.label}</span>
                    <span>
                      {b.correct}/{b.total} ({b.percent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        b.percent >= 80 ? "bg-emerald-500" : b.percent >= 50 ? "bg-amber-500" : "bg-rose-500"
                      }`}
                      style={{ width: `${b.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {resultData.explanationsLocked && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Lock className="w-6 h-6 text-amber-600 shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-sm font-black text-amber-950">Mở khóa Lời giải chi tiết &amp; Đề Thi Thử 10 câu</h4>
                  <p className="text-xs text-amber-800">
                    Nâng cấp gói VIP để xem giải thích từng câu giúp bé hiểu sâu bản chất và không lặp lại lỗi sai.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRequestUpgrade?.("Mở khóa lời giải chi tiết & trọn bộ Mức 2-3 + Thi thử HK1!")}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black flex items-center gap-1.5 active:scale-95"
              >
                <Crown className="w-4 h-4" />
                <span>Nâng cấp VIP ngay</span>
              </button>
            </div>
          )}

          {/* Chi tiết lời giải từng câu */}
          <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xs flex flex-col gap-3">
            <h4 className="text-base font-black text-slate-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Xem lại chi tiết từng câu</span>
            </h4>
            {resultData.details.map((d, i) => (
              <div
                key={`${d.question_id}-${i}`}
                className={`p-4 rounded-2xl border ${
                  d.is_correct ? "bg-emerald-50/60 border-emerald-200" : "bg-rose-50/60 border-rose-200"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {d.is_correct ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-900">
                      Câu {i + 1} (Mức {d.level} · {d.topic}): {d.prompt}
                    </p>
                    <p className="text-xs sm:text-sm mt-1">
                      <span className="font-bold text-slate-600">Bé chọn: </span>
                      <span className={d.is_correct ? "font-black text-emerald-700" : "font-black text-rose-700"}>
                        {d.selected || "(Chưa chọn)"}
                      </span>
                      {!d.is_correct && (
                        <>
                          {" · "}
                          <span className="font-bold text-slate-600">Đáp án đúng: </span>
                          <span className="font-black text-emerald-700">{d.correct_answer}</span>
                        </>
                      )}
                    </p>
                    {d.explanation && (
                      <p className="text-xs text-slate-600 mt-1.5 bg-white/80 px-3 py-1.5 rounded-xl border border-slate-200/70">
                        💡 {d.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
