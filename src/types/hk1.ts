export type ExamSubject = "toan" | "tieng_viet";
export type ExamLevel = 1 | 2 | 3;
export type ExamMode = "level_1" | "level_2" | "level_3" | "mock_exam";
export type UserRole = "admin" | "teacher" | "student";
export type AccountTier = "free" | "pro" | "school";

export interface PublicExamQuestion {
  id: number;
  subject: ExamSubject;
  level: ExamLevel;
  topic: string;
  question_type: string;
  prompt: string;
  visual_hint: string;
  options: string[];
  tier: "free" | "pro";
  source_ref: string;
}

export interface AdminExamQuestion extends PublicExamQuestion {
  correct_answer: string;
  explanation: string;
  is_active: boolean;
  created_at: number;
  updated_at: number;
}

export interface LevelBreakdown {
  level: ExamLevel;
  label: string;
  total: number;
  correct: number;
  percent: number;
}

export interface GradedAnswerDetail {
  question_id: number;
  prompt: string;
  level: ExamLevel;
  topic: string;
  selected: string;
  correct_answer: string;
  is_correct: boolean;
  explanation: string;
}

export interface ExamAttemptSummary {
  id: number;
  user_id: number | null;
  student_name: string;
  subject: ExamSubject;
  mode: ExamMode;
  total_questions: number;
  correct_count: number;
  score_10: number;
  duration_sec: number;
  breakdown: LevelBreakdown[];
  created_at: number;
}

export interface UserProfile {
  id: number;
  username: string;
  phone: string;
  email?: string;
  avatar_url?: string;
  auth_provider?: "local" | "google" | "facebook";
  display_name: string;
  role: UserRole;
  tier: AccountTier;
  tier_expires_at: number | null;
  ai_used_count: number;
  ai_quota_bonus?: number;
  is_locked: boolean;
  admin_note: string;
  grade: string;
  school_name: string;
  created_at: number;
  last_login_at: number | null;
}

export interface OAuthProvidersStatus {
  google: boolean;
  facebook: boolean;
}

export interface PricingPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  price_vnd: number;
  duration_days: number;
  tier: "pro" | "school";
  ai_quota?: number;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface OrderRecord {
  id: number;
  order_code: string;
  user_id: number;
  phone: string;
  student_name: string;
  plan_id: number | null;
  plan_name: string;
  amount_vnd: number;
  duration_days: number;
  tier: "pro" | "school";
  ai_quota?: number;
  status: "pending" | "waiting_confirm" | "paid" | "cancelled";
  payment_method: string;
  payment_ref: string;
  note: string;
  created_at: number;
  paid_at: number | null;
  approved_by: string;
}

export interface VoucherRecord {
  id: number;
  code: string;
  duration_days: number;
  tier: "pro" | "school";
  max_uses: number;
  used_count: number;
  is_active: boolean;
  note: string;
  created_at: number;
}

export interface EntitlementsInfo {
  effectiveTier: "guest" | "free" | "pro" | "school";
  isVip: boolean;
  paywallActive: boolean;
  demoFreeAll: boolean;
  tierExpiresAt: number | null;
  allowedLetters: number;
  allowedNumbers: number;
  allowedStrokes: number;
  allowedDigraphs: number;
  allowedWorkbookPages: number;
  canAccessLevel23: boolean;
  canAccessMockExam: boolean;
  canSeeExplanations: boolean;
  hk1DailyLimit: number;
  hk1DailyUsed: number;
  hk1QuestionLimit: number;
  aiQuotaLimit: number;
  aiUsedCount: number;
}
