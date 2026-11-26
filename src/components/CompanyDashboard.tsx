'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  CheckCircle2,
  Eye,
  Filter,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  PASS_SCORE_THRESHOLD,
  filterAndSortQualifiedCandidates,
  type QualifiedCandidateRow,
} from '../services/rulesEngine';
import type {
  Candidate,
  CandidateAttempt,
  Specialization,
} from '../types/jisr';
import ProofOfCompetenceModal from './ProofOfCompetenceModal';

interface CompanyDashboardProps {
  specializations: Specialization[];
  candidates: Candidate[];
  attempts: CandidateAttempt[];
  generatingFitAttemptId: string | null;
  onGenerateFitSummary: (attemptId: string, roleNeed: string) => void;
  onToggleShortlist: (attemptId: string) => void;
}

export default function CompanyDashboard({
  specializations,
  candidates,
  attempts,
  generatingFitAttemptId,
  onGenerateFitSummary,
  onToggleShortlist,
}: CompanyDashboardProps) {
  const [selectedSpecId, setSelectedSpecId] = useState<string>('all');
  const [minScore, setMinScore] = useState<number>(PASS_SCORE_THRESHOLD);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openedAttemptId, setOpenedAttemptId] = useState<string | null>(null);

  // All qualified (status === 'passed') for KPI baseline
  const allQualified = useMemo(
    () =>
      filterAndSortQualifiedCandidates(attempts, candidates, specializations, {
        specializationId: 'all',
        minScore: PASS_SCORE_THRESHOLD,
        searchQuery: '',
      }),
    [attempts, candidates, specializations]
  );

  // Filtered & sorted descending deterministically (Zero AI)
  const filteredRows = useMemo(
    () =>
      filterAndSortQualifiedCandidates(attempts, candidates, specializations, {
        specializationId: selectedSpecId,
        minScore,
        searchQuery,
      }),
    [attempts, candidates, specializations, selectedSpecId, minScore, searchQuery]
  );

  const avgScore = useMemo(() => {
    if (allQualified.length === 0) return 0;
    const sum = allQualified.reduce((acc, r) => acc + r.attempt.skill_score, 0);
    return Math.round(sum / allQualified.length);
  }, [allQualified]);

  const shortlistedCount = useMemo(
    () => allQualified.filter((r) => r.attempt.is_shortlisted_by_company).length,
    [allQualified]
  );

  const openedRow: QualifiedCandidateRow | undefined = useMemo(() => {
    if (!openedAttemptId) return undefined;
    return allQualified.find((r) => r.attempt.id === openedAttemptId);
  }, [allQualified, openedAttemptId]);

  const integrityColor = (level: CandidateAttempt['integrity_level']) =>
    level === 'عالية'
      ? 'text-[#10B981]'
      : level === 'متوسطة'
        ? 'text-[#F59E0B]'
        : 'text-[#EF4444]';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#38BDF8]">
            بوابة أصحاب العمل وفرق التوظيف التقني
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
            لوحة فرز المرشحين المؤهلين عملياً
          </h1>
          <p className="text-sm text-[#94A3B8]">
            تُعرض هنا حصراً ملفات الخريجين المجتازين بعتبة{' '}
            <span className="font-mono text-[#10B981]">Skill Score ≥ 70</span>،
            مرتّبين تنازلياً بقواعد برمجية حتمية مع ملف إثبات كفاءة كامل.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <section
        aria-label="مؤشرات لوحة الشركات"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-xl bg-[#111827] border border-[#334155] p-5">
          <p className="text-xs text-[#94A3B8]">المؤهلون الجاهزون للتوظيف (≥ 70)</p>
          <p className="font-display text-3xl font-bold text-[#F8FAFC] tabular-nums mt-2">
            {allQualified.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#111827] border border-[#334155] p-5">
          <p className="text-xs text-[#94A3B8]">متوسط درجة الكفاءة (Skill Score)</p>
          <p className="font-display text-3xl font-bold text-[#38BDF8] tabular-nums mt-2">
            {avgScore}
            <span className="text-base font-mono text-[#64748B] font-normal">
              /100
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-[#111827] border border-[#334155] p-5">
          <p className="text-xs text-[#94A3B8]">المرشحون المختارون للمقابلة</p>
          <p className="font-display text-3xl font-bold text-[#10B981] tabular-nums mt-2">
            {shortlistedCount}
          </p>
        </div>
      </section>

      {/* Deterministic Filter Bar (Zero AI) */}
      <section
        aria-label="أدوات الفلترة الحتمية"
        className="rounded-2xl bg-[#111827] border border-[#334155] p-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {/* Search by Name / Major / City */}
          <div className="md:col-span-5">
            <label
              htmlFor="company-search-input"
              className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
            >
              بحث بالاسم أو التخصص الجامعي أو المدينة
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="company-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الخريج (مثال: معين، سارة، خالد)..."
                className="w-full rounded-xl bg-[#0B1120] border border-[#334155] pr-10 pl-4 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
              />
            </div>
          </div>

          {/* Specialization Filter connected to `specializations` */}
          <div className="md:col-span-4">
            <label
              htmlFor="company-spec-filter"
              className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
            >
              التخصص التقني
            </label>
            <select
              id="company-spec-filter"
              value={selectedSpecId}
              onChange={(e) => setSelectedSpecId(e.target.value)}
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
            >
              <option value="all">جميع التخصصات ({allQualified.length})</option>
              {specializations.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.name_ar} {!spec.is_active ? '(غير مفعّل للخريجين)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Minimum Skill Score Filter */}
          <div className="md:col-span-3">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="company-min-score"
                className="text-xs font-medium text-[#CBD5E1]"
              >
                الحد الأدنى للدرجة
              </label>
              <span className="font-mono text-xs font-bold text-[#38BDF8] tabular-nums">
                ≥ {minScore}
              </span>
            </div>
            <input
              id="company-min-score"
              type="range"
              min={70}
              max={95}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-full accent-[#38BDF8] cursor-pointer h-2 bg-[#1E293B] rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* High-Density Qualified Candidates Table */}
      <section className="rounded-2xl bg-[#111827] border border-[#334155] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <ArrowDownWideNarrow className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            <span>قائمة المؤهلين (مرتّبة تنازلياً حسب Skill Score)</span>
          </div>
          <span className="text-xs text-[#94A3B8] tabular-nums">
            المعروض: {filteredRows.length} مرشح
          </span>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Users className="w-10 h-10 text-[#475569] mx-auto" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#E2E8F0]">
              لا يوجد مرشحون مؤهلون يطابقون معايير الفلترة الحالية
            </p>
            <p className="text-xs text-[#94A3B8]">
              جرّب خفض الحد الأدنى للدرجة إلى 70 أو اختيار جميع التخصصات.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedSpecId('all');
                setMinScore(PASS_SCORE_THRESHOLD);
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E293B] border border-[#334155] text-xs font-medium text-[#38BDF8] hover:bg-[#334155]"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>إعادة ضبط الفلاتر</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-[#1E293B] bg-[#0F172A]/70 text-xs font-medium text-[#94A3B8]">
                  <th className="py-3.5 px-5">المرشح</th>
                  <th className="py-3.5 px-4">التخصص التقني</th>
                  <th className="py-3.5 px-4">الدرجة (Skill Score)</th>
                  <th className="py-3.5 px-4">الموثوقية</th>
                  <th className="py-3.5 px-4">حالة الترشيح</th>
                  <th className="py-3.5 px-5 text-left">ملف الإثبات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B] text-sm">
                {filteredRows.map(({ attempt, candidate, specialization }) => (
                  <tr
                    key={attempt.id}
                    className="hover:bg-[#1E293B]/50 transition-colors"
                  >
                    <td className="py-4 px-5">
                      <p className="font-display font-bold text-[#F8FAFC]">
                        {candidate.full_name}
                      </p>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        {candidate.university_major} · {candidate.city}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-sm text-[#E2E8F0]">
                        {specialization?.name_ar ?? attempt.specialization_id}
                      </p>
                      <p className="text-xs text-[#64748B] font-mono mt-0.5">
                        #{attempt.topic_tag}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-display text-lg font-bold text-[#10B981] tabular-nums">
                        {attempt.skill_score}
                      </span>
                      <span className="font-mono text-xs text-[#64748B]">
                        /100
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${integrityColor(
                          attempt.integrity_level
                        )}`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{attempt.integrity_level}</span>
                      </span>
                      <p className="text-[11px] text-[#64748B] tabular-nums mt-0.5">
                        تبويب: {attempt.tab_switches_count} · لصق:{' '}
                        {attempt.paste_attempts_blocked}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      {attempt.is_shortlisted_by_company ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>مُرشّح للمقابلة</span>
                        </span>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">متاح للترشيح</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-left">
                      <button
                        type="button"
                        onClick={() => setOpenedAttemptId(attempt.id)}
                        aria-label={`فتح ملف إثبات الكفاءة للمرشح ${candidate.full_name}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E293B] border border-[#334155] text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/10 transition-colors whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ملف إثبات الكفاءة</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Proof of Competence Drawer */}
      {openedRow && (
        <ProofOfCompetenceModal
          candidate={openedRow.candidate}
          attempt={openedRow.attempt}
          specialization={openedRow.specialization}
          isGeneratingFit={generatingFitAttemptId === openedRow.attempt.id}
          onGenerateFitSummary={onGenerateFitSummary}
          onToggleShortlist={onToggleShortlist}
          onClose={() => setOpenedAttemptId(null)}
        />
      )}
    </div>
  );
}
