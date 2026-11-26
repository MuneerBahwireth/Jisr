import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { generateStructuredJsonWithRetry } from '@/lib/gemini-server';
import type {
  CandidateAttempt,
  FitSummaryPayload,
  Specialization,
} from '@/src/types/jisr';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      specialization?: Specialization;
      candidateName?: string;
      attempt?: Pick<
        CandidateAttempt,
        | 'skill_score'
        | 'integrity_level'
        | 'task_title'
        | 'strengths'
        | 'gaps'
        | 'code_review_notes'
        | 'defense_assessment'
      >;
      roleNeed?: string;
    };

    const { specialization, candidateName, attempt, roleNeed } = body;
    if (!specialization || !attempt) {
      return NextResponse.json(
        { ok: false, error: 'بيانات ملخص الملاءمة غير مكتملة.' },
        { status: 400 }
      );
    }

    const systemInstruction = `${specialization.system_prompt}

أنت الآن تساعد مسؤول التوظيف التقني (Hiring Manager) على اتخاذ قرار ترشيح سريع ودقيق بناءً على أدلة إثبات الكفاءة الفعلية دون مبالغة.`;

    const contents = `
[بيانات المرشح الموثقة]:
الاسم: ${candidateName || 'مرشح مؤهل'}
التخصص: ${specialization.name_ar}
الدرجة الموثقة (Skill Score): ${attempt.skill_score}/100
مستوى الموثوقية (Integrity): ${attempt.integrity_level}
المهمة العملية: ${attempt.task_title}
نقاط القوة: ${attempt.strengths.join(' | ')}
الثغرات: ${attempt.gaps.length > 0 ? attempt.gaps.join(' | ') : 'لا توجد ثغرات جوهرية'}
ملاحظات المراجعة: ${attempt.code_review_notes}
تقييم سؤال الدفاع: ${attempt.defense_assessment}
احتياج الشركة المحدد (إن وُجد): ${roleNeed?.trim() || 'وظيفة مطور مبتدئ جاهز للإنتاج الفوري'}

[المهمة]:
اكتب ملخص ملاءمة تنفيذي قصير (3 أسطر بحد أقصى) لمسؤول التوظيف يشرح بدقة لماذا يلائم هذا المرشح الدور، مع اقتراح محور واحد محدد للتركيز عليه في المقابلة الفنية.

[القيود]:
- اللغة العربية الفصيحة الاحترافية والمباشرة.
- استند فقط إلى الأدلة الواردة أعلاه دون اختلاق مهارات غير موجودة.
- مخرج JSON صارم فقط.
`;

    const data = await generateStructuredJsonWithRetry<FitSummaryPayload>({
      systemInstruction,
      contents,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          fit_summary: { type: Type.STRING },
          recommended_interview_focus: { type: Type.STRING },
        },
        required: ['fit_summary', 'recommended_interview_focus'],
      },
      validate: (parsed) =>
        Boolean(parsed.fit_summary && parsed.recommended_interview_focus),
    });

    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'فشل توليد ملخص الملاءمة';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
