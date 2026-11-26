import { jisrDb } from './database';
import {
  AUTO_SUBMIT_DEFENSE_TEXT,
  clampScore,
  determinePassStatus,
  normalizeRemedialDays,
  pickNonRepeatingFallbackTask,
} from './rulesEngine';
import type {
  AIResultEnvelope,
  CandidateAttempt,
  DefenseQuestionPayload,
  EvaluationPayload,
  FitSummaryPayload,
  GeneratedTaskPayload,
  RemedialStep,
  Specialization,
  TaskItem,
} from '../types/jisr';

export interface AIStatusResponse {
  connected: boolean;
  model: string;
}

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  try {
    const res = await fetch('/api/ai/status', { cache: 'no-store' });
    if (!res.ok) return { connected: false, model: 'gemini-4-hydrogen' };
    return (await res.json()) as AIStatusResponse;
  } catch {
    return { connected: false, model: 'gemini-4-hydrogen' };
  }
}

/**
 * Dynamic Prompt Routing: Resolves live Specialization by PK from the relational store
 * before dispatching any request to the server-side Gemini API endpoints.
 */
function resolveLiveSpecialization(
  specializationOrId: Specialization | string
): Specialization {
  if (typeof specializationOrId === 'string') {
    const found = jisrDb.getSpecializationById(specializationOrId);
    if (!found) {
      throw new Error(`لم يتم العثور على التخصص (${specializationOrId}) في قاعدة البيانات.`);
    }
    return found;
  }
  return jisrDb.getSpecializationById(specializationOrId.id) ?? specializationOrId;
}

/**
 * Operation 1: Generate a fresh, non-repeating practical task via Gemini API
 * with automatic fallback to `tasks_bank` if the API fails.
 */
export async function generatePracticalTask(
  specializationOrId: Specialization | string,
  previousTopicTags: string[]
): Promise<AIResultEnvelope<TaskItem>> {
  const start = performance.now();
  const specialization = resolveLiveSpecialization(specializationOrId);

  try {
    const res = await fetch('/api/ai/generate-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialization, previousTopicTags }),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      data?: GeneratedTaskPayload;
      error?: string;
    };

    if (!res.ok || !json.ok || !json.data) {
      throw new Error(json.error || 'تعذر توليد المهمة عبر Gemini API');
    }

    const generatedTask: TaskItem = {
      id: `task_ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      specialization_id: specialization.id,
      topic_tag: json.data.topic_tag,
      title: json.data.title,
      description: json.data.description,
      requirements: json.data.requirements,
      starter_code: json.data.starter_code,
      difficulty: json.data.difficulty === 'Mid-Junior' ? 'Mid-Junior' : 'Junior',
      is_fallback: false,
    };

    jisrDb.addTask(generatedTask);

    return {
      data: generatedTask,
      usedFallback: false,
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  } catch (err) {
    const db = jisrDb.load();
    const picked = pickNonRepeatingFallbackTask(
      db.tasks_bank,
      specialization.id,
      previousTopicTags
    );

    const fallbackTask: TaskItem = picked ?? {
      id: `task_fallback_emerg_${Date.now()}`,
      specialization_id: specialization.id,
      topic_tag: `fallback_${specialization.id}_${Date.now()}`,
      title: `مهمة عملية احتياطية — ${specialization.name_ar}`,
      description:
        'اكتب حلاً عملياً منظماً يعالج البيانات المدخلة مع التحقق من القيم الفارغة والحالات الحدية وإرجاع مخرج منظم.',
      requirements: [
        'التحقق من صحة المدخلات قبل المعالجة.',
        'معالجة الحالات الحدية والقيم الفارغة دون أخطاء تشغيل.',
        'كتابة بنية واضحة وقابلة للصيانة.',
        'توثيق منطق القرار في الحل.',
      ],
      starter_code: `// اكتب حلك العملي هنا\nfunction solveTask(input) {\n  // TODO\n  return null;\n}`,
      difficulty: 'Junior',
      is_fallback: true,
    };

    return {
      data: fallbackTask,
      usedFallback: true,
      fallbackReason:
        err instanceof Error
          ? `تم تفعيل الوضع الاحتياطي من بنك المهام (${err.message}).`
          : 'تم تفعيل الوضع الاحتياطي من بنك المهام بسبب تعذر الاتصال بالخدمة.',
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  }
}

/**
 * Operation 2: Generate a razor-sharp 60-second defense question about the candidate's submitted code.
 */
export async function generateCodeDefenseQuestion(
  specializationOrId: Specialization | string,
  task: TaskItem,
  submittedSolution: string
): Promise<AIResultEnvelope<DefenseQuestionPayload>> {
  const start = performance.now();
  const specialization = resolveLiveSpecialization(specializationOrId);

  try {
    const res = await fetch('/api/ai/defense-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        specialization,
        task: {
          title: task.title,
          description: task.description,
          requirements: task.requirements,
        },
        submittedSolution,
      }),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      data?: DefenseQuestionPayload;
      error?: string;
    };

    if (!res.ok || !json.ok || !json.data) {
      throw new Error(json.error || 'تعذر توليد سؤال الدفاع عبر Gemini API');
    }

    return {
      data: json.data,
      usedFallback: false,
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  } catch (err) {
    const firstMeaningfulLine =
      submittedSolution
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.length > 10 && !l.startsWith('//')) ?? 'الجزء الأساسي من حلك';

    return {
      data: {
        defense_question: `في الجزء الخاص بـ «${firstMeaningfulLine.slice(0, 65)}» داخل حلك، لماذا اخترت هذا الأسلوب بالتحديد، وكيف يتعامل الكود إذا وردت مدخلات فارغة أو غير صالحة؟`,
        targeted_logic_hint: 'التحقق من فهم البنية المختارة ومعالجة الحالات الحدية.',
      },
      usedFallback: true,
      fallbackReason:
        err instanceof Error
          ? `تم توليد سؤال الدفاع عبر الوضع الاحتياطي (${err.message}).`
          : 'تم توليد سؤال الدفاع عبر الوضع الاحتياطي.',
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  }
}

