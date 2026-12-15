import { useEffect, useState, type FormEvent } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { TranslationKey } from '../i18n/translations';
import { useI18n } from '../i18n/useI18n';
import type { AuthUser, CareerStats, RunSaveState } from '../types/game';
import { loginAccount, registerAccount, type AuthErrorCode } from '../utils/authStorage';
import { CloseIcon, CoffeeEmblem, EyeIcon } from './ArcadeIcons';

type AuthMode = 'login' | 'register';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthMode;
  guestRunToMigrate?: RunSaveState | null;
  guestStatsToMigrate?: CareerStats;
  onClose: () => void;
  onAuthSuccess: (user: AuthUser, isNewRegistration: boolean) => void;
  onContinueAsGuest?: () => void;
}

const ERROR_KEY_MAP: Record<AuthErrorCode, TranslationKey> = {
  USERNAME_SHORT: 'authErrUsernameShort',
  USERNAME_INVALID: 'authErrUsernameInvalid',
  PASSWORD_SHORT: 'authErrPasswordShort',
  PASSWORD_MISMATCH: 'authErrPasswordMismatch',
  USERNAME_TAKEN: 'authErrUsernameTaken',
  INVALID_CREDENTIALS: 'authErrInvalidCredentials',
};

export function AuthModal({
  open,
  initialMode = 'login',
  guestRunToMigrate,
  guestStatsToMigrate,
  onClose,
  onAuthSuccess,
  onContinueAsGuest,
}: AuthModalProps) {
  const { t } = useI18n();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrorKey(null);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorKey(null);

    try {
      const result =
        mode === 'register'
          ? await registerAccount(
              username,
              password,
              confirmPassword,
              guestRunToMigrate,
              guestStatsToMigrate,
            )
          : await loginAccount(username, password);

      if (!result.ok || !result.user) {
        soundEngine.playQteFail();
        setErrorKey(result.error ? ERROR_KEY_MAP[result.error] : 'authErrInvalidCredentials');
        return;
      }

      soundEngine.playBrew();
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      onAuthSuccess(result.user, mode === 'register');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-diner-border bg-diner-panel shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-diner-border bg-diner-bg px-5 py-4">
          <div className="flex items-center gap-2.5">
            <CoffeeEmblem className="h-7 w-7 shrink-0" />
            <h2 id="auth-modal-title" className="font-display text-xl font-extrabold text-diner-cream">
              {t('authModalTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label={t('close')}
            className="btn-arcade flex h-11 w-11 items-center justify-center rounded-lg border border-diner-border bg-diner-panel text-diner-cream hover:border-diner-amber"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm text-diner-muted">{t('authModalSub')}</p>

          {/* Mode Tabs */}
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-diner-border bg-diner-bg p-1">
            {(['login', 'register'] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    resetForm(tab);
                  }}
                  className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                    active
                      ? 'bg-diner-amber text-diner-bg'
                      : 'text-diner-muted hover:text-diner-cream'
                  }`}
                >
                  {tab === 'login' ? t('tabLogin') : t('tabRegister')}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="auth-username" className="block text-xs font-bold text-diner-cream">
                {t('usernameLabel')}
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                required
                maxLength={20}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('usernamePlaceholder')}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border-2 border-diner-border bg-diner-bg px-3.5 py-2 text-sm text-diner-cream placeholder:text-diner-muted/60 focus:border-diner-amber"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-bold text-diner-cream">
                {t('passwordLabel')}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('passwordPlaceholder')}
                  className="min-h-[44px] w-full rounded-lg border-2 border-diner-border bg-diner-bg py-2 pl-3.5 pr-12 text-sm text-diner-cream placeholder:text-diner-muted/60 focus:border-diner-amber"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-diner-muted hover:text-diner-amber"
                >
                  <EyeIcon visible={showPassword} className="h-5 w-5" />
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-bold text-diner-cream"
                >
                  {t('confirmPasswordLabel')}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('confirmPasswordPlaceholder')}
                    className="min-h-[44px] w-full rounded-lg border-2 border-diner-border bg-diner-bg py-2 pl-3.5 pr-12 text-sm text-diner-cream placeholder:text-diner-muted/60 focus:border-diner-amber"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? t('hidePassword') : t('showPassword')}
                    aria-pressed={showConfirmPassword}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-diner-muted hover:text-diner-amber"
                  >
                    <EyeIcon visible={showConfirmPassword} className="h-5 w-5" />
                  </button>
                </div>
              </div>
            )}

            {errorKey && (
              <div
                role="alert"
                className="rounded-lg border-2 border-diner-coral bg-diner-coral/12 px-3.5 py-2.5 text-xs font-semibold text-diner-coral"
              >
                {t(errorKey)}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-arcade min-h-[48px] w-full rounded-xl bg-diner-amber px-5 py-2.5 font-display text-base font-extrabold text-diner-bg disabled:opacity-60"
            >
              {mode === 'register' ? t('registerSubmitBtn') : t('loginSubmitBtn')}
            </button>
          </form>

          {onContinueAsGuest && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onContinueAsGuest();
              }}
              className="mt-3 min-h-[44px] w-full rounded-lg text-center text-xs font-semibold text-diner-muted underline-offset-4 hover:text-diner-cream hover:underline"
            >
              {t('authGuestFallback')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
