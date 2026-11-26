import type {
  Candidate,
  CandidateAttempt,
  JisrDatabaseSchema,
  Specialization,
  TaskItem,
} from '../types/jisr';

const STORAGE_KEY = 'jisr_relational_db_v1';

export function createSeedDatabase(): JisrDatabaseSchema {
  const now = new Date();
  const daysAgo = (d: number) =>
    new Date(now.getTime() - d * 86_400_000).toISOString();
  const daysFromNow = (d: number) =>
    new Date(now.getTime() + d * 86_400_000).toISOString();

  const specializations: Specialization[] = [
    {
      id: 'spec_web_dev',
      name_ar: 'تطوير الويب (Frontend & Backend)',
      name_en: 'Web Development',
      description:
        'قياس الكفاءة العملية في بناء المنطق البرمجي، معالجة البيانات والواجهات البرمجية، وإدارة الحالات الحدية باستخدام JavaScript / TypeScript.',
      icon: 'code',
      is_active: true,
      task_format: 'code',
      system_prompt: `أنت كبير مهندسي برمجيات ومقيم تقني معتمد في منصة «جِسر (Jisr)» لتخصص تطوير الويب (Frontend & Backend).
مهمتك تقييم خريجين جدد بمهام عملية واقعية تحاكي بيئة الإنتاج في شركات التقنية العربية والعالمية.
ركّز على:
- وضوح المنطق البرمجي وصحة الخوارزمية (JavaScript / TypeScript).
- كتابة كود نظيف قابل للصيانة بتسميات واضحة وتقسيم منطقي سليم.
- معالجة الحالات الحدية (المدخلات الفارغة، القيم السالبة، الأنواع غير المتوقعة، الأخطاء غير المتزامنة).
- التحقق من الفهم الحقيقي للكود عبر سؤال دفاع فوري قصير ودقيق.
التزم تماماً باللغة العربية الفصيحة الواضحة في الشرح والتقييم، واستخدم الإنجليزية فقط للمصطلحات البرمجية والأكواد.`,
      rubric_criteria: `توزيع الـ 100 درجة القياسي لتطوير الويب:
1. صحة المنطق وتحقيق المتطلبات الوظيفية: 40 درجة.
2. نظافة الكود وبنيته وقابلية قراءته وصيانته: 25 درجة.
3. معالجة الحالات الحدية (Edge Cases) والتحقق من الأخطاء: 20 درجة.
4. إثبات الفهم الحقيقي للكود في إجابة سؤال الدفاع (60 ثانية): 15 درجة.
تنبيه صارم: إذا كانت إجابة سؤال الدفاع سطحية أو متناقضة مع الكود أو «لم يُجب ضمن المهلة»، تُخصم درجات بند الدفاع بالكامل ويُشار لذلك في التقرير.`,
      created_at: daysAgo(30),
    },
    {
      id: 'spec_ui_ux',
      name_ar: 'تصميم واجهات وتجربة المستخدم (UI/UX)',
      name_en: 'UI/UX Product Design',
      description:
        'تقييم مهارات هندسة تدفق المستخدم (User Flows)، كتابة مواصفات الواجهات، معالجة حالات الخطأ وإمكانية الوصول (Accessibility).',
      icon: 'layout',
      is_active: false,
      task_format: 'design_spec',
      system_prompt: `أنت مدير تصميم منتجات رقمية أول (Staff Product Designer) ومقيّم معتمد في منصة «جِسر (Jisr)» لتخصص تصميم واجهات وتجربة المستخدم (UI/UX).
مهمتك توليد مهام تصميم عملية تعتمد على كتابة مواصفات واجهة وتجربة مستخدم واضحة (Design Specification & Interaction States) ثم تقييم مدى مراعاة الخريج لوضوح التدفق، إمكانية الوصول (WCAG AA)، تجربة المستخدم العربية (RTL)، وحالات الفراغ والخطأ.
التزم بالعربية الفصيحة المهنية وبأحكام دقيقة مبنية على الدليل.`,
      rubric_criteria: `توزيع الـ 100 درجة لتخصص UI/UX:
1. وضوح تدفق المستخدم (User Flow) وحل المشكلة الجوهرية: 35 درجة.
2. اكتمال حالات الواجهة (Loading, Empty, Error, Edge States): 25 درجة.
3. إمكانية الوصول (Accessibility & RTL UX) والتسلسل البصري: 25 درجة.
4. الدفاع عن القرارات التصميمية في سؤال الـ 60 ثانية: 15 درجة.`,
      created_at: daysAgo(25),
    },
    {
      id: 'spec_ai_eng',
      name_ar: 'هندسة الذكاء الاصطناعي والبيانات (AI & Data)',
      name_en: 'AI & Data Engineering',
      description:
        'قياس الكفاءة في هندسة خطوط معالجة البيانات، تصميم عقود البرومبت المهيكل، وتقييم مخرجات النماذج اللغوية ومعالجة الهلوسات.',
      icon: 'cpu',
      is_active: false,
      task_format: 'ai_architecture',
      system_prompt: `أنت مهندس ذكاء اصطناعي رئيسي (Principal AI Engineer) ومقيّم معتمد في منصة «جِسر (Jisr)» لتخصص هندسة الذكاء الاصطناعي والبيانات.
مهمتك اختبار قدرة الخريج على الفصل الصحيح بين القواعد البرمجية الثابتة والذكاء الاصطناعي، وتصميم خطوط معالجة (Pipelines) أو عقود مخرجات مهيكلة (JSON Schemas) وآليات تقييم ومنع الهلوسة باستخدام Python أو TypeScript أو توصيف معماري منظم.`,
      rubric_criteria: `توزيع الـ 100 درجة لتخصص AI & Data:
1. دقة المعمارية وفصل المنطق الحتمي عن الـ AI: 35 درجة.
2. سلامة معالجة البيانات أو عقد المخرج (Schema & Validation): 25 درجة.
3. معالجة الإخفاقات والهلوسات وقياس الجودة (Evaluation & Fallback): 25 درجة.
4. الدفاع التقني الفوري عن القرارات المعمارية (60 ثانية): 15 درجة.`,
      created_at: daysAgo(20),
    },
  ];

  const tasks_bank: TaskItem[] = [
    {
      id: 'task_web_fallback_1',
      specialization_id: 'spec_web_dev',
      topic_tag: 'cart_pricing_dedup',
      title: 'بناء محرك تسعير سلة مشتريات مع دمج المنتجات المكررة وكوبونات الخصم',
      description:
        'تحتاج منصة تجارة إلكترونية إلى دالة موثوقة بالـ JavaScript/TypeScript تستقبل مصفوفة عناصر سلة مشتريات (قد تحتوي على نفس المنتج مكرراً أكثر من مرة) مع كود خصم اختياري، وتُعيد ملخص الفاتورة النهائية بدقة عالية دون أخطاء عشرية.',
      requirements: [
        'دمج العناصر التي تحمل نفس المعرف (productId) بجمع كمياتها بدلاً من تكرارها.',
        'تجاهل أي عنصر كميته أقل من أو تساوي 0 أو سعره سالب، مع تسجيل تنبيه في مصفوفة warnings.',
        'تطبيق كوبون "SAVE15" لخصم 15% فقط إذا تجاوز المجموع الفرعي 200، وكوبون "FLAT30" لخصم ثابت 30 بشرط ألا يقل الإجمالي النهائي عن 0.',
        'تقريب جميع القيم المالية لمنزلتين عشريتين (مثل 149.95) وإرجاع كائن منظم يحتوي على items و subtotal و discount و total و warnings.',
      ],
      starter_code: `// اكتب دالة calculateCartSummary بحيث تحقق كافة المتطلبات والحالات الحدية
function calculateCartSummary(rawItems, couponCode = null) {
  // TODO: التحقق من صحة المدخلات ودمج العناصر المكررة وحساب الخصم
  return {
    items: [],
    subtotal: 0,
    discount: 0,
    total: 0,
    warnings: []
  };
}`,
      difficulty: 'Junior',
      is_fallback: true,
    },
    {
      id: 'task_web_fallback_2',
      specialization_id: 'spec_web_dev',
      topic_tag: 'api_rate_limiter_window',
      title: 'تنفيذ محدّد معدل الطلبات (Sliding Window Rate Limiter) لحماية API',
      description:
        'لتأمين نقطة نهاية تسجيل الدخول من الهجمات الآلية، صمّم كلاس أو دالة في JavaScript/TypeScript تتتبع طلبات كل مستخدم (userId) خلال نافذة زمنية متحركة (Sliding Window) وتقرر السماح بالطلب أو رفضه مع إرجاع الوقت المتبقي للمحاولة.',
      requirements: [
        'قبول إعدادات maxRequests (الحد الأقصى للطلبات) و windowMs (مدة النافذة بالملي ثانية).',
        'تنظيف الطوابع الزمنية المنتهية الصلاحية تلقائياً قبل فحص الحد الأقصى لمنع تسرب الذاكرة.',
        'إرجاع كائن { allowed: boolean, remaining: number, retryAfterMs: number } لكل طلب.',
        'معالجة الحالات الحدية: userId فارغ، قيم maxRequests غير صالحة، وتعدد المستخدمين بالتوازي.',
      ],
      starter_code: `// نفّذ محدّد معدل الطلبات بالنافذة الزمنية المتحركة
class SlidingWindowLimiter {
  constructor(maxRequests = 5, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.store = new Map();
  }

  checkRequest(userId, nowMs = Date.now()) {
    // TODO: أكمل المنطق مع معالجة الحالات الحدية
  }
}`,
      difficulty: 'Mid-Junior',
      is_fallback: true,
    },
    {
      id: 'task_web_fallback_3',
      specialization_id: 'spec_web_dev',
      topic_tag: 'async_retry_batch_queue',
      title: 'معالج دفعات غير متزامن مع إعادة المحاولة التلقائية (Async Batch Processor)',
      description:
        'عند مزامنة بيانات الطلبات مع خدمة خارجية قد تتعرض لانقطاعات لحظية، نحتاج دالة غير متزامنة (async) تعالج قائمة مهام بحد أقصى للتوازي (concurrency limit) وتعيد محاولة المهمة الفاشلة حتى عدد محدد من المرات.',
      requirements: [
        'تنفيذ الدالة async function processWithRetry(items, workerFn, options) بحد توازي افتراضي 3 وعدد محاولات 2.',
        'عدم إيقاف بقية العناصر إذا فشل عنصر واحد بعد استنفاد محاولاته؛ بل تسجيله في قائمة failed مع سبب الخطأ.',
        'إرجاع { succeeded: Array<{ item, result }>, failed: Array<{ item, error }> } مع الحفاظ على بيانات كل عنصر.',
        'معالجة المصفوفة الفارغة، والتحقق من أن workerFn دالة صالحة.',
      ],
      starter_code: `// اكتب معالج الدفعات غير المتزامن مع إعادة المحاولة
async function processWithRetry(items, workerFn, { concurrency = 3, maxRetries = 2 } = {}) {
  // TODO: أكمل تنفيذ المعالج مع معالجة الأخطاء والحالات الحدية
  return { succeeded: [], failed: [] };
}`,
      difficulty: 'Mid-Junior',
      is_fallback: true,
    },
    {
      id: 'task_uiux_fallback_1',
      specialization_id: 'spec_ui_ux',
      topic_tag: 'rtl_checkout_error_recovery',
      title: 'تصميم مواصفات تدفق الدفع العربي (RTL) ومعالجة فشل البطاقة دون فقدان البيانات',
      description:
        'اكتب مواصفة تصميمية وتفاعلية متكاملة لشاشة إتمام الطلب في تطبيق عربي بحيث تقلّل معدل التخلي عن السلة عند حدوث أخطاء في بيانات الدفع أو بطء الشبكة.',
      requirements: [
        'تحديد خطوات التدفق (User Flow) من السلة حتى التأكيد بأقل عدد حقول ممكنة.',
        'توصيف الحالات الأربع للواجهة: التحميل (Loading)، الفراغ (Empty)، الخطأ (Error Recovery)، والنجاح.',
        'تحديد معايير إمكانية الوصول (تباين WCAG AA، رسائل خطأ مقروءة لقارئات الشاشة، ومحاذاة RTL للأرقام وتاريخ البطاقة).',
        'توضيح آلية الحفاظ على مدخلات المستخدم عند فشل الاتصال.',
      ],
      starter_code: `# مواصفة تجربة المستخدم — شاشة إتمام الطلب (RTL)
## 1. تدفق المستخدم (User Flow)
- الخطوة 1:

## 2. حالات الواجهة ومعالجة الأخطاء
- حالة التحميل:
- حالة فشل الدفع:

## 3. ضوابط إمكانية الوصول والـ RTL
- `,
      difficulty: 'Junior',
      is_fallback: true,
    },
    {
      id: 'task_ai_fallback_1',
      specialization_id: 'spec_ai_eng',
      topic_tag: 'structured_invoice_extraction_guardrails',
      title: 'تصميم خط استخراج بيانات فواتير بضمانات منع الهلوسة والتحقق الحتمي',
      description:
        'صمّم معمارية وكوداً أولياً لنظام يستخرج بيانات الفواتير (رقم الفاتورة، التاريخ، المجموع، الضريبة) باستخدام نموذج لغوي مع طبقة تحقق برمجية حتمية تكتشف أي تعارض حسابي قبل حفظ البيانات.',
      requirements: [
        'تعريف JSON Schema صارم للحقول المطلوبة مع أنواع البيانات والقيود.',
        'الفصل الواضح بين مهمة النموذج اللغوي (الاستخراج) ومهمة الكود الحتمي (التحقق الحسابي subtotal + tax === total).',
        'تحديد استراتيجية إعادة المحاولة (Retry) والوضع الاحتياطي (Human Review Queue) عند تعارض الأرقام.',
        'كتابة مثال برمجي أو pseudocode منظم لطبقة التحقق.',
      ],
      starter_code: `// صمّم عقد JSON Schema ودالة التحقق الحتمي للفاتورة
const invoiceSchema = {
  // TODO: حدد الحقول الإلزامية والأنواع
};

function validateExtractedInvoice(extracted) {
  // TODO: تحقق من المعادلة الحسابية ومنع القيم السالبة أو الناقصة
}`,
      difficulty: 'Mid-Junior',
      is_fallback: true,
    },
  ];

  const candidates: Candidate[] = [
    {
      id: 'cand_moeen',
      full_name: 'معين العباسي',
      university_major: 'تقنية المعلومات — تطوير واجهات وخلفيات',
      selected_specialization_id: 'spec_web_dev',
      city: 'صنعاء، اليمن',
      created_at: daysAgo(2),
    },
    {
      id: 'cand_sarah',
      full_name: 'سارة الحربي',
      university_major: 'علوم الحاسب الآلي',
      selected_specialization_id: 'spec_web_dev',
      city: 'جدة، السعودية',
      created_at: daysAgo(3),
    },
    {
      id: 'cand_khaled',
      full_name: 'خالد المنصور',
      university_major: 'هندسة البرمجيات',
      selected_specialization_id: 'spec_web_dev',
      city: 'الرياض، السعودية',
      created_at: daysAgo(1),
    },
    {
      id: 'cand_tariq',
      full_name: 'طارق العتيبي',
      university_major: 'نظم المعلومات الإدارية',
      selected_specialization_id: 'spec_web_dev',
      city: 'الدمام، السعودية',
      created_at: daysAgo(1),
    },
  ];

  const candidate_attempts: CandidateAttempt[] = [
    {
      id: 'att_sarah_1',
      candidate_id: 'cand_sarah',
      specialization_id: 'spec_web_dev',
      task_id: 'task_web_fallback_2',
      task_title: 'تنفيذ محدّد معدل الطلبات (Sliding Window Rate Limiter) لحماية API',
      topic_tag: 'api_rate_limiter_window',
      submitted_solution: `class SlidingWindowLimiter {
  constructor(maxRequests = 5, windowMs = 60000) {
    if (maxRequests <= 0 || windowMs <= 0) {
      throw new Error('Invalid limiter configuration');
    }
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.store = new Map();
  }

  checkRequest(userId, nowMs = Date.now()) {
    if (!userId || typeof userId !== 'string') {
      return { allowed: false, remaining: 0, retryAfterMs: 0 };
    }
    const windowStart = nowMs - this.windowMs;
    const timestamps = (this.store.get(userId) || []).filter((t) => t > windowStart);

    if (timestamps.length >= this.maxRequests) {
      const oldest = timestamps[0];
      const retryAfterMs = Math.max(0, oldest + this.windowMs - nowMs);
      this.store.set(userId, timestamps);
      return { allowed: false, remaining: 0, retryAfterMs };
    }

    timestamps.push(nowMs);
    this.store.set(userId, timestamps);
    return {
      allowed: true,
      remaining: this.maxRequests - timestamps.length,
      retryAfterMs: 0,
    };
  }
}`,
      paste_attempts_blocked: 0,
      tab_switches_count: 0,
      integrity_level: 'عالية',
      defense_question:
        'في سطر حساب retryAfterMs استخدمت oldest + this.windowMs - nowMs، ماذا يحدث لو كان المصفوفة timestamps غير مرتبة زمنياً؟',
      defense_answer:
        'لأنني أضيف الطوابع الزمنية بترتيب تصاعدي عبر push(nowMs) فالأول دائماً هو الأقدم، لكن في حالة تمرير nowMs مخصص باختبارات غير مرتبة الأفضل استخدام Math.min(...timestamps) أو إبقاء المصفوفة مرتبة.',
      defense_time_used_sec: 34,
      skill_score: 92,
      status: 'passed',
      strengths: [
        'تحقق مبكر من صحة إعدادات الـ constructor ومنع القيم الصفرية والسالبة.',
        'تنظيف فوري للطلبات المنتهية من الذاكرة قبل الفحص باستخدام Map.',
        'إجابة دفاع دقيقة أظهرت فهماً عميقاً لافتراض ترتيب الطوابع الزمنية والحالة الحدية.',
      ],
      gaps: [
        'يمكن إضافة آلية تنظيف دوري للمستخدمين الخاملين (Inactive Keys) لمنع تضخم الـ Map على المدى الطويل.',
      ],
      code_review_notes:
        'تنفيذ هندسي متماسك ونظيف يعكس جاهزية عالية لمهام الـ Backend الفعلية دون الحاجة لإشراف مكثف.',
      defense_assessment:
        'ممتاز — أثبتت المرشحة استيعاباً كاملاً للخوارزمية وقدرة فورية على رصد الحالة الحدية للـ timestamps غير المرتبة.',
      remedial_plan: null,
      remedial_days: 0,
      locked_until: null,
      ai_fit_summary:
        'سارة الحربي مرشحة متقدمة في تطوير الويب (92/100) بموثوقية عالية، أظهرت قدرة إنتاجية في تصميم خوارزميات حماية الـ API ومعالجة الحالات الحدية بنظافة كود عالية، وأثبتت فهمها الكامل خلال الدفاع الفوري.',
      recommended_interview_focus:
        'مناقشة تصميم الأنظمة الموزعة باستخدام Redis لتوسيع الـ Rate Limiter عبر عدة خوادم.',
      is_shortlisted_by_company: true,
      evaluation_duration_sec: 11,
      is_fallback_mode: false,
      created_at: daysAgo(3),
    },
    {
      id: 'att_moeen_1',
      candidate_id: 'cand_moeen',
      specialization_id: 'spec_web_dev',
      task_id: 'task_web_fallback_1',
      task_title: 'بناء محرك تسعير سلة مشتريات مع دمج المنتجات المكررة وكوبونات الخصم',
      topic_tag: 'cart_pricing_dedup',
      submitted_solution: `function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculateCartSummary(rawItems, couponCode = null) {
  const warnings = [];
  if (!Array.isArray(rawItems)) {
    return { items: [], subtotal: 0, discount: 0, total: 0, warnings: ['المدخلات يجب أن تكون مصفوفة'] };
  }

  const merged = new Map();
  for (const item of rawItems) {
    if (!item || !item.productId || item.quantity <= 0 || item.price < 0) {
      warnings.push(\`تم تجاهل عنصر غير صالح: \${item?.productId || 'unknown'}\`);
      continue;
    }
    const existing = merged.get(item.productId);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      merged.set(item.productId, { ...item });
    }
  }

  const items = Array.from(merged.values());
  const subtotal = roundMoney(items.reduce((sum, i) => sum + i.price * i.quantity, 0));

  let discount = 0;
  if (couponCode === 'SAVE15' && subtotal > 200) {
    discount = roundMoney(subtotal * 0.15);
  } else if (couponCode === 'FLAT30') {
    discount = Math.min(subtotal, 30);
  }

  const total = roundMoney(Math.max(0, subtotal - discount));
  return { items, subtotal, discount, total, warnings };
}`,
      paste_attempts_blocked: 0,
      tab_switches_count: 0,
      integrity_level: 'عالية',
      defense_question:
        'لماذا أضفت Number.EPSILON داخل دالة roundMoney بدلاً من الاكتفاء بـ toFixed(2)؟',
      defense_answer:
        'لأن toFixed تعيد نصاً (String) وقد تسبب مشاكل في جمع الأرقام لاحقاً، بينما Number.EPSILON تعالج أخطاء التمثيل الثنائي للأرقام العشرية مثل 1.005 عند الضرب في 100 والتقريب.',
      defense_time_used_sec: 41,
      skill_score: 86,
      status: 'passed',
      strengths: [
        'استخدام Map لدمج المنتجات المكررة بكفاءة زمنية O(n) دون تعديل الكائن الأصلي.',
        'معالجة دقيقة للتقريب المالي عبر دالة مساعدة roundMoney ومنع الإجمالي السالب.',
        'توثيق واضح للعناصر المستبعدة داخل مصفوفة warnings.',
      ],
      gaps: [
        'لم يتم التحقق من حالة تكرار نفس المنتج بسعر مختلف، أو حالة عدم تطابق نوع price/quantity مع الأرقام (NaN).',
      ],
      code_review_notes:
        'حل عملي متزن وقابل للنشر، يعكس فهماً ممتازاً لتفاصيل معالجة البيانات المالية في JavaScript.',
      defense_assessment:
        'قوي جداً — أوضح المرشح بدقة سبب اختيار المعالجة الرقمية وتجنب إرجاع النصوص من toFixed.',
      remedial_plan: null,
      remedial_days: 0,
      locked_until: null,
      ai_fit_summary:
        'معين العباسي خريج تقنية معلومات أثبت كفاءة عملية متقدمة (86/100) بموثوقية كاملة، متميز في كتابة منطق معالجة البيانات والـ JavaScript النظيف وتجاوز سؤال الدفاع التقني بثقة عالية، ما يجعله جاهزاً فوراً لمهام تطوير الواجهات والخلفيات.',
      recommended_interview_focus:
        'سؤاله حول كيفية التعامل مع تضارب أسعار المنتجات وتوحيد العملات في أنظمة التجارة الإلكترونية.',
      is_shortlisted_by_company: false,
      evaluation_duration_sec: 9,
      is_fallback_mode: false,
      created_at: daysAgo(2),
    },
    {
      id: 'att_khaled_1',
      candidate_id: 'cand_khaled',
      specialization_id: 'spec_web_dev',
      task_id: 'task_web_fallback_3',
      task_title: 'معالج دفعات غير متزامن مع إعادة المحاولة التلقائية (Async Batch Processor)',
      topic_tag: 'async_retry_batch_queue',
      submitted_solution: `async function processWithRetry(items, workerFn, { concurrency = 3, maxRetries = 2 } = {}) {
  const succeeded = [];
  const failed = [];
  if (!Array.isArray(items) || typeof workerFn !== 'function') {
    return { succeeded, failed };
  }

  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);
    await Promise.all(
      chunk.map(async (item) => {
        let attempts = 0;
        while (attempts <= maxRetries) {
          try {
            const result = await workerFn(item);
            succeeded.push({ item, result });
            return;
          } catch (err) {
            attempts++;
            if (attempts > maxRetries) {
              failed.push({ item, error: err?.message || 'Unknown error' });
            }
          }
        }
      })
    );
  }
  return { succeeded, failed };
}`,
      paste_attempts_blocked: 0,
      tab_switches_count: 1,
      integrity_level: 'متوسطة',
      defense_question:
        'استخدمت تقسيم الدفعات عبر chunk مع Promise.all؛ ما الفرق بين هذا الأسلوب وبين Worker Pool حقيقي لو كانت مهمة واحدة في الدفعة بطيئة جداً؟',
      defense_answer:
        'في Promise.all لكل دفعة ستنتظر الدفعة التالية حتى تنتهي أبطأ مهمة في الدفعة الحالية، بينما Worker Pool يسمح ببدء المهمة التالية فوراً عند فراغ أي مسار.',
      defense_time_used_sec: 48,
      skill_score: 70,
      status: 'passed',
      strengths: [
        'التحقق الأساسي من صحة المصفوفة ودالة المعالجة.',
        'آلية retry واضحة تفصل بين المهام الناجحة والفاشلة دون إسقاط الدفعة كاملة.',
      ],
      gaps: [
        'التقسيم بدفعات ثابتة (chunking) يقلل استغلال التوازي عند تفاوت أزمنة التنفيذ.',
        'عدم التحقق من حالة concurrency <= 0 مما قد يسبب حلقة لا نهائية.',
      ],
      code_review_notes:
        'حقق الحد الأدنى المطلوب للتأهيل (70/100) بحل عملي يعمل لمعظم الحالات، لكنه يحتاج تعزيزاً في إدارة الحالات الحدية للأداء.',
      defense_assessment:
        'جيد — أدرك المرشح محدودية Promise.all مقارنة بـ Worker Pool عند طرح السؤال.',
      remedial_plan: null,
      remedial_days: 0,
      locked_until: null,
      ai_fit_summary: null,
      recommended_interview_focus: null,
      is_shortlisted_by_company: false,
      evaluation_duration_sec: 12,
      is_fallback_mode: false,
      created_at: daysAgo(1),
    },
    {
      id: 'att_tariq_1',
      candidate_id: 'cand_tariq',
      specialization_id: 'spec_web_dev',
      task_id: 'task_web_fallback_1',
      task_title: 'بناء محرك تسعير سلة مشتريات مع دمج المنتجات المكررة وكوبونات الخصم',
      topic_tag: 'cart_pricing_dedup',
      submitted_solution: `function calculateCartSummary(rawItems, couponCode) {
  let subtotal = 0;
  for (let i = 0; i < rawItems.length; i++) {
    subtotal += rawItems[i].price * rawItems[i].quantity;
  }
  let discount = 0;
  if (couponCode == 'SAVE15') {
    discount = subtotal * 0.15;
  }
  return {
    items: rawItems,
    subtotal,
    discount,
    total: subtotal - discount,
    warnings: []
  };
}`,
      paste_attempts_blocked: 1,
      tab_switches_count: 1,
      integrity_level: 'متوسطة',
      defense_question:
        'كيف يتصرف الكود الحالي لو كان المنتج مكرراً في المصفوفة أو كان السعر سالباً؟',
      defense_answer:
        'الكود حالياً يجمع المبالغ مباشرة ولم أضف شرط الدمج أو التحقق من القيم السالبة لضيق الوقت.',
      defense_time_used_sec: 39,
      skill_score: 54,
      status: 'failed',
      strengths: [
        'فهم أساسي لهيكل الدالة وحساب المجموع البسيط.',
        'صراحة ووضوح في الإقرار بالثغرات خلال سؤال الدفاع.',
      ],
      gaps: [
        'عدم تنفيذ دمج العناصر المكررة باستخدام Map أو كائن تجميع.',
        'غياب التحقق من الحالات الحدية (الكميات الصفرية/السالبة والمصفوفات الفارغة).',
        'تطبيق كوبون SAVE15 دون شرط تجاوز المجموع 200، وعدم دعم كوبون FLAT30.',
      ],
      code_review_notes:
        'الحل غير مكتمل وظيفياً ويفتقد لمعالجة الحالات الحدية الأساسية؛ يُنصح بإكمال المسار العلاجي المكثف لمدة 5 أيام قبل إعادة الاختبار.',
      defense_assessment:
        'مقبول جزئياً — أدرك القصور لكن لم يطرح معالجة فورية.',
      remedial_plan: [
        {
          day_range: 'اليوم 1-2',
          topic: 'تجميع البيانات ومنع التكرار باستخدام Map و Reduce',
          action_task:
            'بناء دالة تدمج قائمة فواتير مكررة وتحسب الإجمالي مع معالجة الكائنات الناقصة.',
          resource_hint: 'MDN Web Docs — Map & Array.prototype.reduce',
        },
        {
          day_range: 'اليوم 3-4',
          topic: 'البرمجة الدفاعية ومعالجة الحالات الحدية (Defensive Coding)',
          action_task:
            'كتابة 10 اختبارات وحدوية تغطي المدخلات الفارغة، القيم السالبة، والكسور العشرية.',
          resource_hint: 'JavaScript.info — Error Handling & Number Precision',
        },
        {
          day_range: 'اليوم 5',
          topic: 'مراجعة الشروط المركبة وتنفيذ محاكاة اختبار بوقت محدد (30 دقيقة)',
          action_task:
            'حل تمرين تسعير متكامل بشروط متعددة دون نسخ ولصق والتحقق من كل شرط.',
          resource_hint: 'تطبيق عملي ذاتي بمؤقت 30 دقيقة',
        },
      ],
      remedial_days: 5,
      locked_until: daysFromNow(5),
      ai_fit_summary: null,
      recommended_interview_focus: null,
      is_shortlisted_by_company: false,
      evaluation_duration_sec: 10,
      is_fallback_mode: false,
      created_at: daysAgo(1),
    },
  ];

  return {
    specializations,
    candidates,
    tasks_bank,
    candidate_attempts,
  };
}

