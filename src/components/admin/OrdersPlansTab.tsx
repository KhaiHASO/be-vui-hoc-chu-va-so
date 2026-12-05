"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Gift,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import type { OrderRecord, PricingPlan, UserProfile, VoucherRecord } from "@/types/hk1";

export function OrdersPlansTab({ onOrderChanged }: { onOrderChanged?: () => void }) {
  const [subTab, setSubTab] = useState<"orders" | "plans" | "vouchers">("orders");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQ, setSearchQ] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState("");

  // Modal tạo đơn thủ công (Zalo)
  const [manualOpen, setManualOpen] = useState(false);
  const [userOptions, setUserOptions] = useState<UserProfile[]>([]);
  const [manualForm, setManualForm] = useState({
    userId: "",
    planId: "",
    paymentRef: "",
    note: "",
    markPaid: true,
  });
  const [creatingManual, setCreatingManual] = useState(false);

  // Modal duyệt đơn kèm Mã GD / Ghi chú
  const [approveTarget, setApproveTarget] = useState<OrderRecord | null>(null);
  const [approveRef, setApproveRef] = useState("");
  const [approveNote, setApproveNote] = useState("");

  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [newVoucher, setNewVoucher] = useState({ code: "", duration_days: 30, max_uses: 5, note: "" });
  const [copiedCode, setCopiedCode] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status: statusFilter, q: searchQ, page: String(page), pageSize: "15" });
      const res = await fetch(`/api/admin/orders?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setOrders(json.orders || []);
        setTotalPages(json.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQ, page]);

  const loadPlans = useCallback(async () => {
    const res = await fetch("/api/admin/plans", { cache: "no-store" });
    const json = await res.json();
    if (json.success) setPlans(json.plans || []);
  }, []);

  const loadVouchers = useCallback(async () => {
    const res = await fetch("/api/admin/vouchers", { cache: "no-store" });
    const json = await res.json();
    if (json.success) setVouchers(json.vouchers || []);
  }, []);

  useEffect(() => {
    if (subTab === "orders") loadOrders();
    else if (subTab === "plans") loadPlans();
    else loadVouchers();
  }, [subTab, loadOrders, loadPlans, loadVouchers]);

  const openManualModal = async () => {
    setActionMsg("");
    setManualOpen(true);
    const [uRes, pRes] = await Promise.all([
      fetch("/api/admin/users?pageSize=50", { cache: "no-store" }),
      fetch("/api/admin/plans", { cache: "no-store" }),
    ]);
    const uJson = await uRes.json().catch(() => ({}));
    const pJson = await pRes.json().catch(() => ({}));
    const loadedUsers: UserProfile[] = uJson.users || [];
    const loadedPlans: PricingPlan[] = pJson.plans || [];
    setUserOptions(loadedUsers);
    if (loadedPlans.length > 0) setPlans(loadedPlans);
    setManualForm((prev) => ({
      ...prev,
      userId: prev.userId || (loadedUsers[0]?.id ? String(loadedUsers[0].id) : ""),
      planId: prev.planId || (loadedPlans[0]?.id ? String(loadedPlans[0].id) : ""),
    }));
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingManual(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: Number(manualForm.userId),
          planId: Number(manualForm.planId),
          paymentRef: manualForm.paymentRef,
          note: manualForm.note,
          markPaid: manualForm.markPaid,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setManualOpen(false);
        setManualForm({ userId: "", planId: "", paymentRef: "", note: "", markPaid: true });
        setActionMsg(`✓ Đã tạo đơn ${json.order?.order_code || ""} thành công!`);
        loadOrders();
        onOrderChanged?.();
      } else {
        setActionMsg(json.error || "Không tạo được đơn thủ công.");
      }
    } finally {
      setCreatingManual(false);
    }
  };

  const handleCancelExpired = async () => {
    const res = await fetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel_expired" }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setActionMsg(`✓ Đã dọn ${json.cancelledCount || 0} đơn chờ quá 48 giờ.`);
      loadOrders();
      onOrderChanged?.();
    }
  };

  const handleExportCsv = () => {
    const qs = new URLSearchParams({ format: "csv", status: statusFilter, q: searchQ });
    window.open(`/api/admin/orders?${qs.toString()}`, "_blank", "noopener,noreferrer");
  };

  const handleOrderAction = async (
    id: number,
    action: "approve" | "cancel",
    extra?: { payment_ref?: string; note?: string }
  ) => {
    if (action === "cancel" && !confirm("Hủy đơn hàng này?")) return;
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    if (res.ok) {
      setApproveTarget(null);
      setApproveRef("");
      setApproveNote("");
      loadOrders();
      onOrderChanged?.();
    }
  };

  const handleUpdatePlan = async (plan: PricingPlan, patch: Partial<PricingPlan>) => {
    await fetch(`/api/admin/plans/${plan.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    loadPlans();
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newVoucher),
    });
    if (res.ok) {
      setNewVoucher({ code: "", duration_days: 30, max_uses: 5, note: "" });
      loadVouchers();
    }
  };

  const handleToggleVoucher = async (v: VoucherRecord) => {
    await fetch(`/api/admin/vouchers/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !v.is_active }),
    });
    loadVouchers();
  };

  const handleDeleteVoucher = async (id: number) => {
    if (!confirm("Xóa mã kích hoạt này?")) return;
    await fetch(`/api/admin/vouchers/${id}`, { method: "DELETE" });
    loadVouchers();
  };

  const fmtTime = (ms: number | null) =>
    ms ? new Date(ms).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "—";

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
        {[
          { id: "orders" as const, label: "Đơn Hàng VietQR", icon: CreditCard },
          { id: "plans" as const, label: "Bảng Giá Gói VIP", icon: Sparkles },
          { id: "vouchers" as const, label: "Mã Kích Hoạt / Voucher", icon: Gift },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all ${
                active ? "bg-slate-900 text-amber-300" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {actionMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2">
          <span>{actionMsg}</span>
          <button type="button" onClick={() => setActionMsg("")} className="p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUBTAB 1: ORDERS */}
      {subTab === "orders" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => {
                    setSearchQ(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tìm mã đơn BVH..., SĐT hoặc tên bé..."
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="pending_all">Đang chờ duyệt</option>
                <option value="waiting_confirm">Khách đã báo CK</option>
                <option value="paid">Đã thanh toán</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openManualModal}
                className="min-h-[42px] px-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tạo đơn thủ công (Zalo)</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[42px] px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-black flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất Excel (CSV)</span>
              </button>
              <button
                type="button"
                onClick={handleCancelExpired}
                className="min-h-[42px] px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
              >
                Hủy đơn chờ &gt; 48h
              </button>
              <button
                type="button"
                onClick={loadOrders}
                className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm mới</span>
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Mã Đơn &amp; Kênh</th>
                    <th className="p-3.5">Phụ Huynh / Bé</th>
                    <th className="p-3.5">Gói &amp; Số Tiền</th>
                    <th className="p-3.5">Trạng Thái &amp; Đối Soát</th>
                    <th className="p-3.5">Thời Gian</th>
                    <th className="p-3.5 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="font-mono font-black text-indigo-700">{o.order_code}</div>
                        <div className="text-[11px] text-slate-500 uppercase">{o.payment_method || "vietqr"}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{o.student_name}</div>
                        <div className="text-xs text-slate-500">{o.phone}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{o.plan_name}</div>
                        <div className="text-xs font-black text-rose-600">
                          {o.amount_vnd.toLocaleString("vi-VN")}đ · {o.duration_days} ngày
                          {o.ai_quota ? ` · ${o.ai_quota} AI` : ""}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-black inline-block ${
                            o.status === "paid"
                              ? "bg-emerald-100 text-emerald-800"
                              : o.status === "waiting_confirm"
                              ? "bg-amber-100 text-amber-800"
                              : o.status === "pending"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {o.status === "paid"
                            ? "Đã kích hoạt"
                            : o.status === "waiting_confirm"
                            ? "Khách đã báo CK"
                            : o.status === "pending"
                            ? "Chờ chuyển khoản"
                            : "Đã hủy"}
                        </span>
                        {o.payment_ref && (
                          <div className="text-[11px] text-slate-600 font-mono mt-1">Ref: {o.payment_ref}</div>
                        )}
                        {o.note && <div className="text-[11px] text-slate-500 mt-0.5 max-w-[220px] truncate">{o.note}</div>}
                      </td>
                      <td className="p-3.5 text-xs text-slate-500">{fmtTime(o.created_at)}</td>
                      <td className="p-3.5 text-right">
                        {o.status === "pending" || o.status === "waiting_confirm" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setApproveTarget(o);
                                setApproveRef(o.payment_ref || "");
                                setApproveNote(o.note || "");
                              }}
                              className="min-h-[38px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Duyệt VIP</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOrderAction(o.id, "cancel")}
                              className="min-h-[38px] px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center"
                              title="Hủy đơn"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">{o.approved_by || "—"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!loading && orders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-xs text-slate-500">
                        Chưa có đơn hàng nào khớp bộ lọc.
                      </td>
                    </tr>
                  )}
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
        </div>
      )}

      {/* SUBTAB 2: PRICING PLANS */}
      {subTab === "plans" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((p) => (
            <PlanEditorCard key={p.id} plan={p} onSave={handleUpdatePlan} />
          ))}
        </div>
      )}

      {/* SUBTAB 3: VOUCHERS */}
      {subTab === "vouchers" && (
        <div className="space-y-4">
          <form onSubmit={handleCreateVoucher} className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-end gap-3">
            <div className="min-w-[160px] flex-1">
              <label className="block text-xs font-bold text-slate-500 mb-1">Mã kích hoạt (để trống = tự sinh)</label>
              <input
                type="text"
                value={newVoucher.code}
                onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value.toUpperCase() })}
                placeholder="VD: VIPHK1-TANG"
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-black uppercase"
              />
            </div>
            <div className="w-28">
              <label className="block text-xs font-bold text-slate-500 mb-1">Số ngày VIP</label>
              <input
                type="number"
                min={1}
                value={newVoucher.duration_days}
                onChange={(e) => setNewVoucher({ ...newVoucher, duration_days: Number(e.target.value) })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div className="w-28">
              <label className="block text-xs font-bold text-slate-500 mb-1">Lượt dùng tối đa</label>
              <input
                type="number"
                min={1}
                value={newVoucher.max_uses}
                onChange={(e) => setNewVoucher({ ...newVoucher, max_uses: Number(e.target.value) })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div className="min-w-[160px] flex-1">
              <label className="block text-xs font-bold text-slate-500 mb-1">Ghi chú (tặng BGK / lớp...)</label>
              <input
                type="text"
                value={newVoucher.note}
                onChange={(e) => setNewVoucher({ ...newVoucher, note: e.target.value })}
                placeholder="vd: Mã test hoặc tặng giáo viên"
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Mã</span>
            </button>
          </form>

          <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Mã Kích Hoạt</th>
                  <th className="p-3.5">Thời Hạn</th>
                  <th className="p-3.5">Đã Dùng</th>
                  <th className="p-3.5">Ghi Chú</th>
                  <th className="p-3.5 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(v.code);
                          setCopiedCode(v.code);
                          setTimeout(() => setCopiedCode(""), 1800);
                        }}
                        className="font-mono font-black text-violet-700 flex items-center gap-1.5 hover:underline"
                      >
                        <span>{v.code}</span>
                        <Copy className="w-3.5 h-3.5" />
                        {copiedCode === v.code && <span className="text-[10px] text-emerald-600">Copied</span>}
                      </button>
                    </td>
                    <td className="p-3.5 font-bold">{v.duration_days} ngày</td>
                    <td className="p-3.5 font-bold">
                      {v.used_count} / {v.max_uses}
                    </td>
                    <td className="p-3.5 text-xs text-slate-500">{v.note || "—"}</td>
                    <td className="p-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleToggleVoucher(v)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold ${
                          v.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {v.is_active ? "Đang bật" : "Đã tắt"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVoucher(v.id)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-rose-50 text-rose-600 inline-flex items-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {vouchers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-xs text-slate-500">
                      Chưa có mã kích hoạt nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL TẠO ĐƠN THỦ CÔNG */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateManualOrder}
            className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-black">Tạo Đơn Thủ Công (Chuyển khoản Zalo)</h3>
              <button type="button" onClick={() => setManualOpen(false)} className="p-1.5 rounded-lg hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Tài khoản phụ huynh / bé *</label>
                <select
                  required
                  value={manualForm.userId}
                  onChange={(e) => setManualForm({ ...manualForm, userId: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-bold bg-white"
                >
                  {userOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.display_name} ({u.phone || u.email || u.username})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Gói nâng cấp *</label>
                <select
                  required
                  value={manualForm.planId}
                  onChange={(e) => setManualForm({ ...manualForm, planId: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-bold bg-white"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.price_vnd.toLocaleString("vi-VN")}đ ({p.duration_days} ngày)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Mã giao dịch ngân hàng (tùy chọn)</label>
                <input
                  type="text"
                  value={manualForm.paymentRef}
                  onChange={(e) => setManualForm({ ...manualForm, paymentRef: e.target.value })}
                  placeholder="vd: FT24340..."
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Ghi chú đối soát</label>
                <input
                  type="text"
                  value={manualForm.note}
                  onChange={(e) => setManualForm({ ...manualForm, note: e.target.value })}
                  placeholder="vd: Khách gửi bill qua Zalo"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300"
                />
              </div>
              <label className="flex items-center gap-2 font-bold text-emerald-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={manualForm.markPaid}
                  onChange={(e) => setManualForm({ ...manualForm, markPaid: e.target.checked })}
                />
                <span>Đã nhận tiền — Kích hoạt VIP &amp; cộng lượt AI ngay</span>
              </label>
              <button
                type="submit"
                disabled={creatingManual}
                className="w-full min-h-[44px] rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-black text-sm"
              >
                {creatingManual ? "Đang tạo..." : "Xác nhận tạo đơn"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL DUYỆT ĐƠN */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-4 bg-emerald-700 text-white flex items-center justify-between">
              <h3 className="text-sm font-black">Duyệt Đơn {approveTarget.order_code}</h3>
              <button type="button" onClick={() => setApproveTarget(null)} className="p-1.5 rounded-lg hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">{approveTarget.student_name} ({approveTarget.phone})</div>
                <div className="text-rose-600 font-black mt-0.5">
                  {approveTarget.plan_name} · {approveTarget.amount_vnd.toLocaleString("vi-VN")}đ
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Mã GD Agribank / Sao kê (tùy chọn)</label>
                <input
                  type="text"
                  value={approveRef}
                  onChange={(e) => setApproveRef(e.target.value)}
                  placeholder="vd: AGR2026..."
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Ghi chú Admin (tùy chọn)</label>
                <input
                  type="text"
                  value={approveNote}
                  onChange={(e) => setApproveNote(e.target.value)}
                  placeholder="vd: Đã kiểm tra biến động số dư"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleOrderAction(approveTarget.id, "approve", {
                      payment_ref: approveRef,
                      note: approveNote,
                    })
                  }
                  className="flex-1 min-h-[44px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm"
                >
                  ✓ Xác nhận kích hoạt VIP
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PlanEditorCard({
  plan,
  onSave,
}: {
  plan: PricingPlan;
  onSave: (plan: PricingPlan, patch: Partial<PricingPlan>) => Promise<void>;
}) {
  const [name, setName] = useState(plan.name);
  const [description, setDescription] = useState(plan.description || "");
  const [price, setPrice] = useState(plan.price_vnd);
  const [days, setDays] = useState(plan.duration_days);
  const [aiQuota, setAiQuota] = useState(plan.ai_quota ?? 30);
  const [featuresText, setFeaturesText] = useState((plan.features || []).join("\n"));
  const [popular, setPopular] = useState(plan.is_popular);
  const [active, setActive] = useState(plan.is_active);
  const [saved, setSaved] = useState(false);

  return (
    <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold text-slate-400">{plan.code}</span>
        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span>Hiển thị</span>
        </label>
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">Tên gói</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm font-black"
        />
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">Mô tả ngắn</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full min-h-[38px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Giá (VNĐ)</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-full min-h-[40px] px-2.5 rounded-xl border border-slate-300 text-xs font-black text-rose-600"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Số ngày</label>
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full min-h-[40px] px-2.5 rounded-xl border border-slate-300 text-xs font-black"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Lượt AI</label>
          <input
            type="number"
            min={0}
            value={aiQuota}
            onChange={(e) => setAiQuota(Number(e.target.value))}
            className="w-full min-h-[40px] px-2.5 rounded-xl border border-slate-300 text-xs font-black text-violet-700"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">Quyền lợi (mỗi dòng 1 mục)</label>
        <textarea
          rows={4}
          value={featuresText}
          onChange={(e) => setFeaturesText(e.target.value)}
          className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold leading-relaxed"
        />
      </div>
      <label className="flex items-center gap-2 text-xs font-bold text-amber-800 cursor-pointer">
        <input type="checkbox" checked={popular} onChange={(e) => setPopular(e.target.checked)} />
        <span>Đánh dấu &quot;Phổ biến nhất&quot;</span>
      </label>
      <button
        type="button"
        onClick={async () => {
          const features = featuresText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
          await onSave(plan, {
            name,
            description,
            price_vnd: price,
            duration_days: days,
            ai_quota: aiQuota,
            features,
            is_popular: popular,
            is_active: active,
          });
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        }}
        className="w-full min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black"
      >
        {saved ? "✓ Đã lưu thay đổi" : "Lưu bảng giá"}
      </button>
    </div>
  );
}
