'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpLeft,
  Bookmark,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Clock,
  Lightbulb,
  MapPin,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { JisrOpportunity } from '@/src/types/jisrPlatform';
import { filterOpportunities } from '@/src/services/jisrScoring';
import { applyToOpportunity } from '@/src/services/jisrStore';
import { domainName, STATUS_NAMES, useJisrApp } from './JisrContext';
import { Button, Empty, Modal, PageHead } from './JisrPrimitives';
import { OpportunityCard } from './HomeView';

export function AuthGate({
  title,
  description,
  icon: Icon = UserRound,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
}) {
  const { setAuth } = useJisrApp();
  return (
    <Empty
      icon={Icon}
      title={title}
      description={description}
      action={
        <Button onClick={() => setAuth({ mode: 'register' })}>
          ابدأ رحلتك مجاناً <ArrowLeft size={16} />
        </Button>
      }
    />
  );
}

export function OpportunityList({ savedOnly = false }: { savedOnly?: boolean }) {
  const { opportunities, domains, search, setSearch, me, user, setAuth, go } =
    useJisrApp();
  const [domain, setDomain] = useState('');
  const [type, setType] = useState('');
  const [mode, setMode] = useState('');

  const filtered = filterOpportunities(opportunities, domains, {
    savedOnly,
    bookmarks: me?.bookmarks,
    domain,
    type,
    mode,
    search,
  });

  return (
    <>
      <PageHead
        eyebrow="خبرتك تبدأ بفرصة"
        title={savedOnly ? 'فرص تستحق أن تعود إليها' : 'اكتشف فرصتك القادمة'}
        description={
          savedOnly
            ? 'كل الفرص التي لفتت انتباهك، في مكان واحد.'
            : 'تدريب، مشاريع عملية، ووظائف مبتدئة تناسب إمكاناتك.'
        }
      />

      <div className="op-banner">
        <div>
          <span className="mini-icon orange">
            <Lightbulb size={21} />
          </span>
          <span>
            <b>الفرصة المناسبة تبدأ بمعرفة مهاراتك.</b>
            <small>اجتز تقييم مجالك بدرجة 70 فأعلى لتتمكن من التقديم.</small>
          </span>
        </div>
        <button
          type="button"
          className="text-link"
          onClick={() => go('assessments')}
        >
          قيّم مهاراتك <ArrowLeft size={16} />
        </button>
      </div>

      <div className="filter-bar">
        <label className="field-search">
          <Search size={18} />
          <input
            aria-label="البحث عن فرصة"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="المسمى، الشركة، أو المهارة..."
          />
          {search && (
            <button
              type="button"
              className="icon-button"
              aria-label="مسح البحث"
              onClick={() => setSearch('')}
            >
              <X size={15} />
            </button>
          )}
        </label>

        <select
          aria-label="المجال"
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
          aria-label="نوع الفرصة"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">كل أنواع الفرص</option>
          {['تدريب تعاوني', 'مشروع عملي', 'تدريب مهني', 'وظيفة مبتدئة'].map(
            (t) => (
              <option key={t}>{t}</option>
            )
          )}
        </select>

        <select
          aria-label="نمط العمل"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="">نمط العمل</option>
          {['عن بُعد', 'هجين', 'حضوري'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="result-count">
        <span>
          <b>{filtered.length}</b> فرصة {savedOnly ? 'محفوظة' : 'بانتظارك'}
        </span>
        <span>
          <SlidersHorizontal size={14} />
          الأحدث أولاً
        </span>
      </div>

      {savedOnly && !user ? (
        <Empty
          icon={Bookmark}
          title="احتفظ بما يلهمك"
          description="أنشئ حسابك واحفظ الفرص المناسبة لتعود إليها في الوقت الذي يناسبك."
          action={
            <Button onClick={() => setAuth({ mode: 'register' })}>
              أنشئ حسابك <ArrowLeft size={16} />
            </Button>
          }
        />
      ) : filtered.length ? (
        <div className="opportunity-grid">
          {filtered.map((o) => (
            <OpportunityCard op={o} key={o.id} />
          ))}
        </div>
      ) : (
        <Empty
          icon={Search}
          title={savedOnly ? 'لم تحفظ أي فرص بعد' : 'لم نجد فرصة بهذه المواصفات'}
          description={
            savedOnly
              ? 'تصفّح الفرص واضغط على علامة الحفظ لتجميع اختياراتك هنا.'
              : 'جرّب كلمة بحث مختلفة أو وسّع خيارات التصفية.'
          }
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setDomain('');
                setType('');
                setMode('');
              }}
            >
              إعادة ضبط الفلاتر <RotateCcw size={15} />
            </Button>
          }
        />
      )}

      <div className="notice subtle">
        <AlertCircle size={17} />
        <span>
          الفرص الست الأولية أمثلة توضيحية لا تُرسل إلى جهات خارجية. فرص الشركات
          المسجّلة تُنشر وتستقبل الطلبات داخل المنصة.
        </span>
      </div>
    </>
  );
}

