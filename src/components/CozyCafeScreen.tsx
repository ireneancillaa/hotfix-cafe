import { soundEngine } from '../audio/soundEngine';
import {
  COFFEE_BREWS,
  DINER_UPGRADES,
  getBrewById,
  getDayOrder,
  getDinerUpgradeCost,
} from '../data/gameContent';
import type { TranslationKey } from '../i18n/translations';
import { useI18n } from '../i18n/useI18n';
import type { AuthUser, BrewId, DinerUpgradeId, RunSaveState } from '../types/game';
import {
  BrewIllustration,
  BugCritterIcon,
  CoffeeEmblem,
  CustomerAvatar,
  DinerGearIcon,
  GearIcon,
  SoundIcon,
  TipCoinIcon,
} from './ArcadeIcons';

interface CozyCafeScreenProps {
  user: AuthUser | null;
  run: RunSaveState;
  baristaName: string;
  sfxMuted: boolean;
  onToggleMute: () => void;
  onSelectBrew: (brewId: BrewId) => void;
  onBuyUpgrade: (upgradeId: DinerUpgradeId) => void;
  onStartShift: () => void;
  onOpenAuth: () => void;
  onOpenSettings: () => void;
  onBackToTitle: () => void;
}

export function CozyCafeScreen({
  user,
  run,
  baristaName,
  sfxMuted,
  onToggleMute,
  onSelectBrew,
  onBuyUpgrade,
  onStartShift,
  onOpenAuth,
  onOpenSettings,
  onBackToTitle,
}: CozyCafeScreenProps) {
  const { t } = useI18n();
  const order = getDayOrder(run.day);
  const selectedBrew = getBrewById(run.selectedBrewId);
  const canAffordSelectedBrew = run.tips >= selectedBrew.costTips;

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-diner-bg text-diner-cream">
      {/* Subtle Retro Diner Checker Accent Band at Bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-40 opacity-30"
        style={{
          backgroundImage:
            'repeating-conic-gradient(#162033 0% 25%, transparent 0% 50%)',
          backgroundSize: '40px 40px',
          maskImage: 'linear-gradient(to top, black, transparent)',
          WebkitMaskImage: 'linear-gradient(to top, black, transparent)',
        }}
      />

      {/* Top Diner Marquee Bar */}
      <header className="relative z-10 border-b-2 border-diner-border bg-diner-panel px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CoffeeEmblem className="h-9 w-9 shrink-0" />
            <div className="leading-tight">
              <div className="font-display text-lg font-extrabold tracking-tight text-diner-cream">
                Hotfix Café
              </div>
              <div className="text-xs text-diner-muted">
                {user ? `@${user.username}` : `${baristaName} (${t('guestModeBadge')})`}
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-diner-amber px-2.5 py-1 font-mono text-xs font-extrabold text-diner-bg">
              <span>{t('dayLabel', { day: run.day })}</span>
              <span className="hidden items-center gap-1 sm:inline-flex" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((d) => (
                  <span
                    key={d}
                    className={`h-1.5 w-1.5 rounded-full ${
                      d <= run.day ? 'bg-diner-bg' : 'bg-diner-bg/30'
                    }`}
                  />
                ))}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="flex items-center gap-1.5 rounded-lg border-2 border-diner-border bg-diner-bg px-3 py-1.5">
              <TipCoinIcon className="h-4 w-4 shrink-0" />
              <span className="text-xs text-diner-muted">{t('tipsLabel')}:</span>
              <span className="font-mono text-sm font-extrabold text-diner-amber tabular-nums">
                {run.tips}
              </span>
            </div>

            <div className="hidden items-center gap-1.5 rounded-lg border-2 border-diner-border bg-diner-bg px-3 py-1.5 sm:flex">
              <span className="text-xs text-diner-muted">{t('scoreLabel')}:</span>
              <span className="font-mono text-sm font-extrabold text-diner-teal tabular-nums">
                {run.totalScore}
              </span>
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenAuth();
                }}
                className="btn-arcade min-h-[44px] rounded-lg border-2 border-diner-teal bg-diner-teal/15 px-3.5 text-xs font-extrabold text-diner-teal hover:bg-diner-teal hover:text-diner-bg"
              >
                {t('signInToSave')}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={sfxMuted ? t('soundMuted') : t('soundOn')}
              className="btn-arcade flex h-11 w-11 items-center justify-center rounded-lg border-2 border-diner-border bg-diner-elevated text-diner-cream hover:border-diner-amber"
            >
              <SoundIcon muted={sfxMuted} className="h-4 w-4 text-diner-amber" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSettings();
              }}
              aria-label={t('settings')}
              className="btn-arcade flex h-11 w-11 items-center justify-center rounded-lg border-2 border-diner-border bg-diner-elevated text-diner-cream hover:border-diner-amber"
            >
              <GearIcon className="h-4 w-4 text-diner-amber" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onBackToTitle();
              }}
              className="btn-arcade min-h-[44px] rounded-lg border-2 border-diner-border bg-diner-elevated px-3.5 text-xs font-bold text-diner-muted hover:border-diner-cream/40 hover:text-diner-cream"
            >
              {t('backToTitle')}
            </button>
          </div>
        </div>
      </header>

      {/* Main Counter Content */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-6 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left Column: Diner Order Slip + House Brew Menu */}
        <div className="space-y-6 lg:col-span-7">
          {/* Tonight's Customer Order Slip */}
          <section className="overflow-hidden rounded-2xl border-2 border-diner-border bg-diner-panel shadow-[0_6px_0_#090E1A]">
            {/* Diner Ticket Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-diner-border bg-diner-bg/80 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-diner-teal">
                  {t('customerOrderHeader')}
                </span>
                <span className="rounded bg-diner-elevated px-2 py-0.5 font-mono text-[11px] font-bold text-diner-muted">
                  #0{order.day}
                </span>
              </div>
              {order.isBossDay && (
                <span className="inline-flex items-center gap-1.5 rounded bg-diner-coral px-2.5 py-0.5 font-mono text-xs font-extrabold text-diner-bg">
                  <BugCritterIcon className="h-3.5 w-3.5" />
                  {t('bossShiftBadge')}
                </span>
              )}
            </div>

            <div className="p-5">
              <div className="flex items-start gap-4">
                <CustomerAvatar day={order.day} className="h-12 w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-2xl font-extrabold leading-tight text-diner-cream sm:text-[26px]">
                    {t(`day_${order.day}_title` as TranslationKey)}
                  </h1>
                  <p className="mt-0.5 text-xs font-bold text-diner-amber">{order.customerName}</p>
                </div>
              </div>

              <blockquote className="mt-4 rounded-xl border border-diner-border bg-diner-bg px-4 py-3.5 text-sm leading-relaxed text-diner-cream">
                &ldquo;{t(`day_${order.day}_quote` as TranslationKey)}&rdquo;
              </blockquote>

              <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="flex items-center justify-between rounded-xl border border-diner-border bg-diner-elevated/80 px-3.5 py-2.5">
                  <span className="text-diner-muted">{t('rewardLabel')}</span>
                  <span className="flex items-center gap-1 font-extrabold text-diner-amber">
                    <TipCoinIcon className="h-3.5 w-3.5" />+{order.rewardTips}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-diner-border bg-diner-elevated/80 px-3.5 py-2.5">
                  <span className="text-diner-muted">{t('shiftLengthLabel')}</span>
                  <span className="font-extrabold text-diner-teal">{order.durationSec}s</span>
                </div>
              </div>
            </div>
          </section>

          {/* House Brew Menu */}
          <section className="rounded-2xl border-2 border-diner-border bg-diner-panel p-5 shadow-[0_6px_0_#090E1A]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold text-diner-cream">
                {t('pickBrewHeader')}
              </h2>
              <span className="font-mono text-xs font-semibold text-diner-muted">4 BREWS</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {COFFEE_BREWS.map((brew) => {
                const isSelected = run.selectedBrewId === brew.id;
                const affordable = run.tips >= brew.costTips;
                return (
                  <button
                    key={brew.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() => {
                      soundEngine.playBrew();
                      onSelectBrew(brew.id);
                    }}
                    aria-pressed={isSelected}
                    className={`btn-arcade flex flex-col justify-between rounded-xl border-2 p-4 text-left ${
                      isSelected
                        ? 'border-diner-amber bg-diner-amber/12 shadow-[0_4px_0_#D99B1E]'
                        : affordable
                          ? 'border-diner-border bg-diner-bg hover:border-diner-cream/40'
                          : 'cursor-not-allowed border-diner-border/50 bg-diner-bg/50 opacity-55'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-diner-border bg-diner-panel">
                        <BrewIllustration brewId={brew.id} className="h-8 w-8" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-base font-extrabold text-diner-cream">
                          {t(`brew_${brew.id}_name` as TranslationKey)}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-diner-muted">
                          {t(`brew_${brew.id}_desc` as TranslationKey)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-diner-border/70 pt-2.5 font-mono text-xs font-bold">
                      <span className={brew.costTips === 0 ? 'text-diner-teal' : 'text-diner-amber'}>
                        {brew.costTips === 0
                          ? t('freeLabel')
                          : `${brew.costTips} ${t('tipsLabel')}`}
                      </span>
                      {isSelected && (
                        <span className="rounded bg-diner-amber px-2 py-0.5 text-[11px] font-extrabold text-diner-bg">
                          {t('selectedLabel')}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Permanent Diner Upgrades + Arcade Launch Panel */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <section className="rounded-2xl border-2 border-diner-border bg-diner-panel p-5 shadow-[0_6px_0_#090E1A]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold text-diner-cream">
                {t('dinerGearHeader')}
              </h2>
              <span className="font-mono text-xs font-semibold text-diner-teal">COUNTER</span>
            </div>

            <div className="mt-4 space-y-3">
              {DINER_UPGRADES.map((upg) => {
                const level = run.upgradeLevels[upg.id];
                const isMax = level >= upg.maxLevel;
                const cost = getDinerUpgradeCost(upg, level);
                const canBuy = !isMax && run.tips >= cost;

                return (
                  <div
                    key={upg.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-diner-border bg-diner-bg p-3.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-diner-border bg-diner-panel">
                        <DinerGearIcon gearId={upg.id} className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-display text-sm font-bold text-diner-cream">
                            {t(`upg_${upg.id}_name` as TranslationKey)}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] font-bold text-diner-teal">
                            {t('levelShort', { lvl: level })}/{upg.maxLevel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-diner-muted">
                          {t(`upg_${upg.id}_desc` as TranslationKey)}
                        </p>
                        <div className="mt-2 flex gap-1">
                          {Array.from({ length: upg.maxLevel }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`h-1.5 flex-1 rounded-sm ${
                                idx < level ? 'bg-diner-teal' : 'bg-diner-elevated'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => {
                        soundEngine.playPickup();
                        onBuyUpgrade(upg.id);
                      }}
                      className={`btn-arcade flex min-h-[44px] min-w-[78px] shrink-0 items-center justify-center gap-1 rounded-lg px-3 py-2 font-mono text-xs font-extrabold ${
                        isMax
                          ? 'cursor-default border border-diner-border bg-diner-elevated text-diner-teal'
                          : canBuy
                            ? 'border-b-2 border-diner-amber-dark bg-diner-amber text-diner-bg'
                            : 'cursor-not-allowed border border-diner-border bg-diner-elevated text-diner-muted/60'
                      }`}
                    >
                      {isMax ? (
                        <span>{t('maxLevel')}</span>
                      ) : (
                        <>
                          <TipCoinIcon className="h-3.5 w-3.5" />
                          <span>{cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Arcade Launch Panel */}
          <section className="rounded-2xl border-2 border-diner-amber bg-diner-panel p-5 shadow-[0_6px_0_#090E1A]">
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-diner-border bg-diner-bg p-3">
              <BrewIllustration brewId={selectedBrew.id} className="h-9 w-9 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-sm font-extrabold text-diner-cream">
                    {t(`brew_${selectedBrew.id}_name` as TranslationKey)}
                  </span>
                  <span className="shrink-0 font-mono text-xs font-bold text-diner-amber">
                    {selectedBrew.costTips === 0
                      ? t('freeLabel')
                      : `${selectedBrew.costTips} ${t('tipsLabel')}`}
                  </span>
                </div>
                <p className="truncate text-xs text-diner-muted">
                  {t(`brew_${selectedBrew.id}_desc` as TranslationKey)}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!canAffordSelectedBrew}
              onClick={() => {
                soundEngine.playBrew();
                onStartShift();
              }}
              className="btn-arcade min-h-[58px] w-full rounded-xl border-b-4 border-diner-amber-dark bg-diner-amber px-6 py-3.5 font-display text-xl font-extrabold text-diner-bg active:translate-y-0.5 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t('startShiftCta')}
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}
