import { useEffect, useRef, useState } from 'react';
import { APP_META } from '../data/appMeta';
import { soundEngine } from '../audio/soundEngine';
import { useI18n } from '../i18n/useI18n';
import type { AuthUser, ResolvedTheme, RunSaveState } from '../types/game';
import { useIsTouchDevice } from '../utils/useIsTouchDevice';
import { CloseIcon, CoffeeEmblem, GearIcon, SoundIcon } from './ArcadeIcons';

interface TitleScreenProps {
  user: AuthUser | null;
  savedRun: RunSaveState | null;
  resolvedTheme: ResolvedTheme;
  sfxMuted: boolean;
  onToggleMute: () => void;
  onPlayAsGuest: () => void;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({
  user,
  savedRun,
  resolvedTheme,
  sfxMuted,
  onToggleMute,
  onPlayAsGuest,
  onStartNew,
  onContinue,
  onOpenAuth,
  onLogout,
  onOpenSettings,
}: TitleScreenProps) {
  const { t } = useI18n();
  const isTouch = useIsTouchDevice();
  const [showHowTo, setShowHowTo] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ResolvedTheme>(resolvedTheme);

  useEffect(() => {
    themeRef.current = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    if (!showHowTo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHowTo(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHowTo]);

  // Interactive Retro Arcade Diner backdrop: fluid spring-inertia circles that glide with the cursor
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const pointer = {
      active: false,
      targetX: viewW / 2,
      targetY: viewH / 2,
      smoothX: viewW / 2,
      smoothY: viewH / 2,
      vx: 0,
      vy: 0,
    };

    const motes = Array.from({ length: 34 }, (_, i) => {
      const goldenAngle = i * 2.3999632;
      return {
        x: (i * 137.5) % Math.max(1, viewW),
        y: (i * 89.3) % Math.max(1, viewH),
        vx: Math.cos(goldenAngle) * 18,
        vy: Math.sin(goldenAngle) * 18,
        baseR: 3.5 + (i % 5) * 1.8,
        color: i % 5 === 0 ? '#F25F5C' : i % 3 === 0 ? '#2EC4B6' : '#F5B73B',
        phase: goldenAngle,
        driftSpeed: 0.6 + (i % 4) * 0.22,
        orbitRadius: 48 + (i % 7) * 28,
        mass: 0.75 + (i % 5) * 0.25,
        swirlDir: i % 2 === 0 ? 1 : -1,
      };
    });

    const resize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.active = true;
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    let last = performance.now();
    let elapsed = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      // Smoothly interpolate cursor and measure its velocity for fluid wake effect
      const prevSmoothX = pointer.smoothX;
      const prevSmoothY = pointer.smoothY;
      const cursorLerp = 1 - Math.exp(-10 * dt);
      pointer.smoothX += (pointer.targetX - pointer.smoothX) * cursorLerp;
      pointer.smoothY += (pointer.targetY - pointer.smoothY) * cursorLerp;
      pointer.vx = dt > 0.0001 ? (pointer.smoothX - prevSmoothX) / dt : 0;
      pointer.vy = dt > 0.0001 ? (pointer.smoothY - prevSmoothY) / dt : 0;

      const isLight = themeRef.current === 'light';
      ctx.fillStyle = isLight ? '#F6EFE2' : '#0F172A';
      ctx.fillRect(0, 0, viewW, viewH);

      // Subtle diner checker tiles near bottom floor
      const tile = 48;
      ctx.fillStyle = isLight ? '#ECE3D2' : '#141E33';
      for (let y = Math.floor(viewH * 0.65); y < viewH; y += tile) {
        for (let x = 0; x < viewW; x += tile) {
          if ((Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0) {
            ctx.fillRect(x, y, tile, tile);
          }
        }
      }

      const damping = Math.exp(-2.6 * dt);

      for (const m of motes) {
        let proximity = 0;

        if (!reducedMotion) {
          // Organic breathing drift so circles never feel frozen
          const swayX = Math.cos(elapsed * m.driftSpeed + m.phase) * 26;
          const swayY = Math.sin(elapsed * m.driftSpeed * 0.85 + m.phase) * 22 - 8;
          let ax = swayX;
          let ay = swayY;

          if (pointer.active) {
            const dx = pointer.smoothX - m.x;
            const dy = pointer.smoothY - m.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const nx = dx / dist;
            const ny = dy / dist;

            // Continuous smooth falloff across the whole screen (no abrupt boundary)
            proximity = Math.exp(-(dist * dist) / (360 * 360));

            // Gentle spring pull toward a personal halo around the cursor
            const radialError = dist - m.orbitRadius;
            const springForce = Math.max(-180, Math.min(260, radialError * 1.15));
            ax += nx * springForce * (0.35 + proximity * 1.15);
            ay += ny * springForce * (0.35 + proximity * 1.15);

            // Soft tangential swirl so circles glide gracefully around the pointer
            const swirl = 75 * proximity * m.swirlDir;
            ax += -ny * swirl;
            ay += nx * swirl;

            // Cursor wake breeze when moving the mouse quickly
            ax += pointer.vx * 0.28 * proximity;
            ay += pointer.vy * 0.28 * proximity;
          }

          m.vx = (m.vx + (ax / m.mass) * dt) * damping;
          m.vy = (m.vy + (ay / m.mass) * dt) * damping;

          // Clamp max speed so motion stays silky
          const spd = Math.hypot(m.vx, m.vy);
          if (spd > 360) {
            m.vx = (m.vx / spd) * 360;
            m.vy = (m.vy / spd) * 360;
          }

          m.x += m.vx * dt;
          m.y += m.vy * dt;

          // Soft wrap-around at viewport edges
          const margin = 32;
          if (m.y < -margin) m.y = viewH + margin;
          if (m.y > viewH + margin) m.y = -margin;
          if (m.x > viewW + margin) m.x = -margin;
          if (m.x < -margin) m.x = viewW + margin;
        }

        const pulse = Math.sin(elapsed * 2 + m.phase) * 0.6;
        const radius = Math.max(2, m.baseR + proximity * 3.2 + pulse);
        ctx.globalAlpha = 0.22 + proximity * 0.36;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  return (
    <div className="fixed inset-0 flex h-dvh w-screen flex-col overflow-hidden overscroll-none bg-diner-bg text-diner-cream">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
      />

      {/* Top Utility Bar */}
      <header className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 sm:px-8 sm:py-4">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="font-mono text-[11px] font-semibold text-diner-muted sm:text-xs">
            v{APP_META.version}
          </span>
          {user && (
            <span className="rounded-lg border border-diner-teal/60 bg-diner-panel px-2 py-0.5 font-mono text-[11px] font-bold text-diner-teal sm:px-2.5 sm:py-1 sm:text-xs">
              @{user.username}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {user && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onLogout();
              }}
              className="btn-arcade min-h-[40px] rounded-lg border-2 border-diner-border bg-diner-panel px-2.5 text-[11px] font-bold text-diner-muted hover:border-diner-coral hover:text-diner-coral sm:min-h-[44px] sm:px-3.5 sm:text-xs"
            >
              {t('logOut')}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onToggleMute();
            }}
            aria-label={sfxMuted ? t('soundMuted') : t('soundOn')}
            className="btn-arcade flex min-h-[40px] items-center gap-1.5 rounded-lg border-2 border-diner-border bg-diner-panel px-2.5 text-[11px] font-bold text-diner-cream hover:border-diner-amber sm:min-h-[44px] sm:gap-2 sm:px-3.5 sm:text-xs"
          >
            <SoundIcon muted={sfxMuted} className="h-4 w-4 text-diner-amber" />
            <span className="hidden sm:inline">{sfxMuted ? t('soundMuted') : t('soundOn')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenSettings();
            }}
            className="btn-arcade flex min-h-[40px] items-center gap-1.5 rounded-lg border-2 border-diner-border bg-diner-panel px-2.5 text-[11px] font-bold text-diner-cream hover:border-diner-amber sm:min-h-[44px] sm:gap-2 sm:px-3.5 sm:text-xs"
          >
            <GearIcon className="h-4 w-4 text-diner-amber" />
            <span>{t('settings')}</span>
          </button>
        </div>
      </header>

      {/* Center Marquee (locked to viewport, responsive font & spacing scale) */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1 sm:px-4 sm:pb-10 sm:pt-3">
        <div className="w-full max-w-lg rounded-2xl border-2 border-diner-border bg-diner-panel/95 p-4 shadow-2xl sm:p-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <CoffeeEmblem className="h-11 w-11 shrink-0 sm:h-14 sm:w-14" />
            <div className="min-w-0">
              <h1 className="font-display text-[clamp(1.65rem,6vw,3rem)] font-extrabold leading-none tracking-tight text-diner-cream">
                Hotfix Café
              </h1>
              <p className="mt-1 font-mono text-[clamp(0.7rem,2.4vw,0.875rem)] font-semibold text-diner-amber">
                {t('brandTagline')}
              </p>
            </div>
          </div>

          <p className="mt-3 text-[clamp(0.8rem,2.8vw,1rem)] leading-snug text-diner-muted sm:mt-4 sm:leading-relaxed">
            {t('titleSubtitle')}
          </p>

          {/* Primary Actions */}
          <div className="mt-4 flex flex-col gap-2 sm:mt-6 sm:gap-3">
            {user ? (
              <>
                {savedRun && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playBrew();
                      onContinue();
                    }}
                    className="btn-arcade min-h-[44px] w-full rounded-xl bg-diner-amber px-4 py-2 font-display text-[clamp(0.95rem,3.4vw,1.125rem)] font-extrabold text-diner-bg sm:min-h-[52px] sm:px-5 sm:py-3"
                  >
                    {t('continueShift', { day: savedRun.day })}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBrew();
                    onStartNew();
                  }}
                  className={`btn-arcade min-h-[44px] w-full rounded-xl px-4 py-2 font-display text-[clamp(0.95rem,3.4vw,1.125rem)] font-extrabold sm:min-h-[52px] sm:px-5 sm:py-3 ${
                    savedRun
                      ? 'border-2 border-diner-teal bg-diner-teal/15 text-diner-cream hover:bg-diner-teal hover:text-diner-bg'
                      : 'bg-diner-amber text-diner-bg'
                  }`}
                >
                  {t('startNewShift')}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBrew();
                    onPlayAsGuest();
                  }}
                  className="btn-arcade min-h-[44px] w-full rounded-xl bg-diner-amber px-4 py-2 font-display text-[clamp(0.95rem,3.4vw,1.125rem)] font-extrabold text-diner-bg sm:min-h-[52px] sm:px-5 sm:py-3"
                >
                  {t('playAsGuest')}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenAuth();
                  }}
                  className="btn-arcade min-h-[44px] w-full rounded-xl border-2 border-diner-teal bg-diner-teal/15 px-4 py-2 font-display text-[clamp(0.875rem,3vw,1rem)] font-extrabold text-diner-cream hover:bg-diner-teal hover:text-diner-bg sm:min-h-[52px] sm:px-5 sm:py-3"
                >
                  {t('loginOrRegister')}
                </button>

