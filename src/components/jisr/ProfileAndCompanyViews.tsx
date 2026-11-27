'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  Check,
  CheckCheck,
  CheckCircle2,
  HelpCircle,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { ApplicationStatus, JisrUser } from '@/src/types/jisrPlatform';
import {
  getCompanyData,
  getQualifiedCandidates,
  publishOpportunity,
  toggleShortlist,
  updateCompanyApplicationStatus,
  updateProfile,
} from '@/src/services/jisrStore';
import { DOMAIN_ICONS, domainName, STATUS_NAMES, useJisrApp } from './JisrContext';
import { Avatar, Button, Empty, Modal, PageHead, SectionHead } from './JisrPrimitives';
import { AuthGate } from './OpportunitiesView';

export function Profile() {
  const { user, domains, setUser, notify, me, go, refreshMe } = useJisrApp();
  const [draft, setDraft] = useState<Partial<JisrUser>>({});
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <>
        <PageHead
          eyebrow="مساحة تحكي قصتك"
          title="ملفك المهني"
          description="حدّث معلوماتك، ودع مهاراتك تعرّف الآخرين عليك."
        />
        <AuthGate
          title="ابدأ ببناء ملفك المهني"
          description="أنشئ حسابك لتحديد مجالاتك، وإظهار درجاتك المؤهلة للشركات."
        />
      </>
    );
  }

  const form: JisrUser = { ...user, ...draft };
  const selected = form.domains || [];

  function update<K extends keyof JisrUser>(key: K, value: JisrUser[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const updated = updateProfile(form);
      setUser(updated);
      setDraft({});
      refreshMe();
      notify('تم حفظ ملفك. خطوتك القادمة تنتظرك.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّر حفظ الملف.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="مساحة تحكي قصتك"
        title={user.role === 'company' ? 'ملف شركتك' : 'ملفك المهني'}
        description="حدّث معلوماتك، ودع مهاراتك تعرّف الآخرين عليك."
      />

      <div className="profile-layout">
        <form className="panel profile-form" onSubmit={save}>
          <div className="profile-identity">
            <Avatar name={user.name} size="lg" />
            <div>
              <h2>{user.name}</h2>
              <p>{user.email}</p>
            </div>
            <span className="badge neutral">
              {user.role === 'company' ? 'شركة' : 'خريج'}
            </span>
          </div>

          <h3>المعلومات الأساسية</h3>
          <div className="form-grid">
            <label>
              الاسم الكامل
              <input
                required
                maxLength={80}
                value={form.name || ''}
                onChange={(e) => update('name', e.target.value)}
              />
            </label>
            <label>
              المدينة
              <input
                maxLength={80}
                placeholder="مثال: الرياض"
                value={form.city || ''}
                onChange={(e) => update('city', e.target.value)}
              />
            </label>
            {user.role === 'graduate' ? (
              <label className="full">
                التخصص الجامعي
                <input
                  required
                  maxLength={120}
                  placeholder="مثال: علوم الحاسب"
                  value={form.major || ''}
                  onChange={(e) => update('major', e.target.value)}
                />
              </label>
            ) : (
              <label className="full">
                اسم الشركة
                <input
                  required
                  maxLength={120}
                  value={form.company || ''}
                  onChange={(e) => update('company', e.target.value)}
                />
              </label>
            )}
            <label className="full">
              نبذة {user.role === 'company' ? 'عن الشركة' : 'عنك ومشاريعك'}
              <textarea
                rows={4}
                maxLength={1200}
                value={form.bio || ''}
                placeholder="حدّثنا عن اهتماماتك وما تحب أن تنجزه، ويمكنك إضافة رابط ملف أعمالك..."
                onChange={(e) => update('bio', e.target.value)}
              />
              <small>{(form.bio || '').length}/1200</small>
            </label>
          </div>

          {user.role === 'graduate' && (
            <>
              <h3>المجالات التي تطمح إليها</h3>
              <p className="form-hint">
                اختر مجالاً أو أكثر. يُفتح تقييم مستقل لكل مجال تختاره.
              </p>
              <div className="domain-choices">
                {domains.map((d) => {
                  const Icon = DOMAIN_ICONS[d.icon];
                  const checked = selected.includes(d.id);
                  return (
                    <label
                      key={d.id}
                      className={checked ? 'selected' : ''}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          update(
                            'domains',
                            checked
                              ? selected.filter((x) => x !== d.id)
                              : [...selected, d.id]
                          )
                        }
                      />
                      <Icon size={20} />
                      {d.name}
                      {checked && <Check size={16} />}
                    </label>
                  );
                })}
              </div>

              <label className="visibility-choice">
                <input
                  type="checkbox"
                  checked={!!form.visible}
                  onChange={(e) => update('visible', e.target.checked)}
                />
                <span>
                  <b>أرغب في الظهور للشركات بعد التأهّل</b>
                  <small>
                    تُعرض بيانات اسمك وتخصصك ومدينتك ونبذتك ودرجاتك المجتازة
                    للشركات المسجّلة. لا يُعرض بريدك.
                  </small>
                </span>
                <ShieldCheck size={22} />
              </label>
            </>
          )}

          <div className="form-footer">
            <span className="muted">
              <ShieldCheck size={15} />
              لا نطلب رقم الهوية أو بيانات حساسة.
            </span>
            <Button type="submit" loading={busy}>
              حفظ التغييرات <Check size={17} />
            </Button>
          </div>
        </form>

        <aside>
          <section className="panel profile-summary">
            <span className="mini-icon green">
              <ShieldCheck size={24} />
            </span>
            <h3>
              {user.role === 'company'
                ? 'ابنِ فريقاً يصنع الفرق'
                : 'مهارات تستحق الظهور'}
            </h3>
            <p>
              {user.role === 'company'
                ? 'استعرض الخريجين المؤهلين، وقارن درجاتهم في المجال الذي تحتاجه.'
                : 'كل تقييم تجتازه يضيف بُعداً جديداً لملفك ويفتح لك باباً نحو الفرص.'}
            </p>
            {user.role === 'graduate' &&
              domains.map((d) => {
                const best = me?.attempts
                  ?.filter((a) => a.domain === d.id && a.status === 'submitted')
                  .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
                return best ? (
                  <div className="score-item" key={d.id}>
                    <span>{d.name}</span>
                    <b
                      className={
                        (best.score ?? 0) >= 70 ? 'text-green' : 'text-orange'
                      }
                    >
                      {best.score}%
                    </b>
                  </div>
                ) : null;
              })}
            <Button
              variant="secondary"
              onClick={() =>
                go(user.role === 'company' ? 'candidates' : 'assessments')
              }
            >
              {user.role === 'company' ? 'اكتشف المواهب' : 'قيّم مهاراتك'}
              <ArrowLeft size={16} />
            </Button>
          </section>
        </aside>
      </div>
    </>
  );
}

