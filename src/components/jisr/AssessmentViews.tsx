'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  Lightbulb,
  LoaderCircle,
  Map,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import type { GradedResult, PublicAttempt } from '@/src/types/jisrPlatform';
import {
  saveAttemptAnswers,
  submitAttempt,
  updateLearningPathCompleted,
} from '@/src/services/jisrStore';
import { DOMAIN_ICONS, domainName, useJisrApp } from './JisrContext';
import { Button, Empty, Modal, PageHead } from './JisrPrimitives';
import { AuthGate } from './OpportunitiesView';

export function Assessments() {
  const { domains, user, me, go, startExam, loadingExam, setAuth, showResult } =
    useJisrApp();

  return (
    <>
      <PageHead
        eyebrow="لأن مهارتك تستحق أن تُرى"
        title="اكتشف نقاط قوتك"
        description="تقييم قصير، صورة أوضح عن مهاراتك، وخطوة أقرب إلى فرصتك."
      />

      <div className="assessment-intro panel">
        <span className="intro-icon">
          <ClipboardCheck size={31} />
        </span>
        <div>
          <h3>مهاراتك تتحدث عنك.</h3>
          <p>
            10 أسئلة لكل مجال، وتصحيح آلي فور التسليم. تحصل على درجة من 100
            ومسار لتطوير الفجوات، وتتأهل للشركات عند بلوغ 70.
          </p>
          <div className="inline-points">
            <span>
              <Clock size={14} />
              حوالي 15 دقيقة
            </span>
            <span>
              <ShieldCheck size={14} />
              تقييم من داخل المنصة
            </span>
            <span>
              <RotateCcw size={14} />
              أسئلة مختلفة عند الإعادة
            </span>
          </div>
        </div>
      </div>

      <div className="assessment-grid">
        {domains.map((d) => {
          const Icon = DOMAIN_ICONS[d.icon];
          const attempts =
            me?.attempts?.filter((a) => a.domain === d.id) || [];
          const best = attempts
            .filter((a) => a.status === 'submitted')
            .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
          const active = attempts.find((a) => a.status === 'active');
          const selected = user?.domains?.includes(d.id) ?? false;

          return (
            <article className="assessment-card panel" key={d.id}>
              <div className="assessment-card-top">
                <span className={'domain-icon ' + d.color}>
                  <Icon size={26} />
                </span>
                {best ? (
                  <span
                    className={
                      'badge ' + ((best.score ?? 0) >= 70 ? 'success' : 'warning')
                    }
                  >
                    {(best.score ?? 0) >= 70 ? 'مؤهل للشركات' : 'فرصة للتطوير'} ·{' '}
                    {best.score}%
                  </span>
                ) : (
                  <span className="badge neutral">
                    {selected ? 'ضمن مجالاتك' : 'اكتشف إمكاناتك'}
                  </span>
                )}
              </div>

              <h3>{d.name}</h3>
              <p>{d.description}</p>
              <div className="skill-tags">
                {d.topics.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <div className="assessment-meta">
                <span>
                  <FileText size={14} />
                  10 أسئلة
                </span>
                <span>
                  <Clock size={14} />
                  15 دقيقة تقريباً
                </span>
              </div>

              <div className="assessment-actions">
                <Button
                  variant="secondary"
                  loading={loadingExam === d.id}
                  onClick={() =>
                    !user
                      ? setAuth({ mode: 'register' })
                      : user.role !== 'graduate'
                      ? go('candidates')
                      : !selected
                      ? go('profile')
                      : startExam(d.id)
                  }
                >
                  {!user
                    ? 'ابدأ رحلتك'
                    : !selected
                    ? 'أضف المجال إلى ملفك'
                    : active
                    ? 'أكمل التقييم'
                    : best
                    ? 'أعد التقييم'
                    : 'ابدأ التقييم'}
                  <ArrowLeft size={16} />
                </Button>
                {best && (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => showResult(best.id)}
                  >
                    عرض النتيجة
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="notice">
        <Lightbulb size={18} />
        <span>
          لا تحتاج أن تكون خبيراً لتبدأ. إذا لم تجتز التقييم، سنساعدك بمسار
          تعليمي يعالج الفجوات، ثم يمكنك المحاولة بأسئلة جديدة.
        </span>
      </div>
    </>
  );
}

export function ExamModal({
  attempt,
  close,
  onResult,
}: {
  attempt: PublicAttempt;
  close: () => void;
  onResult: (result: GradedResult) => void;
}) {
  const { domains, notify } = useJisrApp();
  const storageKey = 'jisr-exam-' + attempt.id;

  const [answers, setAnswers] = useState<Record<number, number>>(() => {
    try {
      const saved =
        typeof window !== 'undefined'
          ? JSON.parse(window.localStorage.getItem(storageKey) || '{}')
          : {};
      return { ...(attempt.answers || {}), ...saved };
    } catch {
      return attempt.answers || {};
    }
  });
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState<'saved' | 'saving' | 'failed'>('saved');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(answers));
        saveAttemptAnswers(attempt.id, answers);
        setSaving('saved');
      } catch {
        setSaving('failed');
      }
    }, 250);
    return () => clearTimeout(t);
  }, [answers, attempt.id, storageKey]);

  function selectAnswer(questionIdx: number, optionIdx: number) {
    setSaving('saving');
    setAnswers((prev) => ({ ...prev, [questionIdx]: optionIdx }));
  }

  function finish() {
    setError('');
    setBusy(true);
    try {
      const result = submitAttempt(attempt.id, answersRef.current);
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
      onResult(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر تسليم التقييم.');
    } finally {
      setBusy(false);
    }
  }

  function exit() {
    if (busy) return;
    try {
      saveAttemptAnswers(attempt.id, answersRef.current);
    } catch {
      // ignore
    }
    close();
    notify('يمكنك العودة وإكمال التقييم من حيث توقفت.');
  }

  const q = attempt.questions[index];
  const count = Object.keys(answers).length;
  const total = attempt.questions.length;

  return (
    <Modal
      title={'تقييم ' + domainName(attempt.domain, domains)}
      close={exit}
      wide
      className="exam-modal"
    >
      <div className="exam-overview">
        <span>
          <ClipboardCheck size={17} />
          {attempt.source === 'ai'
            ? 'أسئلة مولّدة لهذا التقييم'
            : 'أسئلة من البنك الاحتياطي'}
        </span>
        <span className={saving === 'failed' ? 'text-orange' : 'muted'}>
          {saving === 'saving' ? (
            <>
              <LoaderCircle size={13} className="spin" />
              جارٍ حفظ إجاباتك...
            </>
          ) : saving === 'failed' ? (
            <>
              <AlertCircle size={14} />
              تعذّر الحفظ. إجاباتك محفوظة في هذا المتصفح.
            </>
          ) : (
            <>
              <CheckCheck size={15} />
              حُفظ تقدّمك تلقائياً
            </>
          )}
        </span>
      </div>

      <div className="exam-progress">
        <span>
          السؤال {String(index + 1).padStart(2, '0')} من {total}
        </span>
        <b>{count} إجابات مكتملة</b>
      </div>

      <div className="progress-track">
        <span style={{ width: (count / total) * 100 + '%' }} />
      </div>

      <div className="question-nav">
        {attempt.questions.map((item, i) => (
          <button
            type="button"
            key={item.id || i}
            className={
              (answers[i] !== undefined ? 'answered ' : '') +
              (index === i ? 'current' : '')
            }
            onClick={() => setIndex(i)}
            aria-label={'السؤال ' + (i + 1)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {q && (
        <div className="question-content">
          <span className="eyebrow">{q.topic}</span>
          <h3>{q.text}</h3>
          <div
            className="question-options"
            role="radiogroup"
            aria-label={q.text}
          >
            {q.options.map((o, i) => (
              <label
                key={i}
                className={answers[index] === i ? 'selected' : ''}
              >
                <input
                  type="radio"
                  name={'question-' + index}
                  checked={answers[index] === i}
                  onChange={() => selectAnswer(index, i)}
                />
                <span className="option-letter">{['أ', 'ب', 'ج', 'د'][i]}</span>
                <span>{o}</span>
                {answers[index] === i ? (
                  <CheckCircle2 size={20} />
                ) : (
                  <span className="radio-empty" />
                )}
              </label>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}

      <div className="exam-footer">
        <Button
          variant="secondary"
          disabled={index === 0 || busy}
          onClick={() => setIndex((i) => i - 1)}
        >
          <ArrowRight size={16} />
          السابق
        </Button>

        <button
          type="button"
          className="text-link exam-save-exit"
          onClick={exit}
        >
          حفظ والعودة لاحقاً
        </button>

        {index < total - 1 ? (
          <Button onClick={() => setIndex((i) => i + 1)}>
            التالي <ArrowLeft size={16} />
          </Button>
        ) : (
          <Button
            disabled={count !== total}
            loading={busy}
            onClick={finish}
          >
            تسليم التقييم <CheckCheck size={16} />
          </Button>
        )}
      </div>

      {index === total - 1 && count < total && (
        <p className="form-hint centered">
          أجب عن جميع الأسئلة لتتمكن من تسليم التقييم.
        </p>
      )}
    </Modal>
  );
}

export function ResultModal({
  result,
  close,
}: {
  result: GradedResult;
  close: () => void;
}) {
  const { domains, go, user } = useJisrApp();
  const [review, setReview] = useState(false);

  return (
    <Modal title="خطوة جديدة في رحلتك" close={close} wide>
      <div className="result-hero">
        <span
          className={'result-circle ' + (result.qualified ? 'qualified' : '')}
        >
          <b>{result.score}</b>
          <small>من 100</small>
        </span>
        <span
          className={'badge ' + (result.qualified ? 'success' : 'warning')}
        >
          {result.qualified ? (
            <>
              <ShieldCheck size={14} />
              مؤهل في هذا المجال
            </>
          ) : (
            'لنحوّل الفجوات إلى نقاط قوة'
          )}
        </span>
        <h2>
          {result.qualified
            ? 'مهارتك تستحق أن تُرى!'
            : 'كل بداية، فرصة للتعلّم.'}
        </h2>
        <p>
          {domainName(result.domain, domains)} · أجبت بشكل صحيح عن{' '}
          {result.results.filter((q) => q.isCorrect).length} من{' '}
          {result.results.length} أسئلة.
        </p>
        {result.qualified && !user?.visible && (
          <p className="result-tip">
            فعّل الظهور للشركات من ملفك المهني ليتمكنوا من اكتشافك.
          </p>
        )}
      </div>

      {!!result.gaps.length && (
        <div className="result-gaps">
          <h3>موضوعات تستحق مزيداً من الاهتمام</h3>
          <div className="skill-tags">
            {result.gaps.map((g) => (
              <span key={g}>{g}</span>
            ))}
          </div>
        </div>
      )}

      <div className="result-actions">
        <Button
          onClick={() => {
            close();
            go(result.qualified ? 'opportunities' : 'paths');
          }}
        >
          {result.qualified ? 'اكتشف الفرص المناسبة' : 'ابدأ مسارك التعليمي'}
          <ArrowLeft size={17} />
        </Button>
        <Button variant="secondary" onClick={() => setReview((v) => !v)}>
          {review ? 'إخفاء الإجابات' : 'راجع إجاباتك'}
          <ChevronDown size={16} />
        </Button>
      </div>

      {review && (
        <div className="answer-review">
          {result.results.map((q, i) => (
            <article key={q.id || i}>
              <span className={q.isCorrect ? 'text-green' : 'text-orange'}>
                {q.isCorrect ? <CheckCircle2 size={19} /> : <X size={19} />}
              </span>
              <div>
                <h4>
                  {i + 1}. {q.text}
                </h4>
                <p>
                  إجابتك:{' '}
                  {q.selected !== null ? q.options[q.selected] : 'لم تجب'}
                </p>
                {!q.isCorrect && (
                  <b>الإجابة الصحيحة: {q.options[q.correctAnswer]}</b>
                )}
                <small>{q.explanation}</small>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="result-disclaimer">
        هذه درجة تقييم داخل جسر، وليست شهادة اعتماد خارجي.
      </p>
    </Modal>
  );
}

export function Paths() {
  const { user, me, domains, go, refreshMe, notify, startExam, loadingExam } =
    useJisrApp();
  const [active, setActive] = useState('');

  const paths = me?.paths || [];
  const latest = paths.filter(
    (p, i, arr) => arr.findIndex((x) => x.domain === p.domain) === i
  );
  const path = latest.find((p) => p.id === active) || latest[0];

  function toggle(stepId: string) {
    if (!path) return;
    const completed = path.completed.includes(stepId)
      ? path.completed.filter((s) => s !== stepId)
      : [...path.completed, stepId];
    try {
      updateLearningPathCompleted(path.id, completed);
      refreshMe();
    } catch (e) {
      notify(
        e instanceof Error ? e.message : 'تعذّر تحديث التقدم.',
        'error'
      );
    }
  }

  return (
    <>
      <PageHead
        eyebrow="التقدّم الحقيقي، خطوة بخطوة"
        title="مسارك، على مقاس طموحك"
        description="خطة تعلّم مبنية على نتائجك، تركز على ما تحتاجه فعلاً."
      />

      {!user ? (
        <AuthGate
          title="رحلة تعلّم تخصّك أنت"
          description="أنشئ حسابك وأكمل تقييماً لتحصل على مسار شخصي يربط التعلّم بالتطبيق."
          icon={Map}
        />
      ) : !path ? (
        <Empty
          icon={Map}
          title="مسارك يبدأ بمعرفة نقطة البداية"
          description="أكمل تقييم مهاراتك، وسنجهّز لك خطة تساعدك على سد الفجوات وبناء مشروع عملي."
          action={
            <Button onClick={() => go('assessments')}>
              ابدأ التقييم <ArrowLeft size={17} />
            </Button>
          }
        />
      ) : (
        <>
          <div className="tab-row">
            {latest.map((p) => (
              <button
                type="button"
                className={path.id === p.id ? 'active' : ''}
                key={p.id}
                onClick={() => setActive(p.id)}
              >
                {domainName(p.domain, domains)}
              </button>
            ))}
          </div>

          <div className="path-layout">
            <section className="panel path-main">
              <div className="path-header">
                <div>
                  <span className="eyebrow">مسارك الشخصي</span>
                  <h2>{domainName(path.domain, domains)}</h2>
                </div>
                <span className="badge success">
                  {path.completed.length} من {path.steps.length} مكتمل
                </span>
              </div>

              {path.steps.map((s, i) => {
                const isDone = path.completed.includes(s.id);
                return (
                  <article
                    className={'path-step ' + (isDone ? 'completed' : '')}
                    key={s.id}
                  >
                    <button
                      type="button"
                      className="path-check"
                      aria-label={(isDone ? 'إلغاء إكمال ' : 'إكمال ') + s.title}
                      onClick={() => toggle(s.id)}
                    >
                      {isDone ? (
                        <Check size={18} />
                      ) : (
                        String(i + 1).padStart(2, '0')
                      )}
                    </button>
                    <div className="path-step-content">
                      <div>
                        <span className="eyebrow">{s.kind}</span>
                        <span className="muted">
                          <Clock size={13} />
                          {s.duration}
                        </span>
                      </div>
                      <h3>{s.title}</h3>
                      <p>{s.description}</p>
                      {s.url ? (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="resource-link"
                        >
                          {s.resourceName}
                          <ExternalLink size={14} />
                        </a>
                      ) : (
                        <Button
                          variant="secondary"
                          loading={loadingExam === path.domain}
                          onClick={() => startExam(path.domain)}
                        >
                          أعد التقييم <RotateCcw size={15} />
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="path-aside panel">
              <span className="mini-icon orange">
                <TrendingUp />
              </span>
              <h3>كل خطوة تُحسب.</h3>
              <p>
                طبّق ما تتعلّمه، وأضف مشروعك إلى ملفك المهني لتُظهر للشركات ما
                تستطيع إنجازه.
              </p>
              <div className="progress-track">
                <span
                  style={{
                    width: `${(path.completed.length / path.steps.length) * 100}%`,
                  }}
                />
              </div>
              <span className="progress-caption">
                {Math.round((path.completed.length / path.steps.length) * 100)}%
                من رحلتك مكتمل
              </span>
              <Button variant="secondary" onClick={() => go('profile')}>
                حدّث ملفك <ArrowLeft size={16} />
              </Button>
            </aside>
          </div>
        </>
      )}
    </>
  );
}
