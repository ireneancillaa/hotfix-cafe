import { soundEngine } from '../audio/soundEngine';
import { useI18n } from '../i18n/useI18n';
import type { ShiftResult } from '../types/game';
import { BugCritterIcon, CoffeeEmblem, TipCoinIcon, TrophyIcon } from './ArcadeIcons';

interface SummaryModalProps {
  result: ShiftResult;
  onContinue: () => void;
  onRetry: () => void;
  onMainMenu: () => void;
}

export function SummaryModal({ result, onContinue, onRetry, onMainMenu }: SummaryModalProps) {
  const { t } = useI18n();

  const isVictory = result.won && result.isFinalVictory;
  const isDayClear = result.won && !result.isFinalVictory;

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-diner-bg p-4">
      <div className="w-full max-w-lg rounded-2xl border-2 border-diner-border bg-diner-panel p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-diner-border bg-diner-bg">
            {isVictory ? (
              <TrophyIcon className="h-9 w-9" />
            ) : isDayClear ? (
              <CoffeeEmblem className="h-10 w-10" />
            ) : (
              <BugCritterIcon className="h-9 w-9" />
            )}
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-diner-cream">
            {isVictory
              ? t('victoryTitle')
              : isDayClear
                ? t('shiftCompleteTitle', { day: result.day })
                : t('gameOverTitle')}
          </h1>
          <p className="mt-2 max-w-md text-sm text-diner-muted">
            {isVictory
              ? t('victorySub')
              : isDayClear
                ? t('shiftCompleteSub')
                : t('gameOverSub')}
          </p>
        </div>

        {/* Real Run Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-diner-border bg-diner-bg p-3.5">
            <div className="text-xs text-diner-muted">{t('statScore')}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-diner-amber tabular-nums">
              {result.scoreEarned}
            </div>
          </div>
          <div className="rounded-xl border border-diner-border bg-diner-bg p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-diner-muted">
              <TipCoinIcon className="h-4 w-4" />
              <span>{t('statTips')}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-diner-teal tabular-nums">
              +{result.tipsEarned + result.orderBonusTips}
            </div>
          </div>
          <div className="rounded-xl border border-diner-border bg-diner-bg p-3.5">
            <div className="text-xs text-diner-muted">{t('statBugs')}</div>
            <div className="mt-1 font-mono text-xl font-bold text-diner-cream tabular-nums">
              {result.bugsSquashed}
            </div>
          </div>
          <div className="rounded-xl border border-diner-border bg-diner-bg p-3.5">
            <div className="text-xs text-diner-muted">{t('statHotfixes')}</div>
            <div className="mt-1 font-mono text-xl font-bold text-diner-coral tabular-nums">
              {result.hotfixesLanded}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-7 flex flex-col gap-3">
          {isDayClear && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onContinue();
              }}
              className="btn-arcade min-h-[48px] w-full rounded-xl bg-diner-amber px-5 py-3 font-display text-base font-bold text-diner-bg"
            >
              {t('nextDayCta', { day: result.day + 1 })}
            </button>
          )}

          {!result.won && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onRetry();
              }}
              className="btn-arcade min-h-[48px] w-full rounded-xl bg-diner-amber px-5 py-3 font-display text-base font-bold text-diner-bg"
            >
              {t('retryDayCta', { day: result.day })}
            </button>
          )}

          {isVictory && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onContinue();
              }}
              className="btn-arcade min-h-[48px] w-full rounded-xl bg-diner-amber px-5 py-3 font-display text-base font-bold text-diner-bg"
            >
              {t('playAgainCta')}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onMainMenu();
            }}
            className="btn-arcade min-h-[44px] w-full rounded-xl border-2 border-diner-border bg-diner-elevated px-5 py-2.5 text-sm font-semibold text-diner-cream hover:border-diner-cream/40"
          >
            {t('backToTitle')}
          </button>
        </div>
      </div>
    </div>
  );
}
