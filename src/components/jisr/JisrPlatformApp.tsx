'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  X,
} from 'lucide-react';
import { JISR_DEMO_OPPORTUNITIES, JISR_DOMAINS } from '@/src/data/jisrCatalog';
import {
  getAttemptResult,
  getBootstrap,
  getMe,
  logoutAccount,
  startOrResumeAttempt,
  toggleBookmark,
} from '@/src/services/jisrStore';
import type {
  GradedResult,
  JisrOpportunity,
  JisrUser,
  MePayload,
  PublicAttempt,
} from '@/src/types/jisrPlatform';
import { type AuthModalConfig, JisrContext } from './JisrContext';
import { Button, Modal } from './JisrPrimitives';
import { Sidebar, Topbar } from './JisrLayout';
import { Home } from './HomeView';
import {
  Applications,
  OpportunityList,
  OpportunityModal,
} from './OpportunitiesView';
import {
  Assessments,
  ExamModal,
  Paths,
  ResultModal,
} from './AssessmentViews';
import {
  Candidates,
  Company,
  Help,
  Profile,
} from './ProfileAndCompanyViews';
import { AuthModal } from './AuthModal';

const VIEW_TITLES: Record<string, string> = {
  home: 'مساحتك المهنية',
  opportunities: 'اكتشف الفرص',
  assessments: 'تقييم المهارات',
  paths: 'مساراتي التعليمية',
  profile: 'ملفي المهني',
  candidates: 'مساحة الشركات',
  company: 'فرص شركتي',
  help: 'المساعدة',
  saved: 'الفرص المحفوظة',
  applications: 'طلباتي',
};