class JisrDatabase {
  private memoryFallback: JisrDatabaseSchema | null = null;

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  }

  public load(): JisrDatabaseSchema {
    if (!this.isBrowser()) {
      if (!this.memoryFallback) {
        this.memoryFallback = createSeedDatabase();
      }
      return this.memoryFallback;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedDatabase();
        this.save(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw) as JisrDatabaseSchema;
      if (
        !parsed ||
        !Array.isArray(parsed.specializations) ||
        !Array.isArray(parsed.candidates) ||
        !Array.isArray(parsed.tasks_bank) ||
        !Array.isArray(parsed.candidate_attempts)
      ) {
        const seeded = createSeedDatabase();
        this.save(seeded);
        return seeded;
      }
      return parsed;
    } catch {
      const seeded = createSeedDatabase();
      this.save(seeded);
      return seeded;
    }
  }

  public save(data: JisrDatabaseSchema): void {
    this.memoryFallback = data;
    if (this.isBrowser()) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Ignore storage quota errors gracefully
      }
    }
  }

  public resetDatabase(): JisrDatabaseSchema {
    const seeded = createSeedDatabase();
    this.save(seeded);
    return seeded;
  }

  // --- Specializations CRUD ---
  public getSpecializations(): Specialization[] {
    return this.load().specializations;
  }

  public getSpecializationById(id: string): Specialization | undefined {
    return this.load().specializations.find((s) => s.id === id);
  }

  public upsertSpecialization(spec: Specialization): JisrDatabaseSchema {
    const db = this.load();
    const idx = db.specializations.findIndex((s) => s.id === spec.id);
    if (idx >= 0) {
      db.specializations[idx] = spec;
    } else {
      db.specializations.push(spec);
    }
    this.save(db);
    return db;
  }

  public toggleSpecializationActive(id: string): JisrDatabaseSchema {
    const db = this.load();
    db.specializations = db.specializations.map((s) =>
      s.id === id ? { ...s, is_active: !s.is_active } : s
    );
    this.save(db);
    return db;
  }

  // --- Candidates CRUD ---
  public findOrCreateCandidate(input: {
    full_name: string;
    university_major: string;
    city: string;
    selected_specialization_id: string;
  }): { candidate: Candidate; db: JisrDatabaseSchema } {
    const db = this.load();
    const normalizedName = input.full_name.trim().toLowerCase();
    const existing = db.candidates.find(
      (c) => c.full_name.trim().toLowerCase() === normalizedName
    );

    if (existing) {
      const updated: Candidate = {
        ...existing,
        university_major: input.university_major.trim(),
        city: input.city.trim(),
        selected_specialization_id: input.selected_specialization_id,
      };
      db.candidates = db.candidates.map((c) =>
        c.id === existing.id ? updated : c
      );
      this.save(db);
      return { candidate: updated, db };
    }

    const created: Candidate = {
      id: `cand_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      full_name: input.full_name.trim(),
      university_major: input.university_major.trim(),
      selected_specialization_id: input.selected_specialization_id,
      city: input.city.trim(),
      created_at: new Date().toISOString(),
    };

    db.candidates.push(created);
    this.save(db);
    return { candidate: created, db };
  }

  // --- Tasks Bank ---
  public addTask(task: TaskItem): JisrDatabaseSchema {
    const db = this.load();
    const exists = db.tasks_bank.some((t) => t.id === task.id);
    if (!exists) {
      db.tasks_bank.push(task);
      this.save(db);
    }
    return db;
  }

  // --- Candidate Attempts ---
  public addAttempt(attempt: CandidateAttempt): JisrDatabaseSchema {
    const db = this.load();
    db.candidate_attempts.unshift(attempt);
    this.save(db);
    return db;
  }

  public updateAttempt(
    attemptId: string,
    patch: Partial<CandidateAttempt>
  ): JisrDatabaseSchema {
    const db = this.load();
    db.candidate_attempts = db.candidate_attempts.map((a) =>
      a.id === attemptId ? { ...a, ...patch } : a
    );
    this.save(db);
    return db;
  }

  /**
   * Demo Fast-Forward helper for Hackathon Judges:
   * Expires the retake lock on a failed attempt so the evaluator can verify
   * immediate non-repeating task regeneration.
   */
  public fastForwardRetakeLock(attemptId: string): JisrDatabaseSchema {
    const pastIso = new Date(Date.now() - 60_000).toISOString();
    return this.updateAttempt(attemptId, { locked_until: pastIso });
  }

  public getPreviousTopicTagsForCandidate(
    candidateId: string,
    specializationId: string
  ): string[] {
    const db = this.load();
    return Array.from(
      new Set(
        db.candidate_attempts
          .filter(
            (a) =>
              a.candidate_id === candidateId &&
              a.specialization_id === specializationId
          )
          .map((a) => a.topic_tag)
      )
    );
  }
}

export const jisrDb = new JisrDatabase();
