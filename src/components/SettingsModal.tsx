import { useEffect, useState } from 'react';
import { APP_META } from '../data/appMeta';
import { soundEngine } from '../audio/soundEngine';
import { useI18n } from '../i18n/useI18n';
import type { AuthUser, CareerStats, FpsCap, GameSettings, Language, ThemeMode } from '../types/game';
import { CloseIcon, GearIcon } from './ArcadeIcons';

type SettingsTab = 'general' | 'audio' | 'display' | 'profile' | 'about';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  stats: CareerStats;
  onOpenAuth: () => void;
  onLogout: () => void;
  onResetProgress: () => void;
}

export function SettingsModal({
  open,
  onClose,
  user,
  settings,
  onUpdateSettings,
  stats,
  onOpenAuth,
  onLogout,
  onResetProgress,
}: SettingsModalProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handleClose = () => {
    setConfirmingReset(false);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setConfirmingReset(false);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Lock background page scroll while SettingsModal is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: t('tabGeneral') },
    { id: 'audio', label: t('tabAudio') },
    { id: 'display', label: t('tabDisplay') },
    { id: 'profile', label: t('tabProfile') },
    { id: 'about', label: t('tabAbout') },
  ];

  const handleLanguageChange = (lang: Language) => {
    soundEngine.playClick();
    onUpdateSettings({ language: lang });
  };

  const handleFpsCapChange = (cap: FpsCap) => {
    soundEngine.playClick();
    onUpdateSettings({ fpsCap: cap });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-none bg-[#0F172A]/85 p-2.5 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-2 border-diner-border bg-diner-panel shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-diner-border bg-diner-bg px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <GearIcon className="h-5 w-5 shrink-0 text-diner-amber" />
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold tracking-tight text-diner-cream sm:text-xl"
            >
              {t('settingsTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              handleClose();
            }}
            aria-label={t('close')}
            className="btn-arcade flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-diner-border bg-diner-panel text-diner-cream hover:border-diner-amber"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar (wraps cleanly on mobile — zero horizontal/diagonal drift) */}
        <div
          role="tablist"
          aria-label={t('settingsTitle')}
          className="flex shrink-0 flex-wrap gap-1.5 overflow-hidden border-b border-diner-border bg-diner-bg/60 px-3 py-2.5 sm:px-4"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  soundEngine.playClick();
                  setActiveTab(tab.id);
                }}
                className={`min-h-[40px] flex-1 basis-[calc(33%-0.375rem)] rounded-lg px-2.5 py-2 text-center text-xs font-semibold transition-colors sm:min-h-[44px] sm:flex-none sm:basis-auto sm:px-3.5 sm:text-sm ${
                  isActive
                    ? 'bg-diner-amber text-diner-bg'
                    : 'bg-diner-elevated text-diner-muted hover:text-diner-cream'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-5">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-diner-cream">
                  {t('languageLabel')}
                </h3>
                <p className="mt-1 text-sm text-diner-muted">{t('languageHint')}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(['en', 'id'] as const).map((langCode) => {
                  const selected = settings.language === langCode;
                  return (
                    <button
                      key={langCode}
                      type="button"
                      onClick={() => handleLanguageChange(langCode)}
                      aria-pressed={selected}
                      className={`btn-arcade flex min-h-[52px] items-center justify-between rounded-lg border-2 px-4 py-3 text-left font-semibold ${
                        selected
                          ? 'border-diner-amber bg-diner-amber/15 text-diner-cream'
                          : 'border-diner-border bg-diner-elevated text-diner-muted hover:border-diner-cream/40'
                      }`}
                    >
                      <span>{langCode === 'en' ? t('englishOption') : t('indonesianOption')}</span>
                      <span className="font-mono text-xs uppercase text-diner-amber">
                        {langCode}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-5">
              <div className="rounded-lg border border-diner-border bg-diner-elevated p-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="sfx-volume" className="text-sm font-semibold text-diner-cream">
                    {t('sfxVolumeLabel')}
                  </label>
                  <span className="font-mono text-sm font-semibold text-diner-amber tabular-nums">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  id="sfx-volume"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) / 100 })}
                  className="mt-3 h-3 w-full cursor-pointer accent-diner-amber"
                />
              </div>

              <div className="rounded-lg border border-diner-border bg-diner-elevated p-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="music-volume" className="text-sm font-semibold text-diner-cream">
                    {t('musicVolumeLabel')}
                  </label>
                  <span className="font-mono text-sm font-semibold text-diner-amber tabular-nums">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  id="music-volume"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                  className="mt-3 h-3 w-full cursor-pointer accent-diner-amber"
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-diner-border bg-diner-elevated p-4">
                <span className="text-sm font-semibold text-diner-cream">{t('muteMusicLabel')}</span>
                <button
                  type="button"
                  role="switch"
                  aria-label={t('muteMusicLabel')}
                  aria-checked={settings.musicMuted}
                  onClick={() => onUpdateSettings({ musicMuted: !settings.musicMuted })}
                  className={`min-h-[44px] min-w-[78px] shrink-0 rounded-lg px-3.5 text-sm font-bold ${
                    settings.musicMuted
                      ? 'bg-diner-coral text-diner-bg'
                      : 'bg-diner-teal text-diner-bg'
                  }`}
                >
                  {settings.musicMuted ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-diner-border bg-diner-elevated p-4">
                <span className="text-sm font-semibold text-diner-cream">{t('muteSfxLabel')}</span>
                <button
                  type="button"
                  role="switch"
                  aria-label={t('muteSfxLabel')}
                  aria-checked={settings.sfxMuted}
                  onClick={() => onUpdateSettings({ sfxMuted: !settings.sfxMuted })}
                  className={`min-h-[44px] min-w-[78px] shrink-0 rounded-lg px-3.5 text-sm font-bold ${
                    settings.sfxMuted
                      ? 'bg-diner-coral text-diner-bg'
                      : 'bg-diner-teal text-diner-bg'
                  }`}
                >
                  {settings.sfxMuted ? 'ON' : 'OFF'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => soundEngine.playBrew()}
                className="btn-arcade min-h-[44px] w-full rounded-lg border-2 border-diner-amber bg-diner-amber/15 px-4 py-2.5 text-sm font-bold text-diner-cream hover:bg-diner-amber hover:text-diner-bg"
              >
                {t('testSoundBtn')}
              </button>
            </div>
          )}

          {activeTab === 'display' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-diner-border bg-diner-elevated p-4">
                <div className="text-sm font-semibold text-diner-cream">{t('themeLabel')}</div>
                <div className="mt-0.5 text-xs text-diner-muted">{t('themeDesc')}</div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { mode: 'system' as ThemeMode, label: t('themeSystem') },
                      { mode: 'dark' as ThemeMode, label: t('themeDark') },
                      { mode: 'light' as ThemeMode, label: t('themeLight') },
                    ]
                  ).map((item) => {
                    const active = settings.theme === item.mode;
                    return (
                      <button
                        key={item.mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playClick();
                          onUpdateSettings({ theme: item.mode });
                        }}
                        className={`btn-arcade min-h-[48px] rounded-lg border-2 px-3 py-2 text-xs font-bold ${
                          active
                            ? 'border-diner-amber bg-diner-amber text-diner-bg'
                            : 'border-diner-border bg-diner-panel text-diner-cream hover:border-diner-cream/40'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-diner-border bg-diner-elevated p-4">
                <div>
                  <div className="text-sm font-semibold text-diner-cream">{t('showFpsLabel')}</div>
                  <div className="mt-0.5 text-xs text-diner-muted">{t('showFpsDesc')}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showFps}
                  onClick={() => {
                    soundEngine.playClick();
                    onUpdateSettings({ showFps: !settings.showFps });
                  }}
                  className={`min-h-[44px] min-w-[78px] shrink-0 rounded-lg px-3.5 text-sm font-bold ${
                    settings.showFps
                      ? 'bg-diner-teal text-diner-bg'
                      : 'bg-diner-panel text-diner-muted border border-diner-border'
                  }`}
                >
                  {settings.showFps ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="rounded-lg border border-diner-border bg-diner-elevated p-4">
                <div className="text-sm font-semibold text-diner-cream">{t('fpsCapLabel')}</div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { cap: 30 as FpsCap, label: t('fpsCap30') },
                      { cap: 60 as FpsCap, label: t('fpsCap60') },
                      { cap: 0 as FpsCap, label: t('fpsCapUnlimited') },
                    ]
                  ).map((item) => {
                    const active = settings.fpsCap === item.cap;
                    return (
                      <button
                        key={item.cap}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleFpsCapChange(item.cap)}
                        className={`btn-arcade min-h-[48px] rounded-lg border-2 px-3 py-2 text-xs font-bold ${
                          active
                            ? 'border-diner-amber bg-diner-amber text-diner-bg'
                            : 'border-diner-border bg-diner-panel text-diner-cream hover:border-diner-cream/40'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-diner-border bg-diner-elevated p-4">
                <div>
                  <div className="text-sm font-semibold text-diner-cream">
                    {t('screenShakeLabel')}
                  </div>
                  <div className="mt-0.5 text-xs text-diner-muted">{t('screenShakeDesc')}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.screenShake}
                  onClick={() => {
                    soundEngine.playClick();
                    onUpdateSettings({ screenShake: !settings.screenShake });
                  }}
                  className={`min-h-[44px] min-w-[78px] shrink-0 rounded-lg px-3.5 text-sm font-bold ${
                    settings.screenShake
                      ? 'bg-diner-teal text-diner-bg'
                      : 'bg-diner-panel text-diner-muted border border-diner-border'
                  }`}
                >
                  {settings.screenShake ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-5">
              {/* Account Status Card */}
              <div className="rounded-lg border-2 border-diner-border bg-diner-bg p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-diner-muted">
                      {t('accountStatusHeader')}
                    </div>
                    <div className="mt-1 font-display text-base font-bold text-diner-cream">
                      {user
                        ? t('signedInAs', { username: user.username })
                        : t('guestModeBadge')}
                    </div>
                    <p className="mt-1 text-xs text-diner-muted">
                      {user ? t('signedInProfileDesc') : t('guestProfileDesc')}
                    </p>
                  </div>

                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        handleClose();
                        onLogout();
                      }}
                      className="btn-arcade min-h-[44px] shrink-0 rounded-lg border-2 border-diner-coral bg-diner-coral/10 px-4 py-2 text-xs font-bold text-diner-coral hover:bg-diner-coral hover:text-diner-bg"
                    >
                      {t('logOut')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        handleClose();
                        onOpenAuth();
                      }}
                      className="btn-arcade min-h-[44px] shrink-0 rounded-lg bg-diner-teal px-4 py-2 text-xs font-extrabold text-diner-bg"
                    >
                      {t('loginOrRegister')}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-diner-border bg-diner-elevated p-4">
                <label htmlFor="barista-name" className="block text-sm font-semibold text-diner-cream">
                  {t('baristaNameLabel')}
                </label>
                <input
                  id="barista-name"
                  type="text"
                  maxLength={20}
                  value={settings.baristaName}
                  placeholder={t('baristaNamePlaceholder')}
                  onChange={(e) => onUpdateSettings({ baristaName: e.target.value })}
                  className="mt-2 min-h-[44px] w-full rounded-lg border-2 border-diner-border bg-diner-bg px-3.5 py-2 text-sm font-medium text-diner-cream placeholder:text-diner-muted/60 focus:border-diner-amber"
                />
              </div>

              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wide text-diner-amber">
                  {t('careerStatsHeader')}
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {[
                    { label: t('statShiftsPlayed'), value: stats.shiftsPlayed },
                    { label: t('statTotalBugs'), value: stats.totalBugsSquashed },
                    { label: t('statBestScore'), value: stats.bestScore },
                    { label: t('statHighestDay'), value: `${stats.highestDayCleared}/5` },
                    { label: t('statVictories'), value: stats.victories },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="rounded-lg border border-diner-border bg-diner-bg p-3"
                    >
                      <div className="text-xs text-diner-muted">{row.label}</div>
                      <div className="mt-1 font-mono text-lg font-bold text-diner-cream tabular-nums">
                        {row.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-diner-border pt-4">
                {!confirmingReset ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setConfirmingReset(true);
                    }}
                    className="btn-arcade min-h-[44px] w-full rounded-lg border-2 border-diner-coral bg-diner-coral/10 px-4 py-2 text-sm font-bold text-diner-coral hover:bg-diner-coral hover:text-diner-bg sm:w-auto"
                  >
                    {t('resetProgressBtn')}
                  </button>
                ) : (
                  <div className="rounded-lg border-2 border-diner-coral bg-diner-bg p-4">
                    <p className="text-sm text-diner-cream">{t('resetConfirmText')}</p>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onResetProgress();
                          setConfirmingReset(false);
                        }}
                        className="btn-arcade min-h-[44px] rounded-lg bg-diner-coral px-4 py-2 text-sm font-bold text-diner-bg"
                      >
                        {t('confirmResetBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingReset(false)}
                        className="btn-arcade min-h-[44px] rounded-lg border border-diner-border bg-diner-elevated px-4 py-2 text-sm font-semibold text-diner-cream"
                      >
                        {t('cancelBtn')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-5">
              <div className="rounded-lg border border-diner-border bg-diner-bg p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-diner-border pb-3">
                  <h3 className="font-display text-base font-bold text-diner-cream">
                    {t('privacyHeader')}
                  </h3>
                  <span className="font-mono text-[11px] text-diner-muted">
                    {t('privacyUpdated')}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-diner-muted">
                  {t('privacyIntro')}
                </p>

                <div className="mt-4 space-y-3.5">
                  <div>
                    <h4 className="text-xs font-bold text-diner-cream">
                      {t('privacySec1Title')}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-diner-muted">
                      {t('privacySec1Body')}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-diner-cream">
                      {t('privacySec2Title')}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-diner-muted">
                      {t('privacySec2Body')}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-diner-cream">
                      {t('privacySec3Title')}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-diner-muted">
                      {t('privacySec3Body')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-diner-border bg-diner-elevated p-3.5">
                <div className="text-xs text-diner-muted">{t('versionLabel')}</div>
                <div className="mt-1 font-mono text-sm font-bold text-diner-amber">
                  v{APP_META.version}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 justify-end border-t border-diner-border bg-diner-bg px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              handleClose();
            }}
            className="btn-arcade min-h-[44px] w-full rounded-lg bg-diner-amber px-6 py-2 text-sm font-bold text-diner-bg sm:w-auto"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
