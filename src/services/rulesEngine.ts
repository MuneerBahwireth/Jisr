import type {
  AttemptStatus,
  Candidate,
  CandidateAttempt,
  IntegrityLevel,
  Specialization,
  TaskFormat,
  TaskItem,
} from '../types/jisr';

export const PASS_SCORE_THRESHOLD = 70;
export const SOLUTION_MIN_LENGTH = 20;
export const SOLUTION_MAX_LENGTH = 5000;
export const ASSESSMENT_DURATION_SEC = 30 * 60; // 30 minutes
export const DEFENSE_DURATION_SEC = 60; // 60 seconds
export const AUTO_SUBMIT_DEFENSE_TEXT = 'لم يُجب ضمن المهلة';

export interface RegistrationInput {
  full_name: string;
  university_major: string;
  city: string;
  selected_specialization_id: string;
}

export interface ValidationErrors<T extends string = string> {
  isValid: boolean;
  errors: Partial<Record<T, string>>;
}

/**
 * Deterministic validation for candidate onboarding form (Zero AI).
 */
export function validateCandidateRegistration(
  input: RegistrationInput,
  specializations: Specialization[]
): ValidationErrors<keyof RegistrationInput> {
  const errors: Partial<Record<keyof RegistrationInput, string>> = {};

  const trimmedName = input.full_name.trim();
  if (!trimmedName) {
    errors.full_name = 'يرجى إدخال الاسم الكامل للمتابعة.';
  } else if (trimmedName.length < 3) {
    errors.full_name = 'يجب أن يتكون الاسم الكامل من 3 أحرف على الأقل.';
  }

  const trimmedMajor = input.university_major.trim();
  if (!trimmedMajor) {
    errors.university_major = 'يرجى إدخال التخصص الجامعي (مثال: تقنية معلومات).';
  } else if (trimmedMajor.length < 2) {
    errors.university_major = 'يرجى كتابة اسم تخصص جامعي واضح.';
  }

  const trimmedCity = input.city.trim();
  if (!trimmedCity) {
    errors.city = 'يرجى إدخال المدينة أو الدولة.';
  }

  const chosenSpec = specializations.find(
    (s) => s.id === input.selected_specialization_id
  );
  if (!input.selected_specialization_id || !chosenSpec) {
    errors.selected_specialization_id =
      'يرجى اختيار تخصص تقني مفعّل من القائمة المنسدلة.';
  } else if (!chosenSpec.is_active) {
    errors.selected_specialization_id =
      'هذا التخصص غير مفعّل حالياً؛ يمكنك تفعيله من شاشة إعدادات التخصصات.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Deterministic validation for practical assessment solution submission (Zero AI).
 */
export function validateSolutionSubmission(solution: string): {
  isValid: boolean;
  error?: string;
  charCount: number;
} {
  const trimmed = solution.trim();
  const charCount = trimmed.length;

  if (charCount === 0) {
    return {
      isValid: false,
      error: 'لا يمكن تسليم حل فارغ. يرجى كتابة حلك العملي داخل المحرر أولاً.',
      charCount: 0,
    };
  }

  if (charCount < SOLUTION_MIN_LENGTH) {
    return {
      isValid: false,
      error: `الحل قصير جداً (${charCount} حرف). الحد الأدنى المسموح به هو ${SOLUTION_MIN_LENGTH} حرفاً على الأقل لتقييم منطقك بشكل عادل.`,
      charCount,
    };
  }

  if (solution.length > SOLUTION_MAX_LENGTH) {
    return {
      isValid: false,
      error: `تجاوز الحل الحد الأقصى المسموح به (${SOLUTION_MAX_LENGTH} حرف). يرجى اختصار الكود والمحاولة مجدداً.`,
      charCount: solution.length,
    };
  }

  return { isValid: true, charCount };
}

/**
 * Deterministic validation for the 60-second code defense answer (Zero AI).
 */
export function validateDefenseAnswer(
  answer: string,
  isAutoSubmit: boolean
): { isValid: boolean; normalizedAnswer: string; error?: string } {
  const trimmed = answer.trim();
  if (isAutoSubmit) {
    return {
      isValid: true,
      normalizedAnswer: trimmed.length > 0 ? trimmed : AUTO_SUBMIT_DEFENSE_TEXT,
    };
  }

  if (!trimmed) {
    return {
      isValid: false,
      normalizedAnswer: '',
      error: 'يرجى كتابة إجابة توضّح منطق حلك قبل التأكيد، أو انتظار انتهاء المهلة.',
    };
  }

  if (trimmed.length < 5) {
    return {
      isValid: false,
      normalizedAnswer: trimmed,
      error: 'الإجابة مقتضبة جداً؛ اكتب جملة موجزة توضح قرارك البرمجي (5 أحرف على الأقل).',
    };
  }

  return { isValid: true, normalizedAnswer: trimmed };
}

/**
 * Deterministic qualification threshold rule: score >= 70 passes.
 */
export function determinePassStatus(score: number): AttemptStatus {
  const clamped = clampScore(score);
  return clamped >= PASS_SCORE_THRESHOLD ? 'passed' : 'failed';
}

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Deterministic integrity flag calculation based on tab switches & blocked paste events.
 */
export function calculateIntegrityLevel(
  tabSwitches: number,
  pasteAttempts: number
): IntegrityLevel {
  const tabs = Math.max(0, tabSwitches);
  const pastes = Math.max(0, pasteAttempts);

  if (tabs === 0 && pastes === 0) {
    return 'عالية';
  }
  if (tabs <= 2 && pastes <= 2) {
    return 'متوسطة';
  }
  return 'تتطلب مراجعة';
}

/**
 * Deterministic remedial lock duration calculation (3..14 days for failed attempts, null for passed).
 */
export function normalizeRemedialDays(
  status: AttemptStatus,
  suggestedDays: number
): number {
  if (status === 'passed') return 0;
  if (!Number.isFinite(suggestedDays)) return 5;
  return Math.max(3, Math.min(14, Math.round(suggestedDays)));
}

export function calculateLockedUntil(
  status: AttemptStatus,
  remedialDays: number,
  nowMs: number = Date.now()
): string | null {
  if (status === 'passed') return null;
  const days = normalizeRemedialDays(status, remedialDays);
  return new Date(nowMs + days * 86_400_000).toISOString();
}

export interface RetakeCountdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export interface RetakeLockResult {
  isLocked: boolean;
  lockedUntil: string | null;
  remainingMs: number;
  countdown: RetakeCountdown;
  lockedAttempt: CandidateAttempt | null;
}

/**
 * Checks whether a candidate currently has an active retake lock for a specialization.
 */
export function getRetakeLockStatus(
  attempts: CandidateAttempt[],
  candidateId: string,
  specializationId: string,
  nowMs: number = Date.now()
): RetakeLockResult {
  const relevant = attempts
    .filter(
      (a) =>
        a.candidate_id === candidateId &&
        a.specialization_id === specializationId
    )
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

  const latest = relevant[0] ?? null;

  if (!latest || latest.status === 'passed' || !latest.locked_until) {
    return {
      isLocked: false,
      lockedUntil: null,
      remainingMs: 0,
      countdown: { days: 0, hours: 0, minutes: 0, seconds: 0 },
      lockedAttempt: null,
    };
  }

  const lockEndMs = new Date(latest.locked_until).getTime();
  const remainingMs = Math.max(0, lockEndMs - nowMs);

  if (remainingMs <= 0) {
    return {
      isLocked: false,
      lockedUntil: null,
      remainingMs: 0,
      countdown: { days: 0, hours: 0, minutes: 0, seconds: 0 },
      lockedAttempt: null,
    };
  }

  return {
    isLocked: true,
    lockedUntil: latest.locked_until,
    remainingMs,
    countdown: formatMsToCountdown(remainingMs),
    lockedAttempt: latest,
  };
}

export function formatMsToCountdown(remainingMs: number): RetakeCountdown {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

export interface QualifiedCandidateRow {
  attempt: CandidateAttempt;
  candidate: Candidate;
  specialization: Specialization | undefined;
}

export interface CompanyFilterCriteria {
  specializationId: string; // 'all' or specialization PK
  minScore: number; // default 70
  searchQuery: string;
}

/**
 * Deterministic company dashboard filtering & descending score sorting (Zero AI).
 * Strictly enforces status === 'passed' (skill_score >= 70).
 */
export function filterAndSortQualifiedCandidates(
  attempts: CandidateAttempt[],
  candidates: Candidate[],
  specializations: Specialization[],
  filters: CompanyFilterCriteria
): QualifiedCandidateRow[] {
  const candidateMap = new Map(candidates.map((c) => [c.id, c]));
  const specMap = new Map(specializations.map((s) => [s.id, s]));
  const query = filters.searchQuery.trim().toLowerCase();
  const effectiveMinScore = Math.max(PASS_SCORE_THRESHOLD, filters.minScore);

  // Deduplicate by (candidate_id + specialization_id) keeping highest score passing attempt
  const bestPassedByPair = new Map<string, CandidateAttempt>();
  for (const attempt of attempts) {
    if (attempt.status !== 'passed' || attempt.skill_score < PASS_SCORE_THRESHOLD) {
      continue;
    }
    const pairKey = `${attempt.candidate_id}::${attempt.specialization_id}`;
    const existing = bestPassedByPair.get(pairKey);
    if (
      !existing ||
      attempt.skill_score > existing.skill_score ||
      (attempt.skill_score === existing.skill_score &&
        new Date(attempt.created_at).getTime() >
          new Date(existing.created_at).getTime())
    ) {
      bestPassedByPair.set(pairKey, attempt);
    }
  }

  const rows: QualifiedCandidateRow[] = [];

  for (const attempt of bestPassedByPair.values()) {
    const candidate = candidateMap.get(attempt.candidate_id);
    if (!candidate) continue;

    if (
      filters.specializationId !== 'all' &&
      attempt.specialization_id !== filters.specializationId
    ) {
      continue;
    }

    if (attempt.skill_score < effectiveMinScore) {
      continue;
    }

    if (query) {
      const searchable = `${candidate.full_name} ${candidate.university_major} ${candidate.city} ${attempt.task_title}`.toLowerCase();
      if (!searchable.includes(query)) {
        continue;
      }
    }

    rows.push({
      attempt,
      candidate,
      specialization: specMap.get(attempt.specialization_id),
    });
  }

  return rows.sort((a, b) => {
    if (b.attempt.skill_score !== a.attempt.skill_score) {
      return b.attempt.skill_score - a.attempt.skill_score;
    }
    return (
      new Date(b.attempt.created_at).getTime() -
      new Date(a.attempt.created_at).getTime()
    );
  });
}

/**
 * Picks a fallback task for a specialization while avoiding previously attempted topic_tags.
 */
export function pickNonRepeatingFallbackTask(
  tasks: TaskItem[],
  specializationId: string,
  previousTopicTags: string[]
): TaskItem | null {
  const prevSet = new Set(previousTopicTags.map((t) => t.toLowerCase().trim()));
  const specTasks = tasks.filter(
    (t) => t.specialization_id === specializationId && t.is_fallback
  );

  if (specTasks.length === 0) {
    const anyFallback = tasks.filter((t) => t.is_fallback);
    const freshAny = anyFallback.find(
      (t) => !prevSet.has(t.topic_tag.toLowerCase().trim())
    );
    return freshAny ?? anyFallback[0] ?? null;
  }

  const fresh = specTasks.find(
    (t) => !prevSet.has(t.topic_tag.toLowerCase().trim())
  );
  return fresh ?? specTasks[0];
}

export interface SpecializationFormInput {
  name_ar: string;
  name_en: string;
  description: string;
  system_prompt: string;
  rubric_criteria: string;
  task_format: TaskFormat;
}

/**
 * Deterministic validation for creating/editing a specialization in Admin Console.
 */
export function validateSpecializationForm(
  input: SpecializationFormInput
): ValidationErrors<keyof SpecializationFormInput> {
  const errors: Partial<Record<keyof SpecializationFormInput, string>> = {};

  if (!input.name_ar.trim() || input.name_ar.trim().length < 3) {
    errors.name_ar = 'يرجى إدخال اسم التخصص بالعربية (3 أحرف على الأقل).';
  }
  if (!input.name_en.trim() || input.name_en.trim().length < 2) {
    errors.name_en = 'يرجى إدخال اسم التخصص بالإنجليزية.';
  }
  if (!input.description.trim() || input.description.trim().length < 10) {
    errors.description = 'يرجى كتابة وصف مختصر للتخصص (10 أحرف على الأقل).';
  }
  if (!input.system_prompt.trim() || input.system_prompt.trim().length < 30) {
    errors.system_prompt =
      'يجب أن يحتوي System Prompt على تعليمات واضحة للذكاء الاصطناعي (30 حرفاً على الأقل).';
  }
  if (!input.rubric_criteria.trim() || input.rubric_criteria.trim().length < 20) {
    errors.rubric_criteria =
      'يرجى تحديد معيار توزيع الدرجات (Rubric Criteria) بوضوح.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
