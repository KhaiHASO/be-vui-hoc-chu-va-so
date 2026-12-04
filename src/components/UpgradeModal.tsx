"use client";

import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  QrCode,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";
import type { PricingPlan, UserProfile } from "@/types/hk1";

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
  qrUrl: string;
}

interface UpgradeModalProps {
  isOpen: boolean;
  reason?: string;
  plans: PricingPlan[];
  paymentInfo: PaymentInfo;
  currentUser: UserProfile | null;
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
  onClose,
  onRequireLogin,
  onUpgraded,
}: UpgradeModalProps) {
  const [tab, setTab] = useState<"plans" | "voucher">("plans");
  const [activeOrder, setActiveOrder] = useState<ActiveOrder | null>(null);
  const [bankSnapshot, setBankSnapshot] = useState<PaymentInfo>(paymentInfo);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherMsg, setVoucherMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setBankSnapshot(paymentInfo);
  }, [paymentInfo]);

  // Tự động kiểm tra mỗi 5s khi đang mở mã QR để tự nhận biết nếu Webhook kích hoạt
  useEffect(() => {
    if (!isOpen || !activeOrder || activeOrder.status === "paid") return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/entitlements", { cache: "no-store" });
        const json = await res.json();
        if (json?.entitlements?.isVip) {
          setActiveOrder((o) => (o ? { ...o, status: "paid" } : null));
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
          onUpgraded();
        }
      } catch {
        // ignore
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [isOpen, activeOrder, onUpgraded]);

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
      }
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
      onUpgraded();
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ.");
    }
  };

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
              <h2 className="text-lg sm:text-xl font-black truncate">Nâng Cấp Tài Khoản VIP — Bé Học Toàn Diện</h2>
              <p className="text-xs sm:text-sm text-white/90 truncate">
                {reason || "Mở khóa trọn bộ 29 chữ cái, đề thi HK1 3 mức độ, Vở 48 trang & 100 lượt AI chấm bài"}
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
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {!activeOrder && (
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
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
                    {currentUser ? "Chọn Gói & Thanh Toán QR" : "Đăng nhập SĐT để Nâng cấp"}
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
                  </>
                ) : (
                  <div className="py-8 text-center space-y-2">
                    <QrCode className="w-12 h-12 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-600">
                      Quản trị viên chưa cấu hình số tài khoản VietQR.
                    </p>
                    <p className="text-xs text-slate-500">
                      Vui lòng bấm &quot;Tôi đã chuyển khoản&quot; hoặc liên hệ Zalo {bankSnapshot.support_zalo || "Admin"} kèm mã đơn{" "}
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
                      ? "⏳ Chờ Admin xác nhận"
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
                    <span className="font-black text-lg text-rose-600">
                      {activeOrder.amount_vnd.toLocaleString("vi-VN")}đ
                    </span>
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
                        ? "Đã báo chuyển khoản — Admin đang duyệt..."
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
                  <span>Hệ thống tự động kích hoạt trong 5 giây qua Webhook hoặc Admin duyệt nhanh qua Zalo.</span>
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
        </div>
      </div>
    </div>
  );
}
