'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Code2,
  Cpu,
  Database,
  Edit3,
  Layers,
  Layout,
  Plus,
  Save,
  X,
} from 'lucide-react';
import {
  validateSpecializationForm,
  type SpecializationFormInput,
} from '../services/rulesEngine';
import type { Specialization, TaskFormat } from '../types/jisr';

interface SpecializationsAdminProps {
  specializations: Specialization[];
  onToggleActive: (specId: string) => void;
  onSaveSpecialization: (spec: Specialization) => void;
}

const DEFAULT_NEW_SPEC: SpecializationFormInput & {
  icon: string;
  is_active: boolean;
} = {
  name_ar: '',
  name_en: '',
  description: '',
  task_format: 'code',
  icon: 'database',
  is_active: true,
  system_prompt:
    'أنت مقيّم تقني أول معتمد في منصة «جِسر (Jisr)». مهمتك توليد مهام عملية واقعية وتقييم حلول الخريجين بموضوعية صارمة بناءً على الدليل، مع التحقق من الفهم الحقيقي عبر سؤال الدفاع السريع (60 ثانية).',
  rubric_criteria:
    '1. صحة المنطق وتحقيق المتطلبات الوظيفية: 40 درجة.\n2. جودة البنية ونظافة الحل وقابلية الصيانة: 25 درجة.\n3. معالجة الحالات الحدية والأخطاء: 20 درجة.\n4. إثبات الفهم في سؤال الدفاع (60 ثانية): 15 درجة.',
};

function renderSpecIcon(icon: string) {
  switch (icon) {
    case 'layout':
      return <Layout className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />;
    case 'cpu':
      return <Cpu className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />;
    case 'database':
      return <Database className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />;
    case 'layers':
      return <Layers className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />;
    default:
      return <Code2 className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />;
  }
}

