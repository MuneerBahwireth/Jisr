export type TaskFormat = 'code' | 'design_spec' | 'ai_architecture';
export type DifficultyLevel = 'Junior' | 'Mid-Junior';
export type IntegrityLevel = 'عالية' | 'متوسطة' | 'تتطلب مراجعة';
export type AttemptStatus = 'passed' | 'failed';
export type PortalTab = 'candidate' | 'company' | 'admin';

export interface Specialization {
  id: string; // PK (e.g., spec_web_dev)
  name_ar: string;
  name_en: string;
  description: string;
  icon: string; // lucide icon key: 'code' | 'layout' | 'cpu' | 'database' | 'shield' | 'layers'
  is_active: boolean;
  system_prompt: string;
  rubric_criteria: string;
  task_format: TaskFormat;
  created_at: string;
}

export interface Candidate {
  id: string; // PK
  full_name: string;
  university_major: string;
  selected_specialization_id: string; // FK -> specializations.id
  city: string;
  created_at: string;
}

export interface TaskItem {
  id: string; // PK
  specialization_id: string; // FK -> specializations.id
  topic_tag: string;
  title: string;
  description: string;
  requirements: string[];
  starter_code: string;
  difficulty: DifficultyLevel;
  is_fallback: boolean;
}

export interface RemedialStep {
  day_range: string;
  topic: string;
  action_task: string;
  resource_hint: string;
}

export interface CandidateAttempt {
  id: string; // PK
  candidate_id: string; // FK -> candidates.id
  specialization_id: string; // FK -> specializations.id
  task_id: string; // FK -> tasks_bank.id
  task_title: string;
  topic_tag: string;
  submitted_solution: string;
  paste_attempts_blocked: number;
  tab_switches_count: number;
  integrity_level: IntegrityLevel;
  defense_question: string;
  defense_answer: string;
  defense_time_used_sec: number;
  skill_score: number; // 0-100
  status: AttemptStatus; // deterministic: skill_score >= 70 ? 'passed' : 'failed'
  strengths: string[];
  gaps: string[];
  code_review_notes: string;
  defense_assessment: string;
  remedial_plan: RemedialStep[] | null;
  remedial_days: number; // 0 for passed, 3-14 for failed
  locked_until: string | null; // ISO timestamp
  ai_fit_summary: string | null;
  recommended_interview_focus?: string | null;
  is_shortlisted_by_company: boolean;
  evaluation_duration_sec?: number;
  is_fallback_mode?: boolean;
  created_at: string;
}

export interface JisrDatabaseSchema {
  specializations: Specialization[];
  candidates: Candidate[];
  tasks_bank: TaskItem[];
  candidate_attempts: CandidateAttempt[];
}

export interface GeneratedTaskPayload {
  topic_tag: string;
  title: string;
  description: string;
  requirements: string[];
  starter_code: string;
  difficulty: DifficultyLevel;
}

export interface DefenseQuestionPayload {
  defense_question: string;
  targeted_logic_hint: string;
}

export interface EvaluationPayload {
  skill_score: number;
  strengths: string[];
  gaps: string[];
  code_review_notes: string;
  defense_assessment: string;
  remedial_plan: RemedialStep[] | null;
  remedial_days: number;
}

export interface FitSummaryPayload {
  fit_summary: string;
  recommended_interview_focus: string;
}

export interface AIResultEnvelope<T> {
  data: T;
  usedFallback: boolean;
  fallbackReason?: string;
  durationSec: number;
}
