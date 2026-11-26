'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  DEFENSE_DURATION_SEC,
  validateDefenseAnswer,
} from '../services/rulesEngine';

interface CodeDefenseModalProps {
  isLoadingQuestion: boolean;
  isEvaluating: boolean;
  question: string | null;
  targetedHint?: string | null;
  usedFallbackQuestion?: boolean;
  onPasteBlocked: () => void;
  onSubmitDefense: (payload: {
    answer: string;
    timeUsedSec: number;
    wasAutoSubmitted: boolean;
  }) => void;
}

export default function CodeDefenseModal({
  isLoadingQuestion,
  isEvaluating,
  question,
  targetedHint,
  usedFallbackQuestion,
  onPasteBlocked,
  onSubmitDefense,
}: CodeDefenseModalProps) {
  const [answer, setAnswer] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(DEFENSE_DURATION_SEC);
  const [error, setError] = useState<string | null>(null);

  const submittedRef = useRef(false);
  const answerRef = useRef(answer);
  const secondsLeftRef = useRef(secondsLeft);
  const onSubmitRef = useRef(onSubmitDefense);

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    onSubmitRef.current = onSubmitDefense;
  }, [onSubmitDefense]);

  // Strict requirement: 60-second countdown starts ONLY AFTER the question finishes loading and is rendered
  useEffect(() => {
    if (isLoadingQuestion || !question || isEvaluating) {
      return;
    }

    submittedRef.current = false;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!submittedRef.current) {
            submittedRef.current = true;
            const check = validateDefenseAnswer(answerRef.current, true);
            onSubmitRef.current({
              answer: check.normalizedAnswer,
              timeUsedSec: DEFENSE_DURATION_SEC,
              wasAutoSubmitted: true,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isLoadingQuestion, question, isEvaluating]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittedRef.current || isLoadingQuestion || isEvaluating || !question) {
      return;
    }

    const check = validateDefenseAnswer(answer, false);
    if (!check.isValid) {
      setError(check.error ?? 'يرجى كتابة إجابة واضحة.');
      return;
    }

    setError(null);
    submittedRef.current = true;
    const used = Math.max(1, DEFENSE_DURATION_SEC - secondsLeftRef.current);
    onSubmitDefense({
      answer: check.normalizedAnswer,
      timeUsedSec: used,
      wasAutoSubmitted: false,
    });
  };

  // SVG circular timer calculations
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const progress = secondsLeft / DEFENSE_DURATION_SEC;
  const strokeDashoffset = circumference * (1 - progress);
  const timerColor =
    secondsLeft <= 15
      ? '#EF4444'
      : secondsLeft <= 30
        ? '#F59E0B'
        : '#38BDF8';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="defense-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/90 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-2xl rounded-2xl bg-[#111827] border border-[#334155] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 bg-[#0F172A] border-b border-[#1E293B] flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#38BDF8]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>مرحلة التحقق من الأصالة (مقفلة ولا يمكن تجاوزها)</span>
            </div>
            <h2
              id="defense-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]"
            >
              سؤال الدفاع الفوري عن الكود (60 ثانية)
            </h2>
          </div>

          {/* Circular 60-Second Countdown */}
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#1E293B"
                strokeWidth="5"
              />
              {!isLoadingQuestion && question && !isEvaluating && (
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke={timerColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-200 ease-out"
                />
              )}
            </svg>
            <span
              className="absolute font-mono text-sm font-bold tabular-nums text-[#F8FAFC]"
              aria-label={`الوقت المتبقي ${secondsLeft} ثانية`}
            >
              {isLoadingQuestion ? '--' : `${secondsLeft}s`}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {isLoadingQuestion ? (
            <div className="py-10 flex flex-col items-center justify-center text-center space-y-4">
              <Loader2 className="w-9 h-9 text-[#38BDF8] animate-spin" />
              <div className="space-y-1">
                <p className="font-display text-base font-semibold text-[#F8FAFC]">
                  يقرأ الذكاء الاصطناعي حلك لتوليد سؤال تحقق مخصص...
                </p>
                <p className="text-xs text-[#94A3B8]">
                  لن يبدأ عداد الـ 60 ثانية إلا بعد ظهور السؤال أمامك مباشرة.
                </p>
              </div>
            </div>
          ) : isEvaluating ? (
            <div className="py-10 flex flex-col items-center justify-center text-center space-y-4">
              <Loader2 className="w-9 h-9 text-[#10B981] animate-spin" />
              <div className="space-y-1">
                <p className="font-display text-base font-semibold text-[#F8FAFC]">
                  جاري تصحيح الحل وتقييم إجابة الدفاع وفق معيار Rubric...
                </p>
                <p className="text-xs text-[#94A3B8]">
                  يتم إصدار درجة Skill Score وتقرير نقاط القوة والفجوات الآن.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="space-y-5">
              {usedFallbackQuestion && (
                <div className="rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-3.5 py-2 text-xs text-[#FDE68A] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <span>تم توليد سؤال الدفاع عبر الوضع الاحتياطي.</span>
                </div>
              )}

              <div className="rounded-xl bg-[#0B1120] border border-[#334155] p-5 space-y-2">
                <p className="text-xs font-medium text-[#38BDF8]">
                  السؤال المخصص لحلك:
                </p>
                <p className="text-base font-medium text-[#F8FAFC] leading-relaxed">
                  {question}
                </p>
                {targetedHint && (
                  <p className="text-xs text-[#94A3B8] pt-2 border-t border-[#1E293B]">
                    محور التقييم: {targetedHint}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="defense-answer-input"
                  className="block text-sm font-medium text-[#E2E8F0] mb-1.5"
                >
                  إجابتك المباشرة (اللصق معطّل)
                </label>
                <textarea
                  id="defense-answer-input"
                  rows={4}
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    if (error) setError(null);
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    onPasteBlocked();
                  }}
                  placeholder="اشرح بإيجاز ووضوح قرارك البرمجي أو التصميمي وكيف يتصرف حلك في الحالة المذكورة..."
                  autoFocus
                  className={`w-full rounded-xl bg-[#0B1120] border p-4 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#38BDF8] leading-relaxed ${
                    error ? 'border-[#EF4444]' : 'border-[#334155]'
                  }`}
                />
                {error && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs text-[#EF4444] flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-[#94A3B8]">
                  عند انتهاء الـ 60 ثانية يُرسل التقييم تلقائياً لحفظ مصداقية
                  الوقت.
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38BDF8] text-[#0B1120] font-display font-bold text-sm hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>تأكيد الإجابة وإصدار التقييم</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
