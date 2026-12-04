"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Edit3, Eye, EyeOff, Plus, Search, Trash2, X } from "lucide-react";
import type { AdminExamQuestion } from "@/types/hk1";

export function QuestionsManagerTab() {
  const [questions, setQuestions] = useState<AdminExamQuestion[]>([]);
  const [subject, setSubject] = useState("all");
  const [level, setLevel] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [editing, setEditing] = useState<AdminExamQuestion | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [formState, setFormState] = useState({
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

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ subject, level, q, page: String(page), pageSize: "20" });
      const res = await fetch(`/api/admin/questions?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setQuestions(json.questions || []);
        setTotal(json.total || 0);
        setTotalPages(json.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [subject, level, q, page]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const openAdd = () => {
    setEditing(null);
    setFormState({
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
    setFormMsg("");
    setShowAdd(true);
  };

  const openEdit = (item: AdminExamQuestion) => {
    const idx = Math.max(0, item.options.indexOf(item.correct_answer));
    setEditing(item);
    setFormState({
      subject: item.subject,
      level: item.level,
      topic: item.topic,
      prompt: item.prompt,
      visual_hint: item.visual_hint || "",
      opt1: item.options[0] || "",
      opt2: item.options[1] || "",
      opt3: item.options[2] || "",
      correct_idx: idx,
      explanation: item.explanation || "",
      tier: item.tier,
    });
    setFormMsg("");
    setShowAdd(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg("");
    const options = [formState.opt1, formState.opt2, formState.opt3].map((s) => s.trim()).filter(Boolean);
    const correct_answer = options[formState.correct_idx] || options[0] || "";
    const payload = {
      subject: formState.subject,
      level: Number(formState.level),
      topic: formState.topic,
      prompt: formState.prompt,
      visual_hint: formState.visual_hint,
      options,
      correct_answer,
      explanation: formState.explanation,
      tier: formState.tier,
    };

    const url = editing ? `/api/admin/questions/${editing.id}` : "/api/admin/questions";
    const method = editing ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setFormMsg(json.error || "Không thể lưu câu hỏi.");
      return;
    }
    setShowAdd(false);
    setEditing(null);
    loadQuestions();
  };

  const toggleField = async (item: AdminExamQuestion, patch: Record<string, unknown>) => {
    await fetch(`/api/admin/questions/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    loadQuestions();
  };

  const deleteQuestion = async (id: number) => {
    if (!confirm("Xóa vĩnh viễn câu hỏi này?")) return;
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    loadQuestions();
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm đề bài, chuyên đề..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold"
            />
          </div>
          <select
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setPage(1);
            }}
            className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
          >
            <option value="all">Tất cả môn ({total})</option>
            <option value="toan">Toán HK1</option>
            <option value="tieng_viet">Tiếng Việt HK1</option>
          </select>
          <select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setPage(1);
            }}
            className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
          >
            <option value="all">Tất cả mức</option>
            <option value="1">Mức 1 — Nhận biết</option>
            <option value="2">Mức 2 — Thông hiểu</option>
            <option value="3">Mức 3 — Vận dụng</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="min-h-[42px] px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-black flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm câu hỏi</span>
        </button>
      </div>

      {/* Bảng câu hỏi có phân trang ngay ngắn */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5 w-16">ID</th>
                <th className="p-3.5">Môn / Mức</th>
                <th className="p-3.5">Nội Dung Đề Bài &amp; Đáp Án</th>
                <th className="p-3.5">Gói</th>
                <th className="p-3.5 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {questions.map((item) => (
                <tr key={item.id} className={item.is_active ? "hover:bg-slate-50/70" : "opacity-50 bg-slate-50"}>
                  <td className="p-3.5 font-mono font-bold text-slate-400">#{item.id}</td>
                  <td className="p-3.5 whitespace-nowrap">
                    <div className="font-bold text-indigo-700">{item.subject === "toan" ? "Toán" : "Tiếng Việt"}</div>
                    <div className="text-[11px] text-amber-700 font-black">Mức {item.level} · {item.topic}</div>
                  </td>
                  <td className="p-3.5 min-w-[260px]">
                    <p className="font-bold text-slate-900 line-clamp-2">{item.prompt}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Đúng: <strong className="text-emerald-700">{item.correct_answer}</strong>
                    </p>
                  </td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => toggleField(item, { tier: item.tier === "pro" ? "free" : "pro" })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black ${
                        item.tier === "pro" ? "bg-fuchsia-100 text-fuchsia-800" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {item.tier.toUpperCase()}
                    </button>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 hover:bg-slate-200 inline-flex items-center justify-center text-slate-700"
                      title="Sửa câu hỏi"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleField(item, { is_active: !item.is_active })}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 hover:bg-slate-200 inline-flex items-center justify-center"
                      title="Ẩn/Hiện"
                    >
                      {item.is_active ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuestion(item.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-rose-50 hover:bg-rose-100 inline-flex items-center justify-center text-rose-600"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && questions.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-slate-500">
                    Không tìm thấy câu hỏi nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Trang {page} / {totalPages} · Tổng {total} câu hỏi
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="min-h-[36px] px-3 rounded-lg bg-slate-100 disabled:opacity-40 font-bold"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[36px] px-3 rounded-lg bg-slate-100 disabled:opacity-40 font-bold"
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      {/* Modal Thêm / Sửa câu hỏi */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-black">
                {editing ? `Chỉnh sửa câu hỏi #${editing.id}` : "Thêm câu hỏi mới vào SQLite"}
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[36px] min-w-[36px] rounded-xl hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {formMsg && <p className="text-xs font-bold text-rose-600">{formMsg}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={formState.subject}
                  onChange={(e) => setFormState({ ...formState, subject: e.target.value })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  <option value="toan">Toán HK1</option>
                  <option value="tieng_viet">Tiếng Việt HK1</option>
                </select>
                <select
                  value={formState.level}
                  onChange={(e) => setFormState({ ...formState, level: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  <option value={1}>Mức 1 — Nhận biết</option>
                  <option value={2}>Mức 2 — Thông hiểu</option>
                  <option value={3}>Mức 3 — Vận dụng</option>
                </select>
                <input
                  type="text"
                  required
                  value={formState.topic}
                  onChange={(e) => setFormState({ ...formState, topic: e.target.value })}
                  placeholder="Chuyên đề"
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                />
                <select
                  value={formState.tier}
                  onChange={(e) => setFormState({ ...formState, tier: e.target.value })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  <option value="free">Gói Free</option>
                  <option value="pro">Gói Pro</option>
                </select>
              </div>

              <textarea
                required
                rows={2}
                value={formState.prompt}
                onChange={(e) => setFormState({ ...formState, prompt: e.target.value })}
                placeholder="Nội dung đề bài..."
                className="w-full p-3 rounded-xl border border-slate-300 text-sm font-semibold"
              />
              <input
                type="text"
                value={formState.visual_hint}
                onChange={(e) => setFormState({ ...formState, visual_hint: e.target.value })}
                placeholder="Minh họa / Emoji (tùy chọn)"
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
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
                      name="q_correct_idx"
                      checked={formState.correct_idx === o.idx}
                      onChange={() => setFormState({ ...formState, correct_idx: o.idx })}
                    />
                    <input
                      type="text"
                      required
                      value={formState[o.key]}
                      onChange={(e) => setFormState({ ...formState, [o.key]: e.target.value })}
                      placeholder={o.label}
                      className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                    />
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={formState.explanation}
                onChange={(e) => setFormState({ ...formState, explanation: e.target.value })}
                placeholder="Lời giải thích cho bé..."
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="min-h-[42px] px-4 rounded-xl bg-slate-100 text-xs font-bold text-slate-600"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
                >
                  {editing ? "Lưu thay đổi" : "Thêm vào Database"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
