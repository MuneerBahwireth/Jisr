import type {
  AssessmentQuestion,
  CandidateProfile,
  GradedQuestion,
  GradedResult,
  JisrDomain,
  JisrOpportunity,
  LearningStep,
  PublicAttempt,
  AssessmentAttempt,
} from '@/src/types/jisrPlatform';

export function normalizeQuestionText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\s\p{P}]/gu, '')
    .toLowerCase();
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function gradeAssessment(
  attemptId: string,
  domain: string,
  questions: AssessmentQuestion[],
  answers: Record<number, number>
): GradedResult {
  const results: GradedQuestion[] = questions.map((q, i) => {
    const selected = answers[i] ?? null;
    return {
      ...q,
      selected,
      correctAnswer: q.correct,
      isCorrect: selected === q.correct,
    };
  });

  const correctCount = results.filter((q) => q.isCorrect).length;
  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const gaps = [...new Set(results.filter((q) => !q.isCorrect).map((q) => q.topic))];

  return {
    attemptId,
    domain,
    score,
    qualified: score >= 70,
    gaps,
    results,
  };
}

export function makeLearningPathSteps(
  domain: JisrDomain,
  assessment: GradedResult
): LearningStep[] {
  const topics = assessment.gaps.length ? assessment.gaps : domain.topics.slice(0, 2);

  return [
    ...topics.map((topic, i) => ({
      id: `learn-${i}`,
      title: `طوّر مهارتك في ${topic}`,
      description:
        assessment.results.find((q) => !q.isCorrect && q.topic === topic)?.learningTip ||
        `راجع أساسيات ${topic}، دوّن المفاهيم التي تحتاج إلى تحسين، ثم حلّ ثلاثة تمارين تطبيقية.`,
      duration: '45 دقيقة',
      kind: 'تعلّم وتطبيق',
      url: domain.resource,
      resourceName: domain.resourceName,
    })),
    {
      id: 'project',
      title: 'حوّل تعلّمك إلى مشروع',
      description: domain.project,
      duration: '3 ساعات',
      kind: 'مشروع عملي',
      url: domain.resource,
      resourceName: domain.resourceName,
    },
    {
      id: 'retest',
      title: 'اختبر تقدّمك من جديد',
      description:
        'أعد التقييم بأسئلة مختلفة. الوصول إلى 70 أو أكثر يؤهلك للظهور للشركات في هذا المجال بعد تفعيل مشاركة ملفك.',
      duration: '15 دقيقة',
      kind: 'تقييم جديد',
    },
  ];
}

export function selectFallbackQuestions(
  bank: AssessmentQuestion[],
  previousTexts: string[],
  previousIds: string[],
  count = 10
): AssessmentQuestion[] {
  const usedTexts = new Set(previousTexts.map(normalizeQuestionText));
  const usedIds = new Set(previousIds);

  let pool = bank.filter(
    (q) => !usedTexts.has(normalizeQuestionText(q.text)) && !usedIds.has(q.id)
  );

  // If the user has exhausted unique questions in the fallback bank, allow recycling from the full bank cleanly
  if (pool.length < count) {
    pool = [...bank];
  }

  return shuffleArray(pool)
    .slice(0, count)
    .map((q) => {
      const order = shuffleArray([0, 1, 2, 3]);
      return {
        ...q,
        options: order.map((idx) => q.options[idx]),
        correct: order.indexOf(q.correct),
      };
    });
}

export function toPublicAttempt(attempt: AssessmentAttempt): PublicAttempt {
  return {
    id: attempt.id,
    domain: attempt.domain,
    status: attempt.status,
    score: attempt.score,
    source: attempt.source,
    created_at: attempt.created_at,
    answers: attempt.answers,
    questions: attempt.questions.map(({ id, text, options, topic }) => ({
      id,
      text,
      options,
      topic,
    })),
  };
}

export function filterOpportunities(
  opportunities: JisrOpportunity[],
  domains: JisrDomain[],
  opts: {
    savedOnly?: boolean;
    bookmarks?: string[];
    domain?: string;
    type?: string;
    mode?: string;
    search?: string;
  }
): JisrOpportunity[] {
  const q = (opts.search || '').trim().toLowerCase();

  return opportunities.filter((o) => {
    if (opts.savedOnly && !(opts.bookmarks || []).includes(String(o.id))) {
      return false;
    }
    if (opts.domain && o.domain !== opts.domain) {
      return false;
    }
    if (opts.type && o.type !== opts.type) {
      return false;
    }
    if (opts.mode && o.mode !== opts.mode) {
      return false;
    }
    if (q) {
      const domainLabel = domains.find((d) => d.id === o.domain)?.name || o.domain;
      const haystack = [o.title, o.company, ...(o.tags || []), o.location, domainLabel];
      if (!haystack.some((t) => t.toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });
}

export function filterQualifiedCandidates(
  candidates: CandidateProfile[],
  opts: {
    domain?: string;
    q?: string;
    minScore?: number;
    onlyShortlisted?: boolean;
  }
): CandidateProfile[] {
  const min = Math.max(70, Math.min(100, Number(opts.minScore) || 70));
  const query = (opts.q || '').trim().toLowerCase();

  return candidates
    .filter((c) => c.score >= min)
    .filter((c) => !opts.domain || c.domain === opts.domain)
    .filter((c) => !opts.onlyShortlisted || c.shortlisted)
    .filter((c) => {
      if (!query) return true;
      return [c.name, c.major, c.city, c.bio].some((field) =>
        (field || '').toLowerCase().includes(query)
      );
    })
    .sort((a, b) => b.score - a.score);
}
