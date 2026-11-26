'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckSquare,
  Clock,
  EyeOff,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  ASSESSMENT_DURATION_SEC,
  SOLUTION_MAX_LENGTH,
  SOLUTION_MIN_LENGTH,
  calculateIntegrityLevel,
  validateSolutionSubmission,
} from '../services/rulesEngine';
import type {
  Candidate,
  IntegrityLevel,
  Specialization,
  TaskItem,
} from '../types/jisr';

interface AssessmentWorkspaceProps {
  candidate: Candidate;
  specialization: Specialization;
  task: TaskItem;
  usedFallbackTask: boolean;
  fallbackNotice?: string;
  onPasteBlockedToast: (count: number) => void;
  onTabSwitchToast: (count: number) => void;
  onSubmitSolution: (payload: {
    solution: string;
    pasteAttemptsBlocked: number;
    tabSwitchesCount: number;
    integrityLevel: IntegrityLevel;
  }) => void;
  onCancelAssessment: () => void;
}

export default function AssessmentWorkspace({
  candidate,
  specialization,
  task,
  usedFallbackTask,
  fallbackNotice,
  onPasteBlockedToast,
  onTabSwitchToast,
  onSubmitSolution,
  onCancelAssessment,
}: AssessmentWorkspaceProps) {
  const [solution, setSolution] = useState(task.starter_code);
  const [secondsLeft, setSecondsLeft] = useState(ASSESSMENT_DURATION_SEC);
  const [pasteAttempts, setPasteAttempts] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  const pasteToastRef = useRef(onPasteBlockedToast);
  const tabToastRef = useRef(onTabSwitchToast);
  const submitRef = useRef(onSubmitSolution);
  const solutionRef = useRef(solution);
  const pasteCountRef = useRef(pasteAttempts);
  const tabCountRef = useRef(tabSwitches);

  useEffect(() => {
    pasteToastRef.current = onPasteBlockedToast;
    tabToastRef.current = onTabSwitchToast;
    submitRef.current = onSubmitSolution;
  }, [onPasteBlockedToast, onTabSwitchToast, onSubmitSolution]);

  useEffect(() => {
    solutionRef.current = solution;
  }, [solution]);

  useEffect(() => {
    pasteCountRef.current = pasteAttempts;
  }, [pasteAttempts]);

  useEffect(() => {
    tabCountRef.current = tabSwitches;
  }, [tabSwitches]);

  // 30-minute deterministic countdown timer
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          const currentSol = solutionRef.current;
          const level = calculateIntegrityLevel(
            tabCountRef.current,
            pasteCountRef.current
          );
          submitRef.current({
            solution:
              currentSol.trim().length >= SOLUTION_MIN_LENGTH
                ? currentSol
                : `${currentSol}\n// [انتهى وقت الاختبار]`,
            pasteAttemptsBlocked: pasteCountRef.current,
            tabSwitchesCount: tabCountRef.current,
            integrityLevel: level,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Deterministic tab-switch integrity detection (`visibilitychange`)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches((prev) => {
          const next = prev + 1;
          tabToastRef.current(next);
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const integrityLevel = useMemo(
    () => calculateIntegrityLevel(tabSwitches, pasteAttempts),
    [tabSwitches, pasteAttempts]
  );

  const lineCount = useMemo(
    () => Math.max(14, solution.split('\n').length),
    [solution]
  );

  const formattedTime = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [secondsLeft]);

  const trimmedLength = solution.trim().length;

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    setPasteAttempts((prev) => {
      const next = prev + 1;
      pasteToastRef.current(next);
      return next;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${solution.slice(0, start)}  ${solution.slice(end)}`;
      setSolution(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const handleManualSubmit = () => {
    const check = validateSolutionSubmission(solution);
    if (!check.isValid) {
      setValidationError(check.error ?? 'الحل غير صالح.');
      return;
    }
    setValidationError(null);
    onSubmitSolution({
      solution,
      pasteAttemptsBlocked: pasteAttempts,
      tabSwitchesCount: tabSwitches,
      integrityLevel,
    });
  };

  const integrityColor =
    integrityLevel === 'عالية'
      ? 'text-[#10B981]'
      : integrityLevel === 'متوسطة'
        ? 'text-[#F59E0B]'
        : 'text-[#EF4444]';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Deterministic Integrity & Timer Top Bar */}
      <div className="rounded-xl bg-[#111827] border border-[#334155] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm">
          <span className="font-display font-bold text-[#F8FAFC]">
            {candidate.full_name}
          </span>
          <span className="text-[#475569]">·</span>
          <span className="text-[#38BDF8] font-medium">
            {specialization.name_ar}
          </span>
          <span className="text-[#475569]">·</span>
          <span className="font-mono text-xs text-[#94A3B8]">
            {task.topic_tag}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm">
          {/* Live 30:00 Countdown */}
          <div
            className={`flex items-center gap-2 font-mono font-semibold tabular-nums ${
              secondsLeft <= 300 ? 'text-[#EF4444]' : 'text-[#38BDF8]'
            }`}
            aria-label="الوقت المتبقي للاختبار"
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{formattedTime}</span>
          </div>

          <span className="h-4 w-px bg-[#334155] hidden sm:inline" aria-hidden="true" />

          {/* Blocked Paste Attempts */}
          <div
            className="flex items-center gap-1.5 text-[#CBD5E1] tabular-nums"
            title="منع اللصق مفعّل بقاعدة برمجية ثابتة"
          >
            <ShieldAlert
              className={`w-4 h-4 shrink-0 ${
                pasteAttempts > 0 ? 'text-[#F59E0B]' : 'text-[#64748B]'
              }`}
              aria-hidden="true"
            />
            <span>محاولات لصق مرفوضة:</span>
            <strong className="font-mono text-[#F8FAFC]">{pasteAttempts}</strong>
          </div>

          {/* Tab Switches */}
          <div
            className="flex items-center gap-1.5 text-[#CBD5E1] tabular-nums"
            title="رصد مغادرة تبويب الاختبار تلقائياً"
          >
            <EyeOff
              className={`w-4 h-4 shrink-0 ${
                tabSwitches > 0 ? 'text-[#F59E0B]' : 'text-[#64748B]'
              }`}
              aria-hidden="true"
            />
            <span>مغادرة التبويب:</span>
            <strong className="font-mono text-[#F8FAFC]">{tabSwitches}</strong>
          </div>

          {/* Live Integrity Flag */}
          <div className={`flex items-center gap-1.5 font-semibold ${integrityColor}`}>
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الموثوقية: {integrityLevel}</span>
          </div>
        </div>
      </div>

      {/* Transparent Fallback Notice if Fallback Bank was used */}
      {usedFallbackTask && (
        <div
          role="status"
          className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 px-4 py-3 text-xs sm:text-sm text-[#FDE68A] flex items-center gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
          <span>
            {fallbackNotice ||
              'الوضع الاحتياطي نشط: تم اختيار مهمة عملية غير مكررة من بنك المهام المعتمد لضمان استمرارية الاختبار.'}
          </span>
        </div>
      )}

      {/* Split View: Right = Task Brief (5 cols), Left = LTR Monospace Editor (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Right Panel: AI-Generated Practical Task */}
        <aside className="lg:col-span-5 rounded-2xl bg-[#111827] border border-[#334155] p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                <span>المستوى: {task.difficulty}</span>
                <span className="font-mono text-[#38BDF8]">
                  #{task.topic_tag}
                </span>
              </div>
              <h1 className="font-display text-xl font-bold text-[#F8FAFC] leading-snug">
                {task.title}
              </h1>
            </div>

            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {task.description}
            </p>

            <div className="space-y-3 pt-2 border-t border-[#1E293B]">
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                <span>المتطلبات الواجب تحقيقها</span>
              </h2>
              <ol className="space-y-2.5 text-sm text-[#CBD5E1]">
                {task.requirements.map((req, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="font-mono text-xs text-[#38BDF8] font-semibold mt-1 shrink-0 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{req}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E293B] flex items-center justify-between text-xs text-[#94A3B8]">
            <span>النسخ واللصق معطلان لحماية مصداقية الدرجة</span>
            <button
              type="button"
              onClick={onCancelAssessment}
              className="text-[#94A3B8] hover:text-[#EF4444] transition-colors underline underline-offset-4"
            >
              إلغاء المحاولة
            </button>
          </div>
        </aside>

        {/* Left Panel: Protected LTR Code Editor */}
        <section className="lg:col-span-7 rounded-2xl bg-[#111827] border border-[#334155] flex flex-col overflow-hidden">
          {/* Editor Header */}
          <div className="px-4 py-3 bg-[#0F172A] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <Terminal className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span className="font-mono">
                {specialization.task_format === 'code'
                  ? 'solution.js'
                  : specialization.task_format === 'design_spec'
                    ? 'design-spec.md'
                    : 'ai-pipeline.ts'}
              </span>
              <span className="text-[#475569]">·</span>
              <span className="text-[#94A3B8]">محرر محمي (Anti-Paste)</span>
            </div>

            <div
              className={`font-mono text-xs tabular-nums ${
                trimmedLength < SOLUTION_MIN_LENGTH ||
                solution.length > SOLUTION_MAX_LENGTH
                  ? 'text-[#F59E0B]'
                  : 'text-[#10B981]'
              }`}
            >
              {trimmedLength} / {SOLUTION_MAX_LENGTH} حرف (الحد الأدنى{' '}
              {SOLUTION_MIN_LENGTH})
            </div>
          </div>

          {/* LTR Code Surface with Line Numbers */}
          <div
            dir="ltr"
            className="flex-1 flex bg-[#0B1120] min-h-[380px] sm:min-h-[440px] font-mono text-sm leading-6 relative"
          >
            {/* Line Numbers Gutter */}
            <div
              aria-hidden="true"
              className="select-none py-4 px-3 text-right text-xs leading-6 text-[#475569] bg-[#0F172A]/70 border-r border-[#1E293B] min-w-[3rem] tabular-nums"
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i + 1}>{i + 1}</div>
              ))}
            </div>

            <textarea
              id="assessment-code-editor"
              aria-label="محرر الحل العملي"
              value={solution}
              onChange={(e) => {
                setSolution(e.target.value);
                if (validationError) setValidationError(null);
              }}
              onPaste={handlePaste}
              onDrop={(e) => {
                e.preventDefault();
                setPasteAttempts((prev) => {
                  const next = prev + 1;
                  pasteToastRef.current(next);
                  return next;
                });
              }}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="flex-1 w-full bg-transparent text-[#F8FAFC] p-4 leading-6 resize-none focus:outline-none placeholder:text-[#475569]"
              placeholder="// اكتب حلك العملي هنا..."
            />
          </div>

          {/* Validation Error & Submit Footer */}
          <div className="p-4 bg-[#0F172A] border-t border-[#1E293B] space-y-3">
            {validationError && (
              <div
                role="alert"
                className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-3.5 py-2.5 text-xs sm:text-sm text-[#FCA5A5] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#94A3B8]">
                عند التسليم سيظهر سؤال دفاع مباشر لمدة 60 ثانية للتحقق من فهمك
                للكود.
              </p>
              <button
                type="button"
                onClick={handleManualSubmit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38BDF8] text-[#0B1120] font-display font-bold text-sm hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>تسليم الحل والانتقال لسؤال الدفاع</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
