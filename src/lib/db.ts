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

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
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

    CREATE TABLE IF NOT EXISTS pricing_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price_vnd INTEGER NOT NULL,
      duration_days INTEGER NOT NULL,
      tier TEXT NOT NULL DEFAULT 'pro' CHECK (tier IN ('pro', 'school')),
      features_json TEXT NOT NULL DEFAULT '[]',
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL DEFAULT '',
      student_name TEXT NOT NULL DEFAULT '',
      plan_id INTEGER REFERENCES pricing_plans(id) ON DELETE SET NULL,
      plan_name TEXT NOT NULL,
      amount_vnd INTEGER NOT NULL,
      duration_days INTEGER NOT NULL,
      tier TEXT NOT NULL DEFAULT 'pro',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'waiting_confirm', 'paid', 'cancelled')),
      payment_method TEXT NOT NULL DEFAULT 'vietqr',
      payment_ref TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      paid_at INTEGER,
      approved_by TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS vouchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      duration_days INTEGER NOT NULL,
      tier TEXT NOT NULL DEFAULT 'pro' CHECK (tier IN ('pro', 'school')),
      max_uses INTEGER NOT NULL DEFAULT 1,
      used_count INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS voucher_redemptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      voucher_id INTEGER NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      redeemed_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      admin_username TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS usage_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      client_ip TEXT NOT NULL DEFAULT '',
      feature TEXT NOT NULL,
      date_vn TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL DEFAULT 'unknown',
      order_code TEXT NOT NULL DEFAULT '',
      amount_vnd INTEGER NOT NULL DEFAULT 0,
      payment_ref TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ignored',
      reason TEXT NOT NULL DEFAULT '',
      raw_snippet TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_questions_subject_level ON exam_questions(subject, level, is_active);
    CREATE INDEX IF NOT EXISTS idx_attempts_created ON exam_attempts(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_attempts_user ON exam_attempts(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_usage_lookup ON usage_logs(feature, date_vn, user_id, client_ip);
    CREATE INDEX IF NOT EXISTS idx_webhook_logs_created ON webhook_logs(created_at DESC);
  `);

  // Safe in-place migrations for existing users table (zero data loss)
  ensureColumn(db, "users", "phone", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "tier_expires_at", "INTEGER");
  ensureColumn(db, "users", "ai_used_count", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "users", "is_locked", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "users", "admin_note", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "email", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "avatar_url", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "auth_provider", "TEXT NOT NULL DEFAULT 'local'");
  ensureColumn(db, "users", "provider_id", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "users", "ai_quota_bonus", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "pricing_plans", "ai_quota", "INTEGER NOT NULL DEFAULT 30");
  ensureColumn(db, "orders", "ai_quota", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "usage_logs", "detail", "TEXT NOT NULL DEFAULT ''");

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_users_provider ON users(auth_provider, provider_id);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);

  const now = Date.now();

  // 1. Default Admin account
  const adminExists = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!adminExists) {
    const initAdminPass = process.env.ADMIN_INIT_PASSWORD || "Admin@Bevui2026";
    db.prepare(
      `INSERT INTO users (username, phone, password_hash, display_name, role, tier, grade, school_name, created_at)
       VALUES (?, ?, ?, ?, 'admin', 'school', 'Quản trị hệ thống', 'Bé Vui Học Chữ Và Số', ?)`
    ).run("admin", "0900000000", hashPassword(initAdminPass), "Quản Trị Viên", now);
  }

  // 2. Seed 120 HK1 questions if empty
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
          item.level === 1 ? "free" : "pro",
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

  // 3. Seed Pricing Plans if empty
  const planCount = db.prepare("SELECT COUNT(*) as cnt FROM pricing_plans").get() as { cnt: number };
  if (!planCount || planCount.cnt === 0) {
    const plans = [
      {
        code: "hk1_30d",
        name: "Gói Vượt Vũ Môn HK1",
        description: "Ôn thi cấp tốc 30 ngày — trọn bộ đề Toán & Tiếng Việt 3 mức độ",
        price_vnd: 49000,
        duration_days: 30,
        tier: "pro",
        features: [
          "Mở khóa trọn bộ 29 chữ cái 3D, 11 nét, 14 vần ghép & 10 con số",
          "Không giới hạn Ôn Tập HK1 (Mức 1, Mức 2, Mức 3 & Thi Thử 10 câu)",
          "Xem lời giải chi tiết & phân tích lỗ hổng kiến thức từng mức",
          "Mở toàn bộ Vở Chữ Đẹp 48 trang & 5 trò Toán Singapore CPA",
          "30 lượt AI Chấm & Soi Nét Vở Viết Tay",
        ],
        is_popular: 0,
        sort_order: 1,
      },
      {
        code: "semester_180d",
        name: "Gói VIP Học Kì (6 Tháng)",
        description: "Đồng hành xuyên suốt cả học kì — tiết kiệm 60% so với gói tháng",
        price_vnd: 119000,
        duration_days: 180,
        tier: "pro",
        features: [
          "Toàn bộ quyền lợi Gói Vượt Vũ Môn trong 180 ngày",
          "100 lượt AI Chấm & Soi Nét Vở Viết Tay chuẩn cô giáo",
          "Lưu lịch sử học tập & bảng điểm xuyên suốt nhiều thiết bị",
          "Ưu tiên cập nhật ngân hàng đề Học Kì 2 miễn phí",
        ],
        is_popular: 1,
        sort_order: 2,
      },
      {
        code: "year_365d",
        name: "Gói VIP Cả Năm Lớp 1",
        description: "Trọn năm học Lớp 1 — tối ưu nhất cho phụ huynh đồng hành dài lâu",
        price_vnd: 199000,
        duration_days: 365,
        tier: "pro",
        features: [
          "Mở khóa 100% toàn bộ hệ sinh thái trong 365 ngày",
          "Không giới hạn đề thi HK1 & HK2 + cập nhật học liệu mới",
          "250 lượt AI Chấm & Soi Nét Vở Viết Tay",
          "Hỗ trợ ưu tiên qua Zalo cho phụ huynh",
        ],
        is_popular: 0,
        sort_order: 3,
      },
    ];
    const pStmt = db.prepare(`
      INSERT INTO pricing_plans (code, name, description, price_vnd, duration_days, tier, ai_quota, features_json, is_popular, is_active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const aiQuotaByCode: Record<string, number> = { hk1_30d: 30, semester_180d: 100, year_365d: 250 };
    for (const p of plans) {
      pStmt.run(p.code, p.name, p.description, p.price_vnd, p.duration_days, p.tier, aiQuotaByCode[p.code] ?? 30, JSON.stringify(p.features), p.is_popular, p.sort_order);
    }
  } else {
    db.prepare("UPDATE pricing_plans SET ai_quota = 30 WHERE code = 'hk1_30d' AND (ai_quota IS NULL OR ai_quota <= 0)").run();
    db.prepare("UPDATE pricing_plans SET ai_quota = 100 WHERE code = 'semester_180d' AND (ai_quota IS NULL OR ai_quota <= 0 OR ai_quota = 30)").run();
    db.prepare("UPDATE pricing_plans SET ai_quota = 250 WHERE code = 'year_365d' AND (ai_quota IS NULL OR ai_quota <= 0 OR ai_quota = 30)").run();
  }

  // 4. Seed System Settings (if missing)
  const defaultSettings: Record<string, string> = {
    paywall_enabled: "true",
    demo_free_all: "false",
    guest_free_letters: "3",
    guest_free_numbers: "2",
    guest_free_strokes: "2",
    guest_free_digraphs: "2",
    guest_workbook_pages: "3",
    guest_hk1_questions: "5",
    guest_hk1_daily_limit: "1",
    free_letters: "5",
    free_numbers: "3",
    free_strokes: "3",
    free_digraphs: "3",
    free_workbook_pages: "5",
    free_hk1_questions: "5",
    free_hk1_daily_limit: "1",
    free_ai_quota: "2",
    pro_ai_quota: "100",
    bank_bin: "970405",
    bank_name: "Agribank",
    bank_account_no: "5900205275181",
    bank_account_name: "NGUYEN THI PHUONG ANH",
    support_zalo: "",
    webhook_secret: crypto.randomBytes(16).toString("hex"),
    google_client_id: "",
    google_client_secret: "",
    facebook_app_id: "",
    facebook_app_secret: "",
  };

  const sStmt = db.prepare("INSERT OR IGNORE INTO system_settings (key, value, updated_at) VALUES (?, ?, ?)");
  for (const [k, v] of Object.entries(defaultSettings)) {
    sStmt.run(k, v, now);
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

export function logAdminAudit(adminId: number | null, adminUsername: string, action: string, target: string, detail: string) {
  try {
    const db = getDb();
    db.prepare(
      "INSERT INTO admin_audit_logs (admin_id, admin_username, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(adminId, adminUsername, action, target, detail, Date.now());
  } catch {
    // non-fatal
  }
}

export function logWebhookEvent(entry: {
  source: string;
  orderCode?: string;
  amountVnd?: number;
  paymentRef?: string;
  status: string;
  reason: string;
  rawSnippet?: string;
}) {
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO webhook_logs (source, order_code, amount_vnd, payment_ref, status, reason, raw_snippet, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      String(entry.source || "unknown").slice(0, 40),
      String(entry.orderCode || "").slice(0, 40),
      Math.max(0, Math.round(Number(entry.amountVnd) || 0)),
      String(entry.paymentRef || "").slice(0, 120),
      String(entry.status || "ignored").slice(0, 40),
      String(entry.reason || "").slice(0, 300),
      String(entry.rawSnippet || "").slice(0, 300),
      Date.now()
    );
  } catch {
    // non-fatal
  }
}

export function getAllSettings(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM system_settings").all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

export function getVietnamDateKey(ms: number = Date.now()): string {
  return new Date(ms + 7 * 60 * 60 * 1000).toISOString().split("T")[0];
}

export function buildVietQrUrl(
  settings: Record<string, string>,
  amountVnd: number,
  orderCode: string
): string {
  const bankBin = (settings.bank_bin || "").trim();
  const accountNo = (settings.bank_account_no || "").trim();
  const accountName = (settings.bank_account_name || "NGUYEN THI PHUONG ANH").trim();
  if (!bankBin || !accountNo) return "";
  const safeAmount = Math.max(0, Math.round(Number(amountVnd) || 0));
  return `https://img.vietqr.io/image/${encodeURIComponent(bankBin)}-${encodeURIComponent(accountNo)}-compact2.png?amount=${safeAmount}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(accountName)}`;
}
