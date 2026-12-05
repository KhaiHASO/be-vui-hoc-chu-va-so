"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Download,
  Gift,
  QrCode,
  Receipt,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";
import type { EntitlementsInfo, PricingPlan, UserProfile } from "@/types/hk1";

interface PaymentInfo {
  bank_bin: string;
  bank_name: string;
  bank_account_no: string;
  bank_account_name: string;
  support_zalo: string;
}

interface ActiveOrder {
  id: number;
  order_code: string;
  plan_name: string;
  amount_vnd: number;
  duration_days: number;
  status: string;
  created_at?: number;
  qrUrl: string;
}

interface UpgradeModalProps {
  isOpen: boolean;
  reason?: string;
  plans: PricingPlan[];
  paymentInfo: PaymentInfo;
  currentUser: UserProfile | null;
  entitlements?: EntitlementsInfo | null;
  onClose: () => void;
  onRequireLogin: () => void;
  onUpgraded: () => void;
}

export function UpgradeModal({
  isOpen,
  reason,
  plans,
  paymentInfo,
  currentUser,
  entitlements,
  onClose,
  onRequireLogin,
  onUpgraded,
}: UpgradeModalProps) {
  const [tab, setTab] = useState<"plans" | "voucher" | "orders">("plans");
  const [activeOrder, setActiveOrder] = useState<ActiveOrder | null>(null);
  const [myOrders, setMyOrders] = useState<ActiveOrder[]>([]);
  const [bankSnapshot, setBankSnapshot] = useState<PaymentInfo>(paymentInfo);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [downloadingQr, setDownloadingQr] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherMsg, setVoucherMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setBankSnapshot(paymentInfo);
  }, [paymentInfo]);

  const fetchMyOrders = useCallback(async () => {
    if (!currentUser) return [];
    try {
      const res = await fetch("/api/payments/orders", { cache: "no-store" });
      if (!res.ok) return [];
      const json = await res.json();
      if (json.success && Array.isArray(json.orders)) {
        setMyOrders(json.orders);
        if (json.bankInfo) setBankSnapshot(json.bankInfo);
        return json.orders as ActiveOrder[];
      }
    } catch {
      // ignore
    }
    return [];
  }, [currentUser]);

  useEffect(() => {
    if (isOpen && currentUser) {
      fetchMyOrders();
    } else if (!currentUser) {
      setMyOrders([]);
    }
  }, [isOpen, currentUser, fetchMyOrders]);

  // Kiểm tra đúng trạng thái của đơn hàng đang mở mỗi 5s (hỗ trợ cả mua mới và gia hạn VIP)
  useEffect(() => {
    if (!isOpen || !currentUser || !activeOrder || activeOrder.status === "paid") return;
    const timer = setInterval(async () => {
      const latestOrders = await fetchMyOrders();
      const matched = latestOrders.find((o) => o.id === activeOrder.id);
      if (matched && matched.status === "paid") {
        setActiveOrder(matched);
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        onUpgraded();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [isOpen, currentUser, activeOrder, fetchMyOrders, onUpgraded]);

  if (!isOpen) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadQr = async () => {
    if (!activeOrder?.qrUrl) return;
    setDownloadingQr(true);
    try {
      const res = await fetch(activeOrder.qrUrl);
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const ext = blob.type.includes("svg") ? "svg" : "png";
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `VietQR_${activeOrder.order_code}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    } catch {
      window.open(activeOrder.qrUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingQr(false);
    }
  };

  const handleSelectPlan = async (plan: PricingPlan) => {
    if (!currentUser) {
      onClose();
      onRequireLogin();
      return;
    }
    setCreatingOrder(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/payments/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Không tạo được đơn hàng.");
        return;
      }
      setActiveOrder(json.order);
      if (json.bankInfo) setBankSnapshot(json.bankInfo);
      fetchMyOrders();
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ.");
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!activeOrder) return;
    setConfirming(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/payments/orders/${activeOrder.id}/confirm-transfer`, {
        method: "POST",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setActiveOrder({ ...activeOrder, status: json.status });
        fetchMyOrders();
      } else {
        setErrorMsg(json.error || "Không cập nhật được trạng thái đơn.");
      }
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ.");
    } finally {
      setConfirming(false);
    }
  };

  const handleRedeemVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onClose();
      onRequireLogin();
      return;
    }
    setErrorMsg("");
    setVoucherMsg("");
    try {
      const res = await fetch("/api/payments/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: voucherCode }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Mã kích hoạt không hợp lệ.");
        return;
      }
      setVoucherMsg(json.message);
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      fetchMyOrders();
      onUpgraded();
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ.");
    }
  };

  const recentPendingOrder = myOrders.find(
    (o) =>
      (o.status === "pending" || o.status === "waiting_confirm") &&
      (!o.created_at || o.created_at >= Date.now() - 24 * 60 * 60 * 1000)
  );

  const isActiveVip = Boolean(entitlements?.isVip && !entitlements.demoFreeAll);
  const vipDaysLeft =
    isActiveVip && entitlements?.tierExpiresAt && entitlements.tierExpiresAt > Date.now()
      ? Math.max(1, Math.ceil((entitlements.tierExpiresAt - Date.now()) / 86400000))
      : null;
  const aiRemaining = entitlements ? Math.max(0, entitlements.aiQuotaLimit - entitlements.aiUsedCount) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6 text-yellow-100" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black truncate">Nâng Cấp Tài Khoản VIP</h2>
              <p className="text-xs sm:text-sm text-white/90 truncate">
                {reason || "Mở trọn bộ chữ, số, đề thi HK1 & AI chấm chữ"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveOrder(null);
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Thẻ Thành Viên VIP hiện tại (nếu đang là VIP) */}
          {isActiveVip && entitlements && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <Crown className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <div className="font-black text-amber-950">
                    Đang sử dụng gói VIP
                    {vipDaysLeft !== null && entitlements.tierExpiresAt
                      ? ` · Còn ${vipDaysLeft} ngày (đến ${new Date(entitlements.tierExpiresAt).toLocaleDateString("vi-VN")})`
                      : ""}
                  </div>
                  <div className="text-amber-800">
                    Lượt AI chấm chữ còn lại: <strong>{aiRemaining}/{entitlements.aiQuotaLimit}</strong> · Gia hạn gói mới sẽ được cộng dồn thêm ngày và lượt AI.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Banner tiếp tục đơn đang chờ */}
          {!activeOrder && recentPendingOrder && tab === "plans" && (
            <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-indigo-950 font-bold">
                <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  Đơn <strong className="font-mono">{recentPendingOrder.order_code}</strong> (
                  {recentPendingOrder.amount_vnd.toLocaleString("vi-VN")}đ) đang chờ thanh toán
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrder(recentPendingOrder)}
                className="min-h-[38px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black active:scale-95"
              >
                Xem lại mã QR
              </button>
            </div>
          )}

          {!activeOrder && (
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => {
                  setTab("plans");
                  setErrorMsg("");
                }}
                className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 ${
                  tab === "plans" ? "bg-amber-100 text-amber-900" : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Chọn Gói Nâng Cấp (VietQR)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("voucher");
                  setErrorMsg("");
                }}
                className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 ${
                  tab === "voucher" ? "bg-violet-100 text-violet-900" : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <Gift className="w-4 h-4" />
                <span>Nhập Mã Kích Hoạt</span>
              </button>
              {currentUser && myOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTab("orders");
                    setErrorMsg("");
                  }}
                  className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 ${
                    tab === "orders" ? "bg-indigo-100 text-indigo-900" : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <Receipt className="w-4 h-4" />
                  <span>Đơn Của Tôi ({myOrders.length})</span>
                </button>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold">
              {errorMsg}
            </div>
          )}

          {/* CHẾ ĐỘ CHỌN GÓI */}
          {tab === "plans" && !activeOrder && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-3xl p-5 border-2 flex flex-col justify-between gap-4 relative ${
                    plan.is_popular
                      ? "border-amber-400 bg-gradient-to-b from-amber-50/70 to-white shadow-lg"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  {plan.is_popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[11px] font-black shadow-xs whitespace-nowrap">
                      ⭐ PHỔ BIẾN NHẤT
                    </span>
                  )}

                  <div>
                    <h3 className="text-base font-black text-slate-900">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{plan.description}</p>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-2xl sm:text-3xl font-black text-amber-600">
                        {plan.price_vnd.toLocaleString("vi-VN")}đ
                      </span>
                      <span className="text-xs font-bold text-slate-500">/ {plan.duration_days} ngày</span>
                    </div>

                    <ul className="mt-4 space-y-2">
                      {plan.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-700 font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={creatingOrder}
                    onClick={() => handleSelectPlan(plan)}
                    className={`w-full min-h-[48px] rounded-2xl font-black text-sm active:scale-95 transition-all shadow-sm ${
                      plan.is_popular
                        ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white"
                        : "bg-slate-900 hover:bg-slate-800 text-white"
                    }`}
                  >
                    {currentUser ? "Chọn Gói & Thanh Toán QR" : "Đăng nhập để Nâng cấp"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* MÀN HÌNH THANH TOÁN VIETQR */}
          {activeOrder && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-3xl bg-slate-50 border border-slate-200">
                {activeOrder.status === "paid" ? (
                  <div className="py-10 text-center space-y-3">
                    <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
                    <h3 className="text-lg font-black text-emerald-800">Đã kích hoạt VIP thành công!</h3>
                    <p className="text-xs text-slate-600">Toàn bộ tính năng đã được mở khóa cho tài khoản của bé.</p>
                  </div>
                ) : activeOrder.qrUrl ? (
                  <>
                    <img
                      src={activeOrder.qrUrl}
                      alt={`VietQR ${activeOrder.order_code}`}
                      className="w-60 h-60 object-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
                    />
                    <p className="text-xs font-bold text-slate-500 mt-2 text-center">
                      Mở App Ngân hàng bất kỳ để quét mã VietQR (đã điền sẵn số tiền &amp; nội dung)
                    </p>
                    <button
                      type="button"
                      disabled={downloadingQr}
                      onClick={handleDownloadQr}
                      className="mt-2.5 min-h-[40px] px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-black inline-flex items-center gap-1.5 active:scale-95"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingQr ? "Đang tải..." : "Tải ảnh mã QR"}</span>
                    </button>
                  </>
                ) : (
                  <div className="py-8 text-center space-y-2">
                    <QrCode className="w-12 h-12 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-600">
                      Hiện chưa có mã QR thanh toán tự động.
                    </p>
                    <p className="text-xs text-slate-500">
                      Vui lòng bấm &quot;Tôi đã chuyển khoản&quot; hoặc liên hệ Zalo {bankSnapshot.support_zalo || "Hỗ trợ"} kèm mã đơn{" "}
                      <strong>{activeOrder.order_code}</strong>.
                    </p>
                  </div>
                )}
              </div>

              <div className="md:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black">
                    Mã đơn: {activeOrder.order_code}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black ${
                      activeOrder.status === "paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : activeOrder.status === "waiting_confirm"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {activeOrder.status === "paid"
                      ? "✓ Đã thanh toán"
                      : activeOrder.status === "waiting_confirm"
                      ? "⏳ Đang chờ xác nhận"
                      : "Chờ chuyển khoản"}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Gói nâng cấp:</span>
                    <span className="font-black text-slate-900">
                      {activeOrder.plan_name} ({activeOrder.duration_days} ngày)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Ngân hàng:</span>
                    <span className="font-bold text-slate-800">{bankSnapshot.bank_name}</span>
                  </div>
                  {bankSnapshot.bank_account_no && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Số tài khoản:</span>
                      <button
                        type="button"
                        onClick={() => copyText("stk", bankSnapshot.bank_account_no)}
                        className="font-black text-slate-900 flex items-center gap-1.5 hover:text-violet-700"
                      >
                        <span>{bankSnapshot.bank_account_no}</span>
                        <Copy className="w-3.5 h-3.5" />
                        {copiedKey === "stk" && <span className="text-[11px] text-emerald-600">Đã chép!</span>}
                      </button>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Chủ tài khoản:</span>
                    <span className="font-bold text-slate-800">{bankSnapshot.bank_account_name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Số tiền:</span>
                    <button
                      type="button"
                      onClick={() => copyText("amount", String(activeOrder.amount_vnd))}
                      className="font-black text-lg text-rose-600 flex items-center gap-1.5 hover:text-rose-700"
                    >
                      <span>{activeOrder.amount_vnd.toLocaleString("vi-VN")}đ</span>
                      <Copy className="w-3.5 h-3.5" />
                      {copiedKey === "amount" && <span className="text-[11px] text-emerald-600">Đã chép!</span>}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                    <span className="text-slate-500">Nội dung CK (bắt buộc):</span>
                    <button
                      type="button"
                      onClick={() => copyText("code", activeOrder.order_code)}
                      className="px-3 py-1 rounded-xl bg-amber-100 text-amber-900 font-black flex items-center gap-1.5"
                    >
                      <span>{activeOrder.order_code}</span>
                      <Copy className="w-3.5 h-3.5" />
                      {copiedKey === "code" && <span className="text-[11px] text-emerald-700">Đã chép!</span>}
                    </button>
                  </div>
                </div>

                {activeOrder.status !== "paid" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={confirming || activeOrder.status === "waiting_confirm"}
                      onClick={handleConfirmTransfer}
                      className="flex-1 min-h-[48px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-black active:scale-95 transition-all"
                    >
                      {activeOrder.status === "waiting_confirm"
                        ? "Đã báo chuyển khoản — Đang xác nhận..."
                        : confirming
                        ? "Đang gửi xác nhận..."
                        : "✓ Tôi đã chuyển khoản xong"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveOrder(null)}
                      className="min-h-[48px] px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                    >
                      Chọn gói khác
                    </button>
                  </div>
                )}

                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Tài khoản sẽ được kích hoạt tự động sau khi xác nhận giao dịch hoặc hỗ trợ nhanh qua Zalo.</span>
                </p>
              </div>
            </div>
          )}

          {/* CHẾ ĐỘ NHẬP MÃ KÍCH HOẠT / VOUCHER */}
          {tab === "voucher" && !activeOrder && (
            <form onSubmit={handleRedeemVoucher} className="max-w-md mx-auto py-4 space-y-4">
              {voucherMsg && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-black">
                  🎉 {voucherMsg}
                </div>
              )}
              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1.5">
                  Nhập mã kích hoạt / Mã học bổng
                </label>
                <input
                  type="text"
                  required
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="vd: VIPHK1-2026"
                  className="w-full min-h-[48px] px-4 rounded-2xl border-2 border-slate-300 text-base font-black tracking-wider uppercase focus:outline-none focus:border-violet-500"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-black shadow-md active:scale-95"
              >
                Kích hoạt VIP ngay
              </button>
            </form>
          )}

          {/* TAB 3: ĐƠN CỦA TÔI */}
          {tab === "orders" && !activeOrder && (
            <div className="space-y-2.5">
              {myOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-indigo-700">{ord.order_code}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                          ord.status === "paid"
                            ? "bg-emerald-100 text-emerald-800"
                            : ord.status === "waiting_confirm"
                            ? "bg-amber-100 text-amber-800"
                            : ord.status === "pending"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {ord.status === "paid"
                          ? "Đã thanh toán"
                          : ord.status === "waiting_confirm"
                          ? "Đang xác nhận"
                          : ord.status === "pending"
                          ? "Chờ chuyển khoản"
                          : "Đã hủy"}
                      </span>
                    </div>
                    <div className="font-bold text-slate-800">
                      {ord.plan_name} · {ord.amount_vnd.toLocaleString("vi-VN")}đ ({ord.duration_days} ngày)
                    </div>
                    {ord.created_at && (
                      <div className="text-slate-500">{new Date(ord.created_at).toLocaleString("vi-VN")}</div>
                    )}
                  </div>

                  {(ord.status === "pending" || ord.status === "waiting_confirm") && (
                    <button
                      type="button"
                      onClick={() => setActiveOrder(ord)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black inline-flex items-center gap-1.5 active:scale-95"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Xem mã QR</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
