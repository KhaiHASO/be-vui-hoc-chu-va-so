import { NextRequest, NextResponse } from "next/server";
import { getDb, getVietnamDateKey } from "@/lib/db";
import { getCurrentUser, computeEntitlements } from "@/lib/auth";
import type { ExamSubject, ExamMode, GradedAnswerDetail, LevelBreakdown } from "@/types/hk1";

const LEVEL_LABELS: Record<1 | 2 | 3, string> = {
  1: "Mức 1 — Nhận biết",
  2: "Mức 2 — Thông hiểu",
  3: "Mức 3 — Vận dụng",
};

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 12, 1), 50);
    const db = getDb();

    let rows;
    if (user) {
      rows = db
        .prepare(
          `SELECT id, user_id, student_name, subject, mode, total_questions, correct_count, score_10, duration_sec, breakdown_json, created_at
           FROM exam_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`
        )
        .all(user.id, limit);
    } else {
      const forwarded = req.headers.get("x-forwarded-for");
      const ip = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "";
      rows = db
        .prepare(
          `SELECT id, user_id, student_name, subject, mode, total_questions, correct_count, score_10, duration_sec, breakdown_json, created_at
           FROM exam_attempts WHERE client_ip = ? ORDER BY created_at DESC LIMIT ?`
        )
        .all(ip, limit);
    }

    const attempts = (rows as Array<Record<string, unknown>>).map((r) => ({
      id: r.id,
      user_id: r.user_id,
      student_name: r.student_name,
      subject: r.subject,
      mode: r.mode,
      total_questions: r.total_questions,
      correct_count: r.correct_count,
      score_10: r.score_10,
      duration_sec: r.duration_sec,
      breakdown: JSON.parse(String(r.breakdown_json || "[]")),
      created_at: r.created_at,
    }));

    return NextResponse.json({ success: true, attempts });
  } catch (err) {
    console.error("GET /api/hk1/attempts error:", err);
    return NextResponse.json({ success: false, error: "Không tải được lịch sử làm bài." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const subject = (body.subject === "tieng_viet" ? "tieng_viet" : "toan") as ExamSubject;
    const mode = String(body.mode || "mock_exam") as ExamMode;
    const durationSec = Math.max(0, Math.min(7200, Math.round(Number(body.durationSec) || 0)));
    const rawAnswers: Array<{ questionId: number; selected: string }> = Array.isArray(body.answers) ? body.answers : [];

    if (rawAnswers.length === 0) {
      return NextResponse.json({ success: false, error: "Chưa có câu trả lời nào để chấm." }, { status: 400 });
    }

    const user = await getCurrentUser();
    const studentName = String(body.studentName || user?.display_name || "Bé Lớp 1").trim().slice(0, 60);
    const forwarded = req.headers.get("x-forwarded-for");
    const clientIp = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "127.0.0.1";
    const ent = computeEntitlements(user, clientIp);

    const db = getDb();
    const ids = rawAnswers.map((a) => Number(a.questionId)).filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length === 0) {
      return NextResponse.json({ success: false, error: "Danh sách câu hỏi không hợp lệ." }, { status: 400 });
    }

    const placeholders = ids.map(() => "?").join(",");
    const dbQuestions = db
      .prepare(
        `SELECT id, prompt, level, topic, correct_answer, explanation
         FROM exam_questions WHERE id IN (${placeholders})`
      )
      .all(...ids) as Array<{
      id: number;
      prompt: string;
      level: 1 | 2 | 3;
      topic: string;
      correct_answer: string;
      explanation: string;
    }>;

    const qMap = new Map(dbQuestions.map((q) => [q.id, q]));

    const details: GradedAnswerDetail[] = [];
    const levelStats: Record<1 | 2 | 3, { total: number; correct: number }> = {
      1: { total: 0, correct: 0 },
      2: { total: 0, correct: 0 },
      3: { total: 0, correct: 0 },
    };

    let correctCount = 0;

    for (const ans of rawAnswers) {
      const q = qMap.get(Number(ans.questionId));
      if (!q) continue;
      const selected = String(ans.selected || "").trim();
      const isCorrect = selected === q.correct_answer;
      if (isCorrect) correctCount++;

      levelStats[q.level].total += 1;
      if (isCorrect) levelStats[q.level].correct += 1;

      details.push({
        question_id: q.id,
        prompt: q.prompt,
        level: q.level,
        topic: q.topic,
        selected,
        correct_answer: q.correct_answer,
        is_correct: isCorrect,
        explanation: ent.canSeeExplanations ? q.explanation : "",
      });
    }

    const totalQuestions = details.length;
    const score10 = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) / 10 : 0;

    const breakdown: LevelBreakdown[] = ([1, 2, 3] as const)
      .filter((lv) => levelStats[lv].total > 0)
      .map((lv) => ({
        level: lv,
        label: LEVEL_LABELS[lv],
        total: levelStats[lv].total,
        correct: levelStats[lv].correct,
        percent: Math.round((levelStats[lv].correct / levelStats[lv].total) * 100),
      }));

    const now = Date.now();
    const info = db
      .prepare(
        `INSERT INTO exam_attempts (
          user_id, student_name, subject, mode, total_questions, correct_count,
          score_10, duration_sec, breakdown_json, answers_json, client_ip, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        user?.id ?? null,
        studentName,
        subject,
        mode,
        totalQuestions,
        correctCount,
        score10,
        durationSec,
        JSON.stringify(breakdown),
        JSON.stringify(details),
        clientIp,
        now
      );

    // Ghi nhận lượt ôn tập vào usage_logs để kiểm soát quota theo ngày VN
    db.prepare(
      "INSERT INTO usage_logs (user_id, client_ip, feature, date_vn, created_at) VALUES (?, ?, 'hk1_attempt', ?, ?)"
    ).run(user?.id ?? null, clientIp, getVietnamDateKey(now), now);

    return NextResponse.json({
      success: true,
      explanationsLocked: !ent.canSeeExplanations,
      attempt: {
        id: Number(info.lastInsertRowid),
        user_id: user?.id ?? null,
        student_name: studentName,
        subject,
        mode,
        total_questions: totalQuestions,
        correct_count: correctCount,
        score_10: score10,
        duration_sec: durationSec,
        breakdown,
        details,
        created_at: now,
      },
    });
  } catch (err) {
    console.error("POST /api/hk1/attempts error:", err);
    return NextResponse.json({ success: false, error: "Không thể chấm và lưu bài làm." }, { status: 500 });
  }
}
