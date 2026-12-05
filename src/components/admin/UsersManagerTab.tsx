"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Crown, KeyRound, Lock, RefreshCw, Search, Shield, Unlock, X } from "lucide-react";
import type { UserProfile } from "@/types/hk1";

interface AdminUserRow extends UserProfile {
  attempts_count: number;
  avg_score: number | null;
  total_spent: number;
}

export function UsersManagerTab({ currentAdminId }: { currentAdminId: number }) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [msg, setMsg] = useState("");

  const loadUsers = useCallback(async () => {
    const qs = new URLSearchParams({ q, filter, page: String(page), pageSize: "20" });
    const res = await fetch(`/api/admin/users?${qs.toString()}`, { cache: "no-store" });
    const json = await res.json();
    if (json.success) {
      setUsers(json.users || []);
      setTotalPages(json.totalPages || 1);
    }
  }, [q, filter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const patchUser = async (id: number, body: Record<string, unknown>, feedback: string) => {
    setMsg("");
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setMsg(json.error || "Thao tác thất bại.");
      return;
    }
    setMsg(feedback);
    if (json.user) {
      setSelectedUser(json.user);
    }
    await loadUsers();
  };

  const formatExpiry = (ms: number | null) => {
    if (!ms) return "—";
    const diffDays = Math.ceil((ms - Date.now()) / (24 * 60 * 60 * 1000));
    const dateStr = new Date(ms).toLocaleDateString("vi-VN");
    return diffDays > 0 ? `${dateStr} (còn ${diffDays} ngày)` : `${dateStr} (hết hạn)`;
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm SĐT phụ huynh, tên bé, trường..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
          >
            <option value="all">Tất cả tài khoản</option>
            <option value="free">Tài khoản Free</option>
            <option value="vip">VIP đang hoạt động</option>
            <option value="expiring">VIP sắp hết hạn (3 ngày)</option>
            <option value="locked">Đang bị khóa</option>
          </select>
        </div>

        <button
          type="button"
          onClick={loadUsers}
          className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Phụ Huynh / Bé</th>
                <th className="p-3.5">Gói &amp; Hạn VIP</th>
                <th className="p-3.5">Học Tập / AI</th>
                <th className="p-3.5">Đã Chi Tiêu</th>
                <th className="p-3.5 text-right">Quản Lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isVipActive = u.tier !== "free" && (!u.tier_expires_at || u.tier_expires_at > Date.now());
                return (
                  <tr key={u.id} className={`hover:bg-slate-50/70 ${u.is_locked ? "opacity-55 bg-rose-50/30" : ""}`}>
                    <td className="p-3.5">
                      <div className="font-black text-slate-900 flex items-center gap-1.5">
                        <span>{u.display_name}</span>
                        {u.role === "admin" && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 text-[10px]">ADMIN</span>
                        )}
                        {u.is_locked && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px]">ĐÃ KHÓA</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {u.auth_provider === "google" ? "Google: " : u.auth_provider === "facebook" ? "Facebook: " : "SĐT/ID: "}
                        <strong>{u.phone || u.email || u.username}</strong> {u.school_name ? `· ${u.school_name}` : ""}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                          isVipActive ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {u.tier.toUpperCase()}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1">{formatExpiry(u.tier_expires_at)}</div>
                    </td>
                    <td className="p-3.5 text-xs">
                      <div className="font-bold text-slate-800">
                        {u.attempts_count} bài {u.avg_score !== null ? `(TB ${u.avg_score})` : ""}
                      </div>
                      <div className="text-slate-500">
                        AI đã chấm: {u.ai_used_count}
                        {u.ai_quota_bonus ? ` / ${u.ai_quota_bonus} lượt` : " lượt"}
                      </div>
                    </td>
                    <td className="p-3.5 font-black text-emerald-700 text-xs">
                      {(u.total_spent || 0).toLocaleString("vi-VN")}đ
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(u);
                          setNoteInput(u.admin_note || "");
                          setNewPassword("");
                          setMsg("");
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black"
                      >
                        Chi tiết &amp; Cấp VIP
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="p-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Trang {page} / {totalPages}</span>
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
        )}
      </div>

      {/* Modal quản lý chi tiết học sinh */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">{selectedUser.display_name}</h3>
                <p className="text-xs text-slate-400">SĐT / Tài khoản: {selectedUser.phone || selectedUser.username}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              {msg && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  {msg}
                </div>
              )}

              <div>
                <p className="text-xs font-bold text-slate-500 uppercase mb-2 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span>Cộng nhanh ngày VIP (Pro)</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {[30, 90, 180, 365].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => patchUser(selectedUser.id, { extendDays: days, tier: "pro" }, `Đã cộng +${days} ngày VIP!`)}
                      className="min-h-[40px] px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black"
                    >
                      +{days} ngày
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => patchUser(selectedUser.id, { tier: "free" }, "Đã hạ về gói Free.")}
                    className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    Hạ về Free
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase mb-2">
                  Quản lý lượt AI chấm chữ (Đã dùng: {selectedUser.ai_used_count} · Hạn mức thưởng:{" "}
                  {selectedUser.ai_quota_bonus || 0})
                </p>
                <div className="flex flex-wrap gap-2">
                  {[10, 30].map((addNum) => (
                    <button
                      key={addNum}
                      type="button"
                      onClick={() =>
                        patchUser(selectedUser.id, { addAiQuota: addNum }, `Đã cộng thêm +${addNum} lượt AI!`)
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-900 text-xs font-black"
                    >
                      +{addNum} lượt AI
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      patchUser(selectedUser.id, { resetAiUsed: true }, "Đã đặt lại số lượt AI đã dùng về 0.")
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    Reset lượt đã dùng
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase mb-2 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-indigo-600" />
                  <span>Đặt lại mật khẩu giúp phụ huynh</span>
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Nhập mật khẩu mới (≥ 6 ký tự)"
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      patchUser(selectedUser.id, { newPassword }, "Đã đặt lại mật khẩu mới!");
                      setNewPassword("");
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black"
                  >
                    Đổi MK
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase">Ghi chú chăm sóc khách hàng</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="vd: Đã nhắn Zalo tư vấn gói 1 năm..."
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => patchUser(selectedUser.id, { admin_note: noteInput }, "Đã lưu ghi chú.")}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 text-white text-xs font-black"
                  >
                    Lưu
                  </button>
                </div>
              </div>

              {selectedUser.id !== currentAdminId && (
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-slate-500" />
                    <select
                      value={selectedUser.role}
                      onChange={(e) => patchUser(selectedUser.id, { role: e.target.value }, "Đã đổi quyền tài khoản.")}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                    >
                      <option value="student">Học sinh / Phụ huynh</option>
                      <option value="teacher">Giáo viên</option>
                      <option value="admin">Quản trị viên</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      patchUser(
                        selectedUser.id,
                        { is_locked: !selectedUser.is_locked },
                        selectedUser.is_locked ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản."
                      )
                    }
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                      selectedUser.is_locked ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {selectedUser.is_locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{selectedUser.is_locked ? "Mở khóa TK" : "Khóa tài khoản"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
