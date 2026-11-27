import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import crypto from 'node:crypto';
import { getGeminiClient, GEMINI_MODEL } from '@/lib/gemini-server';
import { JISR_DOMAINS, JISR_QUESTION_BANK } from '@/src/data/jisrCatalog';
import { normalizeQuestionText, selectFallbackQuestions } from '@/src/services/jisrScoring';
import type { AssessmentQuestion } from '@/src/types/jisrPlatform';

const QUESTIONS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          correct: { type: Type.INTEGER },
          topic: { type: Type.STRING },
          explanation: { type: Type.STRING },
          learningTip: { type: Type.STRING },
        },
        required: ['text', 'options', 'correct', 'topic', 'explanation', 'learningTip'],
      },
    },
  },
  required: ['questions'],
};

interface RawAiQuestion {
  text?: unknown;
  options?: unknown;
  correct?: unknown;
  topic?: unknown;
  explanation?: unknown;
  learningTip?: unknown;
}

function validateGeneratedQuestions(
  raw: unknown,
  allowedTopics: string[],
  usedNormalized: Set<string>
): AssessmentQuestion[] | null {
  if (!Array.isArray(raw) || raw.length !== 10) return null;

  const batchNormalized = new Set<string>();
  const validated: AssessmentQuestion[] = [];

  for (const item of raw as RawAiQuestion[]) {
    if (
      typeof item.text !== 'string' ||
      !item.text.trim() ||
      !Array.isArray(item.options) ||
      item.options.length !== 4 ||
      item.options.some((o) => typeof o !== 'string' || !o.trim()) ||
      new Set(item.options.map((o) => String(o).trim())).size !== 4 ||
      typeof item.correct !== 'number' ||
      !Number.isInteger(item.correct) ||
      item.correct < 0 ||
      item.correct > 3 ||
      typeof item.topic !== 'string' ||
      typeof item.explanation !== 'string'
    ) {
      return null;
    }

    const norm = normalizeQuestionText(item.text);
    if (usedNormalized.has(norm) || batchNormalized.has(norm)) {
      return null;
    }
    batchNormalized.add(norm);

    const safeTopic = allowedTopics.includes(item.topic) ? item.topic : allowedTopics[0];

    validated.push({
      id: crypto.createHash('sha256').update(item.text).digest('hex').slice(0, 20),
      text: item.text.trim(),
      options: (item.options as string[]).map((o) => o.trim()),
      correct: item.correct,
      topic: safeTopic,
      explanation: item.explanation.trim(),
      learningTip:
        typeof item.learningTip === 'string' && item.learningTip.trim()
          ? item.learningTip.trim()
          : undefined,
    });
  }

  return validated;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      domainId?: string;
      previousTexts?: string[];
      previousIds?: string[];
    };

    const domain = JISR_DOMAINS.find((d) => d.id === body.domainId);
    if (!domain) {
      return NextResponse.json({ error: 'المجال غير موجود.' }, { status: 400 });
    }

    const previousTexts = Array.isArray(body.previousTexts)
      ? body.previousTexts.filter((t): t is string => typeof t === 'string').slice(-150)
      : [];
    const previousIds = Array.isArray(body.previousIds)
      ? body.previousIds.filter((id): id is string => typeof id === 'string')
      : [];
    const usedNormalized = new Set(previousTexts.map(normalizeQuestionText));

    const ai = getGeminiClient();
    if (ai) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: JSON.stringify({
              domain: domain.name,
              topics: domain.topics,
              previousQuestions: previousTexts.slice(-60),
            }),
            config: {
              systemInstruction:
                'أنت خبير تقييم مهارات خريجين. أنشئ بالضبط 10 أسئلة اختيار من متعدد بالعربية، مناسبة لمستوى مبتدئ إلى متوسط، بدقة علمية وبإجابة صحيحة واحدة فقط. لكل سؤال 4 خيارات متمايزة، ونوّع موضع الإجابة الصحيحة (0 إلى 3). لا تكرر أي سؤال سابق حتى بإعادة الصياغة؛ استخدم حالات تطبيقية جديدة. استخدم الموضوعات المحددة في topics فقط. قدم شرحاً موجزاً للإجابة (explanation) ونصيحة تعلم عملية (learningTip) لكل سؤال. لا تطلب بيانات شخصية. أعد JSON مطابقاً للمخطط فقط.',
              responseMimeType: 'application/json',
              responseSchema: QUESTIONS_SCHEMA,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              temperature: 0.5,
            },
          });

          const parsed = JSON.parse(response.text || '{}') as { questions?: unknown };
          const validated = validateGeneratedQuestions(
            parsed.questions,
            domain.topics,
            usedNormalized
          );

          if (validated) {
            return NextResponse.json({
              source: 'ai' as const,
              questions: validated,
            });
          }
        } catch (err) {
          console.warn(
            `Gemini assessment generation attempt ${attempt + 1} failed:`,
            err instanceof Error ? err.message : String(err)
          );
        }
      }
    }

    const bank = JISR_QUESTION_BANK[domain.id] || [];
    const fallbackQuestions = selectFallbackQuestions(bank, previousTexts, previousIds, 10);

    return NextResponse.json({
      source: 'bank' as const,
      questions: fallbackQuestions,
    });
  } catch (err) {
    console.error('Error in /api/jisr/questions:', err);
    return NextResponse.json(
      { error: 'تعذّر تجهيز أسئلة التقييم. حاول مرة أخرى.' },
      { status: 500 }
    );
  }
}
