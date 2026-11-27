'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import type { UserRole } from '@/src/types/jisrPlatform';
import { loginAccount, registerAccount } from '@/src/services/jisrStore';
import { type AuthModalConfig, useJisrApp } from './JisrContext';
import { Brand, Button, Modal } from './JisrPrimitives';

export function AuthModal({
  config,
  close,
}: {
  config: AuthModalConfig;
  close: () => void;
}) {
  const { domains, setUser, refreshMe, notify, go } = useJisrApp();
  const [mode, setMode] = useState<'register' | 'login'>(
    config.mode || 'register'
  );
  const [role, setRole] = useState<UserRole>(config.role || 'graduate');
  const [chosen, setChosen] = useState<string[]>(['frontend']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    setBusy(true);

    try {
      const user =
        mode === 'register'
          ? registerAccount({
              name: fields.name || '',
              email: fields.email || '',
              password: fields.password || '',
              role,
              major: fields.major || '',
              company: fields.company || '',
              domains: chosen,
            })
          : loginAccount({
              email: fields.email || '',
              password: fields.password || '',
            });

      setUser(user);
      refreshMe();
      close();
      notify(
        mode === 'register'
          ? 'أهلاً بك في جسر. رحلتك بدأت!'
          : 'أهلاً بعودتك. لنكمل الرحلة.'
      );
      go(user.role === 'company' ? 'candidates' : 'home');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تحقّق من البيانات وحاول مجدداً.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={mode === 'register' ? 'لنبدأ رحلتك في جِسر' : 'أهلاً بعودتك'}
      close={() => !busy && close()}
      className="auth-modal"
    >
      <div className="auth-intro">
        <Brand small />
        <p>
          {mode === 'register'
            ? 'خطوة بسيطة اليوم، وفرصة جديدة غداً.'
            : 'طموحك ينتظرك. لِنكمل ما بدأناه.'}
        </p>
      </div>

      <div className="auth-tabs">
        <button
          type="button"
          className={mode === 'register' ? 'active' : ''}
          onClick={() => {
            setMode('register');
            setError('');
          }}
        >
          إنشاء حساب
        </button>
        <button
          type="button"
          className={mode === 'login' ? 'active' : ''}
          onClick={() => {
            setMode('login');
            setError('');
          }}
        >
          تسجيل الدخول
        </button>
      </div>

      <form onSubmit={submit}>
        {mode === 'register' && (
          <>
            <div className="role-choice">
              <button
                type="button"
                className={role === 'graduate' ? 'selected' : ''}
                onClick={() => setRole('graduate')}
              >
                <GraduationCap size={21} />
                <span>
                  أنا خريج
                  <small>أبني خبرتي</small>
                </span>
                {role === 'graduate' && <CheckCircle2 size={17} />}
              </button>
              <button
                type="button"
                className={role === 'company' ? 'selected' : ''}
                onClick={() => setRole('company')}
              >
                <Building2 size={21} />
                <span>
                  أنا شركة
                  <small>أكتشف المواهب</small>
                </span>
                {role === 'company' && <CheckCircle2 size={17} />}
              </button>
            </div>

            <label>
              الاسم الكامل
              <input
                name="name"
                autoComplete="name"
                placeholder="كيف نناديك؟"
                required
                maxLength={80}
              />
            </label>

            {role === 'company' && (
              <label>
                اسم الشركة
                <input
                  name="company"
                  required
                  maxLength={120}
                  placeholder="اسم شركتك"
                />
              </label>
            )}
          </>
        )}

        <label>
          البريد الإلكتروني
          <input
            name="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="you@example.com"
            required
            maxLength={160}
          />
        </label>

        <label>
          كلمة المرور
          <div className="password-field">
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              dir="ltr"
              autoComplete={
                mode === 'register' ? 'new-password' : 'current-password'
              }
              placeholder={
                mode === 'register' ? '8 أحرف على الأقل' : 'أدخل كلمة مرورك'
              }
              minLength={mode === 'register' ? 8 : 1}
              maxLength={128}
              required
            />
            <button
              className="icon-button"
              type="button"
              aria-label={
                showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
              }
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </label>

        {mode === 'register' && role === 'graduate' && (
          <>
            <label>
              التخصص الجامعي
              <input
                name="major"
                placeholder="مثال: علوم الحاسب"
                required
                maxLength={120}
              />
            </label>
            <label className="label-only">
              مجالاتك المهنية <small>اختر مجالاً أو أكثر</small>
            </label>
            <div className="auth-domain-choices">
              {domains.map((d) => {
                const isSelected = chosen.includes(d.id);
                return (
                  <label className={isSelected ? 'selected' : ''} key={d.id}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() =>
                        setChosen((c) =>
                          c.includes(d.id)
                            ? c.filter((x) => x !== d.id)
                            : [...c, d.id]
                        )
                      }
                    />
                    {d.name}
                    {isSelected && <Check size={13} />}
                  </label>
                );
              })}
            </div>
          </>
        )}

        {error && (
          <div role="alert" className="form-error">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

        <Button type="submit" loading={busy} className="full-button">
          {mode === 'register' ? 'ابدأ رحلتك' : 'دخول إلى مساحتك'}
          <ArrowLeft size={17} />
        </Button>

        <p className="auth-privacy">
          <ShieldCheck size={14} />
          نحفظ بياناتك للملف والتقييم والفرص. لا نطلب رقم الهوية.
        </p>
      </form>
    </Modal>
  );
}