export function Candidates() {
  const { user, domains, setAuth, go, notify } = useJisrApp();
  const [domain, setDomain] = useState('');
  const [q, setQ] = useState('');
  const [min, setMin] = useState('70');
  const [onlySaved, setOnlySaved] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const candidates = useMemo(() => {
    void refreshTick;
    if (user?.role !== 'company') return [];
    try {
      return getQualifiedCandidates({ domain, q, min: Number(min) || 70 });
    } catch {
      return [];
    }
  }, [user, domain, q, min, refreshTick]);

  const visibleCandidates = candidates.filter(
    (c) => !onlySaved || c.shortlisted
  );

  function shortlist(id: string, dom: string, currentlyShortlisted: boolean) {
    try {
      toggleShortlist(id, dom);
      setRefreshTick((t) => t + 1);
      notify(
        currentlyShortlisted
          ? 'أُزيل المرشح من قائمتك.'
          : 'أُضيف المرشح إلى قائمتك المختصرة.'
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : 'تعذّر التحديث.', 'error');
    }
  }

  return (
    <>
      <PageHead
        eyebrow="أشخاص يصنعون فرقاً"
        title="الموهبة القادمة لفريقك، هنا"
        description="تعرّف على خريجين أثبتوا مهاراتهم، واعثر على من يناسب رؤيتك."
        action={
          user?.role === 'company' ? (
            <Button onClick={() => go('company')}>
              <Plus size={17} />
              أضف فرصة
            </Button>
          ) : null
        }
      />

      <div className="company-hero">
        <div>
          <span className="eyebrow">قرار توظيف أوضح</span>
          <h2>
            إمكانات جديدة.
            <br />
            مهارات يمكنك تقييمها.
          </h2>
          <p>
            مرشحون بدرجة 70 فأعلى، وملفات مهنية شاركها أصحابها.
            <br />
            قارن حسب المجال والدرجة، وأضف الأنسب لقائمتك.
          </p>
          {!user && (
            <Button
              onClick={() => setAuth({ mode: 'register', role: 'company' })}
            >
              انضم كشركة <ArrowLeft size={17} />
            </Button>
          )}
        </div>
        <div className="talent-visual">
          <div className="talent-card">
            <span className="talent-card-icon">
              <Users size={30} />
            </span>
            <b>المهارة أولاً</b>
            <span>تقييم مستقل لكل مجال</span>
            <div className="talent-bars">
              <i />
              <i />
              <i />
            </div>
            <span className="badge success">
              <ShieldCheck size={14} />
              درجة التأهل ≥ 70
            </span>
          </div>
          <span className="talent-orbit one" />
          <span className="talent-orbit two" />
        </div>
      </div>

      {user?.role === 'company' ? (
        <>
          <div className="filter-bar">
            <label className="field-search">
              <Search size={17} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="البحث عن مرشح"
                placeholder="الاسم، التخصص، أو المدينة..."
              />
            </label>
            <select
              aria-label="مجال المرشحين"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
            >
              <option value="">كل المجالات</option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              aria-label="الحد الأدنى للدرجة"
              value={min}
              onChange={(e) => setMin(e.target.value)}
            >
              {[70, 80, 90, 100].map((n) => (
                <option value={n} key={n}>
                  {n} فأعلى
                </option>
              ))}
            </select>
            <button
              type="button"
              className={'btn ' + (onlySaved ? '' : 'secondary')}
              onClick={() => setOnlySaved((s) => !s)}
            >
              <Bookmark size={16} />
              قائمتي المختصرة
            </button>
          </div>

          <div className="result-count">
            <span>{visibleCandidates.length} مرشح مؤهل</span>
            <span>الأعلى درجة أولاً</span>
          </div>

          {visibleCandidates.length ? (
            <div className="candidate-grid">
              {visibleCandidates.map((c) => (
                <article
                  key={c.id + c.domain}
                  className="candidate-card panel"
                >
                  <div className="candidate-top">
                    <Avatar name={c.name} size="lg" />
                    <b className="candidate-score">
                      {c.score}
                      <small>/100</small>
                    </b>
                  </div>
                  <h3>{c.name}</h3>
                  <p>
                    {c.major}
                    {c.city ? ' · ' + c.city : ''}
                  </p>
                  <span className="badge success">
                    <CheckCircle2 size={13} />
                    {domainName(c.domain, domains)}
                  </span>
                  <p className="candidate-bio">
                    {c.bio ||
                      'خريج اجتاز التقييم، ويبحث عن بداية مهنية تصنع فرقاً.'}
                  </p>
                  <Button
                    variant={c.shortlisted ? '' : 'secondary'}
                    onClick={() => shortlist(c.id, c.domain, c.shortlisted)}
                  >
                    <Bookmark
                      size={16}
                      fill={c.shortlisted ? 'currentColor' : 'none'}
                    />
                    {c.shortlisted ? 'في قائمتك المختصرة' : 'أضف إلى القائمة'}
                  </Button>
                </article>
              ))}
            </div>
          ) : (
            <Empty
              icon={Users}
              title="مساحة تنتظر الكفاءات"
              description="ستظهر ملفات الخريجين بعد اجتياز تقييماتهم وموافقتهم على المشاركة. جرّب توسيع خيارات البحث."
            />
          )}
        </>
      ) : (
        <div className="company-cta panel">
          <ShieldCheck size={27} />
          <div>
            <h3>
              {user ? 'أنت الآن في مساحة الشركات' : 'رؤية أوضح تبدأ بحساب شركة'}
            </h3>
            <p>
              {user
                ? 'يمكنك استكشاف الفرص وتطوير مهاراتك من مساحة الخريجين. لعرض المرشحين، استخدم حساب شركة مستقل.'
                : 'أنشئ حساباً لتصفح ملفات الخريجين المؤهلين ونشر فرص فريقك.'}
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() =>
              user
                ? go('opportunities')
                : setAuth({ mode: 'register', role: 'company' })
            }
          >
            {user ? 'اكتشف الفرص' : 'إنشاء حساب شركة'}
            <ArrowLeft size={16} />
          </Button>
        </div>
      )}
    </>
  );
}

