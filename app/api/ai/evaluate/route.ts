import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { generateStructuredJsonWithRetry } from '@/lib/gemini-server';
import type {
  EvaluationPayload,
  Specialization,
  TaskItem,
} from '@/src/types/jisr';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      specialization?: Specialization;
      task?: Pick<TaskItem, 'title' | 'description' | 'requirements' | 'topic_tag'>;
      submittedSolution?: string;
      defenseQuestion?: string;
      defenseAnswer?: string;
    };

    const {
      specialization,
      task,
      submittedSolution,
      defenseQuestion,
      defenseAnswer,
    } = body;

    if (!specialization || !task || !submittedSolution || !defenseQuestion) {
      return NextResponse.json(
        { ok: false, error: 'بيانات طلب التقييم غير مكتملة.' },
        { status: 400 }
      );
    }

    const systemInstruction = `${specialization.system_prompt}

[معيار التصحيح الملزم (Strict Rubric)]:
${specialization.rubric_criteria}

تأكد من اتساق الدرجة مع المعيار بنسبة تطابق >= 80% مع خبير بشري (بفارق لا يتجاوز ±10 درجات). لا تمنح درجات مجاملة للحلول الناقصة أو الفارغة أو التي أخفقت في سؤال الدفاع.`;

    const contents = `
[السياق]:
التخصص: ${specialization.name_ar} (${specialization.id})
المهمة: ${task.title}
الوصف: ${task.description}
المتطلبات:
${task.requirements.map((r, idx) => `${idx + 1}. ${r}`).join('\n')}

[الحل المُسلّم من الخريج]:
\`\`\`
${submittedSolution}
\`\`\`

[سؤال الدفاع (60 ثانية)]:
${defenseQuestion}

[إجابة الخريج على سؤال الدفاع]:
${defenseAnswer || 'لم يُجب ضمن المهلة'}

[المهمة]:
قيّم الحل العملي وإجابة سؤال الدفاع بموضوعية صارمة وفق Rubric التخصص، وأصدر:
1. skill_score (رقم صحيح من 0 إلى 100).
2. strengths (قائمة 2-4 نقاط قوة حقيقية مبنية على الحل).
3. gaps (قائمة الثغرات المحددة إن وجدت؛ وإذا كان الحل ممتازاً اذكر نقطة تحسين واحدة أو اتركها فارغة).
4. code_review_notes (ملاحظة مراجعة مهنية موجزة).
5. defense_assessment (تقييم واضح لإجابة سؤال الدفاع ومدى إثبات الفهم).
6. إذا كانت skill_score >= 70: اجعل remedial_plan مصفوفة فارغة [] و remedial_days = 0.
7. إذا كانت skill_score < 70: صمّم remedial_plan مخصصة من 2 إلى 4 مراحل عملية لسد الثغرات المرصودة تحديداً، وقدّر remedial_days بين 3 و 14 يوماً.

[أمثلة Few-Shot للمعايرة]:
مثال 1 (مجتاز):
{
  "skill_score": 85,
  "strengths": ["دمج العناصر بكفاءة باستخدام Map", "معالجة التقريب العشري ومنع القيم السالبة"],
  "gaps": ["عدم التحقق من حالة تغير السعر لنفس المنتج المكرر"],
  "code_review_notes": "حل منظم ومناسب لبيئة العمل مع معالجة جيدة لمعظم الحالات الحدية.",
  "defense_assessment": "أثبت الخريج فهماً دقيقاً لمنطقه وشرح أثر اختيار Map بوضوح.",
  "remedial_plan": [],
  "remedial_days": 0
}

مثال 2 (غير مجتاز — مسار علاجي):
{
  "skill_score": 58,
  "strengths": ["فهم أساسي لحساب المجموع وبنية الدالة"],
  "gaps": ["غياب دمج العناصر المكررة", "عدم معالجة المدخلات الفارغة أو السالبة", "إجابة دفاع سطحية لم توضح سبب تجاهل الحالات الحدية"],
  "code_review_notes": "الحل يغطي المسار السعيد فقط ويحتاج تدريباً مركزاً على هياكل البيانات والبرمجة الدفاعية.",
  "defense_assessment": "ضعيف — لم يقدّم تفسيراً عملياً واضحاً لكيفية معالجة الحالات الحدية.",
  "remedial_plan": [
    {
      "day_range": "اليوم 1-2",
      "topic": "استخدام Map و Set لتجميع البيانات ومنع التكرار",
      "action_task": "بناء دالة تجميع طلبات عملاء مع اختبارات لحالة التكرار",
      "resource_hint": "MDN — Map & Keyed Collections"
    },
    {
      "day_range": "اليوم 3-5",
      "topic": "معالجة الحالات الحدية والتحقق من المدخلات",
      "action_task": "تطبيق فحوصات null/undefined والقيم السالبة وإرجاع تنبيهات منظمة",
      "resource_hint": "JavaScript.info — Defensive Programming Patterns"
    }
  ],
  "remedial_days": 5
}
`;

    const raw = await generateStructuredJsonWithRetry<EvaluationPayload>({
      systemInstruction,
      contents,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          skill_score: { type: Type.INTEGER },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          code_review_notes: { type: Type.STRING },
          defense_assessment: { type: Type.STRING },
          remedial_plan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day_range: { type: Type.STRING },
                topic: { type: Type.STRING },
                action_task: { type: Type.STRING },
                resource_hint: { type: Type.STRING },
              },
              required: ['day_range', 'topic', 'action_task', 'resource_hint'],
            },
          },
          remedial_days: { type: Type.INTEGER },
        },
        required: [
          'skill_score',
          'strengths',
          'gaps',
          'code_review_notes',
          'defense_assessment',
          'remedial_plan',
          'remedial_days',
        ],
      },
      validate: (parsed) =>
        typeof parsed.skill_score === 'number' &&
        Array.isArray(parsed.strengths) &&
        Array.isArray(parsed.gaps) &&
        typeof parsed.code_review_notes === 'string',
    });

    const normalized: EvaluationPayload = {
      ...raw,
      remedial_plan:
        raw.skill_score >= 70
          ? null
          : Array.isArray(raw.remedial_plan) && raw.remedial_plan.length > 0
            ? raw.remedial_plan
            : null,
      remedial_days: raw.skill_score >= 70 ? 0 : raw.remedial_days,
    };

    return NextResponse.json({ ok: true, data: normalized });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'فشل التقييم عبر Gemini API';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
