'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  evaluateAttempt,
  fetchAIStatus,
  generateCandidateFitSummary,
  generateCodeDefenseQuestion,
  generatePracticalTask,
} from '../services/aiService';
import { createSeedDatabase, jisrDb } from '../services/database';
import {
  calculateLockedUntil,
  determinePassStatus,
  normalizeRemedialDays,
  type RegistrationInput,
} from '../services/rulesEngine';
import type {
  Candidate,
  CandidateAttempt,
  IntegrityLevel,
  JisrDatabaseSchema,
  PortalTab,
  Specialization,
  TaskItem,
} from '../types/jisr';
import AssessmentWorkspace from './AssessmentWorkspace';
import CodeDefenseModal from './CodeDefenseModal';
import CompanyDashboard from './CompanyDashboard';
import OnboardingScreen from './OnboardingScreen';
import ProofOfCompetenceModal from './ProofOfCompetenceModal';
import ResultScreen from './ResultScreen';
import SpecializationsAdmin from './SpecializationsAdmin';
import ToastContainer, { type ToastMessage } from './ToastContainer';
import TopNavbar from './TopNavbar';

type CandidateStage = 'onboarding' | 'assessment' | 'result';

interface ActiveAssessmentState {
  candidate: Candidate;
  specialization: Specialization;
  task: TaskItem;
  usedFallbackTask: boolean;
  fallbackNotice?: string;
}

interface PendingDefenseState {
  solution: string;
  pasteAttemptsBlocked: number;
  tabSwitchesCount: number;
  integrityLevel: IntegrityLevel;
  isLoadingQuestion: boolean;
  isEvaluating: boolean;
  question: string | null;
  targetedHint: string | null;
  usedFallbackQuestion: boolean;
}

