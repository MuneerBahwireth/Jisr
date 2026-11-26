'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Code2,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  Candidate,
  CandidateAttempt,
  Specialization,
} from '../types/jisr';

interface ProofOfCompetenceModalProps {
  candidate: Candidate;
  attempt: CandidateAttempt;
  specialization: Specialization | undefined;
  isGeneratingFit: boolean;
  onGenerateFitSummary: (attemptId: string, roleNeed: string) => void;
  onToggleShortlist: (attemptId: string) => void;
  onClose: () => void;
  previewModeOnly?: boolean;
}

export default function ProofOfCompetenceModal({
  candidate,
  attempt,
  specialization,
  isGeneratingFit,
  onGenerateFitSummary,
  onToggleShortlist,
  onClose,
  previewModeOnly = false,
}: ProofOfCompetenceModalProps) {
  const [roleNeed, setRoleNeed] = useState('');

  const codeLines = attempt.submitted_solution.split('\n');

  const integrityColor =
    attempt.integrity_level === 'عالية'
      ? 'text-[#10B981]'
      : attempt.integrity_level === 'متوسطة'
        ? 'text-[#F59E0B]'
        : 'text-[#EF4444]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proof-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1120]/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, x: -32 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -32 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-3xl h-full bg-[#111827] border-r border-[#334155] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 bg-[#0F172A] border-b border-[#1E293B] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#38BDF8]">
              {previewModeOnly
                ? 'معاينة ملف إثبات الكفاءة كما يظهر لمسؤولي التوظيف'
                : 'ملف إثبات الكفاءة الموثّق (Proof of Competence)'}
            </p>
            <h2
              id="proof-drawer-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]"
            >
              {candidate.full_name}
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              {candidate.university_major} · {candidate.city} ·{' '}
              <span className="text-[#CBD5E1]">
                {specialization?.name_ar ?? attempt.specialization_id}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق ملف إثبات الكفاءة"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1E293B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Verified Score & Integrity Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-4">
              <p className="text-xs text-[#94A3B8]">الدرجة الموثقة (Skill Score)</p>
              <p className="font-display text-3xl font-bold text-[#10B981] tabular-nums mt-1">
                {attempt.skill_score}
                <span className="text-sm font-mono text-[#64748B] font-normal">
                  /100
                </span>
              </p>
            </div>

            <div className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-4">
              <p className="text-xs text-[#94A3B8]">مؤشر الموثوقية (Integrity)</p>
              <p
                className={`font-display text-lg font-bold mt-1.5 flex items-center gap-1.5 ${integrityColor}`}
              >
                <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{attempt.integrity_level}</span>
              </p>
              <p className="text-[11px] text-[#94A3B8] mt-1 tabular-nums">
                مغادرة التبويب: {attempt.tab_switches_count} · لصق مرفوض:{' '}
                {attempt.paste_attempts_blocked}
              </p>
            </div>

            <div className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-4">
              <p className="text-xs text-[#94A3B8]">الدفاع الفوري عن الكود</p>
              <p className="font-display text-lg font-bold text-[#38BDF8] tabular-nums mt-1.5">
                {attempt.defense_time_used_sec} ثانية
              </p>
              <p className="text-[11px] text-[#94A3B8] mt-1">
                ضمن مهلة التحقق (60 ثانية)
              </p>
            </div>
          </div>

          {/* AI Fit Summary for Hiring Managers */}
          <section className="rounded-xl bg-[#0B1120] border border-[#334155] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#38BDF8] flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ملخص ملاءمة المرشح للوظيفة (AI Fit Summary)</span>
              </h3>
            </div>

            {attempt.ai_fit_summary ? (
              <div className="space-y-3">
                <p className="text-sm text-[#E2E8F0] leading-relaxed">
                  {attempt.ai_fit_summary}
                </p>
                {attempt.recommended_interview_focus && (
                  <p className="text-xs text-[#94A3B8] pt-2.5 border-t border-[#1E293B]">
                    <strong className="text-[#CBD5E1]">
                      محور مقترح للمقابلة الفنية:
                    </strong>{' '}
                    {attempt.recommended_interview_focus}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#94A3B8]">
                لم يُولّد ملخص ملاءمة تنفيذي لهذا المرشح بعد. يمكنك إدخال متطلب
                الشركة (اختياري) وتوليده فورياً عبر Gemini API.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <input
                type="text"
                value={roleNeed}
                onChange={(e) => setRoleNeed(e.target.value)}
                aria-label="متطلب الوظيفة المحدد (اختياري)"
                placeholder="مثال: مطور React/Node.js لمنصة تجارة إلكترونية..."
                className="flex-1 rounded-lg bg-[#111827] border border-[#334155] px-3.5 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
              />
              <button
                type="button"
                disabled={isGeneratingFit}
                onClick={() => onGenerateFitSummary(attempt.id, roleNeed)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E293B] border border-[#38BDF8]/40 text-[#38BDF8] text-xs font-semibold hover:bg-[#38BDF8]/10 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isGeneratingFit ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>جاري التوليد...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {attempt.ai_fit_summary
                        ? 'تحديث ملخص الملاءمة'
                        : 'توليد ملخص الملاءمة'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Strengths & Gaps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-[#10B981] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>نقاط القوة</span>
              </h4>
              <ul className="space-y-2 text-xs text-[#CBD5E1] leading-relaxed">
                {attempt.strengths.map((s, idx) => (
                  <li key={idx}>• {s}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-[#F59E0B] flex items-center gap-1.5">
                <XCircle className="w-4 h-4" aria-hidden="true" />
                <span>الثغرات المرصودة</span>
              </h4>
              {attempt.gaps.length > 0 ? (
                <ul className="space-y-2 text-xs text-[#CBD5E1] leading-relaxed">
                  {attempt.gaps.map((g, idx) => (
                    <li key={idx}>• {g}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#94A3B8]">
                  لا توجد ثغرات جوهرية مسجلة.
                </p>
              )}
            </div>
          </div>

          {/* 60-Second Defense Q&A Evidence */}
          <section className="rounded-xl bg-[#0B1120] border border-[#1E293B] p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>إثبات الفهم — سؤال الدفاع وإجابة المرشح</span>
            </h3>
            <div className="space-y-2 text-xs sm:text-sm">
              <p className="text-[#94A3B8]">
                <strong className="text-[#38BDF8]">السؤال:</strong>{' '}
                {attempt.defense_question}
              </p>
              <p className="text-[#E2E8F0] leading-relaxed bg-[#111827] border border-[#1E293B] rounded-lg p-3">
                <strong className="text-[#10B981]">إجابة المرشح:</strong>{' '}
                {attempt.defense_answer}
              </p>
              <p className="text-xs text-[#94A3B8]">
                <strong className="text-[#CBD5E1]">حكم المقيّم:</strong>{' '}
                {attempt.defense_assessment}
              </p>
            </div>
          </section>

          {/* Practical Solution Code Viewer (LTR with Line Numbers) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <Code2 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                <span>عينة الحل العملي المُسلّم ({attempt.task_title})</span>
              </h3>
              <span className="font-mono text-xs text-[#94A3B8]">
                #{attempt.topic_tag}
              </span>
            </div>

            <div
              dir="ltr"
              className="rounded-xl bg-[#0B1120] border border-[#334155] overflow-x-auto font-mono text-xs leading-6"
            >
              <div className="flex min-w-max">
                <div
                  aria-hidden="true"
                  className="select-none py-3 px-3 text-right text-[#475569] bg-[#0F172A] border-r border-[#1E293B] tabular-nums"
                >
                  {codeLines.map((_, i) => (
                    <div key={i + 1}>{i + 1}</div>
                  ))}
                </div>
                <pre className="p-3 text-[#E2E8F0]">
                  <code>{attempt.submitted_solution}</code>
                </pre>
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Action Footer */}
        <div className="px-6 py-4 bg-[#0F172A] border-t border-[#1E293B] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors"
          >
            إغلاق
          </button>

          {!previewModeOnly && (
            <button
              type="button"
              onClick={() => onToggleShortlist(attempt.id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-bold text-sm transition-colors whitespace-nowrap ${
                attempt.is_shortlisted_by_company
                  ? 'bg-[#10B981]/15 border border-[#10B981] text-[#10B981] hover:bg-[#10B981]/25'
                  : 'bg-[#38BDF8] text-[#0B1120] hover:bg-[#7DD3FC]'
              }`}
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {attempt.is_shortlisted_by_company
                  ? 'تم الترشيح للمقابلة (إلغاء الترشيح)'
                  : 'ترشيح المرشح للمقابلة'}
              </span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
