'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  FastForward,
  Lock,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { formatMsToCountdown } from '../services/rulesEngine';
import type {
  Candidate,
  CandidateAttempt,
  Specialization,
} from '../types/jisr';

interface ResultScreenProps {
  attempt: CandidateAttempt;
  candidate: Candidate;
  specialization: Specialization | undefined;
  onPreviewAsCompany: () => void;
  onGoToCompanyDashboard: () => void;
  onFastForwardAndRetake: (attemptId: string) => void;
  onStartNewAttempt: () => void;
  onBackToOnboarding: () => void;
}

export default function ResultScreen({
  attempt,
  candidate,
  specialization,
  onPreviewAsCompany,
  onGoToCompanyDashboard,
  onFastForwardAndRetake,
  onStartNewAttempt,
  onBackToOnboarding,
}: ResultScreenProps) {
  const isPassed = attempt.status === 'passed';
  const [nowMs, setNowMs] = useState(() => Date.now());

  const remainingMs = useMemo(() => {
    if (isPassed || !attempt.locked_until) return 0;
    return Math.max(0, new Date(attempt.locked_until).getTime() - nowMs);
  }, [isPassed, attempt.locked_until, nowMs]);

  const isLocked = !isPassed && remainingMs > 0;
  const countdown = useMemo(
    () => formatMsToCountdown(remainingMs),
    [remainingMs]
  );

  useEffect(() => {
    if (!isLocked) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [isLocked]);

  // Circular Score Ring SVG
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - attempt.skill_score / 100);
  const scoreStroke = isPassed ? '#10B981' : '#F59E0B';

  const integrityColor =
    attempt.integrity_level === 'عالية'
      ? 'text-[#10B981]'
      : attempt.integrity_level === 'متوسطة'
        ? 'text-[#F59E0B]'
        : 'text-[#EF4444]';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Fallback Mode Transparency Banner */}
      {attempt.is_fallback_mode && (
        <div
          role="status"
          className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 px-4 py-3 text-xs sm:text-sm text-[#FDE68A] flex items-center gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
          <span>
            الوضع الاحتياطي: تم إصدار هذا التقييم عبر المحرك الهيكلي الاحتياطي
            نتيجة تعذر اتصال Gemini API لحظياً، مع تطبيق كامل قواعد العتبة (70)
            والموثوقية.
          </span>
        </div>
      )}

      {/* Top Hero Result Card */}
      <section className="rounded-2xl bg-[#111827] border border-[#334155] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8">
          {/* Animated Skill Score Ring */}
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="10"
                />
                <motion.circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={scoreStroke}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-4xl font-bold tabular-nums text-[#F8FAFC]">
                  {attempt.skill_score}
                </span>
                <span className="font-mono text-xs text-[#94A3B8]">/ 100</span>
              </div>
            </div>

            <div className="space-y-2.5 text-center sm:text-right">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-sm font-semibold">
                {isPassed ? (
                  <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                    <Award className="w-5 h-5" aria-hidden="true" />
                    <span>مؤهل للتوظيف (Skill Score ≥ 70)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[#F59E0B]">
                    <BookOpen className="w-5 h-5" aria-hidden="true" />
                    <span>يحتاج مساراً علاجياً (Skill Score &lt; 70)</span>
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
                {candidate.full_name}
              </h1>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs sm:text-sm text-[#94A3B8]">
                <span>{specialization?.name_ar ?? attempt.specialization_id}</span>
                <span className="text-[#475569]">·</span>
                <span>المهمة: {attempt.task_title}</span>
              </div>

              {/* Telemetry & Deterministic Integrity Summary */}
              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 text-xs text-[#CBD5E1]">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>
                    زمن التقييم:{' '}
                    <strong>{attempt.evaluation_duration_sec ?? 4} ثوانٍ</strong>
                  </span>
                </span>
                <span className={`inline-flex items-center gap-1.5 font-semibold ${integrityColor}`}>
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>الموثوقية: {attempt.integrity_level}</span>
                </span>
                <span className="tabular-nums text-[#94A3B8]">
                  مغادرات التبويب: {attempt.tab_switches_count} · محاولات اللصق:{' '}
                  {attempt.paste_attempts_blocked}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Routing Actions */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 w-full md:w-auto shrink-0">
            {isPassed ? (
              <>
                <button
                  type="button"
                  onClick={onPreviewAsCompany}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#10B981] text-[#0B1120] font-display font-bold text-sm hover:bg-[#34D399] transition-colors whitespace-nowrap"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>معاينة كيف تراك الشركات</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToCompanyDashboard}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E293B] border border-[#334155] text-[#F8FAFC] text-sm font-medium hover:bg-[#334155] transition-colors whitespace-nowrap"
                >
                  <Briefcase className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>الانتقال للوحة الشركات</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onBackToOnboarding}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E293B] border border-[#334155] text-[#F8FAFC] text-sm font-medium hover:bg-[#334155] transition-colors whitespace-nowrap"
              >
                <span>العودة لبوابة الخريج</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Deterministic Dual Routing Outcome Banner */}
      {isPassed ? (
        <section className="rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="font-display text-base font-bold text-[#10B981]">
              تم توثيق كفاءتك ونشر ملفك تلقائياً في لوحة الشركات
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              لأنك حققت درجة {attempt.skill_score}/100 (أعلى من أو تساوي عتبة
              التأهيل 70)، أصبح «ملف إثبات الكفاءة» الخاص بك ظاهراً لمسؤولي
              التوظيف ومرتّباً تنازلياً حسب الكفاءة الفعلية دون الحاجة لشرط خبرة
              سابقة.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToOnboarding}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#0B1120]/70 border border-[#10B981]/40 text-[#E2E8F0] hover:bg-[#0B1120] transition-colors whitespace-nowrap"
          >
            خوض اختبار جديد
          </button>
        </section>
      ) : (
        /* Amber Path: Remedial Plan + Automatic Retake Lock + Judge Fast-Forward */
        <section className="space-y-6">
          {/* Retake Lock Card */}
          <div className="rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-[#F59E0B] font-display font-bold text-base">
                <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {isLocked
                    ? `القفل التلقائي لإعادة الاختبار مفعّل (${attempt.remedial_days} أيام للتأهيل)`
                    : 'تم فك القفل الزمني — يمكنك الآن خوض محاولة جديدة غير مكررة'}
                </span>
              </div>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                لضمان جودة التأهيل الحقيقي وعدم تكرار المحاولات العشوائية، يقفل
                النظام إعادة الاختبار تلقائياً طوال مدة المسار العلاجي المخصص
                أدناه، وعند الفتح يُولّد مهمة جديدة تماماً لا تكرر موضوع{' '}
                <span className="font-mono text-[#FDE68A]">
                  #{attempt.topic_tag}
                </span>
                .
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
              {isLocked ? (
                <>
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E293B] border border-[#334155] text-[#94A3B8] text-xs font-mono tabular-nums cursor-not-allowed whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      مقفل ({countdown.days}ي :{' '}
                      {String(countdown.hours).padStart(2, '0')}س :{' '}
                      {String(countdown.minutes).padStart(2, '0')}د :{' '}
                      {String(countdown.seconds).padStart(2, '0')}ث)
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onFastForwardAndRetake(attempt.id)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F59E0B] text-[#0B1120] font-display font-bold text-xs sm:text-sm hover:bg-[#FBBF24] transition-colors whitespace-nowrap"
                  >
                    <FastForward className="w-4 h-4" aria-hidden="true" />
                    <span>[وضع تجربة اللجنة] محاكاة انتهاء مدة التأهيل</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStartNewAttempt}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#38BDF8] text-[#0B1120] font-display font-bold text-sm hover:bg-[#7DD3FC] transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>بدء إعادة الاختبار بنسخة متجددة غير مكررة</span>
                </button>
              )}
            </div>
          </div>

          {/* Customized Remedial Plan Table/Cards */}
          {attempt.remedial_plan && attempt.remedial_plan.length > 0 && (
            <div className="rounded-2xl bg-[#111827] border border-[#334155] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                    المسار العلاجي المخصص لسد الفجوات
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    خطة عملية مركّزة لمدة {attempt.remedial_days} أيام تستهدف
                    ثغرات حلك تحديداً
                  </p>
                </div>
                <span className="font-mono text-xs text-[#F59E0B] tabular-nums">
                  المدة المقدّرة: {attempt.remedial_days} أيام
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {attempt.remedial_plan.map((step, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-4 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <p className="font-mono text-xs font-semibold text-[#F59E0B]">
                        {step.day_range}
                      </p>
                      <h3 className="font-display text-sm font-bold text-[#F8FAFC]">
                        {step.topic}
                      </h3>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">
                        {step.action_task}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#94A3B8] pt-2.5 border-t border-[#1E293B]">
                      المرجع المقترح: {step.resource_hint}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Strengths & Gaps Detailed Report */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-[#111827] border border-[#334155] p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#10B981] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>نقاط القوة المرصودة</span>
          </h2>
          <ul className="space-y-3 text-sm text-[#E2E8F0]">
            {attempt.strengths.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-[#10B981] font-mono text-xs mt-1">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-[#111827] border border-[#334155] p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#F59E0B] flex items-center gap-2">
            <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>الثغرات ومجالات التحسين</span>
          </h2>
          {attempt.gaps.length > 0 ? (
            <ul className="space-y-3 text-sm text-[#E2E8F0]">
              {attempt.gaps.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="text-[#F59E0B] font-mono text-xs mt-1">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#94A3B8]">
              لم تُرصد ثغرات جوهرية؛ الحل متكامل ويعالج الحالات الحدية بكفاءة.
            </p>
          )}
        </section>
      </div>

      {/* Code Review & 60s Defense Assessment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-[#111827] border border-[#334155] p-6 space-y-2.5">
          <h3 className="font-display text-sm font-bold text-[#38BDF8]">
            ملاحظات مراجعة الحل العملي
          </h3>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            {attempt.code_review_notes}
          </p>
        </section>

        <section className="rounded-2xl bg-[#111827] border border-[#334155] p-6 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#38BDF8]">
              تقييم سؤال الدفاع (60 ثانية)
            </h3>
            <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
              زمن الإجابة: {attempt.defense_time_used_sec} ثانية
            </span>
          </div>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            {attempt.defense_assessment}
          </p>
        </section>
      </div>
    </div>
  );
}
