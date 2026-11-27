'use client';

import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowUpLeft,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronLeft,
  ClipboardCheck,
  Code2,
  Compass,
  Flag,
  MapPin,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { JisrOpportunity } from '@/src/types/jisrPlatform';
import { getCompanyData, getQualifiedCandidates } from '@/src/services/jisrStore';
import { DOMAIN_ICONS, useJisrApp } from './JisrContext';
import { Button, HeroArt, PageHead, SectionHead } from './JisrPrimitives';

export function OpportunityCard({
  op,
  compact = false,
}: {
  op: JisrOpportunity;
  compact?: boolean;
}) {
  const { openOpportunity, toggleSave, me } = useJisrApp();
  const saved = me?.bookmarks?.includes(String(op.id)) ?? false;

  return (
    <article className={'opportunity-card ' + (compact ? 'compact' : '')}>
      <div className="op-card-top">
        <div className="company-identity">
          <span className={'company-logo ' + op.color}>{op.logo}</span>
          <div>
            <b>{op.company}</b>
            <span>{op.companyEn || 'شركة على جسر'}</span>
          </div>
        </div>
        <button
          type="button"
          className={'icon-button save-button ' + (saved ? 'is-saved' : '')}
          aria-label={saved ? 'إلغاء حفظ الفرصة' : 'حفظ الفرصة'}
          onClick={() => toggleSave(op.id)}
        >
          <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <button
        type="button"
        className="op-title"
        onClick={() => openOpportunity(op)}
      >
        {op.title}
      </button>

      <div className="op-location">
        <span>
          <MapPin size={13} />
          {op.location}
        </span>
        <i />
        <span>{op.mode}</span>
      </div>

      <div className="skill-tags">
        {op.tags?.slice(0, 3).map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>

      <div className="op-card-bottom">
        <span
          className={'type-badge ' + (op.type === 'مشروع عملي' ? 'project' : '')}
        >
          {op.type}
        </span>
        <button
          type="button"
          onClick={() => openOpportunity(op)}
          aria-label={'تفاصيل ' + op.title}
        >
          <ArrowUpLeft size={20} />
        </button>
      </div>
    </article>
  );
}

export function Journey() {
  const { user, me, go, setAuth } = useJisrApp();
  const hasTests = me?.attempts?.some((a) => a.status === 'submitted') ?? false;
  const qualified =
    me?.attempts?.some((a) => (a.score ?? 0) >= 70) ?? false;

  const steps = [
    {
      title: 'عرّفنا عليك',
      text: 'أضف تخصصك والمجالات التي تهمّك.',
      done: !!user,
      action: () => (user ? go('profile') : setAuth({ mode: 'register' })),
    },
    {
      title: 'اكتشف نقاط قوتك',
      text: 'قيّم مهاراتك واحصل على خطتك.',
      done: hasTests,
      action: () => go('assessments'),
    },
    {
      title: 'اصنع خبرتك الأولى',
      text: 'تقدّم لفرصة تناسب إمكاناتك.',
      done: qualified,
      action: () => go('opportunities'),
    },
  ];

  return (
    <section className="journey panel">
      <div className="journey-header">
        <span className="mini-icon green">
          <Flag size={17} />
        </span>
        <span>من هنا تبدأ رحلتك</span>
        <span className="mini-pill">3 خطوات</span>
      </div>
      <h3>طموحك يستحق طريقاً واضحاً.</h3>
      <div className="journey-steps">
        {steps.map((s, i) => (
          <button
            type="button"
            className={'journey-step ' + (s.done ? 'done' : '')}
            key={s.title}
            onClick={s.action}
          >
            <span className="step-number">
              {s.done ? <Check size={14} /> : '0' + (i + 1)}
            </span>
            <span>
              <b>{s.title}</b>
              <small>{s.text}</small>
            </span>
            <ChevronLeft size={15} />
          </button>
        ))}
      </div>
      <div className="journey-footer">
        <ShieldCheck size={17} />
        <span>مهاراتك هي جواز عبورك، ابدأ بإثباتها.</span>
      </div>
    </section>
  );
}

export function CompanyOverview() {
  const { user, go, opportunities } = useJisrApp();

  const opportunitiesCount = opportunities.length;
  const metrics = useMemo(() => {
    void opportunitiesCount;
    if (!user || user.role !== 'company') return null;
    try {
      const company = getCompanyData();
      const candidates = getQualifiedCandidates({ min: 70 });
      return {
        opportunities: Math.max(company.opportunities.length, 0),
        applications: company.applications.length,
        candidates: candidates.length,
      };
    } catch {
      return {
        opportunities: 0,
        applications: 0,
        candidates: 0,
      };
    }
  }, [user, opportunitiesCount]);

  if (!user) return null;

  return (
    <>
      <PageHead
        eyebrow="فريقك القادم يبدأ بخطوة"
        title={'أهلاً، ' + user.name.split(' ')[0] + ' 👋'}
        description={
          'مساحة ' +
          (user.company || user.name) +
          ' لاكتشاف الكفاءات وبناء فرص جديدة.'
        }
        action={
          <Button onClick={() => go('company')}>
            <Plus size={16} />
            نشر فرصة
          </Button>
        }
      />

      <div className="company-hero company-overview-hero">
        <div>
          <span className="eyebrow">من إمكانات اليوم إلى فريق الغد</span>
          <h2>
            ابنِ فريقاً يؤمن
            <br />
            بما يمكن أن يكون.
          </h2>
          <p>
            تعرّف على خريجين أثبتوا مهاراتهم، وافتح لهم باب الخبرة.
            <br />
            فرصتكم القادمة تبدأ من هنا.
          </p>
          <Button onClick={() => go('candidates')}>
            اكتشف المواهب <ArrowLeft size={16} />
          </Button>
        </div>

        <div className="talent-visual">
          <div className="talent-card">
            <span className="talent-card-icon">
              <Users size={30} />
            </span>
            <b>المهارة تجمعنا</b>
            <span>طموح جديد لفريقك</span>
            <div className="talent-bars">
              <i />
              <i />
              <i />
            </div>
            <span className="badge success">
              <ShieldCheck size={14} />
              إمكانات تستحق الفرصة
            </span>
          </div>
          <span className="talent-orbit one" />
          <span className="talent-orbit two" />
        </div>
      </div>

      <div className="company-metrics">
        {[
          {
            icon: BriefcaseBusiness,
            count: metrics?.opportunities,
            label: 'فرص منشورة',
          },
          { icon: Send, count: metrics?.applications, label: 'طلبات مستلمة' },
          { icon: Users, count: metrics?.candidates, label: 'ملفات مؤهلة' },
        ].map(({ icon: Icon, count, label }) => (
          <div className="panel" key={label}>
            <Icon />
            <b>{count ?? '—'}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <SectionHead
        title="خطوات بسيطة، وفريق أقوى"
        description="اكتشف الإمكانات، وافتح أبواب التجربة."
      />

      <div className="company-quick-grid">
        {[
          {
            icon: Users,
            title: 'تعرّف على الكفاءات',
            text: 'قارن درجات الخريجين حسب المجال، واحتفظ بالمرشحين المناسبين.',
            view: 'candidates',
            action: 'استعرض المرشحين',
          },
          {
            icon: BriefcaseBusiness,
            title: 'شارك فرصة للخبرة',
            text: 'انشر تدريباً أو مشروعاً عملياً، واستقبل طلبات الخريجين المؤهلين.',
            view: 'company',
            action: 'إدارة الفرص',
          },
          {
            icon: Building2,
            title: 'عرّفنا بشركتك',
            text: 'أضف نبذة عن رؤيتكم وفريقكم حتى يتعرّف الخريجون على بيئة العمل.',
            view: 'profile',
            action: 'تحديث الملف',
          },
        ].map(({ icon: Icon, ...item }) => (
          <article className="panel" key={item.view}>
            <span className="mini-icon green">
              <Icon size={21} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <button
              type="button"
              className="text-link"
              onClick={() => go(item.view)}
            >
              {item.action}
              <ArrowLeft size={15} />
            </button>
          </article>
        ))}
      </div>
    </>
  );
}

export function Home() {
  const { user, me, domains, opportunities, go, setAuth } = useJisrApp();
  const scores = me?.attempts?.filter((a) => a.status === 'submitted') || [];

  if (user?.role === 'company') {
    return <CompanyOverview />;
  }

  const statItems = [
    {
      icon: BriefcaseBusiness,
      color: 'orange',
      value: opportunities.length,
      suffix: '',
      label: 'فرصة لاستكشافها',
      note: 'تدريب، مشاريع، وبدايات مهنية',
    },
    {
      icon: Compass,
      color: 'blue',
      value: domains.length,
      suffix: '',
      label: 'مجالات لمستقبلك',
      note: 'اختر ما يناسب شغفك',
    },
    {
      icon: Target,
      color: 'purple',
      value: user ? scores.length : '70',
      suffix: user ? '' : '%',
      label: user ? 'تقييم أكملته' : 'درجة التأهل للشركات',
      note: user ? 'كل تقييم يكشف إمكانات جديدة' : 'مهارتك تفتح لك الأبواب',
    },
    {
      icon: TrendingUp,
      color: 'green',
      value: user ? me?.applications?.length || 0 : '03',
      suffix: '',
      label: user ? 'طلبات أرسلتها' : 'خطوات نحو فرصتك',
      note: user ? 'تابع تطوّر رحلتك' : 'تعرّف، تطوّر، انطلق',
    },
  ];

  return (
    <>
      <PageHead
        eyebrow="كل يوم، بداية جديدة"
        title={user ? 'أهلاً، ' + user.name.split(' ')[0] + ' 👋' : 'أهلاً بك في جِسر 👋'}
        description="مساحة تجمع طموحك بالخبرة، وتقرّبك من فرصتك القادمة."
        action={
          <span className="date-display">
            <span className="tiny-dot" />
            خطوة اليوم، تصنع الغد
          </span>
        }
      />

      <section className="hero">
        <div className="hero-content">
          <span className="hero-eyebrow">
            <span />
            من التعلّم إلى التجربة
          </span>
          <h2>
            لديك الطموح.
            <br />
            لنَبْنِ معه <span>الخبرة.</span>
            <svg viewBox="0 0 145 10" aria-hidden="true">
              <path
                d="M3 7c43-6 93-7 139-2"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </h2>
          <p>
            اختبر مهاراتك، تعلّم بالممارسة، وتواصل مع شركات
            <br className="desktop-only" /> تؤمن بإمكاناتك. رحلتك المهنية تبدأ
            من هنا.
          </p>
          <div className="hero-buttons">
            <Button onClick={() => go('opportunities')}>
              اكتشف الفرص <ArrowLeft size={17} />
            </Button>
            <Button
              variant="hero-secondary"
              onClick={() => go('assessments')}
            >
              اختبر مهاراتك <ClipboardCheck size={17} />
            </Button>
          </div>
          <div className="hero-note">
            <span className="check-circle">
              <Check size={10} />
            </span>
            خطوات صغيرة. خبرات حقيقية. مستقبل أكبر.
          </div>
        </div>
        <HeroArt />
        <span className="hero-grain" />
      </section>

      <div className="stats-grid">
        {statItems.map(({ icon: Icon, ...s }) => (
          <div className="stat-card" key={s.label}>
            <span className={'stat-icon ' + s.color}>
              <Icon size={22} />
            </span>
            <div>
              <span className="stat-label">{s.label}</span>
              <b>
                {s.value}
                {s.suffix && <small>{s.suffix}</small>}
              </b>
              <span className="stat-note">{s.note}</span>
            </div>
            <span className="stat-decoration">↗</span>
          </div>
        ))}
      </div>

      <div className="home-columns">
        <section className="opportunities-section">
          <SectionHead
            title="فرصتك القادمة، أقرب مما تتخيّل"
            description="تجارب عملية تفتح لك باب البداية."
            action={
              <button
                type="button"
                className="text-link"
                onClick={() => go('opportunities')}
              >
                كل الفرص <ArrowLeft size={15} />
              </button>
            }
          />
          <div className="home-op-grid">
            {opportunities.slice(0, 2).map((op) => (
              <OpportunityCard key={op.id} op={op} compact />
            ))}
          </div>
          <div className="data-note">
            <span className="tiny-dot" />
            الفرص التوضيحية تحمل علامة «تجريبية» في تفاصيلها.
          </div>
        </section>
        <Journey />
      </div>

      <section className="domain-section">
        <SectionHead
          title="اكتشف المجال الذي يشبهك"
          description="ابدأ من اهتمامك، وابنِ عليه مهارة تُحدث فرقاً."
          action={
            <button
              type="button"
              className="text-link"
              onClick={() => go('assessments')}
            >
              تصفّح المجالات <ArrowLeft size={15} />
            </button>
          }
        />
        <div className="domain-grid">
          {domains.map((d) => {
            const Icon = DOMAIN_ICONS[d.icon] || Code2;
            return (
              <button
                type="button"
                className="domain-card"
                key={d.id}
                onClick={() => go('assessments')}
              >
                <span className={'domain-icon ' + d.color}>
                  <Icon size={23} />
                </span>
                <span>
                  <b>{d.name}</b>
                  <small>{d.english}</small>
                </span>
                <ArrowUpLeft size={18} />
              </button>
            );
          })}
        </div>
      </section>

      <div className="bottom-banner">
        <span>
          <Sparkles size={19} />
          <b>البداية لا تحتاج خبرة، تحتاج فرصة.</b>
          <span>وجِسر هنا ليقرّبك منها.</span>
        </span>
        <button
          type="button"
          onClick={() =>
            user ? go('profile') : setAuth({ mode: 'register' })
          }
        >
          {user ? 'أكمل ملفك المهني' : 'ابدأ رحلتك الآن'}
          <ArrowLeft size={16} />
        </button>
      </div>
    </>
  );
}
