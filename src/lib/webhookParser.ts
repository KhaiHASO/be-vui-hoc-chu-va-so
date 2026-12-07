import crypto from "crypto";

export interface NormalizedWebhookTx {
  source: "sepay" | "casso" | "sms_forwarder";
  content: string;
  orderCode: string;
  amountVnd: number;
  transferType: "in" | "out";
  paymentRef: string;
  rawSnippet: string;
}

export function extractOrderCode(text: string): string {
  const match = String(text || "").match(/BVH[\s-]*([0-9]{3,8})/i);
  return match ? `BVH${match[1]}` : "";
}

export function parseSmsBankText(rawText: string): NormalizedWebhookTx {
  const cleaned = String(rawText || "").trim();
  const normalized = cleaned
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  // Nhận diện tiền ra / tiền vào từ SMS Agribank / MB / VCB / BIDV
  const hasExplicitMinus = /(?:^|[\s:])-\s*\d[\d.,]{2,}/.test(cleaned);
  const hasOutKeyword = /\b(giam|tru|thanh toan|chi tieu|rut tien)\b/.test(normalized);
  const hasPlusOrIn =
    /(?:^|[\s:])\+\s*\d[\d.,]{2,}/.test(cleaned) ||
    /\b(tang|nhan|cong|vao)\b/.test(normalized);

  const transferType: "in" | "out" =
    hasExplicitMinus || (hasOutKeyword && !hasPlusOrIn) ? "out" : "in";

  // Bóc số tiền VNĐ (ưu tiên số đứng ngay sau + / - hoặc kèm VND/VNĐ/đ/d, hoặc sau "so tien:")
  let amountVnd = 0;
  const amountPatterns = [
    /[+-]\s*([\d.,]{3,15})\s*(?:vn[dđ]|d|đ)?/i,
    /([\d.,]{3,15})\s*(?:vn[dđ]|đ)\b/i,
    /so\s*tien\s*[:\s]+\s*([\d.,]{3,15})/i,
  ];
  for (const re of amountPatterns) {
    const m = normalized.match(re);
    if (m && m[1]) {
      const digitsOnly = m[1].replace(/[.,\s]/g, "");
      const num = Number(digitsOnly);
      if (Number.isFinite(num) && num >= 1000) {
        amountVnd = Math.round(num);
        break;
      }
    }
  }

  const orderCode = extractOrderCode(cleaned);
  const hash = crypto.createHash("md5").update(cleaned).digest("hex").slice(0, 12);

  return {
    source: "sms_forwarder",
    content: cleaned.slice(0, 300),
    orderCode,
    amountVnd,
    transferType,
    paymentRef: `sms_${hash}`,
    rawSnippet: cleaned.slice(0, 240),
  };
}

export function normalizeWebhookPayload(
  rawBodyText: string,
  parsedJson: unknown
): NormalizedWebhookTx[] {
  // 1. Payload dạng chuỗi thuần (text/plain hoặc JSON string)
  if (typeof parsedJson === "string") {
    return [parseSmsBankText(parsedJson)];
  }

  if (!parsedJson || typeof parsedJson !== "object") {
    if (rawBodyText.trim()) {
      return [parseSmsBankText(rawBodyText)];
    }
    return [];
  }

  const obj = parsedJson as Record<string, unknown>;

  // 2. Định dạng Casso: { error: 0, data: [ { tid, description, amount, ... } ] }
  if (Array.isArray(obj.data)) {
    return obj.data
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item) => {
        const desc = String(item.description || item.content || "").trim();
        const rawAmount = Number(item.amount ?? item.transferAmount ?? 0);
        const transferType: "in" | "out" = rawAmount < 0 ? "out" : "in";
        const amountVnd = Math.round(Math.abs(Number.isFinite(rawAmount) ? rawAmount : 0));
        const paymentRef = String(item.tid || item.referenceCode || item.id || "").trim();
        return {
          source: "casso" as const,
          content: desc.slice(0, 300),
          orderCode: extractOrderCode(desc),
          amountVnd,
          transferType,
          paymentRef,
          rawSnippet: JSON.stringify(item).slice(0, 240),
        };
      });
  }

  // 3. Định dạng SMS Forwarder / iPhone Shortcuts / Notification JSON: { text | message | sms | body }
  const smsCandidate = obj.sms ?? obj.message ?? obj.text ?? obj.body;
  if (
    typeof smsCandidate === "string" &&
    obj.transferAmount === undefined &&
    obj.gateway === undefined
  ) {
    return [parseSmsBankText(smsCandidate)];
  }

  // 4. Định dạng SePay (hoặc JSON chuẩn tương tự)
  const combinedContent = [obj.content, obj.description, obj.code]
    .filter((v) => typeof v === "string" && v.trim())
    .join(" ");
  const rawTransferType = String(obj.transferType ?? "").trim().toLowerCase();
  const rawAmount = Number(obj.transferAmount ?? obj.amount ?? 0);
  const transferType: "in" | "out" =
    rawTransferType === "out" || rawAmount < 0 ? "out" : "in";
  const amountVnd = Math.round(Math.abs(Number.isFinite(rawAmount) ? rawAmount : 0));
  const paymentRef = String(obj.referenceCode || obj.id || obj.transactionId || "").trim();

  return [
    {
      source: "sepay",
      content: combinedContent.slice(0, 300),
      orderCode: extractOrderCode(combinedContent),
      amountVnd,
      transferType,
      paymentRef,
      rawSnippet: rawBodyText.trim().slice(0, 240),
    },
  ];
}
