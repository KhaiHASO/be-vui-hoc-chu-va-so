import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const qId = Number(id);
    if (!Number.isInteger(qId) || qId <= 0) {
      return NextResponse.json({ success: false, error: "ID câu hỏi không hợp lệ." }, { status: 400 });
    }

    const body = await req.json();
    const db = getDb();
    const existing = db.prepare("SELECT * FROM exam_questions WHERE id = ?").get(qId) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ success: false, error: "Không tìm thấy câu hỏi." }, { status: 404 });
    }

    const subject = body.subject === "toan" || body.subject === "tieng_viet" ? body.subject : existing.subject;
    const level = [1, 2, 3].includes(Number(body.level)) ? Number(body.level) : existing.level;
    const topic = body.topic !== undefined ? String(body.topic).trim() : existing.topic;
    const prompt = body.prompt !== undefined ? String(body.prompt).trim() : existing.prompt;
    const visualHint = body.visual_hint !== undefined ? String(body.visual_hint).trim() : existing.visual_hint;
    const optionsJson = Array.isArray(body.options) ? JSON.stringify(body.options) : existing.options_json;
    const correctAnswer = body.correct_answer !== undefined ? String(body.correct_answer).trim() : existing.correct_answer;
    const explanation = body.explanation !== undefined ? String(body.explanation).trim() : existing.explanation;
    const tier = body.tier === "pro" || body.tier === "free" ? body.tier : existing.tier;
    const isActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active;

    db.prepare(
      `UPDATE exam_questions
       SET subject = ?, level = ?, topic = ?, prompt = ?, visual_hint = ?,
           options_json = ?, correct_answer = ?, explanation = ?, tier = ?, is_active = ?, updated_at = ?
       WHERE id = ?`
    ).run(subject, level, topic, prompt, visualHint, optionsJson, correctAnswer, explanation, tier, isActive, Date.now(), qId);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/admin/questions/[id] error:", err);
    return NextResponse.json({ success: false, error: "Không thể cập nhật câu hỏi." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const qId = Number(id);
    if (!Number.isInteger(qId) || qId <= 0) {
      return NextResponse.json({ success: false, error: "ID câu hỏi không hợp lệ." }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM exam_questions WHERE id = ?").run(qId);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/admin/questions/[id] error:", err);
    return NextResponse.json({ success: false, error: "Không thể xóa câu hỏi." }, { status: 500 });
  }
}
