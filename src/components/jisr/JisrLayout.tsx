'use client';

import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowUpLeft,
  Bell,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ChevronLeft,
  ClipboardCheck,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Plus,
  Search,
  Send,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useJisrApp } from './JisrContext';
import { Avatar, Brand } from './JisrPrimitives';

const VIEW_LABELS: Record<string, string> = {
  home: 'نظرة عامة',
  opportunities: 'اكتشف الفرص',
  assessments: 'تقييم المهارات',
  paths: 'مساراتي',
  profile: 'ملفي',
  applications: 'طلباتي',
  saved: 'الفرص المحفوظة',
  candidates: 'مساحة الشركات',
  company: 'فرص شركتي',
  help: 'المساعدة',
};

export function Sidebar({
  view,
  go,
  open,
  onClose,
}: {
  view: string;
  go: (v: string) => void;
  open: boolean;
  onClose: () => void;
}) {
  const { user, setAuth, logout, me } = useJisrApp();

  const navs: Array<[string, string, LucideIcon]> =
    user?.role === 'company'
      ? [
          ['home', 'نظرة عامة', LayoutDashboard],
          ['candidates', 'اكتشف المواهب', Users],
          ['company', 'فرص شركتي', BriefcaseBusiness],
          ['profile', 'ملف الشركة', Building2],
        ]
      : [
          ['home', 'نظرة عامة', LayoutDashboard],
          ['opportunities', 'اكتشف الفرص', BriefcaseBusiness],
          ['assessments', 'تقييم المهارات', ClipboardCheck],
          ['paths', 'مساراتي التعليمية', Map],
          ['profile', 'ملفي المهني', UserRound],
        ];

  return (
    <>
      <div
        className={'sidebar-scrim ' + (open ? 'visible' : '')}
        onClick={onClose}
      />
      <aside className={'sidebar ' + (open ? 'open' : '')}>
        <div className="sidebar-brand">
          <button
            type="button"
            onClick={() => go('home')}
            aria-label="جسر الرئيسية"
          >
            <Brand />
          </button>
          <button
            type="button"
            className="icon-button mobile-only"
            onClick={onClose}
            aria-label="إغلاق القائمة"
          >
            <X />
          </button>
        </div>

        <div className="workspace-label">
          <span className="workspace-dot" />
          {user?.role === 'company' ? 'مساحة الشركات' : 'مساحة الخريجين'}
          <ChevronDown size={14} />
        </div>

        <span className="nav-caption">اكتشف إمكاناتك</span>
        <nav aria-label="التنقل الرئيسي">
          {navs.map(([id, label, Icon]) => (
            <button
              type="button"
              key={id}
              className={'nav-item ' + (view === id ? 'active' : '')}
              onClick={() => go(id)}
            >
              <Icon size={20} />
              <span>{label}</span>
              {id === 'opportunities' ? (
                <span className="nav-badge">جديد</span>
              ) : null}
              {id === 'assessments' &&
              me?.attempts?.some((a) => a.status === 'active') ? (
                <span className="tiny-dot" />
              ) : null}
            </button>
          ))}
        </nav>

        {user?.role !== 'company' && (
          <>
            <span className="nav-caption second">مساحتك الخاصة</span>
            <nav aria-label="مساحتك الخاصة">
              <button
                type="button"
                className={'nav-item ' + (view === 'applications' ? 'active' : '')}
                onClick={() => go('applications')}
              >
                <Send size={19} />
                <span>طلباتي</span>
                {!!me?.applications?.length && (
                  <span className="count">{me.applications.length}</span>
                )}
              </button>
              <button
                type="button"
                className={'nav-item ' + (view === 'saved' ? 'active' : '')}
                onClick={() => go('saved')}
              >
                <Bookmark size={20} />
                <span>الفرص المحفوظة</span>
                {!!me?.bookmarks?.length && (
                  <span className="count">{me.bookmarks.length}</span>
                )}
              </button>
            </nav>
          </>
        )}

        <div className="sidebar-bottom">
          {user?.role !== 'company' && (
            <div className="company-promo">
              <span className="promo-icon">
                <Building2 size={22} />
                <ArrowUpLeft size={17} />
              </span>
              <h3>الموهبة القادمة لفريقك، هنا.</h3>
              <p>تعرّف على كفاءات شابة جاهزة لتصنع الفرق.</p>
              <button type="button" onClick={() => go('candidates')}>
                مساحة الشركات <ArrowLeft size={16} />
              </button>
              <span className="promo-arch" />
            </div>
          )}

          <button
            type="button"
            className="nav-item help-nav"
            onClick={() => go('help')}
          >
            <HelpCircle size={19} />
            <span>المساعدة والدعم</span>
            <ArrowUpLeft size={16} />
          </button>

          <div className="sidebar-user">
            <Avatar name={user?.name} />
            <div>
              <b>{user?.name || 'أهلاً بطموحك'}</b>
              <span>
                {user
                  ? user.role === 'company'
                    ? 'حساب شركة'
                    : 'حساب خريج'
                  : 'كل رحلة تبدأ بخطوة'}
              </span>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label={user ? 'تسجيل الخروج' : 'تسجيل الدخول'}
              onClick={() => (user ? logout() : setAuth({ mode: 'login' }))}
            >
              {user ? <LogOut size={17} /> : <ArrowLeft size={17} />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export function Topbar({
  view,
  go,
  onMenu,
}: {
  view: string;
  go: (v: string) => void;
  onMenu: () => void;
}) {
  const { user, setAuth, setNotifications, setSearch } = useJisrApp();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-breadcrumb">
        <button
          type="button"
          className="icon-button mobile-only"
          aria-label="فتح القائمة"
          onClick={onMenu}
        >
          <Menu />
        </button>
        <span className="desktop-only">مساحتي</span>
        <ChevronLeft size={14} className="desktop-only" />
        <b>{VIEW_LABELS[view] || 'الرئيسية'}</b>
      </div>

      <form
        className="global-search"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(inputRef.current?.value || '');
          go('opportunities');
        }}
      >
        <Search size={18} />
        <input
          ref={inputRef}
          placeholder="ابحث عن فرصتك القادمة..."
          aria-label="البحث العام"
        />
        <kbd>⌘ K</kbd>
      </form>

      <div className="topbar-actions">
        <button
          type="button"
          className="notification-button icon-button"
          aria-label="الإشعارات"
          onClick={() => setNotifications(true)}
        >
          <Bell size={20} />
          <span />
        </button>
        <span className="topbar-divider" />
        {user ? (
          <button
            type="button"
            className="topbar-profile"
            aria-label="ملفي المهني"
            onClick={() => go('profile')}
          >
            <Avatar name={user.name} size="sm" />
            <ChevronDown size={14} />
          </button>
        ) : (
          <button
            type="button"
            className="topbar-signup"
            onClick={() => setAuth({ mode: 'register' })}
          >
            انضم إلى جسر <Plus size={16} />
          </button>
        )}
      </div>
    </header>
  );
}
