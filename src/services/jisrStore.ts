'use client';

import {
  JISR_DEMO_OPPORTUNITIES,
  JISR_DOMAINS,
  JISR_QUESTION_BANK,
  JISR_SEED_CANDIDATES,
} from '@/src/data/jisrCatalog';
import {
  filterQualifiedCandidates,
  gradeAssessment,
  makeLearningPathSteps,
  selectFallbackQuestions,
  toPublicAttempt,
} from '@/src/services/jisrScoring';
import type {
  ApplicationStatus,
  AssessmentAttempt,
  AssessmentQuestion,
  BootstrapPayload,
  CandidateProfile,
  CompanyPayload,
  GradedResult,
  JisrApplication,
  JisrOpportunity,
  JisrUser,
  LearningPath,
  MePayload,
  OpportunityType,
  PublicAttempt,
  UserRole,
  WorkMode,
} from '@/src/types/jisrPlatform';

const STORAGE_KEY = 'jisr_platform_v2_state';

interface StoredState {
  users: JisrUser[];
  currentUserId: string | null;
  customOpportunities: JisrOpportunity[];
  bookmarksByUser: Record<string, string[]>;
  attempts: AssessmentAttempt[];
  paths: LearningPath[];
  applications: JisrApplication[];
  shortlistsByCompany: Record<string, string[]>; // key: `${graduateId}::${domain}`
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function defaultState(): StoredState {
  return {
    users: [],
    currentUserId: null,
    customOpportunities: [],
    bookmarksByUser: {},
    attempts: [],
    paths: [],
    applications: [],
    shortlistsByCompany: {},
  };
}

function readState(): StoredState {
  if (typeof window === 'undefined') return defaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      currentUserId: typeof parsed.currentUserId === 'string' ? parsed.currentUserId : null,
      customOpportunities: Array.isArray(parsed.customOpportunities)
        ? parsed.customOpportunities
        : [],
      bookmarksByUser: parsed.bookmarksByUser || {},
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      paths: Array.isArray(parsed.paths) ? parsed.paths : [],
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      shortlistsByCompany: parsed.shortlistsByCompany || {},
    };
  } catch {
    return defaultState();
  }
}

function writeState(state: StoredState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
}

function sanitizeUser(user: JisrUser): JisrUser {
  const { passwordHash: _ignored, ...safe } = user;
  void _ignored;
  return safe;
}

function allOpportunities(state: StoredState): JisrOpportunity[] {
  return [...state.customOpportunities, ...JISR_DEMO_OPPORTUNITIES];
}

export function getBootstrap(): BootstrapPayload {
  const state = readState();
  const active = state.currentUserId
    ? state.users.find((u) => u.id === state.currentUserId) || null
    : null;

  return {
    domains: JISR_DOMAINS,
    opportunities: allOpportunities(state),
    user: active ? sanitizeUser(active) : null,
  };
}

export function getMe(): MePayload | null {
  const state = readState();
  if (!state.currentUserId) return null;
  const user = state.users.find((u) => u.id === state.currentUserId);
  if (!user) return null;

  const attempts = state.attempts
    .filter((a) => a.userId === user.id)
    .sort((a, b) => (b.created_at > a.created_at ? 1 : -1))
    .map(toPublicAttempt);

  const paths = state.paths
    .filter((p) => p.userId === user.id)
    .sort((a, b) => (b.created_at > a.created_at ? 1 : -1));

  const bookmarks = state.bookmarksByUser[user.id] || [];

  const applications = state.applications
    .filter((a) => a.userId === user.id)
    .sort((a, b) => (b.created_at > a.created_at ? 1 : -1));

  return {
    user: sanitizeUser(user),
    attempts,
    paths,
    bookmarks,
    applications,
  };
}

