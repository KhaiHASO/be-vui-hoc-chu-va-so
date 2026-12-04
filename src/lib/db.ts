import fs from "fs";
import path from "path";
import crypto from "crypto";
import { DatabaseSync } from "node:sqlite";
import seedQuestions from "@/data/hk1_exam_bank.json";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "bevuihoc.db");

declare global {
  var __bevuiSqliteDb: DatabaseSync | undefined;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function initSchemaAndSeed(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'teacher', 'student')),
      tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'school')),
      grade TEXT NOT NULL DEFAULT 'Lớp 1',
      school_name TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      last_login_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exam_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject TEXT NOT NULL CHECK (subject IN ('toan', 'tieng_viet')),
      level INTEGER NOT NULL CHECK (level IN (1, 2, 3)),
      topic TEXT NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'mcq',
      prompt TEXT NOT NULL,
      visual_hint TEXT NOT NULL DEFAULT '',
      options_json TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro')),
      is_active INTEGER NOT NULL DEFAULT 1,
      source_ref TEXT NOT NULL DEFAULT 'Ngân hàng đề HK1 Khối 1 (2026-2027)',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exam_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      student_name TEXT NOT NULL,
      subject TEXT NOT NULL CHECK (subject IN ('toan', 'tieng_viet')),
      mode TEXT NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      score_10 REAL NOT NULL,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      breakdown_json TEXT NOT NULL DEFAULT '[]',
      answers_json TEXT NOT NULL DEFAULT '[]',
      client_ip TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_questions_subject_level ON exam_questions(subject, level, is_active);
    CREATE INDEX IF NOT EXISTS idx_attempts_created ON exam_attempts(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_attempts_user ON exam_attempts(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
  `);

  const now = Date.now();

  // 1. Khởi tạo tài khoản Admin mặc định nếu chưa tồn tại
  const adminExists = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!adminExists) {
    const initAdminPass = process.env.ADMIN_INIT_PASSWORD || "Admin@Bevui2026";
    db.prepare(
      `INSERT INTO users (username, password_hash, display_name, role, tier, grade, school_name, created_at)
       VALUES (?, ?, ?, 'admin', 'school', 'Quản trị hệ thống', 'Bé Vui Học Chữ Và Số', ?)`
    ).run("admin", hashPassword(initAdminPass), "Quản Trị Viên", now);
  }

  // 2. Seed 120 câu hỏi chuẩn HK1 từ 2 file .doc gốc nếu bảng đang rỗng
  const qCountRow = db.prepare("SELECT COUNT(*) as cnt FROM exam_questions").get() as { cnt: number };
  if (!qCountRow || qCountRow.cnt === 0) {
    const insertStmt = db.prepare(`
      INSERT INTO exam_questions (
        subject, level, topic, question_type, prompt, visual_hint,
        options_json, correct_answer, explanation, tier, is_active, source_ref, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);

    db.exec("BEGIN");
    try {
      for (const item of seedQuestions) {
        insertStmt.run(
          item.subject,
          item.level,
          item.topic,
          item.question_type || "mcq",
          item.prompt,
          item.visual_hint || "",
          JSON.stringify(item.options),
          item.correct_answer,
          item.explanation || "",
          item.tier || "free",
          item.source_ref || "Ngân hàng đề HK1 Khối 1 (2026-2027)",
          now,
          now
        );
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__bevuiSqliteDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    initSchemaAndSeed(db);
    globalThis.__bevuiSqliteDb = db;
  }
  return globalThis.__bevuiSqliteDb;
}
