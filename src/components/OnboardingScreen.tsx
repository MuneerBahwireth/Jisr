'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Cpu,
  Database,
  FastForward,
  Layers,
  Layout,
  Loader2,
  Lock,
  Settings,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  getRetakeLockStatus,
  validateCandidateRegistration,
  type RegistrationInput,
} from '../services/rulesEngine';
import type {
  Candidate,
  CandidateAttempt,
  Specialization,
} from '../types/jisr';

interface OnboardingScreenProps {
  specializations: Specialization[];
  candidates: Candidate[];
  attempts: CandidateAttempt[];
  isGeneratingTask: boolean;
  onStartAssessment: (input: RegistrationInput) => void;
  onGoToAdmin: () => void;
  onFastForwardLock: (attemptId: string) => void;
  initialCandidate?: Candidate | null;
}

function getSpecIcon(iconKey: string) {
  switch (iconKey) {
    case 'layout':
      return <Layout className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />;
    case 'cpu':
      return <Cpu className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />;
    case 'database':
      return <Database className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />;
    case 'layers':
      return <Layers className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />;
    default:
      return <Code2 className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />;
  }
}

export default function OnboardingScreen({
  specializations,
  candidates,
  attempts,
  isGeneratingTask,
  onStartAssessment,
  onGoToAdmin,
  onFastForwardLock,
  initialCandidate,
}: OnboardingScreenProps) {
  const firstActiveSpec = useMemo(
    () => specializations.find((s) => s.is_active) ?? specializations[0],
    [specializations]
  );

  const [fullName, setFullName] = useState(initialCandidate?.full_name ?? '');
  const [universityMajor, setUniversityMajor] = useState(
    initialCandidate?.university_major ?? ''
  );
  const [city, setCity] = useState(initialCandidate?.city ?? '');
  const [selectedSpecId, setSelectedSpecId] = useState(
    initialCandidate?.selected_specialization_id ?? firstActiveSpec?.id ?? ''
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof RegistrationInput, string>>
  >({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Derive active specialization id declaratively if Admin toggles specializations
  const effectiveSelectedSpecId = useMemo(() => {
    const current = specializations.find((s) => s.id === selectedSpecId);
    if (current && current.is_active) {
      return current.id;
    }
    return specializations.find((s) => s.is_active)?.id ?? selectedSpecId;
  }, [specializations, selectedSpecId]);

  // Close custom dropdown on outside click
  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const selectedSpec = useMemo(
    () => specializations.find((s) => s.id === effectiveSelectedSpecId),
    [specializations, effectiveSelectedSpecId]
  );

  // Match existing candidate by full name to show previous attempts & retake lock
  const matchedCandidate = useMemo(() => {
    const norm = fullName.trim().toLowerCase();
    if (!norm) return null;
    return (
      candidates.find((c) => c.full_name.trim().toLowerCase() === norm) ?? null
    );
  }, [candidates, fullName]);

  const previousAttemptsForSpec = useMemo(() => {
    if (!matchedCandidate || !effectiveSelectedSpecId) return [];
    return attempts.filter(
      (a) =>
        a.candidate_id === matchedCandidate.id &&
        a.specialization_id === effectiveSelectedSpecId
    );
  }, [attempts, matchedCandidate, effectiveSelectedSpecId]);

  const lockStatus = useMemo(() => {
    if (!matchedCandidate || !effectiveSelectedSpecId) {
      return {
        isLocked: false,
        lockedUntil: null,
        remainingMs: 0,
        countdown: { days: 0, hours: 0, minutes: 0, seconds: 0 },
        lockedAttempt: null,
      };
    }
    return getRetakeLockStatus(
      attempts,
      matchedCandidate.id,
      effectiveSelectedSpecId,
      nowMs
    );
  }, [attempts, matchedCandidate, effectiveSelectedSpecId, nowMs]);

  useEffect(() => {
    if (!lockStatus.isLocked) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lockStatus.isLocked]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: RegistrationInput = {
      full_name: fullName,
      university_major: universityMajor,
      city,
      selected_specialization_id: effectiveSelectedSpecId,
    };
    const validation = validateCandidateRegistration(input, specializations);
    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }
    if (lockStatus.isLocked) {
      return;
    }
    setFieldErrors({});
    onStartAssessment(input);
  };

  const fillDemoPersona = (persona: 'moeen' | 'tariq') => {
    setFieldErrors({});
    if (persona === 'moeen') {
      setFullName('معين العباسي');
      setUniversityMajor('تقنية المعلومات — تطوير واجهات وخلفيات');
      setCity('صنعاء، اليمن');
    } else {
      setFullName('طارق العتيبي');
      setUniversityMajor('نظم المعلومات الإدارية');
      setCity('الدمام، السعودية');
    }
    const webSpec = specializations.find((s) => s.id === 'spec_web_dev' && s.is_active);
    if (webSpec) setSelectedSpecId(webSpec.id);
  };

  const activeCount = specializations.filter((s) => s.is_active).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      {/* Main Hero + Form Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Right Column (RTL first): Value Proposition & Field Evidence */}
        <section className="lg:col-span-6 space-y-8">
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#38BDF8]">
              بوابة إثبات الكفاءة العملية للخريجين الجدد
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.2] text-[#F8FAFC] [text-wrap:balance]">
              استبدل شرط الخبرة السابقة بدرجة كفاءة عملية موثقة
            </h1>
            <p className="text-base text-[#94A3B8] leading-relaxed max-w-xl">
              خُض مهمة عملية متجددة مصممة لتخصصك خلال 30 دقيقة، ودافع عن منطق حلك
              في 60 ثانية، لتحصل على درجة{' '}
              <span className="font-mono text-[#F8FAFC]">Skill Score</span>{' '}
              وملف إثبات كفاءة يفتح لك باب المقابلات لدى الشركات فوراً.
            </p>
          </div>

          {/* Field Evidence Strip (86%, 71%, 100%) */}
          <div className="border-t border-b border-[#1E293B] py-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p className="font-display text-3xl font-bold text-[#38BDF8] tabular-nums">
                86%
              </p>
              <p className="text-xs text-[#CBD5E1] mt-1.5 leading-relaxed">
                من الخريجين رُفضوا بسبب شرط الخبرة السابقة (1–3 سنوات).
              </p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-[#F59E0B] tabular-nums">
                71%
              </p>
              <p className="text-xs text-[#CBD5E1] mt-1.5 leading-relaxed">
                من الخريجين لا يملكون سجل أعمال عملي موثق يقنع الشركات.
              </p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-[#10B981] tabular-nums">
                100%
              </p>
              <p className="text-xs text-[#CBD5E1] mt-1.5 leading-relaxed">
                من أصحاب العمل المشاركين يعانون تأخر مهام تقنية لنقص الجاهزين.
              </p>
            </div>
          </div>

          {/* Transparent Assessment Safeguards Preview */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              ضوابط الموثوقية المعتمدة أمام الشركات
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                  <Clock className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>مهمة متجددة في 30 دقيقة</span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  يُولّد الذكاء الاصطناعي مهمة جديدة لا تتكرر للخريج نفسه، وتُقيّم
                  وفق معيار Rubric صارم في أقل من دقيقة.
                </p>
              </div>

              <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                  <ShieldCheck className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                  <span>منع اللصق + رصد التبويب</span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  ضوابط برمجية حتمية تمنع اللصق وتسجل مغادرات التبويب لتوثيق
                  مؤشر الموثوقية (Integrity Flag) للشركة.
                </p>
              </div>

              <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                  <UserCheck className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>سؤال دفاع فوري (60 ثانية)</span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  سؤال دقيق حول سطر أو قرار من حلك نفسه يبدأ عداده بعد ظهور
                  السؤال مباشرة للتحقق من الفهم الحقيقي.
                </p>
              </div>

              <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                  <Lock className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>عتبة التأهيل 70 أو مسار علاجي</span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  70 فأكثر يؤهلك تلقائياً للوحة الشركات؛ وأقل من 70 يمنحك خطة
                  علاجية مخصصة (3–14 يوماً) مع قفل زمني منظم.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Left Column (RTL second): Candidate Onboarding & Dynamic Specialization Selector */}
        <section className="lg:col-span-6">
          <div className="rounded-2xl bg-[#111827] border border-[#334155]/90 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E293B] pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                  تسجيل الخريج وبدء الاختبار العملي
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  أدخل بياناتك واختر التخصص التقني المفعّل لتوليد مهمتك الخاصة
                </p>
              </div>

              {/* Quick Judge Demo Fill Helpers */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoPersona('moeen')}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#38BDF8] bg-[#1E293B] border border-[#334155] rounded-lg hover:border-[#38BDF8]/60 transition-colors whitespace-nowrap"
                >
                  تجربة: معين العباسي
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoPersona('tariq')}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#F59E0B] bg-[#1E293B] border border-[#334155] rounded-lg hover:border-[#F59E0B]/60 transition-colors whitespace-nowrap"
                >
                  حالة قفل: طارق العتيبي
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="candidate-full-name"
                  className="block text-sm font-medium text-[#E2E8F0] mb-1.5"
                >
                  الاسم الكامل <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  id="candidate-full-name"
                  name="full_name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.full_name) {
                      setFieldErrors((prev) => ({ ...prev, full_name: undefined }));
                    }
                  }}
                  placeholder="مثال: معين العباسي"
                  aria-invalid={Boolean(fieldErrors.full_name)}
                  className={`w-full rounded-xl bg-[#0B1120] border px-4 py-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#38BDF8] transition-colors ${
                    fieldErrors.full_name
                      ? 'border-[#EF4444]'
                      : 'border-[#334155]'
                  }`}
                />
                {fieldErrors.full_name && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs text-[#EF4444] flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.full_name}</span>
                  </p>
                )}
              </div>

              {/* Major & City */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="candidate-major"
                    className="block text-sm font-medium text-[#E2E8F0] mb-1.5"
                  >
                    التخصص الجامعي <span className="text-[#EF4444]">*</span>
                  </label>
                  <input
                    id="candidate-major"
                    name="university_major"
                    type="text"
                    value={universityMajor}
                    onChange={(e) => {
                      setUniversityMajor(e.target.value);
                      if (fieldErrors.university_major) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          university_major: undefined,
                        }));
                      }
                    }}
                    placeholder="مثال: تقنية معلومات"
                    aria-invalid={Boolean(fieldErrors.university_major)}
                    className={`w-full rounded-xl bg-[#0B1120] border px-4 py-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#38BDF8] transition-colors ${
                      fieldErrors.university_major
                        ? 'border-[#EF4444]'
                        : 'border-[#334155]'
                    }`}
                  />
                  {fieldErrors.university_major && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs text-[#EF4444] flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.university_major}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="candidate-city"
                    className="block text-sm font-medium text-[#E2E8F0] mb-1.5"
                  >
                    المدينة / الدولة <span className="text-[#EF4444]">*</span>
                  </label>
                  <input
                    id="candidate-city"
                    name="city"
                    type="text"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (fieldErrors.city) {
                        setFieldErrors((prev) => ({ ...prev, city: undefined }));
                      }
                    }}
                    placeholder="مثال: صنعاء، اليمن"
                    aria-invalid={Boolean(fieldErrors.city)}
                    className={`w-full rounded-xl bg-[#0B1120] border px-4 py-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#38BDF8] transition-colors ${
                      fieldErrors.city ? 'border-[#EF4444]' : 'border-[#334155]'
                    }`}
                  />
                  {fieldErrors.city && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs text-[#EF4444] flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.city}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Custom Modern Specialization Dropdown connected to `specializations` */}
              <div ref={dropdownRef} className="relative">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    id="spec-selector-label"
                    className="block text-sm font-medium text-[#E2E8F0]"
                  >
                    التخصص التقني للاختبار <span className="text-[#EF4444]">*</span>
                  </label>
                  <span className="text-xs text-[#94A3B8] tabular-nums">
                    {activeCount} من {specializations.length} مفعّل
                  </span>
                </div>

                <button
                  type="button"
                  id="spec-selector-trigger"
                  aria-labelledby="spec-selector-label"
                  aria-haspopup="listbox"
                  aria-expanded={dropdownOpen}
                  onClick={() => setDropdownOpen((o) => !o)}
                  className={`w-full rounded-xl bg-[#0B1120] border px-4 py-3 text-right flex items-center justify-between gap-3 transition-colors focus:outline-none focus:ring-2 focus:ring-[#38BDF8] ${
                    fieldErrors.selected_specialization_id
                      ? 'border-[#EF4444]'
                      : dropdownOpen
                        ? 'border-[#38BDF8]'
                        : 'border-[#334155] hover:border-[#475569]'
                  }`}
                >
                  {selectedSpec ? (
                    <div className="flex items-center gap-3 min-w-0">
                      {getSpecIcon(selectedSpec.icon)}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F8FAFC] truncate">
                          {selectedSpec.name_ar}
                        </p>
                        <p className="text-xs text-[#94A3B8] font-mono truncate">
                          {selectedSpec.id} · {selectedSpec.name_en}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <span className="text-sm text-[#64748B]">
                      اختر تخصصاً تقنياً مفعّلاً...
                    </span>
                  )}
                  <ChevronDown
                    className={`w-4 h-4 text-[#94A3B8] shrink-0 transition-transform ${
                      dropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {dropdownOpen && (
                  <div
                    role="listbox"
                    aria-label="قائمة التخصصات التقنية"
                    className="absolute z-30 mt-2 w-full rounded-xl bg-[#0F172A] border border-[#334155] shadow-2xl overflow-hidden divide-y divide-[#1E293B]"
                  >
                    {specializations.map((spec) => {
                      const isSelected = spec.id === effectiveSelectedSpecId;
                      return (
                        <div
                          key={spec.id}
                          className={`p-3 flex items-center justify-between gap-3 transition-colors ${
                            spec.is_active
                              ? isSelected
                                ? 'bg-[#1E293B]/90'
                                : 'hover:bg-[#1E293B]/60'
                              : 'bg-[#0B1120]/70 opacity-75'
                          }`}
                        >
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            disabled={!spec.is_active}
                            onClick={() => {
                              if (!spec.is_active) return;
                              setSelectedSpecId(spec.id);
                              setDropdownOpen(false);
                              setFieldErrors((prev) => ({
                                ...prev,
                                selected_specialization_id: undefined,
                              }));
                            }}
                            className="flex-1 flex items-start gap-3 text-right disabled:cursor-not-allowed focus:outline-none"
                          >
                            <div className="mt-0.5">{getSpecIcon(spec.icon)}</div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[#F8FAFC]">
                                  {spec.name_ar}
                                </span>
                                {isSelected && spec.is_active && (
                                  <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                                )}
                              </div>
                              <p className="text-xs text-[#94A3B8] mt-0.5 line-clamp-1">
                                {spec.description}
                              </p>
                            </div>
                          </button>

                          {!spec.is_active && (
                            <button
                              type="button"
                              onClick={() => {
                                setDropdownOpen(false);
                                onGoToAdmin();
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#F59E0B] hover:text-[#FBBF24] whitespace-nowrap shrink-0 px-2 py-1 rounded bg-[#1E293B] border border-[#334155]"
                            >
                              <Settings className="w-3 h-3" aria-hidden="true" />
                              <span>يُفعّل من الإعدادات</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {fieldErrors.selected_specialization_id && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs text-[#EF4444] flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.selected_specialization_id}</span>
                  </p>
                )}
              </div>

              {/* Instant Specialization Preview */}
              {selectedSpec && (
                <div className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                    <span>
                      نوع المحرر:{' '}
                      <strong className="text-[#E2E8F0]">
                        {selectedSpec.task_format === 'code'
                          ? 'محرر كود برمجي (LTR)'
                          : selectedSpec.task_format === 'design_spec'
                            ? 'محرر مواصفات واجهات UI/UX'
                            : 'محرر معمارية وبيانات AI'}
                      </strong>
                    </span>
                    <span className="tabular-nums">
                      المحاولات السابقة لهذا الاسم:{' '}
                      <strong className="text-[#38BDF8]">
                        {previousAttemptsForSpec.length}
                      </strong>
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    {selectedSpec.description}
                  </p>
                  <div className="pt-2 border-t border-[#1E293B] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CBD5E1]">
                    <span>المدة: 30 دقيقة</span>
                    <span className="text-[#475569]">·</span>
                    <span>منع اللصق مفعّل</span>
                    <span className="text-[#475569]">·</span>
                    <span>سؤال دفاع: 60 ثانية</span>
                    <span className="text-[#475569]">·</span>
                    <span>عتبة التأهيل: 70/100</span>
                  </div>
                </div>
              )}

              {/* Active Retake Lock Alert if Candidate is Locked */}
              {lockStatus.isLocked && lockStatus.lockedAttempt && (
                <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Lock className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#F8FAFC]">
                        إعادة الاختبار مقفلة مؤقتاً خلال فترة المسار العلاجي
                      </p>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">
                        حقق الخريج {lockStatus.lockedAttempt.skill_score}/100 في
                        المحاولة السابقة، ويُعاد فتح الاختبار بنسخة متجددة بعد
                        انتهاء مدة التأهيل الموصى بها ({lockStatus.lockedAttempt.remedial_days}{' '}
                        أيام).
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="font-mono text-xs text-[#F59E0B] tabular-nums">
                      المتبقي: {lockStatus.countdown.days}ي :{' '}
                      {String(lockStatus.countdown.hours).padStart(2, '0')}س :{' '}
                      {String(lockStatus.countdown.minutes).padStart(2, '0')}د :{' '}
                      {String(lockStatus.countdown.seconds).padStart(2, '0')}ث
                    </div>
                    <button
                      type="button"
                      onClick={() => onFastForwardLock(lockStatus.lockedAttempt!.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#F59E0B] text-[#0B1120] hover:bg-[#FBBF24] transition-colors"
                    >
                      <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        [وضع تجربة اللجنة] محاكاة انتهاء مدة التأهيل
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Primary CTA */}
              <button
                type="submit"
                disabled={isGeneratingTask || lockStatus.isLocked}
                className="w-full py-3.5 px-6 rounded-xl bg-[#38BDF8] text-[#0B1120] font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-[#7DD3FC] transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] focus-visible:ring-[#38BDF8]"
              >
                {isGeneratingTask ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    <span>جاري توليد مهمة عملية متجددة عبر Gemini API...</span>
                  </>
                ) : lockStatus.isLocked ? (
                  <>
                    <Lock className="w-5 h-5" aria-hidden="true" />
                    <span>الاختبار مقفل حتى انتهاء مدة التأهيل</span>
                  </>
                ) : (
                  <>
                    <span>ابدأ الاختبار العملي المتجدد</span>
                    <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
