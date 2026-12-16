import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ArenaEngine } from '../engine/arenaEngine';
import type { TranslationKey } from '../i18n/translations';
import { useI18n } from '../i18n/useI18n';
import type {
  ArenaHudSnapshot,
  ArenaUpgradeCard,
  GameSettings,
  QteKey,
  ResolvedTheme,
  RunSaveState,
  ShiftResult,
} from '../types/game';
import { useIsTouchDevice } from '../utils/useIsTouchDevice';
import { DashBoltIcon, GearIcon, TipCoinIcon } from './ArcadeIcons';

interface ArenaViewProps {
  run: RunSaveState;
  settings: GameSettings;
  resolvedTheme: ResolvedTheme;
  settingsOpen: boolean;
  onOpenSettings: () => void;
  onShiftComplete: (result: ShiftResult) => void;
  onRetreatToCafe: () => void;
}

const INITIAL_HUD: ArenaHudSnapshot = {
  hp: 100,
  maxHp: 100,
  xp: 0,
  xpToNext: 45,
  level: 1,
  elapsedSec: 0,
  durationSec: 60,
  score: 0,
  tipsEarned: 0,
  bugsSquashed: 0,
  hotfixesLanded: 0,
  hotfixCharge: 0,
  dashReadyRatio: 1,
  fps: 60,
  bossHp: 0,
  bossMaxHp: 0,
  bossActive: false,
  rushStreak: 0,
  rushTimerRatio: 0,
  ordersServed: 0,
  bellActive: false,
  bellProgress: 0,
  qte: { active: false, sequence: [], currentIndex: 0, timeLeftSec: 0, totalTimeSec: 3.2 },
};

const QTE_ARROW_LABEL: Record<QteKey, { glyph: string; keyHint: string }> = {
  UP: { glyph: '▲', keyHint: 'W / ↑' },
  DOWN: { glyph: '▼', keyHint: 'S / ↓' },
  LEFT: { glyph: '◀', keyHint: 'A / ←' },
  RIGHT: { glyph: '▶', keyHint: 'D / →' },
};