                <p className="text-center text-[11px] text-diner-muted sm:text-xs">{t('guestNote')}</p>
              </>
            )}

            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setShowHowTo(true);
                }}
                className="btn-arcade min-h-[42px] rounded-xl border-2 border-diner-border bg-diner-elevated px-3 py-2 text-xs font-bold text-diner-cream hover:border-diner-cream/40 sm:min-h-[46px] sm:px-4 sm:py-2.5 sm:text-sm"
              >
                {t('howToPlay')}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenSettings();
                }}
                className="btn-arcade min-h-[42px] rounded-xl border-2 border-diner-border bg-diner-elevated px-3 py-2 text-xs font-bold text-diner-cream hover:border-diner-cream/40 sm:min-h-[46px] sm:px-4 sm:py-2.5 sm:text-sm"
              >
                {t('settings')}
              </button>
            </div>
          </div>

          {/* Controls Strip */}
          <div className="mt-3.5 rounded-lg border border-diner-border bg-diner-bg px-3 py-2 text-center font-mono text-[clamp(0.65rem,2.3vw,0.75rem)] text-diner-muted sm:mt-5 sm:px-3.5 sm:py-2.5">
            {t(isTouch ? 'controlsHintMobile' : 'controlsHint')}
          </div>
        </div>
      </main>

      {/* How to Play Modal */}
      {showHowTo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="howto-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowHowTo(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border-2 border-diner-border bg-diner-panel p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 id="howto-title" className="font-display text-2xl font-extrabold text-diner-cream">
                {t('howToPlayTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setShowHowTo(false)}
                aria-label={t('close')}
                className="btn-arcade flex h-11 w-11 items-center justify-center rounded-lg border border-diner-border bg-diner-bg text-diner-cream"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3.5">
              <div className="rounded-xl border border-diner-border bg-diner-bg p-4">
                <h3 className="font-display text-base font-bold text-diner-amber">
                  {t('howToPlayStep1Title')}
                </h3>
                <p className="mt-1 text-sm text-diner-muted">{t('howToPlayStep1Desc')}</p>
              </div>
              <div className="rounded-xl border border-diner-border bg-diner-bg p-4">
                <h3 className="font-display text-base font-bold text-diner-teal">
                  {t('howToPlayStep2Title')}
                </h3>
                <p className="mt-1 text-sm text-diner-muted">
                  {t(isTouch ? 'howToPlayStep2DescMobile' : 'howToPlayStep2Desc')}
                </p>
              </div>
              <div className="rounded-xl border border-diner-border bg-diner-bg p-4">
                <h3 className="font-display text-base font-bold text-diner-coral">
                  {t('howToPlayStep3Title')}
                </h3>
                <p className="mt-1 text-sm text-diner-muted">
                  {t(isTouch ? 'howToPlayStep3DescMobile' : 'howToPlayStep3Desc')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHowTo(false)}
              className="btn-arcade mt-6 min-h-[46px] w-full rounded-xl bg-diner-amber px-4 py-2.5 text-sm font-bold text-diner-bg"
            >
              {t('close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
