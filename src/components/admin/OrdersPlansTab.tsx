"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Gift,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import type { OrderRecord, PricingPlan, VoucherRecord } from "@/types/hk1";

export function OrdersPlansTab({ onOrderChanged }: { onOrderChanged?: () => void }) {
  const [subTab, setSubTab] = useState<"orders" | "plans" | "vouchers">("orders");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQ, setSearchQ] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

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

  const handleOrderAction = async (id: number, action: "approve" | "cancel") => {
    if (action === "cancel" && !confirm("Hủy đơn hàng này?")) return;
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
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
            <button
              type="button"
              onClick={loadOrders}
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
                    <th className="p-3.5">Mã Đơn</th>
                    <th className="p-3.5">Phụ Huynh / Bé</th>
                    <th className="p-3.5">Gói &amp; Số Tiền</th>
                    <th className="p-3.5">Trạng Thái</th>
                    <th className="p-3.5">Thời Gian</th>
                    <th className="p-3.5 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5 font-mono font-black text-indigo-700">{o.order_code}</td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{o.student_name}</div>
                        <div className="text-xs text-slate-500">{o.phone}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{o.plan_name}</div>
                        <div className="text-xs font-black text-rose-600">
                          {o.amount_vnd.toLocaleString("vi-VN")}đ · {o.duration_days} ngày
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-black ${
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
                      </td>
                      <td className="p-3.5 text-xs text-slate-500">{fmtTime(o.created_at)}</td>
                      <td className="p-3.5 text-right">
                        {(o.status === "pending" || o.status === "waiting_confirm") ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOrderAction(o.id, "approve")}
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
  const [price, setPrice] = useState(plan.price_vnd);
  const [days, setDays] = useState(plan.duration_days);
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
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Giá (VNĐ)</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm font-black text-rose-600"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Số ngày</label>
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm font-black"
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs font-bold text-amber-800 cursor-pointer">
        <input type="checkbox" checked={popular} onChange={(e) => setPopular(e.target.checked)} />
        <span>Đánh dấu &quot;Phổ biến nhất&quot;</span>
      </label>
      <button
        type="button"
        onClick={async () => {
          await onSave(plan, { name, price_vnd: price, duration_days: days, is_popular: popular, is_active: active });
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
