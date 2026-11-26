import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { generateStructuredJsonWithRetry } from '@/lib/gemini-server';
import type {
  DefenseQuestionPayload,
  Specialization,
  TaskItem,
} from '@/src/types/jisr';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      specialization?: Specialization;
      task?: Pick<TaskItem, 'title' | 'description' | 'requirements'>;
      submittedSolution?: string;
    };

    const { specialization, task, submittedSolution } = body;
    if (!specialization || !task || !submittedSolution) {
      return NextResponse.json(
        { ok: false, error: 'بيانات طلب سؤال الدفاع غير مكتملة.' },
        { status: 400 }
      );
    }

    const systemInstruction = `${specialization.system_prompt}

أنت الآن في مرحلة «الدفاع الفوري عن الكود (60 ثانية)» للتحقق من أن الخريج كتب الحل بنفسه ويفهم منطقه فعلياً.`;

    const contents = `
[السياق]:
التخصص: ${specialization.name_ar}
عنوان المهمة: ${task.title}
وصف المهمة: ${task.description}

[الحل الذي سلّمه الخريج]:
\`\`\`
${submittedSolution}
\`\`\`

[المهمة]:
اقرأ الحل أعلاه بعناية، واستخرج سؤال دفاع واحد دقيق جداً ومحدد حول سطر أو شرط أو قرار تصميمي/برمجي ورد فعلياً في حل الخريج نفسه (وليس سؤالاً نظرياً عاماً).

[القيود]:
1. السؤال باللغة العربية الفصيحة، قصير ومباشر (جملة أو جملتين فقط) ليتمكن الخريج من الإجابة عنه خلال 60 ثانية.
2. أشر فيه بوضوح إلى متغير أو شرط أو خطوة محددة ظهرت في حله، واسأل عن سبب اختيارها أو ماذا يحدث في حالة حدية معينة.
3. أرجع مخرج JSON صارم فقط.

[مثال Few-Shot]:
{
  "defense_question": "في حلك استخدمت Map لدمج العناصر بدلاً من البحث داخل المصفوفة بـ find؛ ما الأثر على الأداء لو وصل عدد العناصر إلى 10 آلاف عنصر، وماذا يحدث لو كان item.price بقيمة غير رقمية؟",
  "targeted_logic_hint": "التركيز على تعقيد الوقت O(n) مقابل O(n^2) ومعالجة NaN."
}
`;

    const data = await generateStructuredJsonWithRetry<DefenseQuestionPayload>({
      systemInstruction,
      contents,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          defense_question: { type: Type.STRING },
          targeted_logic_hint: { type: Type.STRING },
        },
        required: ['defense_question', 'targeted_logic_hint'],
      },
      validate: (parsed) =>
        Boolean(
          parsed.defense_question && parsed.defense_question.trim().length > 10
        ),
    });

    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'فشل توليد سؤال الدفاع عبر Gemini API';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