export function PublishForm({
  onSubmit,
  busy,
}: {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  busy: boolean;
}) {
  const { domains } = useJisrApp();

  return (
    <form onSubmit={onSubmit} className="publish-form">
      <p className="form-hint">
        اكتب تفاصيل واضحة تساعد الخريج على معرفة ما سيتعلّمه وينجزه.
      </p>
      <div className="form-grid">
        <label className="full">
          عنوان الفرصة
          <input
            name="title"
            placeholder="مثال: متدرب تطوير واجهات"
            required
            maxLength={120}
          />
        </label>
        <label>
          المجال
          <select name="domain" required>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          نوع الفرصة
          <select name="type">
            {['تدريب تعاوني', 'مشروع عملي', 'تدريب مهني', 'وظيفة مبتدئة'].map(
              (t) => (
                <option key={t}>{t}</option>
              )
            )}
          </select>
        </label>
        <label>
          المدينة
          <input
            name="location"
            placeholder="الرياض، أو عن بُعد"
            required
            maxLength={80}
          />
        </label>
        <label>
          نمط العمل
          <select name="mode">
            {['حضوري', 'هجين', 'عن بُعد'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="full">
          المدة
          <input
            name="duration"
            required
            maxLength={80}
            placeholder="مثال: 3 أشهر"
          />
        </label>
        <label className="full">
          وصف الفرصة
          <textarea
            name="description"
            required
            rows={4}
            maxLength={2500}
            placeholder="عرّف بالمشروع، والمهام، وما سيكتسبه الخريج من خبرة..."
          />
        </label>
        <label className="full">
          المتطلبات
          <textarea
            name="requirements"
            rows={3}
            maxLength={1200}
            placeholder="اكتب كل متطلب في سطر مستقل"
          />
        </label>
      </div>
      <div className="form-footer">
        <span className="muted">ستظهر الفرصة للخريجين بعد النشر.</span>
        <Button type="submit" loading={busy}>
          نشر الفرصة <Send size={16} />
        </Button>
      </div>
    </form>
  );
}

export function Company() {
  const { user, go, notify, refreshBootstrap } = useJisrApp();
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  const data = useMemo(() => {
    void tick;
    if (user?.role !== 'company') {
      return { opportunities: [], applications: [] };
    }
    try {
      return getCompanyData();
    } catch {
      return { opportunities: [], applications: [] };
    }
  }, [user, tick]);

  function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    setBusy(true);
    try {
      publishOpportunity({
        title: form.title || '',
        domain: form.domain || '',
        type: form.type || '',
        location: form.location || '',
        mode: form.mode || '',
        duration: form.duration || '',
        description: form.description || '',
        requirements: form.requirements || '',
      });
      setTick((t) => t + 1);
      refreshBootstrap();
      setModal(false);
      notify('نُشرت فرصتك، ويمكن للخريجين المؤهلين التقدّم لها.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّر نشر الفرصة.', 'error');
    } finally {
      setBusy(false);
    }
  }

  function change(id: string, status: ApplicationStatus) {
    try {
      updateCompanyApplicationStatus(id, status);
      setTick((t) => t + 1);
      notify('تم تحديث حالة الطلب.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّر التحديث.', 'error');
    }
  }

  return (
    <>
      <PageHead
        eyebrow="خبرة تبدأ، وفريق ينمو"
        title="فرص شركتي"
        description="انشر الفرص، واستقبل طلبات الخريجين، وتابع المرشحين."
        action={
          user?.role === 'company' ? (
            <Button onClick={() => setModal(true)}>
              <Plus size={17} />
              نشر فرصة جديدة
            </Button>
          ) : null
        }
      />

      {user?.role !== 'company' ? (
        <Empty
          icon={Building2}
          title="مساحة مخصصة للشركات"
          description="تعرف على كفاءات جديدة وابنِ فريقك القادم."
          action={
            <Button onClick={() => go('candidates')}>
              انتقل لمساحة الشركات <ArrowLeft size={17} />
            </Button>
          }
        />
      ) : (
        <>
          <div className="company-metrics">
            <div className="panel">
              <BriefcaseBusiness />
              <b>{data.opportunities.length}</b>
              <span>فرص منشورة</span>
            </div>
            <div className="panel">
              <Send />
              <b>{data.applications.length}</b>
              <span>طلبات مستلمة</span>
            </div>
            <div className="panel">
              <CheckCheck />
              <b>
                {data.applications.filter((a) => a.status === 'accepted').length}
              </b>
              <span>مرشحون مقبولون</span>
            </div>
          </div>

          <SectionHead title="الفرص التي نشرتها" />
          {!data.opportunities.length ? (
            <Empty
              title="افتح باباً لخبرة جديدة"
              description="انشر أول فرصة تدريب أو مشروع عملي لتصل إلى الخريجين المؤهلين."
              action={
                <Button onClick={() => setModal(true)}>
                  <Plus size={17} />
                  نشر فرصة
                </Button>
              }
            />
          ) : (
            <div className="panel application-list">
              {data.opportunities.map((o) => (
                <article className="application-row" key={o.id}>
                  <span className="company-logo green">
                    <BriefcaseBusiness size={23} />
                  </span>
                  <div>
                    <h3>{o.title}</h3>
                    <p>
                      {o.location} · {o.type}
                    </p>
                  </div>
                  <span className="badge success">
                    {
                      data.applications.filter(
                        (a) => a.opportunity_id === String(o.id)
                      ).length
                    }{' '}
                    طلب
                  </span>
                </article>
              ))}
            </div>
          )}

          <SectionHead title="طلبات الخريجين" />
          {!data.applications.length ? (
            <div className="panel muted-block">
              ستظهر طلبات الخريجين المؤهلين هنا بعد التقدّم لفرصك.
            </div>
          ) : (
            <div className="panel application-list">
              {data.applications.map((a) => (
                <article className="application-row" key={a.id}>
                  <Avatar name={a.name} />
                  <div>
                    <h3>{a.name}</h3>
                    <p>
                      {a.major} ·{' '}
                      {
                        data.opportunities.find(
                          (o) => String(o.id) === a.opportunity_id
                        )?.title
                      }
                    </p>
                    {a.note && <p className="application-note">{a.note}</p>}
                  </div>
                  <select
                    aria-label={'حالة طلب ' + a.name}
                    value={a.status}
                    onChange={(e) =>
                      change(a.id, e.target.value as ApplicationStatus)
                    }
                  >
                    {(['pending', 'shortlisted', 'accepted', 'rejected'] as const).map(
                      (s) => (
                        <option key={s} value={s}>
                          {STATUS_NAMES[s]}
                        </option>
                      )
                    )}
                  </select>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {modal && (
        <Modal
          title="فرصة جديدة، بداية جديدة"
          close={() => !busy && setModal(false)}
          wide
        >
          <PublishForm onSubmit={create} busy={busy} />
        </Modal>
      )}
    </>
  );
}

const FAQS: Array<[string, string]> = [
  [
    'كيف أبدأ رحلتي في جسر؟',
    'أنشئ حساب خريج، وأضف تخصصك الجامعي ومجالاتك. افتح تقييم المهارات ثم ابدأ تقييماً لأي مجال اخترته.',
  ],
  [
    'متى أظهر للشركات؟',
    'عندما تحقق 70 من 100 أو أكثر في مجال، وتفعّل خيار الظهور للشركات من ملفك المهني. تُعرض درجات المجالات التي اجتزتها، ولا يُعرض بريدك.',
  ],
  [
    'ماذا لو لم أجتز التقييم؟',
    'ستجد مساراً تعليمياً مرتبطاً بالموضوعات التي تحتاج تطويراً، مع مصادر وخطوة مشروع عملي. يمكنك إعادة التقييم بأسئلة مختلفة.',
  ],
  [
    'ماذا يحدث إذا انقطع الاتصال أثناء التقييم؟',
    'تُحفظ الإجابات تلقائياً في متصفحك. أعد فتح المجال واختر «أكمل التقييم» لتواصل من حيث توقفت دون فقدان تقدمك.',
  ],
  [
    'هل فرص الشركات والبيانات حقيقية؟',
    'الفرص الست الأولية أمثلة توضيحية تحمل تنبيهاً في تفاصيلها، وطلباتها تجريبية. الفرص التي تنشرها حسابات الشركات داخل المنصة تستقبل الطلبات فعلياً. لا تتواصل المنصة مع جهات خارجية تلقائياً.',
  ],
  [
    'كيف يتم احتساب درجة المهارات؟',
    '10 أسئلة اختيار من متعدد، لكل إجابة صحيحة 10 درجات. التصحيح حتمي وفوري. هذه درجة تقييم داخل المنصة وليست شهادة اعتماد مهني خارجية. تُولّد الأسئلة عند توفر الخدمة الذكية، وإلا يُستخدم بنك أسئلة احتياطي.',
  ],
  [
    'كيف تُحفظ بياناتي؟',
    'تُحفظ بيانات الجلسة والنتائج والطلبات بأمان ولا نطلب رقم الهوية. تُرسل للخدمة الذكية موضوعات التقييم فقط دون اسمك أو بريدك.',
  ],
];

export function Help() {
  const { go } = useJisrApp();
  const [open, setOpen] = useState(0);

  return (
    <>
      <PageHead
        eyebrow="كل إجابة، خطوة أوضح"
        title="نحن هنا لتسهيل رحلتك"
        description="إجابات سريعة عن البداية، التقييم، والفرص."
      />
      <div className="help-layout">
        <section className="panel faq-list">
          {FAQS.map(([q, a], i) => (
            <article className={open === i ? 'expanded' : ''} key={q}>
              <button
                type="button"
                onClick={() => setOpen(open === i ? -1 : i)}
                aria-expanded={open === i}
              >
                {q}
                <Plus size={19} />
              </button>
              {open === i && <p>{a}</p>}
            </article>
          ))}
        </section>
        <aside className="panel help-aside">
          <HelpCircle size={36} />
          <h3>ابدأ بخطوة واضحة</h3>
          <p>ملفك المهني هو نقطة البداية. حدّد مجالاتك وابدأ في اكتشاف مهاراتك.</p>
          <Button variant="secondary" onClick={() => go('profile')}>
            انتقل إلى ملفي <ArrowLeft size={16} />
          </Button>
          <div className="privacy-note">
            <ShieldCheck size={19} />
            <span>معلوماتك تُعرض بموافقتك، ومهارتك هي أساس التأهّل.</span>
          </div>
        </aside>
      </div>
    </>
  );
}