export function ArenaView({
  run,
  settings,
  resolvedTheme,
  settingsOpen,
  onOpenSettings,
  onShiftComplete,
  onRetreatToCafe,
}: ArenaViewProps) {
  const { t } = useI18n();
  const isTouch = useIsTouchDevice();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);

  const [hud, setHud] = useState<ArenaHudSnapshot>(INITIAL_HUD);
  const [levelChoices, setLevelChoices] = useState<ArenaUpgradeCard[] | null>(null);
  const [manualPaused, setManualPaused] = useState(false);
  const [qteBanner, setQteBanner] = useState<'success' | 'missed' | null>(null);
  const qteBannerTimerRef = useRef<number | null>(null);

  // Virtual joystick touch tracking
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Mount Canvas Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new ArenaEngine(
      canvas,
      run,
      { fpsCap: settings.fpsCap, screenShake: settings.screenShake, theme: resolvedTheme },
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onLevelUpChoices: (cards) => setLevelChoices(cards),
        onShiftComplete: (result) => onShiftComplete(result),
        onQteBanner: (status) => {
          setQteBanner(status);
          if (qteBannerTimerRef.current !== null) {
            window.clearTimeout(qteBannerTimerRef.current);
          }
          qteBannerTimerRef.current = window.setTimeout(() => {
            setQteBanner(null);
            qteBannerTimerRef.current = null;
          }, 1500);
        },
      },
    );

    engineRef.current = engine;
    const rect = container.getBoundingClientRect();
    engine.resize(rect.width, rect.height);
    engine.start();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        engine.resize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    resizeObserver.observe(container);

    // Auto-pause if player switches browser tab
    const handleVisibility = () => {
      if (document.hidden) {
        setManualPaused(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Lock page scroll & overscroll while in the Arena on mobile
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      if (qteBannerTimerRef.current !== null) {
        window.clearTimeout(qteBannerTimerRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObserver.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
    // Mount once per shift
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.day]);

  // Live sync settings to running engine
  useEffect(() => {
    engineRef.current?.updateOptions({
      fpsCap: settings.fpsCap,
      screenShake: settings.screenShake,
      theme: resolvedTheme,
    });
  }, [settings.fpsCap, settings.screenShake, resolvedTheme]);

  // Sync pause state (manual pause, settings modal, or level-up modal)
  useEffect(() => {
    const shouldPause = manualPaused || settingsOpen || levelChoices !== null;
    engineRef.current?.setPaused(shouldPause);
  }, [manualPaused, settingsOpen, levelChoices]);

  const handlePickUpgrade = useCallback((id: ArenaUpgradeCard['id']) => {
    soundEngine.playPickup();
    setLevelChoices(null);
    engineRef.current?.applyUpgradeCard(id);
  }, []);

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) return;

      if (levelChoices) {
        if (e.key === '1' && levelChoices[0]) handlePickUpgrade(levelChoices[0].id);
        if (e.key === '2' && levelChoices[1]) handlePickUpgrade(levelChoices[1].id);
        if (e.key === '3' && levelChoices[2]) handlePickUpgrade(levelChoices[2].id);
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        setManualPaused((prev) => !prev);
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      engineRef.current?.handleKeyDown(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.handleKeyUp(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [settingsOpen, levelChoices, handlePickUpgrade]);

  const timeLeft = Math.max(0, Math.ceil(hud.durationSec - hud.elapsedSec));
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const hotfixReady = hud.hotfixCharge >= 100;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 h-dvh w-screen touch-none overscroll-none select-none overflow-hidden bg-diner-bg"
    >
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {/* Top HUD Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 px-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] sm:p-4">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-2 sm:gap-3">
          {/* Left: HP & XP Bars */}
          <div className="pointer-events-auto w-32 space-y-1.5 rounded-xl border-2 border-diner-border bg-diner-panel/92 p-2 sm:w-60 sm:space-y-2 sm:p-2.5">
            <div>
              <div className="flex justify-between font-mono text-[10px] font-bold sm:text-xs">
                <span className="text-diner-coral">{t('hpLabel')}</span>
                <span className="text-diner-cream tabular-nums">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded bg-diner-bg sm:h-2.5">
                <div
                  className="h-full bg-diner-coral transition-all duration-100"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-mono text-[10px] font-bold sm:text-[11px]">
                <span className="text-diner-teal">{t('xpLabel', { lvl: hud.level })}</span>
                <span className="text-diner-muted tabular-nums">
                  {hud.xp}/{hud.xpToNext}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-diner-bg sm:h-2">
                <div
                  className="h-full bg-diner-teal transition-all duration-100"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Center: Timer / Boss HP */}
          <div className="flex flex-col items-center gap-1.5 sm:gap-2">
            <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2">
              <div className="rounded-xl border-2 border-diner-amber bg-diner-panel/95 px-2.5 py-1 text-center sm:px-4 sm:py-1.5">
                <div className="font-mono text-lg font-extrabold text-diner-amber tabular-nums sm:text-2xl">
                  {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:
                  {String(timeLeft % 60).padStart(2, '0')}
                </div>
              </div>

              {hud.rushStreak > 0 && (
                <div
                  className={`rounded-xl border-2 bg-diner-panel/95 px-2.5 py-1 text-center sm:px-3 sm:py-1.5 ${
                    hud.rushStreak >= 3 ? 'border-diner-teal' : 'border-diner-amber'
                  }`}
                >
                  <div
                    className={`font-mono text-[10px] font-extrabold tabular-nums sm:text-xs ${
                      hud.rushStreak >= 3 ? 'text-diner-teal' : 'text-diner-amber'
                    }`}
                  >
                    {hud.rushStreak >= 3
                      ? t('ricochetRushLabel', { streak: hud.rushStreak })
                      : t('rushStreakLabel', { streak: hud.rushStreak })}
                  </div>
                  <div className="mt-1 h-1.5 w-16 overflow-hidden rounded bg-diner-bg sm:w-20">
                    <div
                      className={`h-full transition-all duration-100 ${
                        hud.rushStreak >= 3 ? 'bg-diner-teal' : 'bg-diner-amber'
                      }`}
                      style={{ width: `${Math.round(hud.rushTimerRatio * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {hud.bellActive && (
              <div className="flex items-center gap-2 rounded-lg border border-diner-amber/80 bg-diner-panel/95 px-3 py-1 font-mono text-[11px] font-bold text-diner-amber">
                <span>{t('orderBellHud', { pct: hud.bellProgress })}</span>
              </div>
            )}

            {hud.bossActive && (
              <div className="w-56 rounded-xl border-2 border-diner-coral bg-diner-panel/95 px-3 py-2 sm:w-72">
                <div className="flex justify-between font-mono text-[11px] font-extrabold text-diner-coral">
                  <span>{t('bossBarLabel')}</span>
                  <span className="tabular-nums">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded bg-diner-bg">
                  <div
                    className="h-full bg-diner-coral"
                    style={{
                      width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right: Score, Tips, FPS & Pause */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              {settings.showFps && (
                <span className="rounded-lg border border-diner-border bg-diner-panel/95 px-2.5 py-1.5 font-mono text-xs font-bold text-diner-teal tabular-nums">
                  {t('fpsLabel', { fps: hud.fps })}
                </span>
              )}

              <div className="hidden items-center gap-2 rounded-lg border border-diner-border bg-diner-panel/95 px-3 py-1.5 font-mono text-xs font-bold sm:flex">
                <TipCoinIcon className="h-4 w-4" />
                <span className="text-diner-amber tabular-nums">+{hud.tipsEarned}</span>
                <span className="text-diner-border">|</span>
                <span className="text-diner-cream tabular-nums">{hud.score}</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setManualPaused(true);
                }}
                className="btn-arcade min-h-[44px] rounded-lg border-2 border-diner-border bg-diner-panel px-3.5 text-xs font-bold text-diner-cream hover:border-diner-amber"
              >
                {t('pause')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar (Desktop Hotfix & Dash Status + Mobile Touch Controls) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:p-5">
        {/* Mobile Virtual Joystick (visible on small screens AND touch devices in landscape) */}
        <div
          className="pointer-events-auto relative flex h-24 w-24 touch-none select-none items-center justify-center rounded-full border-2 border-diner-border bg-diner-panel/75 sm:h-28 sm:w-28 md:hidden [@media(pointer:coarse)]:flex"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            joyOriginRef.current = {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            };
            const dx = (e.clientX - joyOriginRef.current.x) / 42;
            const dy = (e.clientY - joyOriginRef.current.y) / 42;
            const len = Math.hypot(dx, dy);
            const nx = len > 1 ? dx / len : dx;
            const ny = len > 1 ? dy / len : dy;
            setJoyKnob({ x: nx * 30, y: ny * 30 });
            engineRef.current?.setVirtualJoystick(nx, ny);
          }}
          onPointerMove={(e) => {
            if (!joyOriginRef.current) return;
            e.preventDefault();
            const dx = (e.clientX - joyOriginRef.current.x) / 42;
            const dy = (e.clientY - joyOriginRef.current.y) / 42;
            const len = Math.hypot(dx, dy);
            const nx = len > 1 ? dx / len : dx;
            const ny = len > 1 ? dy / len : dy;
            setJoyKnob({ x: nx * 30, y: ny * 30 });
            engineRef.current?.setVirtualJoystick(nx, ny);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            joyOriginRef.current = null;
            setJoyKnob({ x: 0, y: 0 });
            engineRef.current?.setVirtualJoystick(0, 0);
          }}
          onPointerCancel={() => {
            joyOriginRef.current = null;
            setJoyKnob({ x: 0, y: 0 });
            engineRef.current?.setVirtualJoystick(0, 0);
          }}
        >
          <div
            className="h-11 w-11 rounded-full border-2 border-diner-amber bg-diner-amber/80"
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
          />
        </div>

        {/* Center/Right Hotfix Meter + Dash Controls */}
        <div className="pointer-events-auto ml-auto flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">
          <button
            type="button"
            onClick={() => engineRef.current?.triggerDash()}
            disabled={hud.dashReadyRatio < 1}
            className={`btn-arcade flex min-h-[46px] items-center gap-2 rounded-xl border-2 px-3.5 py-2 font-mono text-xs font-extrabold sm:min-h-[52px] sm:px-4 ${
              hud.dashReadyRatio >= 1
                ? 'border-diner-teal bg-diner-panel text-diner-teal hover:bg-diner-teal hover:text-diner-bg'
                : 'border-diner-border bg-diner-panel/75 text-diner-muted'
            }`}
          >
            <DashBoltIcon className="h-4 w-4" />
            <span>{t('dashLabel')}</span>
          </button>

          <button
            type="button"
            disabled={!hotfixReady}
            onClick={() => engineRef.current?.triggerHotfixQte()}
            className={`btn-arcade relative min-h-[48px] min-w-[132px] overflow-hidden rounded-xl border-2 px-3.5 py-2 font-mono text-xs font-extrabold sm:min-h-[52px] sm:min-w-[155px] sm:px-4 ${
              hotfixReady
                ? 'border-diner-amber bg-diner-amber text-diner-bg'
                : 'border-diner-border bg-diner-panel/90 text-diner-cream'
            }`}
          >
            {!hotfixReady && (
              <span
                className="absolute inset-y-0 left-0 bg-diner-teal/25"
                style={{ width: `${hud.hotfixCharge}%` }}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">
              {hotfixReady
                ? t(isTouch ? 'hotfixReadyMobile' : 'hotfixReady')
                : t('hotfixCharging', { pct: hud.hotfixCharge })}
            </span>
          </button>
        </div>
      </div>

      {/* QTE Result Banner */}
      {qteBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center px-4">
          <div
            className={`rounded-xl border-2 px-5 py-2 font-display text-lg font-extrabold ${
              qteBanner === 'success'
                ? 'border-diner-amber bg-diner-amber text-diner-bg'
                : 'border-diner-coral bg-diner-panel text-diner-coral'
            }`}
          >
            {qteBanner === 'success' ? t('qteSuccess') : t('qteMissed')}
          </div>
        </div>
      )}

      {/* Hotfix Ultimate QTE Overlay */}
      {hud.qte.active && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/65 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-diner-amber bg-diner-panel p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold text-diner-amber">
              {t('qteTitle')}
            </h2>
            <p className="mt-1 text-sm text-diner-muted">
              {t(isTouch ? 'qteSubtitleMobile' : 'qteSubtitle')}
            </p>

            {/* Timer Bar */}
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded bg-diner-bg">
              <div
                className="h-full bg-diner-coral"
                style={{
                  width: `${Math.max(0, (hud.qte.timeLeftSec / hud.qte.totalTimeSec) * 100)}%`,
                }}
              />
            </div>

            {/* Sequence Display */}
            <div className="mt-5 flex items-center justify-center gap-3">
              {hud.qte.sequence.map((key, idx) => {
                const done = idx < hud.qte.currentIndex;
                const current = idx === hud.qte.currentIndex;
                return (
                  <div
                    key={`${key}-${idx}`}
                    className={`flex h-20 w-20 flex-col items-center justify-center rounded-xl border-2 font-mono ${
                      done
                        ? 'border-diner-teal bg-diner-teal text-diner-bg'
                        : current
                          ? 'border-diner-amber bg-diner-amber/20 text-diner-amber'
                          : 'border-diner-border bg-diner-bg text-diner-muted'
                    }`}
                  >
                    <span className="text-2xl font-bold">{QTE_ARROW_LABEL[key].glyph}</span>
                    {!isTouch && (
                      <span className="mt-1 text-[11px] font-semibold">
                        {QTE_ARROW_LABEL[key].keyHint}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Tappable Arcade Pads (for mobile / mouse players) */}
            <div className="mt-5 grid grid-cols-4 gap-2">
              {(['LEFT', 'UP', 'DOWN', 'RIGHT'] as QteKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => engineRef.current?.submitQteInput(key)}
                  className="btn-arcade min-h-[48px] rounded-lg border-2 border-diner-border bg-diner-elevated font-mono text-lg font-bold text-diner-cream hover:border-diner-amber"
                >
                  {QTE_ARROW_LABEL[key].glyph}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Level-Up 3-Card Picker */}
      {levelChoices && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F172A]/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="levelup-title"
        >
          <div className="w-full max-w-3xl rounded-2xl border-2 border-diner-amber bg-diner-panel p-6 shadow-2xl">
            <div className="text-center">
              <h2 id="levelup-title" className="font-display text-2xl font-extrabold text-diner-amber sm:text-3xl">
                {t('levelUpTitle')}
              </h2>
              <p className="mt-1 text-sm text-diner-muted">
                {t(isTouch ? 'levelUpSubtitleMobile' : 'levelUpSubtitle')}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {levelChoices.map((card, idx) => {
                const accentBorder =
                  card.accent === 'amber'
                    ? 'hover:border-diner-amber'
                    : card.accent === 'teal'
                      ? 'hover:border-diner-teal'
                      : 'hover:border-diner-coral';
                const tagColor =
                  card.accent === 'amber'
                    ? 'text-diner-amber'
                    : card.accent === 'teal'
                      ? 'text-diner-teal'
                      : 'text-diner-coral';

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handlePickUpgrade(card.id)}
                    className={`btn-arcade flex min-h-[152px] flex-col justify-between rounded-xl border-2 border-diner-border bg-diner-bg p-4 text-left ${accentBorder}`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={`font-mono text-xs font-bold ${tagColor}`}>
                          {card.codeTag}
                        </span>
                        <span className="rounded bg-diner-elevated px-2 py-0.5 font-mono text-xs font-bold text-diner-muted">
                          [{idx + 1}]
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-extrabold text-diner-cream">
                        {t(`card_${card.id}_name` as TranslationKey)}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-diner-muted">
                        {t(`card_${card.id}_desc` as TranslationKey)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {manualPaused && !levelChoices && !settingsOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F172A]/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="w-full max-w-sm rounded-2xl border-2 border-diner-border bg-diner-panel p-6 text-center shadow-2xl">
            <h2 id="pause-title" className="font-display text-2xl font-extrabold text-diner-cream">
              {t('pausedTitle')}
            </h2>
            <p className="mt-1 text-sm text-diner-muted">{t('pausedSubtitle')}</p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setManualPaused(false);
                }}
                className="btn-arcade min-h-[48px] w-full rounded-xl bg-diner-amber px-4 py-2.5 font-display text-base font-extrabold text-diner-bg"
              >
                {t('resume')}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenSettings();
                }}
                className="btn-arcade flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border-2 border-diner-border bg-diner-elevated px-4 py-2.5 text-sm font-bold text-diner-cream hover:border-diner-amber"
              >
                <GearIcon className="h-4 w-4 text-diner-amber" />
                <span>{t('settings')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onRetreatToCafe();
                }}
                className="btn-arcade min-h-[46px] w-full rounded-xl border-2 border-diner-coral bg-diner-coral/12 px-4 py-2.5 text-sm font-bold text-diner-coral hover:bg-diner-coral hover:text-diner-bg"
              >
                {t('quitToCafe')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
