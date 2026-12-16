import { useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ArenaView } from './components/ArenaView';
import { AuthModal } from './components/AuthModal';
import { CozyCafeScreen } from './components/CozyCafeScreen';
import { SettingsModal } from './components/SettingsModal';
import { SummaryModal } from './components/SummaryModal';
import { TitleScreen } from './components/TitleScreen';
import { getBrewById, getDinerUpgradeCost, getDinerUpgradeDef } from './data/gameContent';
import { I18nProvider } from './i18n/I18nProvider';
import type {
  AuthUser,
  BrewId,
  CareerStats,
  DinerUpgradeId,
  GamePhase,
  GameSettings,
  ResolvedTheme,
  RunSaveState,
  ShiftResult,
} from './types/game';
import {
  getActiveSession,
  loadAccountRun,
  loadAccountStats,
  logoutSession,
  resetAccountProgress,
  saveAccountRun,
  saveAccountStats,
} from './utils/authStorage';
import { createNewRunState, DEFAULT_STATS, loadSettings, saveSettings } from './utils/storage';

export function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [user, setUser] = useState<AuthUser | null>(() => getActiveSession());

  // Logged-in accounts persist run & stats; Guest mode keeps them in memory only.
  const [stats, setStats] = useState<CareerStats>(() => {
    const active = getActiveSession();
    return active ? loadAccountStats(active.username) : { ...DEFAULT_STATS };
  });
  const [savedRun, setSavedRun] = useState<RunSaveState | null>(() => {
    const active = getActiveSession();
    return active ? loadAccountRun(active.username) : null;
  });
  const [activeRun, setActiveRun] = useState<RunSaveState>(
    () => savedRun ?? createNewRunState(),
  );

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [lastResult, setLastResult] = useState<ShiftResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const resolvedTheme: ResolvedTheme =
    settings.theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : settings.theme;

  // Track OS/device color scheme changes live when in System mode
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Apply resolved theme attribute to <html>
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  // Sync audio engine & persist settings (language, audio, FPS) regardless of Guest/Auth
  useEffect(() => {
    soundEngine.configure(
      settings.masterVolume,
      settings.sfxMuted,
      settings.musicVolume,
      settings.musicMuted,
    );
    saveSettings(settings);
    document.documentElement.lang = settings.language;
  }, [settings]);

  // Start procedural background music after the first user gesture to satisfy browser autoplay rules.
  useEffect(() => {
    const unlockMusic = () => soundEngine.startMusic();
    window.addEventListener('pointerdown', unlockMusic);
    window.addEventListener('keydown', unlockMusic);
    return () => {
      window.removeEventListener('pointerdown', unlockMusic);
      window.removeEventListener('keydown', unlockMusic);
    };
  }, []);

  const persistRunIfSignedIn = (nextRun: RunSaveState | null) => {
    if (!user) return;
    saveAccountRun(user.username, nextRun);
    setSavedRun(nextRun);
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleMute = () => {
    setSettings((prev) => {
      const nextMuted = !prev.sfxMuted;
      soundEngine.configure(prev.masterVolume, nextMuted, prev.musicVolume, prev.musicMuted);
      if (!nextMuted) soundEngine.playClick();
      return { ...prev, sfxMuted: nextMuted };
    });
  };

  const handlePlayAsGuest = () => {
    const fresh = createNewRunState();
    setActiveRun(fresh);
    setSavedRun(null);
    setPhase('COZY_CAFE');
  };

  const handleStartNewShift = () => {
    const fresh = createNewRunState();
    setActiveRun(fresh);
    persistRunIfSignedIn(fresh);
    setPhase('COZY_CAFE');
  };

  const handleContinueShift = () => {
    if (!user) {
      handlePlayAsGuest();
      return;
    }
    const existing = savedRun ?? loadAccountRun(user.username) ?? createNewRunState();
    setActiveRun(existing);
    setPhase('COZY_CAFE');
  };

  const handleAuthSuccess = (authedUser: AuthUser, isNewRegistration: boolean) => {
    setUser(authedUser);
    setAuthOpen(false);

    if (isNewRegistration) {
      // Carry over current Guest run & stats if they were already in a shift
      const migratedRun = phase !== 'TITLE' ? activeRun : null;
      saveAccountRun(authedUser.username, migratedRun);
      saveAccountStats(authedUser.username, stats);
      setSavedRun(migratedRun);
    } else {
      const loadedRun = loadAccountRun(authedUser.username);
      const loadedStats = loadAccountStats(authedUser.username);
      setSavedRun(loadedRun);
      setStats(loadedStats);
      setActiveRun(loadedRun ?? createNewRunState());
      if (phase === 'COZY_CAFE' && loadedRun) {
        setActiveRun(loadedRun);
      }
    }
  };

  const handleLogout = () => {
    logoutSession();
    setUser(null);
    setSavedRun(null);
    setStats({ ...DEFAULT_STATS });
    setActiveRun(createNewRunState());
    setPhase('TITLE');
  };

  const handleSelectBrew = (brewId: BrewId) => {
    setActiveRun((prev) => {
      const next = { ...prev, selectedBrewId: brewId };
      persistRunIfSignedIn(next);
      return next;
    });
  };

  const handleBuyUpgrade = (upgradeId: DinerUpgradeId) => {
    setActiveRun((prev) => {
      const def = getDinerUpgradeDef(upgradeId);
      const currentLvl = prev.upgradeLevels[upgradeId];
      if (currentLvl >= def.maxLevel) return prev;
      const cost = getDinerUpgradeCost(def, currentLvl);
      if (prev.tips < cost) return prev;

      const next: RunSaveState = {
        ...prev,
        tips: prev.tips - cost,
        upgradeLevels: {
          ...prev.upgradeLevels,
          [upgradeId]: currentLvl + 1,
        },
      };
      persistRunIfSignedIn(next);
      return next;
    });
  };

  const handleLaunchArena = () => {
    const brew = getBrewById(activeRun.selectedBrewId);
    if (activeRun.tips < brew.costTips) return;

    const updatedRun: RunSaveState = {
      ...activeRun,
      tips: activeRun.tips - brew.costTips,
    };
    setActiveRun(updatedRun);
    persistRunIfSignedIn(updatedRun);
    setPhase('DEPLOY_ARENA');
  };

  const handleShiftComplete = (result: ShiftResult) => {
    setLastResult(result);

    const newTotalScore = activeRun.totalScore + result.scoreEarned;
    const totalTipsGained = result.tipsEarned + result.orderBonusTips;

    const updatedStats: CareerStats = {
      shiftsPlayed: stats.shiftsPlayed + 1,
      totalBugsSquashed: stats.totalBugsSquashed + result.bugsSquashed,
      bestScore: Math.max(stats.bestScore, newTotalScore),
      highestDayCleared: result.won
        ? Math.max(stats.highestDayCleared, result.day)
        : stats.highestDayCleared,
      victories: result.isFinalVictory ? stats.victories + 1 : stats.victories,
    };
    setStats(updatedStats);
    if (user) {
      saveAccountStats(user.username, updatedStats);
    }

    if (result.won && !result.isFinalVictory) {
      const nextDayRun: RunSaveState = {
        ...activeRun,
        day: activeRun.day + 1,
        tips: activeRun.tips + totalTipsGained,
        totalScore: newTotalScore,
        selectedBrewId: 'double_espresso',
      };
      setActiveRun(nextDayRun);
      persistRunIfSignedIn(nextDayRun);
      setPhase('DAY_SUMMARY');
    } else if (result.isFinalVictory) {
      const victoryRun: RunSaveState = {
        ...activeRun,
        day: Math.min(5, activeRun.day),
        tips: activeRun.tips + totalTipsGained,
        totalScore: newTotalScore,
        selectedBrewId: 'double_espresso',
      };
      setActiveRun(victoryRun);
      persistRunIfSignedIn(victoryRun);
      setPhase('VICTORY');
    } else {
      const retryRun: RunSaveState = {
        ...activeRun,
        tips: activeRun.tips + result.tipsEarned,
        selectedBrewId: 'double_espresso',
      };
      setActiveRun(retryRun);
      persistRunIfSignedIn(retryRun);
      setPhase('GAME_OVER');
    }
  };

  const handleResetProgress = () => {
    if (user) {
      resetAccountProgress(user.username);
    }
    setStats({ ...DEFAULT_STATS });
    setSavedRun(null);
    setActiveRun(createNewRunState());
    if (phase !== 'TITLE') {
      setPhase('TITLE');
    }
  };

  return (
    <I18nProvider
      lang={settings.language}
      setLang={(language) => handleUpdateSettings({ language })}
    >
      {phase === 'TITLE' && (
        <TitleScreen
          user={user}
          savedRun={savedRun}
          resolvedTheme={resolvedTheme}
          sfxMuted={settings.sfxMuted}
          onToggleMute={handleToggleMute}
          onPlayAsGuest={handlePlayAsGuest}
          onStartNew={handleStartNewShift}
          onContinue={handleContinueShift}
          onOpenAuth={() => setAuthOpen(true)}
          onLogout={handleLogout}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {phase === 'COZY_CAFE' && (
        <CozyCafeScreen
          user={user}
          run={activeRun}
          baristaName={settings.baristaName}
          sfxMuted={settings.sfxMuted}
          onToggleMute={handleToggleMute}
          onSelectBrew={handleSelectBrew}
          onBuyUpgrade={handleBuyUpgrade}
          onStartShift={handleLaunchArena}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onBackToTitle={() => setPhase('TITLE')}
        />
      )}

      {phase === 'DEPLOY_ARENA' && (
        <ArenaView
          run={activeRun}
          settings={settings}
          resolvedTheme={resolvedTheme}
          settingsOpen={settingsOpen || authOpen}
          onOpenSettings={() => setSettingsOpen(true)}
          onShiftComplete={handleShiftComplete}
          onRetreatToCafe={() => setPhase('COZY_CAFE')}
        />
      )}

      {(phase === 'DAY_SUMMARY' || phase === 'VICTORY' || phase === 'GAME_OVER') && lastResult && (
        <SummaryModal
          result={lastResult}
          onContinue={() => setPhase('COZY_CAFE')}
          onRetry={() => setPhase('COZY_CAFE')}
          onMainMenu={() => setPhase('TITLE')}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        stats={stats}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
        onResetProgress={handleResetProgress}
      />

      <AuthModal
        open={authOpen}
        guestRunToMigrate={phase !== 'TITLE' ? activeRun : null}
        guestStatsToMigrate={stats}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        onContinueAsGuest={
          phase === 'TITLE' && !user
            ? () => {
                setAuthOpen(false);
                handlePlayAsGuest();
              }
            : undefined
        }
      />
    </I18nProvider>
  );
}

export default App;
