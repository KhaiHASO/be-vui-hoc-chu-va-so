"use client";

import React, { useState, useEffect } from "react";
import { Copy, Play, Save, ShieldAlert, Webhook } from "lucide-react";

export function SettingsConfigTab({ onSettingsUpdated }: { onSettingsUpdated?: () => void }) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [copied, setCopied] = useState("");
  const [guideTab, setGuideTab] = useState<"sepay" | "casso" | "sms">("sepay");
  const [smsSample, setSmsSample] = useState("Agribank: TK 5900205275181 +199,000 VND ND: BVH1001");
  const [testingSms, setTestingSms] = useState(false);
  const [testResult, setTestResult] = useState<{
    source: string;
    orderCode: string;
    amountVnd: number;
    transferType: string;
    matchedOrder?: { order_code: string; student_name: string; amount_vnd: number; status: string } | null;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.settings) setSettings(json.settings);
      })
      .finally(() => setLoading(false));
  }, []);

  const updateField = (key: string, val: string) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) {
        setSavedMsg("✓ Đã lưu toàn bộ cấu hình thương mại & giới hạn dùng thử!");
        onSettingsUpdated?.();
        setTimeout(() => setSavedMsg(""), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-center text-sm text-slate-500 py-10">Đang tải cấu hình hệ thống...</p>;
  }

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/payments/webhook`
      : "https://bevuihocchuvaso.site/api/payments/webhook";

  const BANK_PRESETS = [
    { bin: "970405", name: "Agribank" },
    { bin: "970422", name: "MB Bank" },
    { bin: "970436", name: "Vietcombank" },
    { bin: "970407", name: "Techcombank" },
    { bin: "970418", name: "BIDV" },
    { bin: "970415", name: "VietinBank" },
    { bin: "970416", name: "ACB" },
    { bin: "970432", name: "VPBank" },
    { bin: "970423", name: "TPBank" },
  ];

  const previewBin = (settings.bank_bin || "").trim();
  const previewAcc = (settings.bank_account_no || "").trim();
  const previewName = (settings.bank_account_name || "NGUYEN THI PHUONG ANH").trim();
  const previewQrUrl =
    previewBin && previewAcc
      ? `https://img.vietqr.io/image/${encodeURIComponent(previewBin)}-${encodeURIComponent(previewAcc)}-compact2.png?amount=49000&addInfo=BVH1001&accountName=${encodeURIComponent(previewName)}`
      : "";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {savedMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-black">
          {savedMsg}
        </div>
      )}

      {/* 1. Công tắc chế độ Paywall & Demo */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-500" />
          <span>Chế Độ Vận Hành Thương Mại &amp; Trình Diễn</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-sm font-black text-slate-800">Bật khóa Freemium (Thu phí)</p>
              <p className="text-xs text-slate-500">Khách &amp; Free chỉ dùng thử giới hạn, muốn mở hết cần mua VIP</p>
            </div>
            <input
              type="checkbox"
              checked={settings.paywall_enabled !== "false"}
              onChange={(e) => updateField("paywall_enabled", e.target.checked ? "true" : "false")}
              className="w-5 h-5 accent-violet-600"
            />
          </label>

          <label className="p-4 rounded-2xl border border-amber-200 bg-amber-50/70 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-sm font-black text-amber-950">Chế độ Demo / Chấm thi (Mở Full tạm thời)</p>
              <p className="text-xs text-amber-800">Gạt nút này để mở toàn bộ tính năng cho Ban Giám Khảo xem không bị khóa</p>
            </div>
            <input
              type="checkbox"
              checked={settings.demo_free_all === "true"}
              onChange={(e) => updateField("demo_free_all", e.target.checked ? "true" : "false")}
              className="w-5 h-5 accent-amber-600"
            />
          </label>
        </div>
      </div>

      {/* 2. Giới hạn dùng thử */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <h3 className="text-sm font-black text-slate-900">Hạn Mức Dùng Thử (Khách Vãng Lai / Tài Khoản Free / VIP)</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { key: "guest_free_letters", label: "Khách: Số chữ cái mở" },
            { key: "guest_free_numbers", label: "Khách: Số lượng con số mở" },
            { key: "guest_free_strokes", label: "Khách: Số nét viết mở" },
            { key: "guest_free_digraphs", label: "Khách: Số vần ghép mở" },
            { key: "guest_workbook_pages", label: "Khách: Trang Vở Chữ Đẹp" },
            { key: "guest_hk1_questions", label: "Khách: Số câu HK1 / lần" },
            { key: "guest_hk1_daily_limit", label: "Khách: Lượt ôn HK1 / ngày" },
            { key: "free_letters", label: "Free: Số chữ cái mở" },
            { key: "free_numbers", label: "Free: Số lượng con số mở" },
            { key: "free_strokes", label: "Free: Số nét viết mở" },
            { key: "free_digraphs", label: "Free: Số vần ghép mở" },
            { key: "free_workbook_pages", label: "Free: Trang Vở Chữ Đẹp" },
            { key: "free_hk1_questions", label: "Free: Số câu HK1 / lần" },
            { key: "free_hk1_daily_limit", label: "Free: Lượt ôn HK1 / ngày" },
            { key: "free_ai_quota", label: "Free: Lượt AI chấm bài" },
            { key: "pro_ai_quota", label: "VIP: Lượt AI chấm bài" },
          ].map((item) => (
            <div key={item.key}>
              <label className="block font-bold text-slate-600 mb-1">{item.label}</label>
              <input
                type="number"
                min={0}
                value={settings[item.key] ?? ""}
                onChange={(e) => updateField(item.key, e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-black text-slate-800"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 3. Cấu hình VietQR & Webhook Tự động */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
          <Webhook className="w-4 h-4 text-indigo-600" />
          <span>Thông Tin Nhận Tiền VietQR &amp; Webhook Tự Động (SePay / Casso)</span>
        </h3>
        <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-black text-indigo-950">Chọn nhanh Ngân hàng:</span>
          <select
            value={settings.bank_bin ?? ""}
            onChange={(e) => {
              const found = BANK_PRESETS.find((b) => b.bin === e.target.value);
              if (found) {
                setSettings((prev) => ({ ...prev, bank_bin: found.bin, bank_name: found.name }));
              }
            }}
            className="min-h-[38px] px-3 rounded-xl border border-indigo-300 bg-white font-bold text-slate-800"
          >
            <option value="">-- Chọn ngân hàng phổ biến --</option>
            {BANK_PRESETS.map((b) => (
              <option key={b.bin} value={b.bin}>
                {b.name} (BIN: {b.bin})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Mã BIN Ngân hàng (Agribank=970405, MB=970422...)</label>
              <input
                type="text"
                value={settings.bank_bin ?? ""}
                onChange={(e) => updateField("bank_bin", e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Tên Ngân hàng hiển thị</label>
              <input
                type="text"
                value={settings.bank_name ?? ""}
                onChange={(e) => updateField("bank_name", e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Số tài khoản nhận tiền</label>
              <input
                type="text"
                value={settings.bank_account_no ?? ""}
                onChange={(e) => updateField("bank_account_no", e.target.value)}
                placeholder="Nhập STK để tự sinh mã QR"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-mono font-black"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Tên chủ tài khoản (Không dấu)</label>
              <input
                type="text"
                value={settings.bank_account_name ?? ""}
                onChange={(e) => updateField("bank_account_name", e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-bold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-600 mb-1">SĐT Zalo hỗ trợ phụ huynh</label>
              <input
                type="text"
                value={settings.support_zalo ?? ""}
                onChange={(e) => updateField("support_zalo", e.target.value)}
                placeholder="vd: 0912345678"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 font-bold"
              />
            </div>
          </div>

          <div className="lg:col-span-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center">
            <span className="text-[11px] font-black text-slate-700 mb-2">
              Xem trước mã VietQR thực tế (Mẫu 49.000đ)
            </span>
            {previewQrUrl ? (
              <img
                src={previewQrUrl}
                alt="Xem trước VietQR"
                className="w-44 h-44 object-contain rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
              />
            ) : (
              <div className="w-44 h-44 rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-xs text-slate-400 p-4">
                Nhập BIN &amp; STK để xem trước QR
              </div>
            )}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900 text-slate-200 text-xs space-y-2 font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Webhook URL: <strong className="text-amber-300">{webhookUrl}</strong></span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(webhookUrl);
                setCopied("url");
                setTimeout(() => setCopied(""), 1500);
              }}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>{copied === "url" ? "Đã chép" : "Copy URL"}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Header Secret (Apikey): <strong className="text-emerald-300">{settings.webhook_secret}</strong></span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(settings.webhook_secret || "");
                setCopied("sec");
                setTimeout(() => setCopied(""), 1500);
              }}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>{copied === "sec" ? "Đã chép" : "Copy Secret"}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800">
            <span className="truncate max-w-full">
              URL kèm Secret (SMS / iPhone):{" "}
              <strong className="text-sky-300">{webhookUrl}?secret={settings.webhook_secret}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${webhookUrl}?secret=${settings.webhook_secret || ""}`);
                setCopied("urlsec");
                setTimeout(() => setCopied(""), 1500);
              }}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] flex items-center gap-1 shrink-0"
            >
              <Copy className="w-3 h-3" />
              <span>{copied === "urlsec" ? "Đã chép" : "Copy URL + Secret"}</span>
            </button>
          </div>
        </div>

        {/* Hướng dẫn kết nối 3 kênh tự động */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-black text-slate-800">Hướng dẫn kết nối tự động duyệt (Agribank 5900205275181)</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "sepay" as const, label: "1. SePay (my.sepay.vn)" },
                { id: "casso" as const, label: "2. Casso (casso.vn)" },
                { id: "sms" as const, label: "3. SMS Agribank (0đ)" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGuideTab(t.id)}
                  className={`min-h-[34px] px-3 rounded-xl font-black transition-all ${
                    guideTab === t.id ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {guideTab === "sepay" && (
            <ol className="list-decimal list-inside space-y-1 text-slate-700 leading-relaxed">
              <li>Đăng nhập <strong>my.sepay.vn</strong> → Liên kết tài khoản <strong>Agribank 5900205275181</strong>.</li>
              <li>Vào <strong>Tích hợp Webhooks → + Thêm Webhook</strong> → Dán <strong>Webhook URL</strong> ở trên.</li>
              <li>Chọn sự kiện <strong>Có tiền vào</strong> → Kiểu xác thực chọn <strong>API Key</strong> (hoặc HMAC-SHA256) và dán <strong>Header Secret</strong> ở trên → Lưu.</li>
            </ol>
          )}

          {guideTab === "casso" && (
            <ol className="list-decimal list-inside space-y-1 text-slate-700 leading-relaxed">
              <li>Đăng nhập <strong>casso.vn</strong> → Liên kết ngân hàng <strong>Agribank 5900205275181</strong>.</li>
              <li>Vào <strong>Thiết lập → Webhook → Tạo mới</strong> → Dán <strong>Webhook URL</strong> ở trên.</li>
              <li>Phần <strong>Secure Token</strong> dán đúng <strong>Header Secret</strong> ở trên → Kích hoạt.</li>
            </ol>
          )}

          {guideTab === "sms" && (
            <ol className="list-decimal list-inside space-y-1 text-slate-700 leading-relaxed">
              <li>Trên <strong>iPhone (Phím tắt / Tự động hóa)</strong> hoặc <strong>Android (SMS Forwarder)</strong>, tạo rule khi nhận SMS/Thông báo từ <strong>Agribank</strong> có chứa chữ <code className="px-1 bg-white rounded border">BVH</code>.</li>
              <li>Chọn hành động gửi HTTP <strong>POST (JSON)</strong> tới <strong>URL kèm Secret</strong> ở trên.</li>
              <li>Body JSON: <code className="px-1.5 py-0.5 bg-white rounded border font-mono">{`{"text": "<Nội dung SMS>"}`}</code> — web tự bóc số tiền &amp; mã đơn để kích hoạt trong 2 giây.</li>
            </ol>
          )}

          {/* Kiểm tra đọc tin nhắn Agribank (Dry-run) */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <label className="block font-black text-slate-700">
              Kiểm tra đọc tin nhắn Agribank (Dry-run — không sửa đơn thật)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={smsSample}
                onChange={(e) => setSmsSample(e.target.value)}
                className="flex-1 min-w-[220px] min-h-[38px] px-3 rounded-xl border border-slate-300 bg-white font-mono text-xs"
              />
              <button
                type="button"
                disabled={testingSms}
                onClick={async () => {
                  setTestingSms(true);
                  try {
                    const r = await fetch("/api/admin/webhook-test", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ sampleText: smsSample }),
                    });
                    const j = await r.json();
                    if (j.success && Array.isArray(j.results) && j.results[0]) {
                      setTestResult(j.results[0]);
                    }
                  } finally {
                    setTestingSms(false);
                  }
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{testingSms ? "Đang thử..." : "Test đọc mẫu"}</span>
              </button>
            </div>
            {testResult && (
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center gap-3 text-[11px]">
                <span>Nguồn: <strong>{testResult.source}</strong></span>
                <span>Loại: <strong>{testResult.transferType === "in" ? "Tiền vào" : "Tiền ra"}</strong></span>
                <span>Mã đơn: <strong className="text-indigo-700 font-mono">{testResult.orderCode || "(không thấy)"}</strong></span>
                <span>Số tiền: <strong className="text-emerald-700">{testResult.amountVnd.toLocaleString("vi-VN")}đ</strong></span>
                {testResult.matchedOrder ? (
                  <span className="text-emerald-800 font-bold">
                    ✓ Khớp đơn {testResult.matchedOrder.order_code} ({testResult.matchedOrder.student_name} · {testResult.matchedOrder.amount_vnd.toLocaleString("vi-VN")}đ · {testResult.matchedOrder.status})
                  </span>
                ) : (
                  <span className="text-slate-500">Chưa khớp đơn nào trong DB</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Đăng nhập Google & Facebook (OAuth 2.0) */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-slate-900">Đăng Nhập Google &amp; Facebook (OAuth 2.0)</h3>
          <span className="text-[11px] font-bold text-slate-500">
            Điền xong nhấn Lưu — nút đăng nhập tự động hiển thị ngoài trang chủ
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="font-black text-slate-800">🔵 Google Cloud OAuth 2.0</div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Google Client ID</label>
              <input
                type="text"
                value={settings.google_client_id ?? ""}
                onChange={(e) => updateField("google_client_id", e.target.value)}
                placeholder="xxxxxx.apps.googleusercontent.com"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Google Client Secret</label>
              <input
                type="password"
                value={settings.google_client_secret ?? ""}
                onChange={(e) => updateField("google_client_secret", e.target.value)}
                placeholder="GOCSPX-..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white font-mono"
              />
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[11px] text-slate-600">
                Redirect URI: <strong>https://bevuihocchuvaso.site/api/auth/google/callback</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText("https://bevuihocchuvaso.site/api/auth/google/callback");
                  setCopied("gg");
                  setTimeout(() => setCopied(""), 1500);
                }}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 font-bold shrink-0"
              >
                {copied === "gg" ? "Đã chép" : "Copy"}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="font-black text-slate-800">🔷 Facebook Login (Meta App)</div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Facebook App ID</label>
              <input
                type="text"
                value={settings.facebook_app_id ?? ""}
                onChange={(e) => updateField("facebook_app_id", e.target.value)}
                placeholder="vd: 123456789012345"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Facebook App Secret</label>
              <input
                type="password"
                value={settings.facebook_app_secret ?? ""}
                onChange={(e) => updateField("facebook_app_secret", e.target.value)}
                placeholder="Nhập App Secret"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white font-mono"
              />
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[11px] text-slate-600">
                Redirect URI: <strong>https://bevuihocchuvaso.site/api/auth/facebook/callback</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText("https://bevuihocchuvaso.site/api/auth/facebook/callback");
                  setCopied("fb");
                  setTimeout(() => setCopied(""), 1500);
                }}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 font-bold shrink-0"
              >
                {copied === "fb" ? "Đã chép" : "Copy"}
              </button>
            </div>
            <div className="text-[11px] text-slate-500">
              Privacy Policy URL: <strong className="text-slate-700">https://bevuihocchuvaso.site/privacy</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] px-6 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-black flex items-center gap-2 shadow-md active:scale-95"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Đang lưu..." : "Lưu Tất Cả Cấu Hình"}</span>
        </button>
      </div>
    </form>
  );
}

export function TrafficAuditTab() {
  const [auditLogs, setAuditLogs] = useState<Array<{
    id: number;
    admin_username: string;
    action: string;
    target: string;
    detail: string;
    created_at: number;
  }>>([]);
  const [webhookLogs, setWebhookLogs] = useState<Array<{
    id: number;
    source: string;
    order_code: string;
    amount_vnd: number;
    payment_ref: string;
    status: string;
    reason: string;
    created_at: number;
  }>>([]);
  const [traffic, setTraffic] = useState<{
    totalVisits: number;
    uniqueIpsCount: number;
    uniqueProvincesCount: number;
    activeNow: number;
    topProvinces: Array<{ name: string; count: number }>;
    topModules: Array<{ name: string; count: number }>;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/audit-logs", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setAuditLogs(json.auditLogs || []);
          setWebhookLogs(json.webhookLogs || []);
          setTraffic(json.trafficStats || null);
        }
      });
  }, []);

  return (
    <div className="space-y-6">
      {traffic && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
            <h3 className="text-sm font-black text-slate-800 mb-3">
              Thống Kê Địa Lý ({traffic.uniqueProvincesCount} tỉnh/thành · {traffic.uniqueIpsCount.toLocaleString("vi-VN")} IP)
            </h3>
            <div className="space-y-2">
              {traffic.topProvinces.map((p) => (
                <div key={p.name} className="flex items-center justify-between text-xs sm:text-sm p-2.5 rounded-xl bg-slate-50">
                  <span className="font-bold text-slate-700">{p.name}</span>
                  <span className="font-black text-indigo-700">{p.count.toLocaleString("vi-VN")}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
            <h3 className="text-sm font-black text-slate-800 mb-3">
              Phân Bổ Module Học Tập ({traffic.totalVisits.toLocaleString("vi-VN")} lượt)
            </h3>
            <div className="space-y-2">
              {traffic.topModules.map((m) => (
                <div key={m.name} className="flex items-center justify-between text-xs sm:text-sm p-2.5 rounded-xl bg-slate-50">
                  <span className="font-bold text-slate-700">{m.name}</span>
                  <span className="font-black text-emerald-700">{m.count.toLocaleString("vi-VN")}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-800">Nhật Ký Webhook Tự Động (SePay / Casso / SMS)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Thời Gian</th>
                <th className="p-3.5">Nguồn</th>
                <th className="p-3.5">Mã Đơn</th>
                <th className="p-3.5">Số Tiền</th>
                <th className="p-3.5">Trạng Thái</th>
                <th className="p-3.5">Lý Do</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {webhookLogs.map((wl) => (
                <tr key={wl.id}>
                  <td className="p-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(wl.created_at).toLocaleString("vi-VN")}
                  </td>
                  <td className="p-3.5 font-mono text-xs font-bold uppercase text-slate-700">{wl.source}</td>
                  <td className="p-3.5 font-mono font-black text-indigo-700">{wl.order_code || "—"}</td>
                  <td className="p-3.5 font-bold text-slate-800">
                    {wl.amount_vnd > 0 ? `${wl.amount_vnd.toLocaleString("vi-VN")}đ` : "—"}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                        wl.status === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : wl.status === "underpaid" || wl.status === "unauthorized" || wl.status === "cancelled_order"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {wl.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-xs text-slate-600">{wl.reason}</td>
                </tr>
              ))}
              {webhookLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-xs text-slate-500">
                    Chưa có tín hiệu Webhook nào được ghi nhận.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-800">Nhật Ký Thao Tác Quản Trị (Audit Log)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="p-3.5">Thời Gian</th>
                <th className="p-3.5">Quản Trị Viên</th>
                <th className="p-3.5">Hành Động</th>
                <th className="p-3.5">Đối Tượng</th>
                <th className="p-3.5">Chi Tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString("vi-VN")}
                  </td>
                  <td className="p-3.5 font-bold text-slate-800">{log.admin_username}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[11px] font-bold">
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-slate-700">{log.target}</td>
                  <td className="p-3.5 text-xs text-slate-600">{log.detail}</td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-xs text-slate-500">
                    Chưa có nhật ký quản trị nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
