import { GoogleGenAI, ThinkingLevel, type Schema } from '@google/genai';

export const GEMINI_MODEL = 'gemini-4-hydrogen';

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && key !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatReadableError(err: unknown): string {
  if (!(err instanceof Error)) return 'تعذر الاتصال بخدمة Gemini API حالياً.';
  const msg = err.message || '';
  if (msg.includes('GEMINI_API_KEY_MISSING')) {
    return 'مفتاح Gemini API غير مهيأ في بيئة الخادم.';
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return 'تم تجاوز حد الطلبات اللحظي لـ Gemini API (429).';
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND')) {
    return 'النموذج المطلوب غير متاح حالياً في الخدمة.';
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return 'تعذر التحقق من صلاحية مفتاح Gemini API.';
  }
  return 'تعذر إتمام الطلب عبر Gemini API مؤقتاً.';
}

/**
 * Invokes Gemini with strict JSON responseSchema and automatic 1x retry
 * on network error or invalid JSON output (Failure & Retry Contract).
 */
export async function generateStructuredJsonWithRetry<T>(params: {
  systemInstruction: string;
  contents: string;
  responseSchema: Schema;
  validate?: (parsed: T) => boolean;
}): Promise<T> {
  const ai = getGeminiClient();
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned) as T;
      if (params.validate && !params.validate(parsed)) {
        throw new Error('SCHEMA_VALIDATION_FAILED');
      }

      return parsed;
    } catch (err) {
      lastError = err;
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }
  }

  throw new Error(formatReadableError(lastError));
}