/**
 * Operation 3: Evaluate submitted solution + 60s defense answer against the specialization's Rubric.
 * Enforces deterministic pass threshold (>= 70) and remedial bounds (3..14 days).
 */
export async function evaluateAttempt(
  specializationOrId: Specialization | string,
  task: TaskItem,
  submittedSolution: string,
  defenseQuestion: string,
  defenseAnswer: string
): Promise<AIResultEnvelope<EvaluationPayload>> {
  const start = performance.now();
  const specialization = resolveLiveSpecialization(specializationOrId);

  try {
    const res = await fetch('/api/ai/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        specialization,
        task: {
          title: task.title,
          description: task.description,
          requirements: task.requirements,
          topic_tag: task.topic_tag,
        },
        submittedSolution,
        defenseQuestion,
        defenseAnswer,
      }),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      data?: EvaluationPayload;
      error?: string;
    };

    if (!res.ok || !json.ok || !json.data) {
      throw new Error(json.error || 'تعذر التقييم عبر Gemini API');
    }

    const score = clampScore(json.data.skill_score);
    const status = determinePassStatus(score);
    const remedialDays = normalizeRemedialDays(status, json.data.remedial_days);

    const normalizedPlan: RemedialStep[] | null =
      status === 'passed'
        ? null
        : json.data.remedial_plan && json.data.remedial_plan.length > 0
          ? json.data.remedial_plan
          : buildDefaultRemedialPlan(specialization, remedialDays);

    return {
      data: {
        skill_score: score,
        strengths:
          json.data.strengths.length > 0
            ? json.data.strengths
            : ['تنظيم واضح لبنية الحل الأولية'],
        gaps: json.data.gaps,
        code_review_notes: json.data.code_review_notes,
        defense_assessment: json.data.defense_assessment,
        remedial_plan: normalizedPlan,
        remedial_days: remedialDays,
      },
      usedFallback: false,
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  } catch (err) {
    // Transparent deterministic fallback evaluation if API fails or quota is exceeded
    const fallbackEval = buildStructuredFallbackEvaluation(
      specialization,
      submittedSolution,
      defenseAnswer
    );
    return {
      data: fallbackEval,
      usedFallback: true,
      fallbackReason:
        err instanceof Error
          ? `تم تشغيل التقييم الهيكلي الاحتياطي بسبب تعذر الاتصال بـ Gemini API (${err.message}).`
          : 'تم تشغيل التقييم الهيكلي الاحتياطي.',
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  }
}

/**
 * Operation 4: Generate a 3-line executive fit summary for companies.
 */
export async function generateCandidateFitSummary(
  specializationOrId: Specialization | string,
  candidateName: string,
  attempt: CandidateAttempt,
  roleNeed?: string
): Promise<AIResultEnvelope<FitSummaryPayload>> {
  const start = performance.now();
  const specialization = resolveLiveSpecialization(specializationOrId);

  try {
    const res = await fetch('/api/ai/fit-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        specialization,
        candidateName,
        attempt: {
          skill_score: attempt.skill_score,
          integrity_level: attempt.integrity_level,
          task_title: attempt.task_title,
          strengths: attempt.strengths,
          gaps: attempt.gaps,
          code_review_notes: attempt.code_review_notes,
          defense_assessment: attempt.defense_assessment,
        },
        roleNeed,
      }),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      data?: FitSummaryPayload;
      error?: string;
    };

    if (!res.ok || !json.ok || !json.data) {
      throw new Error(json.error || 'تعذر توليد ملخص الملاءمة');
    }

    return {
      data: json.data,
      usedFallback: false,
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  } catch (err) {
    const topStrength =
      attempt.strengths[0] ?? 'تطبيق عملي منظم لمتطلبات المهمة';
    const topGap =
      attempt.gaps[0] ?? 'استكمال اختبارات الحالات الطرفية المتقدمة';

    return {
      data: {
        fit_summary: `حقق ${candidateName} درجة كفاءة موثقة (${attempt.skill_score}/100) في ${specialization.name_ar} بموثوقية «${attempt.integrity_level}». تميّز في ${topStrength} وأثبت فهمه العملي خلال سؤال الدفاع، ما يجعله مرشحاً عملياً جاهزاً للمساهمة في ${roleNeed?.trim() || 'مهام الفريق التقني'}.`,
        recommended_interview_focus: `التحقق العملي من معالجة: ${topGap}.`,
      },
      usedFallback: true,
      fallbackReason:
        err instanceof Error
          ? `تم توليد ملخص الملاءمة بالوضع الاحتياطي (${err.message}).`
          : 'تم توليد ملخص الملاءمة بالوضع الاحتياطي.',
      durationSec: Math.max(1, Math.round((performance.now() - start) / 1000)),
    };
  }
}