export function registerAccount(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  major?: string;
  company?: string;
  domains?: string[];
}): JisrUser {
  const state = readState();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const password = input.password;

  if (!name || !email || !email.includes('@')) {
    throw new Error('تحقّق من الاسم والبريد الإلكتروني.');
  }
  if (!password || password.length < 8) {
    throw new Error('كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.');
  }
  if (state.users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error('هذا البريد الإلكتروني مسجّل بالفعل. جرّب تسجيل الدخول.');
  }
  if (input.role === 'company' && !input.company?.trim()) {
    throw new Error('يرجى إدخال اسم الشركة.');
  }
  if (input.role === 'graduate' && !input.major?.trim()) {
    throw new Error('يرجى إدخال التخصص الجامعي.');
  }

  const chosenDomains =
    input.role === 'graduate'
      ? (input.domains || []).filter((id) => JISR_DOMAINS.some((d) => d.id === id))
      : [];

  if (input.role === 'graduate' && chosenDomains.length === 0) {
    throw new Error('اختر مجالاً مهنياً واحداً على الأقل.');
  }

  const newUser: JisrUser = {
    id: createId('usr'),
    role: input.role,
    name,
    email,
    passwordHash: btoa(unescape(encodeURIComponent(password))),
    major: input.role === 'graduate' ? input.major?.trim() || '' : '',
    company: input.role === 'company' ? input.company?.trim() || '' : '',
    city: '',
    bio: '',
    domains: chosenDomains,
    visible: false,
    created_at: new Date().toISOString(),
  };

  state.users.push(newUser);
  state.currentUserId = newUser.id;
  writeState(state);

  return sanitizeUser(newUser);
}

export function loginAccount(input: { email: string; password: string }): JisrUser {
  const state = readState();
  const email = input.email.trim().toLowerCase();
  const user = state.users.find((u) => u.email.toLowerCase() === email);
  const expectedHash = btoa(unescape(encodeURIComponent(input.password || '')));

  if (!user || user.passwordHash !== expectedHash) {
    throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
  }

  state.currentUserId = user.id;
  writeState(state);
  return sanitizeUser(user);
}

export function logoutAccount(): void {
  const state = readState();
  state.currentUserId = null;
  writeState(state);
}

export function updateProfile(updates: Partial<JisrUser>): JisrUser {
  const state = readState();
  const idx = state.users.findIndex((u) => u.id === state.currentUserId);
  if (idx === -1) throw new Error('يرجى تسجيل الدخول أولاً.');

  const current = state.users[idx];
  const name = (updates.name ?? current.name).trim();
  if (!name) throw new Error('الاسم الكامل مطلوب.');

  if (current.role === 'graduate') {
    const domains = Array.isArray(updates.domains)
      ? updates.domains.filter((id) => JISR_DOMAINS.some((d) => d.id === id))
      : current.domains;
    if (domains.length === 0) {
      throw new Error('اختر مجالاً مهنياً واحداً على الأقل.');
    }
    state.users[idx] = {
      ...current,
      name,
      city: (updates.city ?? current.city ?? '').trim(),
      major: (updates.major ?? current.major ?? '').trim(),
      bio: (updates.bio ?? current.bio ?? '').trim().slice(0, 1200),
      domains,
      visible: typeof updates.visible === 'boolean' ? updates.visible : current.visible,
    };
  } else {
    const company = (updates.company ?? current.company ?? '').trim();
    if (!company) throw new Error('اسم الشركة مطلوب.');
    state.users[idx] = {
      ...current,
      name,
      city: (updates.city ?? current.city ?? '').trim(),
      company,
      bio: (updates.bio ?? current.bio ?? '').trim().slice(0, 1200),
    };
  }

  writeState(state);
  return sanitizeUser(state.users[idx]);
}

export function toggleBookmark(opportunityId: string | number): { saved: boolean } {
  const state = readState();
  if (!state.currentUserId) throw new Error('يرجى تسجيل الدخول أولاً.');
  const user = state.users.find((u) => u.id === state.currentUserId);
  if (!user || user.role !== 'graduate') {
    throw new Error('حفظ الفرص متاح لحسابات الخريجين.');
  }

  const key = String(opportunityId);
  const current = state.bookmarksByUser[user.id] || [];
  const exists = current.includes(key);
  state.bookmarksByUser[user.id] = exists
    ? current.filter((id) => id !== key)
    : [...current, key];
  writeState(state);
  return { saved: !exists };
}