export function OpportunityModal({
  op,
  close,
}: {
  op: JisrOpportunity;
  close: () => void;
}) {
  const { user, domains, me, setAuth, go, notify, refreshMe, toggleSave } =
    useJisrApp();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const applied =
    me?.applications?.some((a) => a.opportunity_id === String(op.id)) ?? false;
  const qualified =
    me?.attempts?.some((a) => a.domain === op.domain && (a.score ?? 0) >= 70) ??
    false;

  async function apply() {
    if (!user) {
      close();
      setAuth({ mode: 'register' });
      return;
    }
    if (!qualified) {
      close();
      go('assessments');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const r = applyToOpportunity({ opportunityId: op.id, note });
      refreshMe();
      notify(
        r.demo
          ? 'تم حفظ طلبك التجريبي. لم يُرسل إلى جهة خارجية.'
          : 'تم إرسال طلبك إلى الشركة داخل المنصة.'
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر إرسال الطلب.');
    } finally {
      setBusy(false);
    }
  }

  const tags = op.tags?.length
    ? op.tags
    : domains.find((d) => d.id === op.domain)?.topics || [];

  return (
    <Modal title="فرصة جديدة لخبرتك" close={close} wide>
      <div className="op-detail-head">
        <span className={'company-logo large ' + op.color}>{op.logo}</span>
        <div>
          <span className="muted">
            {op.company} · {domainName(op.domain, domains)}
          </span>
          <h2>{op.title}</h2>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="حفظ الفرصة"
          onClick={() => toggleSave(op.id)}
        >
          <Bookmark
            size={21}
            fill={me?.bookmarks?.includes(String(op.id)) ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      <div className="op-detail-meta">
        <span>
          <MapPin size={16} />
          {op.location}
        </span>
        <span>
          <BriefcaseBusiness size={16} />
          {op.type}
        </span>
        <span>
          <Clock size={16} />
          {op.duration}
        </span>
        <span>{op.mode}</span>
      </div>

      {op.demo && (
        <div className="notice warning">
          <AlertCircle size={17} />
          <span>
            فرصة توضيحية لتجربة المنصة. هذه الشركة والفرصة بيانات تجريبية، ولن
            يُرسل طلبك لأي جهة خارجية.
          </span>
        </div>
      )}

      <div className="op-detail-body">
        <h3>عن الفرصة</h3>
        <p>{op.description}</p>
        <h3>ما نبحث عنه</h3>
        <ul>
          {op.requirements?.map((r) => (
            <li key={r}>
              <CheckCircle2 size={16} />
              {r}
            </li>
          ))}
        </ul>
        <h3>مهارات تفتح لك الباب</h3>
        <div className="skill-tags">
          {tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        {user?.role === 'graduate' && !applied && qualified && (
          <label>
            لماذا تناسبك هذه الفرصة؟ <small>(اختياري)</small>
            <textarea
              rows={3}
              value={note}
              maxLength={1200}
              onChange={(e) => setNote(e.target.value)}
              placeholder="شاركنا باهتمامك أو بمشروع عملت عليه..."
            />
          </label>
        )}

        {error && (
          <div role="alert" className="form-error">
            {error}
          </div>
        )}
      </div>

      <div className="op-detail-footer">
        <span>
          <ShieldCheck size={18} />
          {applied
            ? 'طلبك محفوظ في مساحة طلباتي'
            : qualified
            ? 'اجتزت تقييم هذا المجال'
            : 'التقديم يتطلب درجة 70 فأعلى في المجال'}
        </span>

        {user?.role === 'company' ? (
          <Button variant="secondary" onClick={close}>
            إغلاق
          </Button>
        ) : (
          <Button loading={busy} disabled={applied} onClick={apply}>
            {applied ? (
              <>
                <Check size={16} />
                تم التقديم
              </>
            ) : !user ? (
              'سجّل حسابك للتقديم'
            ) : qualified ? (
              op.demo ? (
                'جرّب التقديم'
              ) : (
                'تقدّم للفرصة'
              )
            ) : (
              'ابدأ تقييم المجال'
            )}
            {!applied && <ArrowLeft size={16} />}
          </Button>
        )}
      </div>
    </Modal>
  );
}

export function Applications() {
  const { me, user, opportunities, openOpportunity, go } = useJisrApp();

  return (
    <>
      <PageHead
        eyebrow="كل طلب، بداية محتملة"
        title="تابع خطواتك القادمة"
        description="فرص تقدّمت لها، وطموحات بدأت تأخذ شكلها."
      />

      {!user ? (
        <AuthGate
          title="رحلتك تستحق المتابعة"
          description="سجّل حسابك لتقديم طلباتك ومتابعة حالتها من هنا."
          icon={Send}
        />
      ) : !me?.applications?.length ? (
        <Empty
          icon={Send}
          title="أول فرصة لك تنتظر"
          description="بعد اجتياز تقييم مجالك، تقدّم إلى الفرص المناسبة وتابع طلباتك هنا."
          action={
            <Button onClick={() => go('opportunities')}>
              اكتشف الفرص <ArrowLeft size={16} />
            </Button>
          }
        />
      ) : (
        <div className="panel application-list">
          {me.applications.map((a) => {
            const op = opportunities.find(
              (o) => String(o.id) === a.opportunity_id
            );
            return (
              <article className="application-row" key={a.id}>
                <span className={'company-logo ' + (op?.color || 'orange')}>
                  {op?.logo || 'ج'}
                </span>
                <div>
                  <h3>{op?.title || 'فرصة مهنية'}</h3>
                  <p>
                    {op?.company} ·{' '}
                    {new Date(a.created_at).toLocaleDateString('ar-SA', {
                      dateStyle: 'medium',
                    })}
                  </p>
                </div>
                <span
                  className={
                    'badge ' +
                    (a.status === 'accepted'
                      ? 'success'
                      : a.status === 'rejected'
                      ? 'warning'
                      : 'neutral')
                  }
                >
                  {STATUS_NAMES[a.status]}
                </span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="عرض الفرصة"
                  onClick={() => op && openOpportunity(op)}
                >
                  <ArrowUpLeft size={20} />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