export default function JisrApp() {
  const [db, setDb] = useState<JisrDatabaseSchema>(() => createSeedDatabase());
  const [activeTab, setActiveTab] = useState<PortalTab>('candidate');
  const [candidateStage, setCandidateStage] =
    useState<CandidateStage>('onboarding');
  const [aiConnected, setAiConnected] = useState<boolean | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [isGeneratingTask, setIsGeneratingTask] = useState(false);
  const [activeAssessment, setActiveAssessment] =
    useState<ActiveAssessmentState | null>(null);
  const [pendingDefense, setPendingDefense] =
    useState<PendingDefenseState | null>(null);
  const [latestAttemptId, setLatestAttemptId] = useState<string | null>(null);
  const [previewResultAsCompany, setPreviewResultAsCompany] = useState(false);
  const [generatingFitAttemptId, setGeneratingFitAttemptId] = useState<
    string | null
  >(null);
  const [lastCandidate, setLastCandidate] = useState<Candidate | null>(null);

  const autostartTriggeredRef = useRef(false);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load persisted relational DB + live Gemini status on client mount
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const loaded = jisrDb.load();
      setDb(loaded);

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        if (
          tabParam === 'company' ||
          tabParam === 'admin' ||
          tabParam === 'candidate'
        ) {
          setActiveTab(tabParam);
        }
      }
    });

    void fetchAIStatus().then((status) => {
      if (!cancelled) {
        setAiConnected(status.connected);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Start a new practical assessment using Dynamic Prompt Routing
  const launchAssessment = useCallback(
    async (input: RegistrationInput) => {
      setIsGeneratingTask(true);
      try {
        const { candidate, db: updatedDb } = jisrDb.findOrCreateCandidate(input);
        setDb(updatedDb);
        setLastCandidate(candidate);

        const specialization = updatedDb.specializations.find(
          (s) => s.id === input.selected_specialization_id
        );
        if (!specialization) {
          pushToast('error', 'التخصص غير موجود في قاعدة البيانات.');
          return;
        }

        const prevTags = jisrDb.getPreviousTopicTagsForCandidate(
          candidate.id,
          specialization.id
        );

        const envelope = await generatePracticalTask(specialization, prevTags);
        setDb(jisrDb.load());

        setActiveAssessment({
          candidate,
          specialization,
          task: envelope.data,
          usedFallbackTask: envelope.usedFallback,
          fallbackNotice: envelope.fallbackReason,
        });
        setPendingDefense(null);
        setCandidateStage('assessment');
        setActiveTab('candidate');

        if (envelope.usedFallback) {
          pushToast(
            'warning',
            'تم تشغيل الوضع الاحتياطي لتوليد المهمة',
            envelope.fallbackReason
          );
        } else {
          pushToast(
            'info',
            'تم توليد مهمة عملية متجددة عبر Gemini API',
            `الموضوع: #${envelope.data.topic_tag}`
          );
        }
      } catch (err) {
        pushToast(
          'error',
          'تعذر بدء الاختبار العملي',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setIsGeneratingTask(false);
      }
    },
    [pushToast]
  );

  // Support ?autostart=1 for instant judge/test launch into workspace
  useEffect(() => {
    if (typeof window === 'undefined' || autostartTriggeredRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartTriggeredRef.current = true;
      const timer = window.setTimeout(() => {
        void launchAssessment({
          full_name: 'معين العباسي',
          university_major: 'تقنية المعلومات — تطوير واجهات وخلفيات',
          city: 'صنعاء، اليمن',
          selected_specialization_id: 'spec_web_dev',
        });
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [launchAssessment]);

  // Step 2 -> Step 3: Submit code solution and generate targeted 60s Code Defense question
  const handleSubmitSolution = useCallback(
    async (payload: {
      solution: string;
      pasteAttemptsBlocked: number;
      tabSwitchesCount: number;
      integrityLevel: IntegrityLevel;
    }) => {
      if (!activeAssessment) return;

      setPendingDefense({
        ...payload,
        isLoadingQuestion: true,
        isEvaluating: false,
        question: null,
        targetedHint: null,
        usedFallbackQuestion: false,
      });

      const envelope = await generateCodeDefenseQuestion(
        activeAssessment.specialization,
        activeAssessment.task,
        payload.solution
      );

      setPendingDefense((prev) =>
        prev
          ? {
              ...prev,
              isLoadingQuestion: false,
              question: envelope.data.defense_question,
              targetedHint: envelope.data.targeted_logic_hint,
              usedFallbackQuestion: envelope.usedFallback,
            }
          : null
      );
    },
    [activeAssessment]
  );

  // Step 3 -> Step 4: Submit 60s defense answer, evaluate via Gemini Rubric, persist attempt
  const handleSubmitDefense = useCallback(
    async (defensePayload: {
      answer: string;
      timeUsedSec: number;
      wasAutoSubmitted: boolean;
    }) => {
      if (!activeAssessment || !pendingDefense || !pendingDefense.question) {
        return;
      }

      setPendingDefense((prev) =>
        prev ? { ...prev, isEvaluating: true } : null
      );

      const evalEnvelope = await evaluateAttempt(
        activeAssessment.specialization,
        activeAssessment.task,
        pendingDefense.solution,
        pendingDefense.question,
        defensePayload.answer
      );

      const score = evalEnvelope.data.skill_score;
      const status = determinePassStatus(score);
      const remedialDays = normalizeRemedialDays(
        status,
        evalEnvelope.data.remedial_days
      );
      const lockedUntil = calculateLockedUntil(status, remedialDays);

      const newAttempt: CandidateAttempt = {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        candidate_id: activeAssessment.candidate.id,
        specialization_id: activeAssessment.specialization.id,
        task_id: activeAssessment.task.id,
        task_title: activeAssessment.task.title,
        topic_tag: activeAssessment.task.topic_tag,
        submitted_solution: pendingDefense.solution,
        paste_attempts_blocked: pendingDefense.pasteAttemptsBlocked,
        tab_switches_count: pendingDefense.tabSwitchesCount,
        integrity_level: pendingDefense.integrityLevel,
        defense_question: pendingDefense.question,
        defense_answer: defensePayload.answer,
        defense_time_used_sec: defensePayload.timeUsedSec,
        skill_score: score,
        status,
        strengths: evalEnvelope.data.strengths,
        gaps: evalEnvelope.data.gaps,
        code_review_notes: evalEnvelope.data.code_review_notes,
        defense_assessment: evalEnvelope.data.defense_assessment,
        remedial_plan:
          status === 'passed' ? null : evalEnvelope.data.remedial_plan,
        remedial_days: remedialDays,
        locked_until: lockedUntil,
        ai_fit_summary: null,
        recommended_interview_focus: null,
        is_shortlisted_by_company: false,
        evaluation_duration_sec: evalEnvelope.durationSec,
        is_fallback_mode:
          evalEnvelope.usedFallback || activeAssessment.usedFallbackTask,
        created_at: new Date().toISOString(),
      };

      const nextDb = jisrDb.addAttempt(newAttempt);
      setDb(nextDb);
      setLatestAttemptId(newAttempt.id);
      setPendingDefense(null);
      setActiveAssessment(null);
      setCandidateStage('result');

      if (status === 'passed') {
        pushToast(
          'success',
          `تهانينا! حققت Skill Score ${score}/100`,
          'تم توثيق ملف إثبات الكفاءة وإضافته تلقائياً إلى لوحة الشركات.'
        );
      } else {
        pushToast(
          'warning',
          `الدرجة ${score}/100 — تم إعداد مسار علاجي مخصص`,
          `مدة التأهيل المقترحة: ${remedialDays} أيام قبل إعادة المحاولة.`
        );
      }
    },
    [activeAssessment, pendingDefense, pushToast]
  );

  // Demo Fast-Forward Lock handler (for Judges testing non-repeating retake)
  const handleFastForwardLock = useCallback(
    (attemptId: string, launchImmediately = false) => {
      const nextDb = jisrDb.fastForwardRetakeLock(attemptId);
      setDb(nextDb);
      pushToast(
        'info',
        'تمت محاكاة انتهاء مدة التأهيل',
        'أُزيل القفل الزمني ويمكن الآن بدء اختبار متجدد غير مكرر.'
      );

      if (launchImmediately) {
        const attempt = nextDb.candidate_attempts.find((a) => a.id === attemptId);
        const cand = attempt
          ? nextDb.candidates.find((c) => c.id === attempt.candidate_id)
          : null;
        if (attempt && cand) {
          void launchAssessment({
            full_name: cand.full_name,
            university_major: cand.university_major,
            city: cand.city,
            selected_specialization_id: attempt.specialization_id,
          });
        }
      }
    },
    [launchAssessment, pushToast]
  );

  // Company Dashboard: Generate/Refresh AI Fit Summary
  const handleGenerateFitSummary = useCallback(
    async (attemptId: string, roleNeed: string) => {
      const attempt = db.candidate_attempts.find((a) => a.id === attemptId);
      if (!attempt) return;
      const candidate = db.candidates.find((c) => c.id === attempt.candidate_id);
      const spec = db.specializations.find(
        (s) => s.id === attempt.specialization_id
      );
      if (!candidate || !spec) return;

      setGeneratingFitAttemptId(attemptId);
      try {
        const envelope = await generateCandidateFitSummary(
          spec,
          candidate.full_name,
          attempt,
          roleNeed
        );
        const nextDb = jisrDb.updateAttempt(attemptId, {
          ai_fit_summary: envelope.data.fit_summary,
          recommended_interview_focus:
            envelope.data.recommended_interview_focus,
        });
        setDb(nextDb);
        pushToast(
          envelope.usedFallback ? 'warning' : 'success',
          envelope.usedFallback
            ? 'تم توليد ملخص الملاءمة (الوضع الاحتياطي)'
            : 'تم تحديث ملخص الملاءمة عبر Gemini API'
        );
      } finally {
        setGeneratingFitAttemptId(null);
      }
    },
    [db, pushToast]
  );

  // Company Dashboard: Shortlist Toggle
  const handleToggleShortlist = useCallback(
    (attemptId: string) => {
      const attempt = db.candidate_attempts.find((a) => a.id === attemptId);
      if (!attempt) return;
      const nextValue = !attempt.is_shortlisted_by_company;
      const nextDb = jisrDb.updateAttempt(attemptId, {
        is_shortlisted_by_company: nextValue,
      });
      setDb(nextDb);
      pushToast(
        'success',
        nextValue
          ? 'تم ترشيح المرشح للمقابلة بنجاح'
          : 'تم إلغاء ترشيح المرشح من قائمة المقابلات'
      );
    },
    [db, pushToast]
  );

  // Admin: Toggle Specialization Active
  const handleToggleSpecActive = useCallback(
    (specId: string) => {
      const target = db.specializations.find((s) => s.id === specId);
      if (!target) return;

      // Prevent disabling the last active specialization
      const activeSpecs = db.specializations.filter((s) => s.is_active);
      if (target.is_active && activeSpecs.length <= 1) {
        pushToast(
          'warning',
          'يجب إبقاء تخصص واحد مفعّل على الأقل',
          'فعّل تخصصاً آخر أولاً قبل تعطيل هذا التخصص.'
        );
        return;
      }

      const nextDb = jisrDb.toggleSpecializationActive(specId);
      setDb(nextDb);
      pushToast(
        'success',
        !target.is_active
          ? `تم تفعيل تخصص «${target.name_ar}» فورياً`
          : `تم إخفاء تخصص «${target.name_ar}» من بوابة الخريج`,
        'انعكس التغيير لحظياً على القائمة المنسدلة ومحرك التوجيه.'
      );
    },
    [db.specializations, pushToast]
  );

  // Admin: Create/Update Specialization & Prompt
  const handleSaveSpecialization = useCallback(
    (spec: Specialization) => {
      const exists = db.specializations.some((s) => s.id === spec.id);
      const nextDb = jisrDb.upsertSpecialization(spec);
      setDb(nextDb);
      pushToast(
        'success',
        exists
          ? `تم تحديث برومبت ومعيار «${spec.name_ar}»`
          : `تمت إضافة تخصص «${spec.name_ar}» بنجاح`,
        `المفتاح الرئيسي: ${spec.id} — جاهز للتوجيه الفوري لـ Gemini API.`
      );
    },
    [db.specializations, pushToast]
  );

  const handleResetDemoData = useCallback(() => {
    const fresh = jisrDb.resetDatabase();
    setDb(fresh);
    setActiveAssessment(null);
    setPendingDefense(null);
    setLatestAttemptId(null);
    setCandidateStage('onboarding');
    setLastCandidate(null);
    pushToast(
      'info',
      'تمت إعادة ضبط البيانات التجريبية',
      'أُعيدت الجداول الافتراضية (3 تخصصات، 4 مرشحين تجريبيين، وبنك المهام).'
    );
  }, [pushToast]);

  const latestAttempt = useMemo(() => {
    if (!latestAttemptId) return null;
    return (
      db.candidate_attempts.find((a) => a.id === latestAttemptId) ?? null
    );
  }, [db.candidate_attempts, latestAttemptId]);

  const latestAttemptCandidate = useMemo(() => {
    if (!latestAttempt) return null;
    return (
      db.candidates.find((c) => c.id === latestAttempt.candidate_id) ?? null
    );
  }, [db.candidates, latestAttempt]);

  const latestAttemptSpec = useMemo(() => {
    if (!latestAttempt) return undefined;
    return db.specializations.find(
      (s) => s.id === latestAttempt.specialization_id
    );
  }, [db.specializations, latestAttempt]);

  const handleSelectTab = (tab: PortalTab) => {
    if (activeAssessment && tab !== 'candidate') {
      pushToast(
        'warning',
        'لديك اختبار عملي نشط حالياً',
        'أكمل تسليم حلك أو ألغِ المحاولة أولاً قبل مغادرة بيئة الاختبار.'
      );
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1120] text-[#F8FAFC]">
      <TopNavbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        aiConnected={aiConnected}
        onResetDemoData={handleResetDemoData}
        isAssessmentActive={Boolean(activeAssessment)}
      />

      <main className="flex-1">
        {activeTab === 'candidate' && (
          <>
            {candidateStage === 'onboarding' && (
              <OnboardingScreen
                specializations={db.specializations}
                candidates={db.candidates}
                attempts={db.candidate_attempts}
                isGeneratingTask={isGeneratingTask}
                onStartAssessment={(input) => {
                  void launchAssessment(input);
                }}
                onGoToAdmin={() => setActiveTab('admin')}
                onFastForwardLock={(attemptId) =>
                  handleFastForwardLock(attemptId, false)
                }
                initialCandidate={lastCandidate}
              />
            )}

            {candidateStage === 'assessment' && activeAssessment && (
              <AssessmentWorkspace
                candidate={activeAssessment.candidate}
                specialization={activeAssessment.specialization}
                task={activeAssessment.task}
                usedFallbackTask={activeAssessment.usedFallbackTask}
                fallbackNotice={activeAssessment.fallbackNotice}
                onPasteBlockedToast={(count) =>
                  pushToast(
                    'warning',
                    'تم منع اللصق (Anti-Paste)',
                    `حفاظاً على مصداقية درجة Skill Score أمام الشركات، تم رصد وحظر محاولة اللصق رقم ${count}.`
                  )
                }
                onTabSwitchToast={(count) =>
                  pushToast(
                    'warning',
                    'تم رصد مغادرة تبويب الاختبار',
                    `سُجّلت مغادرة التبويب رقم ${count} في مؤشر الموثوقية (Integrity Flag).`
                  )
                }
                onSubmitSolution={(payload) => {
                  void handleSubmitSolution(payload);
                }}
                onCancelAssessment={() => {
                  setActiveAssessment(null);
                  setPendingDefense(null);
                  setCandidateStage('onboarding');
                }}
              />
            )}

            {candidateStage === 'result' &&
              latestAttempt &&
              latestAttemptCandidate && (
                <>
                  <ResultScreen
                    attempt={latestAttempt}
                    candidate={latestAttemptCandidate}
                    specialization={latestAttemptSpec}
                    onPreviewAsCompany={() => setPreviewResultAsCompany(true)}
                    onGoToCompanyDashboard={() => setActiveTab('company')}
                    onFastForwardAndRetake={(attemptId) =>
                      handleFastForwardLock(attemptId, true)
                    }
                    onStartNewAttempt={() => {
                      void launchAssessment({
                        full_name: latestAttemptCandidate.full_name,
                        university_major:
                          latestAttemptCandidate.university_major,
                        city: latestAttemptCandidate.city,
                        selected_specialization_id:
                          latestAttempt.specialization_id,
                      });
                    }}
                    onBackToOnboarding={() => {
                      setCandidateStage('onboarding');
                    }}
                  />

                  {previewResultAsCompany && (
                    <ProofOfCompetenceModal
                      candidate={latestAttemptCandidate}
                      attempt={latestAttempt}
                      specialization={latestAttemptSpec}
                      isGeneratingFit={
                        generatingFitAttemptId === latestAttempt.id
                      }
                      onGenerateFitSummary={handleGenerateFitSummary}
                      onToggleShortlist={handleToggleShortlist}
                      onClose={() => setPreviewResultAsCompany(false)}
                      previewModeOnly
                    />
                  )}
                </>
              )}
          </>
        )}

        {activeTab === 'company' && (
          <CompanyDashboard
            specializations={db.specializations}
            candidates={db.candidates}
            attempts={db.candidate_attempts}
            generatingFitAttemptId={generatingFitAttemptId}
            onGenerateFitSummary={handleGenerateFitSummary}
            onToggleShortlist={handleToggleShortlist}
          />
        )}

        {activeTab === 'admin' && (
          <SpecializationsAdmin
            specializations={db.specializations}
            onToggleActive={handleToggleSpecActive}
            onSaveSpecialization={handleSaveSpecialization}
          />
        )}
      </main>

      {/* Locked 60-Second Code Defense Modal */}
      {pendingDefense && (
        <CodeDefenseModal
          isLoadingQuestion={pendingDefense.isLoadingQuestion}
          isEvaluating={pendingDefense.isEvaluating}
          question={pendingDefense.question}
          targetedHint={pendingDefense.targetedHint}
          usedFallbackQuestion={pendingDefense.usedFallbackQuestion}
          onPasteBlocked={() =>
            pushToast(
              'warning',
              'اللصق معطّل في نافذة الدفاع',
              'اكتب شرحك المباشر بلغتك الخاصة لإثبات فهمك للحل.'
            )
          }
          onSubmitDefense={(payload) => {
            void handleSubmitDefense(payload);
          }}
        />
      )}

      {/* Clean Attribution Footer */}
      <footer className="border-t border-[#1E293B] bg-[#0B1120] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>
            <strong className="text-[#CBD5E1]">جِسر (Jisr)</strong> · هاكاثون
            شِراع 2026 (مركز EMC / منصة فلك — قطاع العمل والاقتصاد الرقمي)
          </p>
          <p>
            فريق AMMA: عمار زهير · منير باحويرث · عبدالكريم رشاد · منصور كامل
          </p>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
