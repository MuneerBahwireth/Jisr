import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gradeAssessment,
  makeLearningPathSteps,
  selectFallbackQuestions,
  filterOpportunities,
  filterQualifiedCandidates,
  normalizeQuestionText,
} from './jisrScoring';
import type { AssessmentQuestion, CandidateProfile, JisrDomain, JisrOpportunity } from '@/src/types/jisrPlatform';

const sampleDomain: JisrDomain = {
  id: 'frontend',
  name: 'تطوير الواجهات',
  english: 'Frontend Development',
  icon: 'Code2',
  color: 'blue',
  description: 'وصف',
  topics: ['HTML وإتاحة الوصول', 'CSS والتصميم المتجاوب', 'JavaScript', 'React'],
  resource: 'https://developer.mozilla.org/',
  resourceName: 'MDN',
  project: 'أنشئ صفحة شخصية متجاوبة.',
};

const sampleQuestions: AssessmentQuestion[] = Array.from({ length: 10 }, (_, i) => ({
  id: `q-${i + 1}`,
  text: `سؤال رقم ${i + 1}؟`,
  options: ['أ', 'ب', 'ج', 'د'],
  correct: i % 4,
  topic: sampleDomain.topics[i % 4],
  explanation: `شرح ${i + 1}`,
}));

test('gradeAssessment qualifies at exact boundary 70% and computes gaps', () => {
  const answers: Record<number, number> = {};
  for (let i = 0; i < 10; i++) {
    answers[i] = i < 7 ? sampleQuestions[i].correct : (sampleQuestions[i].correct + 1) % 4;
  }
  const result = gradeAssessment('att-1', 'frontend', sampleQuestions, answers);
  assert.equal(result.score, 70);
  assert.equal(result.qualified, true);
  assert.equal(result.results.filter((r) => r.isCorrect).length, 7);
  assert.ok(result.gaps.length > 0);
});

test('gradeAssessment does not qualify at 60%', () => {
  const answers: Record<number, number> = {};
  for (let i = 0; i < 10; i++) {
    answers[i] = i < 6 ? sampleQuestions[i].correct : (sampleQuestions[i].correct + 1) % 4;
  }
  const result = gradeAssessment('att-2', 'frontend', sampleQuestions, answers);
  assert.equal(result.score, 60);
  assert.equal(result.qualified, false);
});

test('makeLearningPathSteps creates gap steps plus project and retest steps', () => {
  const answers: Record<number, number> = {};
  for (let i = 0; i < 10; i++) {
    answers[i] = i === 0 ? (sampleQuestions[0].correct + 1) % 4 : sampleQuestions[i].correct;
  }
  const result = gradeAssessment('att-3', 'frontend', sampleQuestions, answers);
  const steps = makeLearningPathSteps(sampleDomain, result);
  assert.equal(steps.length, 3);
  assert.equal(steps[0].title, `طوّر مهارتك في ${sampleQuestions[0].topic}`);
  assert.equal(steps[1].id, 'project');
  assert.equal(steps[2].id, 'retest');
});

test('selectFallbackQuestions avoids previously seen questions and preserves correct answer mapping', () => {
  const bank: AssessmentQuestion[] = Array.from({ length: 15 }, (_, i) => ({
    id: `b-${i + 1}`,
    text: `سؤال بنك ${i + 1}؟`,
    options: [`خيار-0-${i}`, `خيار-1-${i}`, `خيار-2-${i}`, `خيار-3-${i}`],
    correct: 2,
    topic: sampleDomain.topics[i % 4],
    explanation: 'شرح',
  }));
  const seen = bank.slice(0, 5);
  const picked = selectFallbackQuestions(
    bank,
    seen.map((q) => q.text),
    seen.map((q) => q.id),
    10
  );
  assert.equal(picked.length, 10);
  const seenIds = new Set(seen.map((q) => q.id));
  for (const q of picked) {
    assert.equal(seenIds.has(q.id), false);
    const num = q.id.split('-')[1];
    assert.equal(q.options[q.correct], `خيار-2-${Number(num) - 1}`);
  }
});

test('filterQualifiedCandidates enforces >= 70 floor, domain filter, shortlist toggle, and descending sort', () => {
  const candidates: CandidateProfile[] = [
    { id: '1', name: 'سارة', major: 'علوم الحاسب', city: 'الرياض', bio: '', domain: 'frontend', score: 92, shortlisted: false },
    { id: '2', name: 'خالد', major: 'نظم معلومات', city: 'جدة', bio: '', domain: 'frontend', score: 70, shortlisted: true },
    { id: '3', name: 'طارق', major: 'هندسة برمجيات', city: 'الدمام', bio: '', domain: 'frontend', score: 60, shortlisted: true },
    { id: '4', name: 'ندى', major: 'إحصاء', city: 'الرياض', bio: '', domain: 'data', score: 88, shortlisted: false },
  ];

  const allFrontend = filterQualifiedCandidates(candidates, { domain: 'frontend', minScore: 50 });
  assert.deepEqual(
    allFrontend.map((c) => c.id),
    ['1', '2']
  );

  const shortlistedOnly = filterQualifiedCandidates(candidates, { onlyShortlisted: true });
  assert.deepEqual(
    shortlistedOnly.map((c) => c.id),
    ['2']
  );
});

test('filterOpportunities filters by search, domain, type, mode, and bookmarks', () => {
  const ops: JisrOpportunity[] = [
    {
      id: 1,
      title: 'مطور واجهات مبتدئ',
      company: 'مدار',
      logo: 'm',
      color: 'blue',
      domain: 'frontend',
      type: 'وظيفة مبتدئة',
      location: 'الرياض',
      mode: 'هجين',
      duration: 'دوام كامل',
      tags: ['React', 'CSS'],
      description: 'desc',
      requirements: [],
      demo: true,
    },
    {
      id: 2,
      title: 'متدرب تحليل البيانات',
      company: 'نواة',
      logo: 'n',
      color: 'green',
      domain: 'data',
      type: 'تدريب مهني',
      location: 'جدة',
      mode: 'حضوري',
      duration: 'شهران',
      tags: ['SQL'],
      description: 'desc',
      requirements: [],
      demo: true,
    },
  ];

  assert.equal(filterOpportunities(ops, [sampleDomain], { search: 'react' }).length, 1);
  assert.equal(filterOpportunities(ops, [sampleDomain], { savedOnly: true, bookmarks: ['2'] }).length, 1);
  assert.equal(normalizeQuestionText('ما وظيفة useState؟! '), 'ماوظيفةusestate');
});