export async function startOrResumeAttempt(domainId: string): Promise<PublicAttempt> {
  const state = readState();
  const user = state.users.find((u) => u.id === state.currentUserId);
  if (!user) throw new Error('يرجى تسجيل الدخول أولاً.');
  if (user.role !== 'graduate') {
    throw new Error('التقييم متاح لحسابات الخريجين فقط.');
  }
  if (!user.domains.includes(domainId)) {
    throw new Error('أضف هذا المجال إلى ملفك المهني أولاً.');
  }

  const existingActive = state.attempts.find(
    (a) => a.userId === user.id && a.domain === domainId && a.status === 'active'
  );
  if (existingActive) {
    return toPublicAttempt(existingActive);
  }

  const previous = state.attempts
    .filter((a) => a.userId === user.id && a.domain === domainId)
    .flatMap((a) => a.questions);
  const previousTexts = previous.map((q) => q.text);
  const previousIds = previous.map((q) => q.id);

  let source: 'ai' | 'bank' = 'bank';
  let questions: AssessmentQuestion[] = [];

  try {
    const res = await fetch('/api/jisr/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domainId, previousTexts, previousIds }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        source: 'ai' | 'bank';
        questions: AssessmentQuestion[];
      };
      if (Array.isArray(data.questions) && data.questions.length === 10) {
        source = data.source;
        questions = data.questions;
      }
    }
  } catch {
    // Fallback cleanly to local question bank
  }

  if (questions.length !== 10) {
    const bank = JISR_QUESTION_BANK[domainId] || [];
    questions = selectFallbackQuestions(bank, previousTexts, previousIds, 10);
    source = 'bank';
  }

  const attempt: AssessmentAttempt = {
    id: createId('att'),
    userId: user.id,
    domain: domainId,
    status: 'active',
    score: null,
    source,
    created_at: new Date().toISOString(),
    answers: {},
    questions,
  };

  const latestState = readState();
  latestState.attempts.push(attempt);
  writeState(latestState);

  return toPublicAttempt(attempt);
}

export function saveAttemptAnswers(attemptId: string, answers: Record<number, number>): void {
  const state = readState();
  const attempt = state.attempts.find(
    (a) => a.id === attemptId && a.userId === state.currentUserId && a.status === 'active'
  );
  if (!attempt) return;
  attempt.answers = { ...answers };
  writeState(state);
}

export function submitAttempt(
  attemptId: string,
  answers: Record<number, number>
): GradedResult {
  const state = readState();
  const attempt = state.attempts.find(
    (a) => a.id === attemptId && a.userId === state.currentUserId
  );
  if (!attempt) throw new Error('محاولة التقييم غير موجودة.');
  if (attempt.status === 'submitted' && attempt.result) {
    return attempt.result;
  }

  if (Object.keys(answers).length < attempt.questions.length) {
    throw new Error('أجب عن جميع الأسئلة قبل تسليم التقييم.');
  }

  const result = gradeAssessment(attempt.id, attempt.domain, attempt.questions, answers);
  attempt.answers = { ...answers };
  attempt.status = 'submitted';
  attempt.score = result.score;
  attempt.result = result;

  const domain = JISR_DOMAINS.find((d) => d.id === attempt.domain);
  if (domain) {
    const steps = makeLearningPathSteps(domain, result);
    const newPath: LearningPath = {
      id: createId('path'),
      userId: attempt.userId,
      domain: attempt.domain,
      attemptId: attempt.id,
      created_at: new Date().toISOString(),
      steps,
      completed: [],
    };
    state.paths.push(newPath);
  }

  writeState(state);
  return result;
}

