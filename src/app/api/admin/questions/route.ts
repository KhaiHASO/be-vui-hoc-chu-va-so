import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb, logAdminAudit } from "@/lib/db";

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const subject = sp.get("subject") || "all";
    const level = sp.get("level") || "all";
    const search = (sp.get("q") || "").trim();
    const page = Math.max(1, Number(sp.get("page")) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize")) || 20));
    const offset = (page - 1) * pageSize;

    const where: string[] = [];
    const params: Array<string | number> = [];

    if (subject === "toan" || subject === "tieng_viet") {
      where.push("subject = ?");
      params.push(subject);
    }
    if (level === "1" || level === "2" || level === "3") {
      where.push("level = ?");
      params.push(Number(level));
    }
    if (search) {
      where.push("(prompt LIKE ? OR topic LIKE ? OR correct_answer LIKE ?)");
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
    const db = getDb();

    const countRow = db.prepare(`SELECT COUNT(*) as total FROM exam_questions ${whereSql}`).get(...params) as { total: number };
    const rows = db
      .prepare(`SELECT * FROM exam_questions ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

    const questions = rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      level: r.level,
      topic: r.topic,
      question_type: r.question_type,
      prompt: r.prompt,
      visual_hint: r.visual_hint,
      options: JSON.parse(String(r.options_json || "[]")),
      correct_answer: r.correct_answer,
      explanation: r.explanation,
      tier: r.tier,
      is_active: Boolean(r.is_active),
      source_ref: r.source_ref,
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));

    return NextResponse.json({
      success: true,
      questions,
      total: countRow?.total || 0,
      page,
      totalPages: Math.max(1, Math.ceil((countRow?.total || 0) / pageSize)),
    });
  } catch (err) {
    console.error("GET /api/admin/questions error:", err);
    return NextResponse.json({ success: false, error: "Không tải được danh sách câu hỏi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const subject = body.subject === "tieng_viet" ? "tieng_viet" : "toan";
    const level = [1, 2, 3].includes(Number(body.level)) ? Number(body.level) : 1;
    const topic = String(body.topic || "Tổng hợp").trim();
    const prompt = String(body.prompt || "").trim();
    const visualHint = String(body.visual_hint || "").trim();
    const options: string[] = Array.isArray(body.options)
      ? body.options.map((x: unknown) => String(x || "").trim()).filter(Boolean)
      : [];
    const correctAnswer = String(body.correct_answer || "").trim();
    const explanation = String(body.explanation || "").trim();
    const tier = body.tier === "pro" ? "pro" : "free";
    const sourceRef = String(body.source_ref || "Admin thêm mới").trim();

    if (!prompt || options.length < 2 || !correctAnswer) {
      return NextResponse.json(
        { success: false, error: "Vui lòng nhập đầy đủ đề bài, ít nhất 2 đáp án và đáp án đúng." },
        { status: 400 }
      );
    }
    if (!options.includes(correctAnswer)) {
      return NextResponse.json(
        { success: false, error: "Đáp án đúng phải trùng khớp với một trong các lựa chọn." },
        { status: 400 }
      );
    }

    const now = Date.now();
    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO exam_questions (
          subject, level, topic, question_type, prompt, visual_hint,
          options_json, correct_answer, explanation, tier, is_active, source_ref, created_at, updated_at
        ) VALUES (?, ?, ?, 'mcq', ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
      )
      .run(subject, level, topic, prompt, visualHint, JSON.stringify(options), correctAnswer, explanation, tier, sourceRef, now, now);

    const newId = Number(info.lastInsertRowid);
    logAdminAudit(admin.id, admin.username, "CREATE_QUESTION", `#${newId}`, `${subject} Mức ${level}: ${prompt.slice(0, 60)}`);

    return NextResponse.json({ success: true, id: newId }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/questions error:", err);
    return NextResponse.json({ success: false, error: "Không thể thêm câu hỏi." }, { status: 500 });
  }
}