export default function SpecializationsAdmin({
  specializations,
  onToggleActive,
  onSaveSpecialization,
}: SpecializationsAdminProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [description, setDescription] = useState('');
  const [taskFormat, setTaskFormat] = useState<TaskFormat>('code');
  const [icon, setIcon] = useState('code');
  const [isActive, setIsActive] = useState(true);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [rubricCriteria, setRubricCriteria] = useState('');
  const [errors, setErrors] = useState<
    Partial<Record<keyof SpecializationFormInput, string>>
  >({});

  const openCreateModal = () => {
    setEditingId(null);
    setNameAr(DEFAULT_NEW_SPEC.name_ar);
    setNameEn(DEFAULT_NEW_SPEC.name_en);
    setDescription(DEFAULT_NEW_SPEC.description);
    setTaskFormat(DEFAULT_NEW_SPEC.task_format);
    setIcon(DEFAULT_NEW_SPEC.icon);
    setIsActive(DEFAULT_NEW_SPEC.is_active);
    setSystemPrompt(DEFAULT_NEW_SPEC.system_prompt);
    setRubricCriteria(DEFAULT_NEW_SPEC.rubric_criteria);
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (spec: Specialization) => {
    setEditingId(spec.id);
    setNameAr(spec.name_ar);
    setNameEn(spec.name_en);
    setDescription(spec.description);
    setTaskFormat(spec.task_format);
    setIcon(spec.icon);
    setIsActive(spec.is_active);
    setSystemPrompt(spec.system_prompt);
    setRubricCriteria(spec.rubric_criteria);
    setErrors({});
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSpecializationForm({
      name_ar: nameAr,
      name_en: nameEn,
      description,
      system_prompt: systemPrompt,
      rubric_criteria: rubricCriteria,
      task_format: taskFormat,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    const existing = editingId
      ? specializations.find((s) => s.id === editingId)
      : null;

    const slugBase = nameEn
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    const spec: Specialization = {
      id: existing?.id ?? `spec_${slugBase || 'custom'}_${Date.now().toString(36).slice(-4)}`,
      name_ar: nameAr.trim(),
      name_en: nameEn.trim(),
      description: description.trim(),
      icon,
      is_active: isActive,
      task_format: taskFormat,
      system_prompt: systemPrompt.trim(),
      rubric_criteria: rubricCriteria.trim(),
      created_at: existing?.created_at ?? new Date().toISOString(),
    };

    onSaveSpecialization(spec);
    setIsModalOpen(false);
  };

  const activeCount = specializations.filter((s) => s.is_active).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-medium text-[#38BDF8]">
            محرك التوجيه الديناميكي (Dynamic Prompt Routing)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
            إعدادات التخصصات وملفات System Prompts
          </h1>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            أضف أو فعّل أي تخصص تقني وعدّل تعليمات النظام (
            <span className="font-mono text-[#CBD5E1]">system_prompt</span>)
            ومعيار الدرجات (
            <span className="font-mono text-[#CBD5E1]">rubric_criteria</span>)
            فينعكس فوراً في القائمة المنسدلة ومحرك Gemini API عبر المفتاح
            الرئيسي <span className="font-mono text-[#38BDF8]">id</span> دون
            تعديل أي سطر كود.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#38BDF8] text-[#0B1120] font-display font-bold text-sm hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>إضافة تخصص جديد</span>
        </button>
      </div>

      {/* Summary Line */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8] border-b border-[#1E293B] pb-4 tabular-nums">
        <span>إجمالي التخصصات في القاعدة: {specializations.length}</span>
        <span className="text-[#475569]">·</span>
        <span className="text-[#10B981] font-semibold">
          المفعّلة حالياً: {activeCount}
        </span>
        <span className="text-[#475569]">·</span>
        <span>
          المخفية / الجاهزة للتفعيل: {specializations.length - activeCount}
        </span>
      </div>

      {/* Specializations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {specializations.map((spec) => (
          <article
            key={spec.id}
            className="rounded-2xl bg-[#111827] border border-[#334155] p-6 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-4">
              {/* Top Row: Name + PK + Active Switch */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-[#0B1120] border border-[#1E293B] shrink-0">
                    {renderSpecIcon(spec.icon)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                      {spec.name_ar}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mt-1 font-mono">
                      <span className="text-[#38BDF8]">PK: {spec.id}</span>
                      <span className="text-[#475569]">·</span>
                      <span>{spec.task_format}</span>
                    </div>
                  </div>
                </div>

                {/* Live Active Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={spec.is_active}
                  aria-label={`تبديل حالة التفعيل لتخصص ${spec.name_ar}`}
                  onClick={() => onToggleActive(spec.id)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                    spec.is_active
                      ? 'bg-[#10B981] border-[#10B981]'
                      : 'bg-[#1E293B] border-[#475569]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                      spec.is_active ? '-translate-x-1' : '-translate-x-6'
                    }`}
                  />
                </button>
              </div>

              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {spec.description}
              </p>

              {/* Live Prompt & Rubric Snippets */}
              <div className="space-y-3 pt-2 border-t border-[#1E293B]">
                <div>
                  <p className="text-xs font-semibold text-[#94A3B8] mb-1">
                    System Instruction (مُحقن في Gemini API):
                  </p>
                  <div className="bg-[#0B1120] border border-[#1E293B] rounded-lg p-3">
                    <p className="text-xs text-[#CBD5E1] line-clamp-3 leading-relaxed">
                      {spec.system_prompt}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#94A3B8] mb-1">
                    معيار التصحيح (Rubric Criteria):
                  </p>
                  <div className="bg-[#0B1120] border border-[#1E293B] rounded-lg p-3">
                    <p className="text-xs text-[#CBD5E1] line-clamp-2 leading-relaxed">
                      {spec.rubric_criteria}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-[#1E293B] flex items-center justify-between gap-3">
              <span
                className={`text-xs font-semibold ${
                  spec.is_active ? 'text-[#10B981]' : 'text-[#F59E0B]'
                }`}
              >
                {spec.is_active
                  ? 'مفعّل — يظهر فورياً للخريجين'
                  : 'مخفي — يظهر بشارة «يُفعّل من الإعدادات»'}
              </span>

              <button
                type="button"
                onClick={() => openEditModal(spec)}
                aria-label={`تعديل البرومبت والمعيار لتخصص ${spec.name_ar}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E293B] border border-[#334155] text-xs font-semibold text-[#F8FAFC] hover:border-[#38BDF8] hover:text-[#38BDF8] transition-colors whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تعديل البرومبت والمعيار</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Create / Edit Specialization Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="spec-editor-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/85 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-[#111827] border border-[#334155] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-[#0F172A] border-b border-[#1E293B] flex items-center justify-between gap-4 shrink-0">
              <h2
                id="spec-editor-modal-title"
                className="font-display text-lg font-bold text-[#F8FAFC]"
              >
                {editingId
                  ? `تعديل التخصص والبرومبت (${editingId})`
                  : 'إضافة تخصص تقني جديد لقاعدة البيانات'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="إغلاق نافذة تعديل التخصص"
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1E293B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="spec-name-ar"
                    className="block text-xs font-medium text-[#E2E8F0] mb-1.5"
                  >
                    اسم التخصص بالعربية *
                  </label>
                  <input
                    id="spec-name-ar"
                    type="text"
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="مثال: الأمن السيبراني وتأمين الأنظمة"
                    className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                  />
                  {errors.name_ar && (
                    <p className="mt-1 text-xs text-[#EF4444] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{errors.name_ar}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="spec-name-en"
                    className="block text-xs font-medium text-[#E2E8F0] mb-1.5"
                  >
                    الاسم بالإنجليزية (لإنشاء PK Slug) *
                  </label>
                  <input
                    id="spec-name-en"
                    type="text"
                    dir="ltr"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="Cybersecurity Engineering"
                    className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                  />
                  {errors.name_en && (
                    <p className="mt-1 text-xs text-[#EF4444] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{errors.name_en}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="spec-description"
                  className="block text-xs font-medium text-[#E2E8F0] mb-1.5"
                >
                  وصف التخصص *
                </label>
                <input
                  id="spec-description"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="وصف مختصر لما يقيسه الاختبار العملي في هذا التخصص..."
                  className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-[#EF4444] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{errors.description}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="spec-format"
                    className="block text-xs font-medium text-[#E2E8F0] mb-1.5"
                  >
                    نوع المحرر والاختبار (task_format)
                  </label>
                  <select
                    id="spec-format"
                    value={taskFormat}
                    onChange={(e) => setTaskFormat(e.target.value as TaskFormat)}
                    className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                  >
                    <option value="code">محرر كود برمجي (code)</option>
                    <option value="design_spec">
                      مواصفة تصميم وتدفق مستخدم (design_spec)
                    </option>
                    <option value="ai_architecture">
                      معمارية ذكاء اصطناعي وبيانات (ai_architecture)
                    </option>
                  </select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 accent-[#10B981] rounded"
                    />
                    <span className="text-sm font-medium text-[#E2E8F0]">
                      تفعيل التخصص فور الحفظ (is_active)
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label
                  htmlFor="spec-system-prompt"
                  className="block text-xs font-medium text-[#E2E8F0] mb-1.5"
                >
                  تعليمات النظام (system_prompt — تُحقن ديناميكياً في Gemini API) *
                </label>
                <textarea
                  id="spec-system-prompt"
                  rows={5}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  className="w-full rounded-xl bg-[#0B1120] border border-[#334155] p-3.5 text-sm text-[#F8FAFC] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                />
                {errors.system_prompt && (
                  <p className="mt-1 text-xs text-[#EF4444] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{errors.system_prompt}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="spec-rubric"
                  className="block text-xs font-medium text-[#E2E8F0] mb-1.5"
                >
                  معيار توزيع الدرجات (rubric_criteria — 100 درجة) *
                </label>
                <textarea
                  id="spec-rubric"
                  rows={4}
                  value={rubricCriteria}
                  onChange={(e) => setRubricCriteria(e.target.value)}
                  className="w-full rounded-xl bg-[#0B1120] border border-[#334155] p-3.5 text-sm text-[#F8FAFC] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                />
                {errors.rubric_criteria && (
                  <p className="mt-1 text-xs text-[#EF4444] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{errors.rubric_criteria}</span>
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#1E293B] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm text-[#CBD5E1] hover:bg-[#1E293B] transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38BDF8] text-[#0B1120] font-display font-bold text-sm hover:bg-[#7DD3FC] transition-colors"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>حفظ وتحديث محرك التوجيه فوراً</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
