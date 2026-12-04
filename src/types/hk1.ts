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
  display_name: string;
  role: UserRole;
  tier: AccountTier;
  grade: string;
  school_name: string;
  created_at: number;
  last_login_at: number | null;
}