export function getAttemptResult(attemptId: string): GradedResult {
  const state = readState();
  const attempt = state.attempts.find(
    (a) => a.id === attemptId && a.userId === state.currentUserId && a.status === 'submitted'
  );
  if (!attempt) throw new Error('نتيجة التقييم غير موجودة.');
  if (attempt.result) return attempt.result;
  return gradeAssessment(attempt.id, attempt.domain, attempt.questions, attempt.answers);
}

export function updateLearningPathCompleted(pathId: string, completed: string[]): void {
  const state = readState();
  const path = state.paths.find((p) => p.id === pathId && p.userId === state.currentUserId);
  if (!path) throw new Error('المسار التعليمي غير موجود.');
  path.completed = completed;
  writeState(state);
}

export function applyToOpportunity(input: {
  opportunityId: string | number;
  note?: string;
}): { demo: boolean } {
  const state = readState();
  const user = state.users.find((u) => u.id === state.currentUserId);
  if (!user || user.role !== 'graduate') {
    throw new Error('التقديم متاح لحسابات الخريجين.');
  }

  const op = allOpportunities(state).find((o) => String(o.id) === String(input.opportunityId));
  if (!op) throw new Error('الفرصة غير موجودة.');

  const already = state.applications.some(
    (a) => a.userId === user.id && a.opportunity_id === String(op.id)
  );
  if (already) throw new Error('تقدّمت لهذه الفرصة مسبقاً.');

  const qualified = state.attempts.some(
    (a) =>
      a.userId === user.id &&
      a.domain === op.domain &&
      a.status === 'submitted' &&
      (a.score ?? 0) >= 70
  );
  if (!qualified) {
    throw new Error('التقديم يتطلب اجتياز تقييم هذا المجال بدرجة 70 فأعلى.');
  }

  const app: JisrApplication = {
    id: createId('app'),
    opportunity_id: String(op.id),
    userId: user.id,
    name: user.name,
    major: user.major || '',
    note: (input.note || '').trim().slice(0, 1200),
    status: op.demo ? 'demo' : 'pending',
    demo: op.demo,
    created_at: new Date().toISOString(),
  };

  state.applications.push(app);
  writeState(state);
  return { demo: op.demo };
}

export function getQualifiedCandidates(params: {
  domain?: string;
  q?: string;
  min?: number;
}): CandidateProfile[] {
  const state = readState();
  const companyUser = state.users.find((u) => u.id === state.currentUserId);
  if (!companyUser || companyUser.role !== 'company') {
    throw new Error('هذا القسم مخصص لحسابات الشركات.');
  }

  const shortlistedKeys = new Set(state.shortlistsByCompany[companyUser.id] || []);

  // Build real user candidates who opted-in to visibility & achieved >= 70
  const userCandidates: CandidateProfile[] = [];
  for (const grad of state.users.filter((u) => u.role === 'graduate' && u.visible)) {
    const byDomain = new Map<string, number>();
    for (const att of state.attempts.filter(
      (a) => a.userId === grad.id && a.status === 'submitted' && (a.score ?? 0) >= 70
    )) {
      const prev = byDomain.get(att.domain) ?? 0;
      if ((att.score ?? 0) > prev) byDomain.set(att.domain, att.score ?? 0);
    }
    for (const [domain, score] of byDomain.entries()) {
      userCandidates.push({
        id: grad.id,
        name: grad.name,
        major: grad.major || 'خريج جديد',
        city: grad.city || '',
        bio: grad.bio || '',
        domain,
        score,
        shortlisted: shortlistedKeys.has(`${grad.id}::${domain}`),
      });
    }
  }

  const seededWithShortlist: CandidateProfile[] = JISR_SEED_CANDIDATES.map((c) => ({
    ...c,
    shortlisted: shortlistedKeys.has(`${c.id}::${c.domain}`),
  }));

  return filterQualifiedCandidates([...userCandidates, ...seededWithShortlist], {
    domain: params.domain,
    q: params.q,
    minScore: params.min,
  });
}