export function JisrPlatformApp() {
  const [domains] = useState(JISR_DOMAINS);
  const [opportunities, setOpportunities] = useState<JisrOpportunity[]>(
    JISR_DEMO_OPPORTUNITIES
  );
  const [user, setUser] = useState<JisrUser | null>(null);
  const [me, setMe] = useState<MePayload | null>(null);
  const [view, setView] = useState<string>('home');
  const [auth, setAuth] = useState<AuthModalConfig | null>(null);
  const [opportunity, setOpportunity] = useState<JisrOpportunity | null>(null);
  const [exam, setExam] = useState<PublicAttempt | null>(null);
  const [result, setResult] = useState<GradedResult | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);
  const [menu, setMenu] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [search, setSearch] = useState('');
  const [loadingExam, setLoadingExam] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ message, type });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 5500);
    },
    []
  );

  const refreshBootstrap = useCallback(() => {
    const b = getBootstrap();
    setOpportunities(b.opportunities);
    setUser(b.user);
  }, []);

  const refreshMe = useCallback(() => {
    const m = getMe();
    setMe(m);
    if (m) setUser(m.user);
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const hashView = window.location.hash.slice(1) || 'home';
      setView(hashView);
      const b = getBootstrap();
      setOpportunities(b.opportunities);
      setUser(b.user);
      if (b.user) {
        setMe(getMe());
      }
    });

    const onHash = () => {
      setView(window.location.hash.slice(1) || 'home');
      setMenu(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  useEffect(() => {
    document.title = (VIEW_TITLES[view] || 'الرئيسية') + ' | جِسر';
  }, [view]);

  const go = useCallback(
    (v: string) => {
      setMenu(false);
      if (v === view) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      setView(v);
      if (typeof window !== 'undefined' && window.location.hash !== '#' + v) {
        window.location.hash = v;
      }
    },
    [view]
  );

  const logout = useCallback(() => {
    logoutAccount();
    setUser(null);
    setMe(null);
    setExam(null);
    setResult(null);
    go('home');
    notify('تم تسجيل الخروج. نلقاك في خطوة جديدة.');
  }, [go, notify]);

  const toggleSave = useCallback(
    (id: string | number) => {
      if (!user) {
        setAuth({ mode: 'register' });
        return;
      }
      if (user.role !== 'graduate') {
        notify('حفظ الفرص متاح لحسابات الخريجين.', 'error');
        return;
      }
      try {
        const r = toggleBookmark(id);
        refreshMe();
        notify(
          r.saved ? 'حُفظت الفرصة في قائمتك.' : 'أُزيلت الفرصة من المحفوظات.'
        );
      } catch (e) {
        notify(e instanceof Error ? e.message : 'تعذّر الحفظ.', 'error');
      }
    },
    [user, notify, refreshMe]
  );

  const startExam = useCallback(
    async (domainId: string) => {
      if (!user) {
        setAuth({ mode: 'register' });
        return;
      }
      if (loadingExam) return;
      setLoadingExam(domainId);
      try {
        const attempt = await startOrResumeAttempt(domainId);
        setExam(attempt);
        refreshMe();
      } catch (e) {
        notify(
          e instanceof Error ? e.message : 'تعذّر بدء التقييم.',
          'error'
        );
      } finally {
        setLoadingExam('');
      }
    },
    [user, loadingExam, refreshMe, notify]
  );

  const showResult = useCallback(
    (attemptId: string) => {
      try {
        const r = getAttemptResult(attemptId);
        setResult(r);
      } catch (e) {
        notify(
          e instanceof Error ? e.message : 'تعذّر عرض النتيجة.',
          'error'
        );
      }
    },
    [notify]
  );

  function renderView() {
    switch (view) {
      case 'opportunities':
        return <OpportunityList />;
      case 'saved':
        return <OpportunityList savedOnly />;
      case 'assessments':
        return <Assessments />;
      case 'paths':
        return <Paths />;
      case 'profile':
        return <Profile />;
      case 'applications':
        return <Applications />;
      case 'candidates':
        return <Candidates />;
      case 'company':
        return <Company />;
      case 'help':
        return <Help />;
      case 'home':
      default:
        return <Home />;
    }
  }

  return (
    <JisrContext.Provider
      value={{
        domains,
        opportunities,
        user,
        setUser,
        me,
        go,
        setAuth,
        notify,
        refreshMe,
        refreshBootstrap,
        logout,
        openOpportunity: setOpportunity,
        toggleSave,
        search,
        setSearch,
        startExam,
        loadingExam,
        showResult,
        setNotifications,
        openResultModal: setResult,
      }}
    >
      <div className="app-shell">
        <Sidebar
          view={view}
          go={go}
          open={menu}
          onClose={() => setMenu(false)}
        />
        <div className="main-shell">
          <Topbar view={view} go={go} onMenu={() => setMenu(true)} />
          <main key={view}>
            {renderView()}
            <footer className="page-footer">
              <span>
                جِسر <span>—</span> من طموحك إلى فرصتك.
              </span>
              <span>
                صُنع لطموح الجيل القادم <span className="footer-spark">✳</span>
                <span className="footer-year">2026</span>
              </span>
            </footer>
          </main>
        </div>
      </div>

      {auth && <AuthModal config={auth} close={() => setAuth(null)} />}

      {opportunity && (
        <OpportunityModal
          op={opportunity}
          close={() => setOpportunity(null)}
        />
      )}

      {exam && (
        <ExamModal
          attempt={exam}
          close={() => setExam(null)}
          onResult={(r) => {
            setExam(null);
            setResult(r);
            refreshMe();
          }}
        />
      )}

      {result && (
        <ResultModal result={result} close={() => setResult(null)} />
      )}

      {notifications && (
        <Modal title="آخر خطواتك" close={() => setNotifications(false)}>
          <div className="notification-panel">
            {me?.attempts?.some((a) => a.status === 'submitted') ? (
              <>
                <span className="mini-icon green">
                  <ClipboardCheck />
                </span>
                <h3>نتائجك تنتظرك</h3>
                <p>
                  يمكنك مراجعة نتائج تقييماتك ومساراتك التعليمية في أي وقت.
                </p>
                <Button
                  onClick={() => {
                    setNotifications(false);
                    go('assessments');
                  }}
                >
                  راجع تقييماتك <ArrowLeft size={15} />
                </Button>
              </>
            ) : (
              <>
                <span className="mini-icon orange">
                  <Bell />
                </span>
                <h3>مساحة لخطواتك القادمة</h3>
                <p>
                  لا توجد إشعارات جديدة. ابدأ بتقييم مهاراتك لتكتشف فرصاً تناسب
                  إمكاناتك.
                </p>
                <Button
                  onClick={() => {
                    setNotifications(false);
                    go('assessments');
                  }}
                >
                  اكتشف مهاراتك <ArrowLeft size={15} />
                </Button>
              </>
            )}
          </div>
        </Modal>
      )}

      {toast && (
        <div role="status" className={'toast ' + toast.type}>
          {toast.type === 'error' ? (
            <AlertCircle size={20} />
          ) : (
            <CheckCircle2 size={20} />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="إغلاق التنبيه"
            onClick={() => setToast(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </JisrContext.Provider>
  );
}
