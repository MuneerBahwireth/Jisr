'use client';

import React, { createContext, useContext } from 'react';
import {
  Code2,
  ChartNoAxesCombined,
  PenTool,
  Megaphone,
  type LucideIcon,
} from 'lucide-react';
import type {
  ApplicationStatus,
  DomainIconName,
  GradedResult,
  JisrDomain,
  JisrOpportunity,
  JisrUser,
  MePayload,
  UserRole,
} from '@/src/types/jisrPlatform';

export const DOMAIN_ICONS: Record<DomainIconName, LucideIcon> = {
  Code2,
  ChartNoAxesCombined,
  PenTool,
  Megaphone,
};

export const STATUS_NAMES: Record<ApplicationStatus, string> = {
  pending: 'قيد المراجعة',
  shortlisted: 'قائمة مختصرة',
  accepted: 'مقبول',
  rejected: 'غير مقبول',
  demo: 'طلب تجريبي',
};

export function domainName(id: string, domains: JisrDomain[]): string {
  return domains.find((d) => d.id === id)?.name || id;
}

export interface AuthModalConfig {
  mode?: 'register' | 'login';
  role?: UserRole;
}

export interface JisrAppContextValue {
  domains: JisrDomain[];
  opportunities: JisrOpportunity[];
  user: JisrUser | null;
  setUser: React.Dispatch<React.SetStateAction<JisrUser | null>>;
  me: MePayload | null;
  go: (view: string) => void;
  setAuth: (config: AuthModalConfig | null) => void;
  notify: (message: string, type?: 'success' | 'error') => void;
  refreshMe: () => void;
  refreshBootstrap: () => void;
  logout: () => void;
  openOpportunity: (op: JisrOpportunity | null) => void;
  toggleSave: (id: string | number) => void;
  search: string;
  setSearch: React.Dispatch<React.SetStateAction<string>>;
  startExam: (domainId: string) => Promise<void>;
  loadingExam: string;
  showResult: (attemptId: string) => void;
  setNotifications: React.Dispatch<React.SetStateAction<boolean>>;
  openResultModal: (result: GradedResult) => void;
}

export const JisrContext = createContext<JisrAppContextValue | null>(null);

export function useJisrApp(): JisrAppContextValue {
  const ctx = useContext(JisrContext);
  if (!ctx) {
    throw new Error('useJisrApp must be used inside JisrContext.Provider');
  }
  return ctx;
}