function buildDefaultRemedialPlan(
  spec: Specialization,
  remedialDays: number
): RemedialStep[] {
  const half = Math.max(1, Math.floor(remedialDays / 2));
  return [
    {
      day_range: `اليوم 1-${half}`,
      topic: `تعزيز الأساسيات العملية في ${spec.name_ar}`,
      action_task:
        'إعادة بناء المنطق الأساسي للمهمة مع كتابة حالات تحقق لكل شرط ومراجعة هياكل البيانات المناسبة.',
      resource_hint: 'توثيق MDN الرسمي + تمارين كتابة كود نظيف',
    },
    {
      day_range: `اليوم ${half + 1}-${remedialDays}`,
      topic: 'البرمجة الدفاعية ومعالجة الحالات الحدية والدفاع عن الحل',
      action_task:
        'اختبار الحل على 8 مدخلات غير قياسية (فارغ، سالب، مكرر) ثم شرح كل قرار برمجي شفهياً خلال 60 ثانية.',
      resource_hint: 'محاكاة اختبار عملي بوقت 30 دقيقة دون نسخ ولصق',
    },
  ];
}

function buildStructuredFallbackEvaluation(
  spec: Specialization,
  solution: string,
  defenseAnswer: string
): EvaluationPayload {
  const trimmed = solution.trim();
  const hasControlFlow = /\b(if|for|while|switch|map|filter|reduce|try|catch)\b/i.test(trimmed);
  const hasEdgeGuard = /(Array\.isArray|typeof|===|!==|<=|>=|null|undefined|length|Math\.max|throw)/i.test(
    trimmed
  );
  const hasFunctionOrStructure =
    /\b(function|class|const|let|=>|##)\b/i.test(trimmed) && trimmed.length >= 160;
  const defenseGood =
    defenseAnswer.trim().length >= 25 && defenseAnswer !== AUTO_SUBMIT_DEFENSE_TEXT;

  let score = 40;
  if (hasFunctionOrStructure) score += 18;
  if (hasControlFlow) score += 12;
  if (hasEdgeGuard) score += 10;
  if (defenseGood) score += 12;
  else if (defenseAnswer !== AUTO_SUBMIT_DEFENSE_TEXT) score += 5;

  score = clampScore(score);
  const status = determinePassStatus(score);
  const remedialDays = status === 'passed' ? 0 : score < 55 ? 7 : 4;

  const strengths: string[] = [];
  const gaps: string[] = [];

  if (hasFunctionOrStructure) {
    strengths.push('تنظيم بنيوي واضح للحل والتزام بصيغة المهمة المطلوبة.');
  } else {
    gaps.push('الحل مقتضب ويفتقد لتفصيل كافٍ في البنية والمنطق التنفيذي.');
  }

  if (hasEdgeGuard) {
    strengths.push('وجود فحوصات لمعالجة بعض الحالات الحدية والمدخلات غير المتوقعة.');
  } else {
    gaps.push('نقص واضح في معالجة الحالات الحدية (المدخلات الفارغة أو القيم غير الصالحة).');
  }

  if (defenseGood) {
    strengths.push('إجابة واضحة على سؤال الدفاع تعكس استيعاباً جيداً لمنطق الحل.');
  } else {
    gaps.push('إجابة سؤال الدفاع غير كافية لإثبات الفهم العميق لقرارات التنفيذ.');
  }

  return {
    skill_score: score,
    strengths:
      strengths.length > 0 ? strengths : ['محاولة أولية لفهم متطلبات المهمة.'],
    gaps,
    code_review_notes:
      status === 'passed'
        ? 'تم التقييم عبر الوضع الهيكلي الاحتياطي؛ الحل متماسك ويحقق متطلبات التأهيل الأساسية.'
        : 'تم التقييم عبر الوضع الهيكلي الاحتياطي؛ يحتاج الحل إلى تعزيز في معالجة الحالات الحدية واكتمال المنطق قبل إعادة التقييم.',
    defense_assessment: defenseGood
      ? 'إجابة متسقة مع الحل توضح القرار البرمجي.'
      : 'إجابة مختصرة أو غير مكتملة ضمن مهلة الـ 60 ثانية.',
    remedial_plan:
      status === 'passed'
        ? null
        : buildDefaultRemedialPlan(spec, remedialDays),
    remedial_days: remedialDays,
  };
}
