'use client';

import React from 'react';
import {
  Briefcase,
  GraduationCap,
  RotateCcw,
  SlidersHorizontal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { PortalTab } from '../types/jisr';

interface TopNavbarProps {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  aiConnected: boolean | null;
  onResetDemoData: () => void;
  isAssessmentActive: boolean;
}

export default function TopNavbar({
  activeTab,
  onSelectTab,
  aiConnected,
  onResetDemoData,
  isAssessmentActive,
}: TopNavbarProps) {
  const navItems: Array<{
    id: PortalTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'candidate',
      label: 'بوابة الخريج',
      icon: <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'company',
      label: 'لوحة الشركات',
      icon: <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'admin',
      label: 'إعدادات التخصصات والبرومبت',
      icon: <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#334155]/80 bg-[#0B1120]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('candidate')}
          className="flex items-center gap-2.5 text-right whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded-md px-1 py-1"
          aria-label="العودة إلى الرئيسية — جِسر"
        >
          <span className="font-display text-xl font-bold tracking-tight text-[#F8FAFC]">
            جِسر <span className="text-[#38BDF8] font-semibold">| Jisr</span>
          </span>
          <span className="hidden sm:inline text-[#475569]" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-xs font-mono tracking-wider text-[#94A3B8]">
            SHIRAA 2026
          </span>
        </button>

        {/* Zone 2: Three Portal Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي بين بوابات المنصة"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:text-[#38BDF8] ${
                  isActive
                    ? 'text-[#38BDF8]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className="absolute bottom-0 right-0 left-0 h-0.5 bg-[#38BDF8]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Live Gemini API Status & Demo Reset */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
            title={
              aiConnected === null
                ? 'جاري التحقق من اتصال Gemini API...'
                : aiConnected
                  ? 'محرك Gemini API متصل فعلياً عبر الخادم'
                  : 'الوضع الاحتياطي جاهز للعمل الفوري عند تعذر اتصال Gemini API'
            }
          >
            {aiConnected === null ? (
              <span className="text-[#94A3B8] hidden sm:inline">
                جاري فحص الاتصال...
              </span>
            ) : aiConnected ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
                <span className="text-[#10B981] hidden sm:inline">
                  Gemini API متصل
                </span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span className="text-[#F59E0B] hidden sm:inline">
                  الوضع الاحتياطي جاهز
                </span>
              </>
            )}
          </div>

          <span className="h-4 w-px bg-[#334155]" aria-hidden="true" />

          <button
            type="button"
            onClick={onResetDemoData}
            disabled={isAssessmentActive}
            title="إعادة ضبط البيانات التجريبية"
            aria-label="إعادة ضبط البيانات التجريبية"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#1E293B] border border-[#334155] rounded-lg hover:bg-[#334155] hover:text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">إعادة الضبط</span>
          </button>
        </div>
      </div>

      {/* Mobile Secondary Nav Bar */}
      <nav
        aria-label="تنقل الجوال"
        className="flex md:hidden items-center justify-around border-t border-[#1E293B] px-2 py-1.5 bg-[#0B1120]"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-2.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? 'text-[#38BDF8] bg-[#1E293B]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {item.icon}
              <span>{item.id === 'admin' ? 'الإعدادات' : item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