export function toggleShortlist(graduateId: string, domain: string): { shortlisted: boolean } {
  const state = readState();
  const companyUser = state.users.find((u) => u.id === state.currentUserId);
  if (!companyUser || companyUser.role !== 'company') {
    throw new Error('هذا الإجراء مخصص لحسابات الشركات.');
  }

  const key = `${graduateId}::${domain}`;
  const current = state.shortlistsByCompany[companyUser.id] || [];
  const exists = current.includes(key);
  state.shortlistsByCompany[companyUser.id] = exists
    ? current.filter((k) => k !== key)
    : [...current, key];
  writeState(state);
  return { shortlisted: !exists };
}

export function getCompanyData(): CompanyPayload {
  const state = readState();
  const companyUser = state.users.find((u) => u.id === state.currentUserId);
  if (!companyUser || companyUser.role !== 'company') {
    throw new Error('هذا القسم مخصص لحسابات الشركات.');
  }

  const myOps = state.customOpportunities.filter((o) => o.company_id === companyUser.id);
  const myOpIds = new Set(myOps.map((o) => String(o.id)));
  const myApps = state.applications
    .filter((a) => myOpIds.has(a.opportunity_id))
    .sort((a, b) => (b.created_at > a.created_at ? 1 : -1));

  return {
    opportunities: myOps,
    applications: myApps,
  };
}

export function publishOpportunity(input: {
  title: string;
  domain: string;
  type: string;
  location: string;
  mode: string;
  duration: string;
  description: string;
  requirements?: string;
}): JisrOpportunity {
  const state = readState();
  const companyUser = state.users.find((u) => u.id === state.currentUserId);
  if (!companyUser || companyUser.role !== 'company') {
    throw new Error('نشر الفرص متاح لحسابات الشركات فقط.');
  }

  const domain = JISR_DOMAINS.find((d) => d.id === input.domain);
  const validTypes: OpportunityType[] = [
    'تدريب تعاوني',
    'مشروع عملي',
    'تدريب مهني',
    'وظيفة مبتدئة',
  ];
  const validModes: WorkMode[] = ['حضوري', 'هجين', 'عن بُعد'];

  if (
    !input.title.trim() ||
    !input.description.trim() ||
    !domain ||
    !validTypes.includes(input.type as OpportunityType) ||
    !validModes.includes(input.mode as WorkMode) ||
    !input.location.trim() ||
    !input.duration.trim()
  ) {
    throw new Error('أكمل تفاصيل الفرصة واختر المجال ونوع العمل.');
  }

  const companyName = companyUser.company || companyUser.name;
  const reqs = (input.requirements || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);

  const newOp: JisrOpportunity = {
    id: createId('op'),
    company_id: companyUser.id,
    title: input.title.trim().slice(0, 120),
    company: companyName,
    companyEn: 'شركة على جسر',
    logo: companyName.trim()[0] || 'ج',
    color: domain.color,
    domain: domain.id,
    type: input.type as OpportunityType,
    location: input.location.trim().slice(0, 80),
    mode: input.mode as WorkMode,
    duration: input.duration.trim().slice(0, 80),
    tags: domain.topics.slice(0, 3),
    description: input.description.trim().slice(0, 2500),
    requirements: reqs.length ? reqs : ['اجتياز تقييم المجال بدرجة 70 فأعلى'],
    demo: false,
    created_at: new Date().toISOString(),
  };

  state.customOpportunities.unshift(newOp);
  writeState(state);
  return newOp;
}

export function updateCompanyApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): void {
  const state = readState();
  const companyUser = state.users.find((u) => u.id === state.currentUserId);
  if (!companyUser || companyUser.role !== 'company') {
    throw new Error('هذا الإجراء مخصص لحسابات الشركات.');
  }

  const myOpIds = new Set(
    state.customOpportunities
      .filter((o) => o.company_id === companyUser.id)
      .map((o) => String(o.id))
  );
  const app = state.applications.find(
    (a) => a.id === applicationId && myOpIds.has(a.opportunity_id)
  );
  if (!app) throw new Error('الطلب غير موجود.');

  app.status = status;
  writeState(state);
}
