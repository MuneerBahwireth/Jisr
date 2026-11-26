import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { generateStructuredJsonWithRetry } from '@/lib/gemini-server';
import type { GeneratedTaskPayload, Specialization } from '@/src/types/jisr';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      specialization?: Specialization;
      previousTopicTags?: string[];
    };

    const spec = body.specialization;
    if (!spec || !spec.id || !spec.system_prompt) {
      return NextResponse.json(
        { ok: false, error: 'بيانات التخصص غير مكتملة.' },
        { status: 400 }
      );
    }

    const previousTags = Array.isArray(body.previousTopicTags)
      ? body.previousTopicTags.filter((t) => typeof t === 'string' && t.trim())
      : [];

    const systemInstruction = `${spec.system_prompt}

معيار التقييم المعتمد لهذا التخصص:
${spec.rubric_criteria}`;

    const formatHint =
      spec.task_format === 'code'
        ? 'كود JavaScript/TypeScript عملي مع هيكل دالة أو كلاس في starter_code.'
        : spec.task_format === 'design_spec'
          ? 'مواصفة تصميم وتدفق مستخدم وحالات واجهة منظمة بالـ Markdown في starter_code.'
          : 'تصميم معماري وكود أولي/JSON Schema لخط معالجة بيانات أو ذكاء اصطناعي في starter_code.';

    const contents = `
[السياق]:
تخصص الاختبار: ${spec.name_ar} (${spec.name_en})
معرف التخصص (PK): ${spec.id}
صيغة المهمة المطلوبة: ${formatHint}
المواضيع المحظور تكرارها نهائياً (سبق للخريج اختبارها): ${
      previousTags.length > 0 ? previousTags.join(', ') : 'لا يوجد'
    }

[المهمة]:
ولّد مهمة عملية واقعية متجددة ومختلفة تماماً عن المواضيع المحظورة، مناسبة لخريج جديد ويمكن حلها خلال 30 دقيقة، بحيث تقيس قدرته على التنفيذ العملي ومعالجة الحالات الحدية.

[القيود]:
1. يُمنع منعاً باتاً تكرار أي موضوع في قائمة المواضيع المحظورة أو فكرة مشابهة لها.
2. يجب أن يكون topic_tag بالإنجليزية بأسلوب snake_case قصير وفريد (مثل: inventory_reservation_lock).
3. جميع النصوص (العنوان، الوصف، المتطلبات) باللغة العربية الفصيحة المهنية.
4. يجب أن تحتوي المتطلبات على 4 نقاط دقيقة وقابلة للتحقق.
5. يجب أن يكون starter_code نظيفاً ومناسباً ليبدأ الخريج الكتابة فيه فوراً.
6. التزم بمخرج JSON الصارم فقط دون أي نص خارجي.

[مثال Few-Shot]:
{
  "topic_tag": "invoice_tax_calculator",
  "title": "بناء دالة حساب ضريبة الفواتير متعددة الشرائح والتحقق من الإعفاءات",
  "description": "تحتاج منصة محاسبية إلى دالة تحسب ضريبة القيمة المضافة لبنود فاتورة مع دعم البنود المعفاة والتحقق من القيم غير الصالحة.",
  "requirements": [
    "حساب المجموع الفرعي والضريبة بنسبة 15% للبنود الخاضعة فقط وتجاهل البنود المعفاة في حساب الضريبة.",
    "رفض أو تسجيل تنبيه لأي بند سعره سالب أو كميته صفر.",
    "تقريب جميع المبالغ لمنزلتين عشريتين بدقة.",
    "إرجاع كائن منظم يضم subtotal و tax و grandTotal و invalidItems."
  ],
  "starter_code": "function computeInvoiceTax(items) {\\n  // TODO: اكتب المنطق هنا\\n  return { subtotal: 0, tax: 0, grandTotal: 0, invalidItems: [] };\\n}",
  "difficulty": "Junior"
}
`;

    const data = await generateStructuredJsonWithRetry<GeneratedTaskPayload>({
      systemInstruction,
      contents,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic_tag: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          requirements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          starter_code: { type: Type.STRING },
          difficulty: {
            type: Type.STRING,
            enum: ['Junior', 'Mid-Junior'],
          },
        },
        required: [
          'topic_tag',
          'title',
          'description',
          'requirements',
          'starter_code',
          'difficulty',
        ],
      },
      validate: (parsed) =>
        Boolean(
          parsed.topic_tag &&
            parsed.title &&
            parsed.description &&
            Array.isArray(parsed.requirements) &&
            parsed.requirements.length >= 2 &&
            typeof parsed.starter_code === 'string'
        ),
    });

    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'فشل الاتصال بخدمة Gemini API';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
