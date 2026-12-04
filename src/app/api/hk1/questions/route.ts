import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser, computeEntitlements } from "@/lib/auth";
import type { ExamSubject, ExamMode, PublicExamQuestion } from "@/types/hk1";

interface QuestionRow {
  id: number;
  subject: ExamSubject;
  level: 1 | 2 | 3;
  topic: string;
  question_type: string;
  prompt: string;
  visual_hint: string;
  options_json: string;
  tier: "free" | "pro";
  source_ref: string;
}

function toPublicQuestion(row: QuestionRow): PublicExamQuestion {
  let options: string[] = [];
  try {
    options = JSON.parse(row.options_json);
  } catch {
    options = [];
  }
  return {
    id: row.id,
    subject: row.subject,
    level: row.level,
    topic: row.topic,
    question_type: row.question_type,
    prompt: row.prompt,
    visual_hint: row.visual_hint,
    options,
    tier: row.tier,
    source_ref: row.source_ref,
  };
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const subject = (sp.get("subject") === "tieng_viet" ? "tieng_viet" : "toan") as ExamSubject;
    const mode = (sp.get("mode") || "mock_exam") as ExamMode;
    const metaOnly = sp.get("metaOnly") === "1";

    const db = getDb();
    const countsRows = db
      .prepare(
        `SELECT level, COUNT(*) as cnt
         FROM exam_questions
         WHERE subject = ? AND is_active = 1
         GROUP BY level`
      )
      .all(subject) as { level: number; cnt: number }[];

    const bankCounts = { level1: 0, level2: 0, level3: 0, total: 0 };
    for (const r of countsRows) {
      if (r.level === 1) bankCounts.level1 = r.cnt;
      if (r.level === 2) bankCounts.level2 = r.cnt;
      if (r.level === 3) bankCounts.level3 = r.cnt;
      bankCounts.total += r.cnt;
    }

    if (metaOnly) {
      return NextResponse.json({ success: true, subject, bankCounts, questions: [] });
    }

    const user = await getCurrentUser();
    const forwarded = req.headers.get("x-forwarded-for");
    const clientIp = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "127.0.0.1";
    const ent = computeEntitlements(user, clientIp);

    // Chốt Paywall phía Server
    if (ent.paywallActive && !ent.isVip) {
      if (mode === "level_2" || mode === "level_3" || mode === "mock_exam") {
        return NextResponse.json(
          {
            success: false,
            code: "VIP_REQUIRED",
            error: "Nâng cấp gói VIP để mở khóa Mức 2, Mức 3 và Đề Thi Thử Tổng Hợp HK1!",
          },
          { status: 403 }
        );
      }

      if (ent.hk1DailyUsed >= ent.hk1DailyLimit) {
        return NextResponse.json(
          {
            success: false,
            code: user ? "VIP_REQUIRED" : "LOGIN_REQUIRED",
            error: user
              ? "Bé đã hoàn thành lượt ôn miễn phí hôm nay. Nâng cấp VIP để luyện thi không giới hạn mỗi ngày!"
              : "Khách dùng thử đã hết lượt ôn miễn phí hôm nay. Đăng ký SĐT phụ huynh hoặc nâng cấp VIP để làm tiếp!",
          },
          { status: 403 }
        );
      }
    }

    const requestedLimit = Math.min(Math.max(Number(sp.get("limit")) || 10, 3), 25);
    const limit = ent.paywallActive && !ent.isVip ? Math.min(requestedLimit, ent.hk1QuestionLimit) : requestedLimit;

    let selected: QuestionRow[] = [];

    if (mode === "mock_exam") {
      const c1 = Math.max(1, Math.round(limit * 0.4));
      const c2 = Math.max(1, Math.round(limit * 0.4));
      const c3 = Math.max(1, limit - c1 - c2);

      const q1 = db
        .prepare(
          `SELECT id, subject, level, topic, question_type, prompt, visual_hint, options_json, tier, source_ref
           FROM exam_questions WHERE subject = ? AND level = 1 AND is_active = 1
           ORDER BY RANDOM() LIMIT ?`
        )
        .all(subject, c1) as QuestionRow[];
      const q2 = db
        .prepare(
          `SELECT id, subject, level, topic, question_type, prompt, visual_hint, options_json, tier, source_ref
           FROM exam_questions WHERE subject = ? AND level = 2 AND is_active = 1
           ORDER BY RANDOM() LIMIT ?`
        )
        .all(subject, c2) as QuestionRow[];
      const q3 = db
        .prepare(
          `SELECT id, subject, level, topic, question_type, prompt, visual_hint, options_json, tier, source_ref
           FROM exam_questions WHERE subject = ? AND level = 3 AND is_active = 1
           ORDER BY RANDOM() LIMIT ?`
        )
        .all(subject, c3) as QuestionRow[];

      selected = [...q1, ...q2, ...q3];
    } else {
      const targetLevel = mode === "level_1" ? 1 : mode === "level_2" ? 2 : 3;
      selected = db
        .prepare(
          `SELECT id, subject, level, topic, question_type, prompt, visual_hint, options_json, tier, source_ref
           FROM exam_questions WHERE subject = ? AND level = ? AND is_active = 1
           ORDER BY RANDOM() LIMIT ?`
        )
        .all(subject, targetLevel, limit) as QuestionRow[];
    }

    return NextResponse.json({
      success: true,
      subject,
      mode,
      bankCounts,
      questions: selected.map(toPublicQuestion),
    });
  } catch (err) {
    console.error("GET /api/hk1/questions error:", err);
    return NextResponse.json({ success: false, error: "Không tải được ngân hàng câu hỏi." }, { status: 500 });
  }
}
