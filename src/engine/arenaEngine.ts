import { soundEngine } from '../audio/soundEngine';
import { ARENA_UPGRADE_CARDS, getBrewById, getDayOrder } from '../data/gameContent';
import type {
  ArenaHudSnapshot,
  ArenaUpgradeCard,
  ArenaUpgradeId,
  FpsCap,
  QteKey,
  QteState,
  ResolvedTheme,
  RunSaveState,
  ShiftResult,
} from '../types/game';
import { ObjectPool, type Poolable } from './objectPool';

type EnemyKind = 'glitch_beetle' | 'leak_slime' | 'lag_drone' | 'spaghetti_brute' | 'friday_boss';

interface Enemy extends Poolable {
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  xpValue: number;
  tipChance: number;
  hitFlash: number;
  wobblePhase: number;
  // Boss state
  bossTimer: number;
  bossCharging: boolean;
  bossTelegraph: number;
  bossTargetX: number;
  bossTargetY: number;
}

interface Projectile extends Poolable {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  pierce: number;
  overclocked: boolean;
  ricochetLeft: number;
  color: string;
}

interface EspressoPuddle {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  burnTick: number;
}

interface OrderBellStation {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  progress: number; // 0..100
  pulsePhase: number;
}

type ObstacleStyle = 'counter' | 'booth' | 'pillar' | 'divider' | 'server_rack';

interface ArenaObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  style: ObstacleStyle;
  label?: string;
}

interface PickupGem extends Poolable {
  x: number;
  y: number;
  kind: 'xp' | 'tip';
  value: number;
  bobPhase: number;
}

interface Particle extends Poolable {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText extends Poolable {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ArenaCallbacks {
  onHudUpdate: (snapshot: ArenaHudSnapshot) => void;
  onLevelUpChoices: (cards: ArenaUpgradeCard[]) => void;
  onShiftComplete: (result: ShiftResult) => void;
  onQteBanner: (status: 'success' | 'missed') => void;
}

export interface ArenaRuntimeOptions {
  fpsCap: FpsCap;
  screenShake: boolean;
  theme: ResolvedTheme;
}

const WORLD_WIDTH = 2400;
const WORLD_HEIGHT = 1650;
const QTE_KEYS: QteKey[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

function buildDayObstacles(day: number): ArenaObstacle[] {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;

  if (day <= 1) {
    // Day 1: Open Pastry Countertop — 4 symmetrical display counters, wide open center
    return [
      { x: cx - 540, y: cy - 360, w: 220, h: 72, style: 'counter', label: 'PASTRY' },
      { x: cx + 320, y: cy - 360, w: 220, h: 72, style: 'counter', label: 'ESPRESSO' },
      { x: cx - 540, y: cy + 288, w: 220, h: 72, style: 'counter', label: 'CAKES' },
      { x: cx + 320, y: cy + 288, w: 220, h: 72, style: 'counter', label: 'PICKUP' },
    ];
  }

  if (day === 2) {
    // Day 2: Syrup Diner Booth Lanes — horizontal booths forming tactical kiting aisles
    return [
      { x: 340, y: 310, w: 300, h: 78, style: 'booth', label: 'BOOTH A' },
      { x: 340, y: cy - 39, w: 260, h: 78, style: 'booth', label: 'BOOTH B' },
      { x: 340, y: WORLD_HEIGHT - 388, w: 300, h: 78, style: 'booth', label: 'BOOTH C' },
      { x: WORLD_WIDTH - 640, y: 310, w: 300, h: 78, style: 'booth', label: 'BOOTH D' },
      { x: WORLD_WIDTH - 600, y: cy - 39, w: 260, h: 78, style: 'booth', label: 'BOOTH E' },
      { x: WORLD_WIDTH - 640, y: WORLD_HEIGHT - 388, w: 300, h: 78, style: 'booth', label: 'BOOTH F' },
      { x: cx - 120, y: 290, w: 240, h: 64, style: 'counter', label: 'SYRUP BAR' },
      { x: cx - 120, y: WORLD_HEIGHT - 354, w: 240, h: 64, style: 'counter', label: 'WAFFLES' },
    ];
  }

  if (day === 3) {
    // Day 3: Night Courier Crossroad — diagonal neon pillars & flanking espresso bars
    return [
      { x: cx - 320, y: cy - 42, w: 140, h: 84, style: 'counter', label: 'DISPATCH' },
      { x: cx + 180, y: cy - 42, w: 140, h: 84, style: 'counter', label: 'EXPRESS' },
      { x: cx - 640, y: cy - 420, w: 92, h: 92, style: 'pillar' },
      { x: cx + 548, y: cy - 420, w: 92, h: 92, style: 'pillar' },
      { x: cx - 640, y: cy + 328, w: 92, h: 92, style: 'pillar' },
      { x: cx + 548, y: cy + 328, w: 92, h: 92, style: 'pillar' },
      { x: cx - 46, y: 240, w: 92, h: 92, style: 'pillar' },
      { x: cx - 46, y: WORLD_HEIGHT - 332, w: 92, h: 92, style: 'pillar' },
    ];
  }

  if (day === 4) {
    // Day 4: Midnight Rush Partitioned Kitchen — staggered vertical/horizontal dividers with wide doorways
    return [
      { x: cx - 460, y: 220, w: 68, h: 360, style: 'divider' },
      { x: cx - 460, y: WORLD_HEIGHT - 580, w: 68, h: 360, style: 'divider' },
      { x: cx + 392, y: 220, w: 68, h: 360, style: 'divider' },
      { x: cx + 392, y: WORLD_HEIGHT - 580, w: 68, h: 360, style: 'divider' },
      { x: cx - 180, y: 340, w: 360, h: 64, style: 'counter', label: 'HOT PLATE' },
      { x: cx - 180, y: WORLD_HEIGHT - 404, w: 360, h: 64, style: 'counter', label: 'VLOG CAM' },
      { x: 260, y: cy - 44, w: 220, h: 88, style: 'booth' },
      { x: WORLD_WIDTH - 480, y: cy - 44, w: 220, h: 88, style: 'booth' },
    ];
  }

  // Day 5: Friday Release Server-Diner Coliseum — octagonal ring of Server Racks around Boss floor
  return [
    { x: cx - 430, y: cy - 350, w: 120, h: 96, style: 'server_rack', label: 'DB-01' },
    { x: cx + 310, y: cy - 350, w: 120, h: 96, style: 'server_rack', label: 'DB-02' },
    { x: cx - 430, y: cy + 254, w: 120, h: 96, style: 'server_rack', label: 'API-01' },
    { x: cx + 310, y: cy + 254, w: 120, h: 96, style: 'server_rack', label: 'API-02' },
    { x: cx - 780, y: cy - 52, w: 110, h: 104, style: 'server_rack', label: 'CDN-W' },
    { x: cx + 670, y: cy - 52, w: 110, h: 104, style: 'server_rack', label: 'CDN-E' },
    { x: cx - 70, y: 190, w: 140, h: 80, style: 'server_rack', label: 'PROD-N' },
    { x: cx - 70, y: WORLD_HEIGHT - 270, w: 140, h: 80, style: 'server_rack', label: 'PROD-S' },
  ];
}

export class ArenaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private run: RunSaveState;
  private callbacks: ArenaCallbacks;
  private options: ArenaRuntimeOptions;

  private rafId = 0;
  private running = false;
  private paused = false;
  private ended = false;

  // Timing & FPS tracking
  private lastFrameTime = 0;
  private lastRenderTime = 0;
  private fpsSamples = 0;
  private fpsAccum = 0;
  private currentFps = 60;
  private hudEmitAccum = 0;

  // Viewport logical CSS pixels
  private viewW = 960;
  private viewH = 600;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;

  // Player state
  private px = WORLD_WIDTH / 2;
  private py = WORLD_HEIGHT / 2;
  private pFacingX = 1;
  private pFacingY = 0;
  private hp = 100;
  private maxHp = 100;
  private hpRegenPerSec = 0;
  private baseSpeed = 235;
  private xp = 0;
  private xpToNext = 45;
  private level = 1;
  private invulnTimer = 0;

  // Dash state
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashCooldownMax = 2.0;
  private dashDirX = 1;
  private dashDirY = 0;

  // Progression & Stats
  private elapsedSec = 0;
  private durationSec = 60;
  private score = 0;
  private tipsEarned = 0;
  private bugsSquashed = 0;
  private hotfixesLanded = 0;
  private hotfixCharge = 0;

  // Upgrades & Weapons
  private cardRanks: Record<ArenaUpgradeId, number> = {
    bean_blaster_power: 0,
    bean_blaster_multishot: 0,
    steam_orbit: 0,
    foam_pulse: 0,
    frother_beam: 0,
    rapid_pour: 0,
    extra_cup_hp: 0,
    magnet_tray: 0,
  };
  private weaponDamageMult = 1;
  private fireRateMult = 1;
  private tipBonusMult = 1;
  private pickupRange = 95;
  private xpGainMult = 1;
  private hotfixChargeMult = 1;
  private hotfixLockTimer = 0; // seconds after a Hotfix where the meter can't refill

  // Weapon timers
  private blasterTimer = 0;
  private orbitAngle = 0;
  private pulseTimer = 2.8;
  private beamTimer = 3.2;

  // Spawner & Boss
  private spawnTimer = 0.6;
  private bossSpawned = false;
  private bossRef: Enemy | null = null;

  // Juice
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitStopTimer = 0;
  private beams: BeamEffect[] = [];
  private rings: PulseRing[] = [];
  private puddles: EspressoPuddle[] = [];
  private obstacles: ArenaObstacle[] = [];

  // Unique v1.1 Mechanics: Live Diner Order Bell & Caffeine Rush Streak
  private bell: OrderBellStation = {
    active: false,
    x: WORLD_WIDTH / 2,
    y: WORLD_HEIGHT / 2,
    radius: 96,
    progress: 0,
    pulsePhase: 0,
  };
  private bellRespawnTimer = 4.0;
  private ordersServed = 0;
  private rushStreak = 0;
  private rushTimer = 0;
  private readonly rushDurationMax = 14.0;

  // Hotfix QTE
  private qte: QteState = {
    active: false,
    sequence: [],
    currentIndex: 0,
    timeLeftSec: 0,
    totalTimeSec: 3.2,
  };

  // Object pools
  private enemies: ObjectPool<Enemy>;
  private projectiles: ObjectPool<Projectile>;
  private pickups: ObjectPool<PickupGem>;
  private particles: ObjectPool<Particle>;
  private texts: ObjectPool<FloatingText>;

  constructor(
    canvas: HTMLCanvasElement,
    run: RunSaveState,
    options: ArenaRuntimeOptions,
    callbacks: ArenaCallbacks,
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context.');
    }
    this.ctx = ctx;
    this.run = run;
    this.options = { ...options };
    this.callbacks = callbacks;

    // Initialize pools
    this.enemies = new ObjectPool<Enemy>(180, () => ({
      active: false,
      kind: 'glitch_beetle',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      hp: 10,
      maxHp: 10,
      radius: 14,
      speed: 90,
      damage: 10,
      xpValue: 5,
      tipChance: 0.15,
      hitFlash: 0,
      wobblePhase: 0,
      bossTimer: 0,
      bossCharging: false,
      bossTelegraph: 0,
      bossTargetX: 0,
      bossTargetY: 0,
    }));

    this.projectiles = new ObjectPool<Projectile>(220, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 6,
      damage: 10,
      life: 1,
      pierce: 0,
      overclocked: false,
      ricochetLeft: 0,
      color: '#F5B73B',
    }));

    this.pickups = new ObjectPool<PickupGem>(220, () => ({
      active: false,
      x: 0,
      y: 0,
      kind: 'xp',
      value: 5,
      bobPhase: 0,
    }));

    this.particles = new ObjectPool<Particle>(260, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 3,
      life: 0.4,
      maxLife: 0.4,
      color: '#F5B73B',
    }));

    this.texts = new ObjectPool<FloatingText>(80, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -38,
      text: '',
      color: '#F8F4E6',
      life: 0.6,
      maxLife: 0.6,
    }));

    this.applyPreShiftStats();
  }

  private applyPreShiftStats(): void {
    const order = getDayOrder(this.run.day);
    const brew = getBrewById(this.run.selectedBrewId);

    this.durationSec = order.durationSec;
    this.obstacles = buildDayObstacles(this.run.day);
    this.weaponDamageMult = 1 + this.run.upgradeLevels.espresso_machine * 0.18;
    this.maxHp = 100 + this.run.upgradeLevels.counter_shield * 20 + brew.buff.maxHpBonus;
    this.hp = this.maxHp;
    this.tipBonusMult = 1 + this.run.upgradeLevels.neon_sign * 0.2;
    this.pickupRange = 95 * (1 + this.run.upgradeLevels.turbo_grinder * 0.25);

    this.fireRateMult = brew.buff.fireRateMult;
    this.baseSpeed = 235 * brew.buff.moveSpeedMult;
    this.dashCooldownMax = 2.0 * brew.buff.dashCooldownMult;
    this.hpRegenPerSec = brew.buff.hpRegenPerSec;
    this.xpGainMult = brew.buff.xpGainMult;
    this.hotfixChargeMult = brew.buff.hotfixChargeMult * order.hotfixChargeRate;
  }

  public updateOptions(options: ArenaRuntimeOptions): void {
    this.options = { ...options };
  }

  public resize(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(320, height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    this.lastRenderTime = this.lastFrameTime;
    this.emitHud();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.keys.clear();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.lastFrameTime = performance.now();
    }
  }

  public setVirtualJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  public handleKeyDown(code: string): void {
    if (this.paused || this.ended) return;

    if (this.qte.active) {
      const mapped = this.mapCodeToQteKey(code);
      if (mapped) {
        this.submitQteInput(mapped);
      }
      return;
    }

    this.keys.add(code);

    if (code === 'Space') {
      this.triggerDash();
    } else if (code === 'KeyE') {
      this.triggerHotfixQte();
    }
  }

  public handleKeyUp(code: string): void {
    this.keys.delete(code);
  }

  private mapCodeToQteKey(code: string): QteKey | null {
    if (code === 'KeyW' || code === 'ArrowUp') return 'UP';
    if (code === 'KeyS' || code === 'ArrowDown') return 'DOWN';
    if (code === 'KeyA' || code === 'ArrowLeft') return 'LEFT';
    if (code === 'KeyD' || code === 'ArrowRight') return 'RIGHT';
    return null;
  }

  public triggerDash(): void {
    if (this.paused || this.ended || this.qte.active) return;
    if (this.dashCooldown > 0) return;

    const { dx, dy } = this.getMoveVector();
    if (dx !== 0 || dy !== 0) {
      this.dashDirX = dx;
      this.dashDirY = dy;
    } else {
      this.dashDirX = this.pFacingX;
      this.dashDirY = this.pFacingY;
    }

    this.dashTimer = 0.17;
    this.dashCooldown = this.dashCooldownMax;
    this.invulnTimer = Math.max(this.invulnTimer, 0.25);
    soundEngine.playDash();
    this.spawnBurst(this.px, this.py, '#2EC4B6', 10);

    // Spill a Boiling Espresso Puddle at dash origin (shoots through it to Overclock bullets!)
    this.puddles.push({
      x: this.px,
      y: this.py,
      radius: 68,
      life: 5.5,
      maxLife: 5.5,
      burnTick: 0.2,
    });
    if (this.puddles.length > 4) {
      this.puddles.shift();
    }
  }

  public triggerHotfixQte(): void {
    if (this.paused || this.ended || this.qte.active) return;
    if (this.hotfixCharge < 100) return;

    const sequence: QteKey[] = [
      QTE_KEYS[Math.floor(Math.random() * 4)],
      QTE_KEYS[Math.floor(Math.random() * 4)],
      QTE_KEYS[Math.floor(Math.random() * 4)],
    ];

    this.qte = {
      active: true,
      sequence,
      currentIndex: 0,
      timeLeftSec: 3.2,
      totalTimeSec: 3.2,
    };
    this.keys.clear();
    soundEngine.playClick();
    this.emitHud();
  }

  public submitQteInput(key: QteKey): void {
    if (!this.qte.active || this.paused || this.ended) return;

    const expected = this.qte.sequence[this.qte.currentIndex];
    if (key === expected) {
      soundEngine.playQteKey(this.qte.currentIndex);
      this.qte.currentIndex += 1;
      if (this.qte.currentIndex >= this.qte.sequence.length) {
        this.completeHotfixQte(true);
      } else {
        this.emitHud();
      }
    } else {
      this.completeHotfixQte(false);
    }
  }

  private completeHotfixQte(success: boolean): void {
    this.qte.active = false;
    this.hotfixCharge = success ? 0 : 15;
    this.hotfixLockTimer = success ? 6 : 3;

    if (success) {
      this.hotfixesLanded += 1;
      this.boostRushStreak();
      this.score += Math.round(250 * (1 + this.rushStreak * 0.15));
      this.tipsEarned += Math.round(8 * this.tipBonusMult);
      this.invulnTimer = Math.max(this.invulnTimer, 0.8);
      this.hitStopTimer = 0.08;
      this.addShake(0.32, 11);
      soundEngine.playQteSuccess();

      this.rings.push({
        x: this.px,
        y: this.py,
        radius: 20,
        maxRadius: 460,
        color: '#2EC4B6',
        life: 0.45,
        maxLife: 0.45,
      });
      this.rings.push({
        x: this.px,
        y: this.py,
        radius: 10,
        maxRadius: 360,
        color: '#F5B73B',
        life: 0.35,
        maxLife: 0.35,
      });

      // Blast all enemies on screen
      for (const e of this.enemies.items) {
        if (!e.active) continue;
        const dist = Math.hypot(e.x - this.px, e.y - this.py);
        if (dist <= 520) {
          const dmg = e.kind === 'friday_boss' ? Math.round(e.maxHp * 0.24) : e.hp + 999;
          this.damageEnemy(e, dmg, '#2EC4B6');
        }
      }

      this.callbacks.onQteBanner('success');
    } else {
      soundEngine.playQteFail();
      this.callbacks.onQteBanner('missed');
    }

    this.emitHud();
  }

  public applyUpgradeCard(id: ArenaUpgradeId): void {
    this.cardRanks[id] = (this.cardRanks[id] ?? 0) + 1;

    if (id === 'extra_cup_hp') {
      this.maxHp += 25;
      this.hp = Math.min(this.maxHp, this.hp + 35);
    } else if (id === 'magnet_tray') {
      this.pickupRange *= 1.45;
      this.baseSpeed *= 1.12;
    }

    this.paused = false;
    this.lastFrameTime = performance.now();
    this.emitHud();
  }

  private getMoveVector(): { dx: number; dy: number } {
    let dx = this.joyX;
    let dy = this.joyY;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;

    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    return { dx, dy };
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);

    // Optional Frame Rate Cap
    if (this.options.fpsCap > 0) {
      const minInterval = 1000 / this.options.fpsCap;
      if (now - this.lastRenderTime < minInterval - 1) {
        return;
      }
    }

    const rawDt = Math.max(0, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.lastRenderTime = now;

    // Rolling FPS meter
    this.fpsSamples += 1;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.4) {
      this.currentFps = Math.round(this.fpsSamples / this.fpsAccum);
      this.fpsSamples = 0;
      this.fpsAccum = 0;
    }

    // Clamp delta time so tab switch or lag spike never teleports entities
    const dt = Math.min(rawDt, 0.05);

    if (!this.paused && !this.ended) {
      this.update(dt);
    }

    this.render();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.075) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  };

  private update(dt: number): void {
    // Hit-stop freeze for juicy impacts
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    // QTE countdown runs in real time while arena runs in slow-motion
    let simDt = dt;
    if (this.qte.active) {
      this.qte.timeLeftSec -= dt;
      if (this.qte.timeLeftSec <= 0) {
        this.completeHotfixQte(false);
        return;
      }
      simDt = dt * 0.12;
    }

    this.elapsedSec += simDt;

    // Timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - simDt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - simDt);
    if (this.hotfixLockTimer > 0) this.hotfixLockTimer = Math.max(0, this.hotfixLockTimer - simDt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // Passive HP regen from Caramel Latte
    if (this.hpRegenPerSec > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.hpRegenPerSec * simDt);
    }

    // Movement & Dash
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - simDt);
      const dashSpeed = this.baseSpeed * 3.1;
      this.px += this.dashDirX * dashSpeed * simDt;
      this.py += this.dashDirY * dashSpeed * simDt;
      this.spawnParticle(this.px, this.py, 0, 0, 5, 0.18, '#2EC4B6');
    } else {
      const { dx, dy } = this.getMoveVector();
      if (dx !== 0 || dy !== 0) {
        this.pFacingX = dx;
        this.pFacingY = dy;
      }
      this.px += dx * this.baseSpeed * simDt;
      this.py += dy * this.baseSpeed * simDt;
    }

    // Clamp player inside diner arena bounds and resolve obstacle collisions
    const pad = 28;
    this.px = Math.max(pad, Math.min(WORLD_WIDTH - pad, this.px));
    this.py = Math.max(pad, Math.min(WORLD_HEIGHT - pad, this.py));
    const resolvedPlayer = this.resolveObstacles(this.px, this.py, 17);
    this.px = resolvedPlayer.x;
    this.py = resolvedPlayer.y;

    // Spawning
    this.updateSpawning(simDt);

    // Unique v1.1 Systems: Espresso Puddles, Diner Order Bell & Caffeine Rush
    this.updatePuddlesAndBell(simDt);

    // Weapons
    this.updateWeapons(simDt);

    // Projectiles
    this.updateProjectiles(simDt);

    // Enemies
    this.updateEnemies(simDt);

    // Pickups
    this.updatePickups(simDt);

    // Effects
    this.updateEffects(simDt);

    // Win Condition
    const order = getDayOrder(this.run.day);
    if (!order.isBossDay && this.elapsedSec >= this.durationSec) {
      this.finishShift(true);
    } else if (order.isBossDay && this.bossSpawned && this.bossRef && !this.bossRef.active) {
      this.finishShift(true);
    }
  }

  private updateSpawning(dt: number): void {
    const order = getDayOrder(this.run.day);

    // Spawn Day 5 Friday Release Boss at 12 seconds
    if (order.isBossDay && !this.bossSpawned && this.elapsedSec >= 12) {
      this.bossSpawned = true;
      this.spawnBoss(order.enemyHpMult);
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const progress = Math.min(1, this.elapsedSec / Math.max(1, this.durationSec));
    const baseInterval = Math.max(0.28, (0.95 - progress * 0.45) / order.spawnRateMult);
    this.spawnTimer = baseInterval;

    const count = progress > 0.65 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      this.spawnRegularEnemy(progress, order.enemyHpMult);
    }
  }

  private spawnRegularEnemy(progress: number, hpMult: number): void {
    const e = this.enemies.acquire();
    if (!e) return;

    // Spawn just outside visible viewport around player, avoiding obstacles
    let x = 80;
    let y = 80;
    const dist = Math.max(this.viewW, this.viewH) * 0.55 + 80;
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const cx = Math.max(40, Math.min(WORLD_WIDTH - 40, this.px + Math.cos(angle) * dist));
      const cy = Math.max(40, Math.min(WORLD_HEIGHT - 40, this.py + Math.sin(angle) * dist));
      if (!this.isPointBlocked(cx, cy, 32)) {
        x = cx;
        y = cy;
        break;
      }
      x = cx;
      y = cy;
    }

    const roll = Math.random();
    let kind: EnemyKind = 'glitch_beetle';
    if (progress > 0.55 && roll > 0.86) {
      kind = 'spaghetti_brute';
    } else if (progress > 0.25 && roll > 0.58) {
      kind = 'lag_drone';
    } else if (roll > 0.32) {
      kind = 'leak_slime';
    }

    e.kind = kind;
    e.x = x;
    e.y = y;
    e.vx = 0;
    e.vy = 0;
    e.hitFlash = 0;
    e.wobblePhase = Math.random() * Math.PI * 2;
    e.bossCharging = false;
    e.bossTelegraph = 0;

    if (kind === 'glitch_beetle') {
      e.maxHp = Math.round(18 * hpMult);
      e.radius = 14;
      e.speed = 115 + progress * 25;
      e.damage = 10;
      e.xpValue = 6;
      e.tipChance = 0.14;
    } else if (kind === 'leak_slime') {
      e.maxHp = Math.round(34 * hpMult);
      e.radius = 18;
      e.speed = 76 + progress * 16;
      e.damage = 14;
      e.xpValue = 10;
      e.tipChance = 0.22;
    } else if (kind === 'lag_drone') {
      e.maxHp = Math.round(24 * hpMult);
      e.radius = 15;
      e.speed = 130 + progress * 20;
      e.damage = 12;
      e.xpValue = 9;
      e.tipChance = 0.2;
    } else {
      e.maxHp = Math.round(85 * hpMult);
      e.radius = 24;
      e.speed = 65 + progress * 12;
      e.damage = 20;
      e.xpValue = 22;
      e.tipChance = 0.5;
    }
    e.hp = e.maxHp;
  }

  private spawnBoss(hpMult: number): void {
    const boss = this.enemies.acquire();
    if (!boss) return;

    boss.kind = 'friday_boss';
    boss.x = Math.min(WORLD_WIDTH - 120, Math.max(120, this.px + 340));
    boss.y = this.py;
    boss.maxHp = Math.round(950 * hpMult);
    boss.hp = boss.maxHp;
    boss.radius = 40;
    boss.speed = 88;
    boss.damage = 24;
    boss.xpValue = 100;
    boss.tipChance = 1;
    boss.hitFlash = 0;
    boss.wobblePhase = 0;
    boss.bossTimer = 3.2;
    boss.bossCharging = false;
    boss.bossTelegraph = 0;

    this.bossRef = boss;
    this.addShake(0.3, 8);
    soundEngine.playDamage();
    this.emitHud();
  }

  private updateWeapons(dt: number): void {
    const rushFireBonus = 1 + this.rushStreak * 0.1;
    const totalFireRate = this.fireRateMult * (1 + this.cardRanks.rapid_pour * 0.2) * rushFireBonus;

    // 1. Bean Blaster (Auto-aim nearest bug)
    this.blasterTimer -= dt;
    if (this.blasterTimer <= 0) {
      const target = this.findNearestEnemy(480);
      if (target) {
        this.blasterTimer = Math.max(0.14, 0.48 / totalFireRate);
        const baseAngle = Math.atan2(target.y - this.py, target.x - this.px);
        const shotCount = 1 + this.cardRanks.bean_blaster_multishot;
        const spread = 0.16;
        const dmg = Math.round(
          (14 + this.cardRanks.bean_blaster_power * 6) * this.weaponDamageMult,
        );
        const radius = 6 + this.cardRanks.bean_blaster_power * 0.8;

        for (let i = 0; i < shotCount; i++) {
          const offset = (i - (shotCount - 1) / 2) * spread;
          const ang = baseAngle + offset;
          const proj = this.projectiles.acquire();
          if (!proj) break;
          proj.x = this.px;
          proj.y = this.py;
          proj.vx = Math.cos(ang) * 520;
          proj.vy = Math.sin(ang) * 520;
          proj.radius = radius;
          proj.damage = dmg;
          proj.life = 1.1;
          proj.pierce = this.cardRanks.bean_blaster_power >= 3 ? 1 : 0;
          proj.overclocked = false;
          proj.ricochetLeft = this.rushStreak >= 3 ? 1 : 0;
          proj.color = this.rushStreak >= 3 ? '#2EC4B6' : '#F5B73B';
        }
        soundEngine.playShoot();
      } else {
        this.blasterTimer = 0.1;
      }
    }

    // 2. Steam Mug Orbit
    const orbitRank = this.cardRanks.steam_orbit;
    if (orbitRank > 0) {
      this.orbitAngle += dt * (2.6 + orbitRank * 0.35);
      const mugCount = orbitRank + 1;
      const orbitDist = 78;
      const orbitDmg = Math.round((12 + orbitRank * 5) * this.weaponDamageMult);

      for (let m = 0; m < mugCount; m++) {
        const ang = this.orbitAngle + (m * Math.PI * 2) / mugCount;
        const mx = this.px + Math.cos(ang) * orbitDist;
        const my = this.py + Math.sin(ang) * orbitDist;

        for (const e of this.enemies.items) {
          if (!e.active || e.hitFlash > 0.08) continue;
          const d = Math.hypot(e.x - mx, e.y - my);
          if (d < e.radius + 14) {
            this.damageEnemy(e, orbitDmg, '#2EC4B6');
          }
        }
      }
    }

    // 3. Foam Pulse (Periodic AoE)
    const pulseRank = this.cardRanks.foam_pulse;
    if (pulseRank > 0) {
      this.pulseTimer -= dt;
      if (this.pulseTimer <= 0) {
        this.pulseTimer = Math.max(1.6, 3.6 - pulseRank * 0.4) / totalFireRate;
        const maxR = 135 + pulseRank * 26;
        const dmg = Math.round((18 + pulseRank * 9) * this.weaponDamageMult);

        this.rings.push({
          x: this.px,
          y: this.py,
          radius: 14,
          maxRadius: maxR,
          color: '#2EC4B6',
          life: 0.32,
          maxLife: 0.32,
        });

        for (const e of this.enemies.items) {
          if (!e.active) continue;
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const dist = Math.hypot(dx, dy);
          if (dist <= maxR) {
            this.damageEnemy(e, dmg, '#2EC4B6');
            if (e.kind !== 'friday_boss' && dist > 1) {
              e.x += (dx / dist) * 28;
              e.y += (dy / dist) * 28;
            }
          }
        }
      }
    }

    // 4. Frother Laser Beam (Piercing line)
    const beamRank = this.cardRanks.frother_beam;
    if (beamRank > 0) {
      this.beamTimer -= dt;
      if (this.beamTimer <= 0) {
        const target = this.findNearestEnemy(520);
        if (target) {
          this.beamTimer = Math.max(1.2, 2.8 - beamRank * 0.35) / totalFireRate;
          const ang = Math.atan2(target.y - this.py, target.x - this.px);
          const length = 440;
          const x2 = this.px + Math.cos(ang) * length;
          const y2 = this.py + Math.sin(ang) * length;
          const dmg = Math.round((26 + beamRank * 12) * this.weaponDamageMult);

          this.beams.push({ x1: this.px, y1: this.py, x2, y2, life: 0.22, maxLife: 0.22 });
          soundEngine.playShoot();

          for (const e of this.enemies.items) {
            if (!e.active) continue;
            if (this.pointToSegmentDist(e.x, e.y, this.px, this.py, x2, y2) <= e.radius + 14) {
              this.damageEnemy(e, dmg, '#F25F5C');
            }
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles.items) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < 0 || p.x > WORLD_WIDTH || p.y < 0 || p.y > WORLD_HEIGHT) {
        p.active = false;
        continue;
      }

      // Signature Synergy: Shots passing over a Boiling Espresso Puddle Overclock!
      if (!p.overclocked && this.puddles.length > 0) {
        for (const pud of this.puddles) {
          if (Math.hypot(p.x - pud.x, p.y - pud.y) <= pud.radius) {
            p.overclocked = true;
            p.damage = Math.round(p.damage * 1.5);
            p.vx *= 1.35;
            p.vy *= 1.35;
            p.pierce += 1;
            p.radius += 2;
            p.color = '#FFE066';
            this.spawnBurst(p.x, p.y, '#F5B73B', 4);
            break;
          }
        }
      }

      // Obstacle collision for projectiles (Overclocked/Ricochet shots bounce off walls!)
      let hitWall = false;
      for (const obs of this.obstacles) {
        const nearestX = Math.max(obs.x, Math.min(p.x, obs.x + obs.w));
        const nearestY = Math.max(obs.y, Math.min(p.y, obs.y + obs.h));
        const dx = p.x - nearestX;
        const dy = p.y - nearestY;
        if (dx * dx + dy * dy < p.radius * p.radius) {
          if (p.overclocked || p.ricochetLeft > 0) {
            if (Math.abs(dx) > Math.abs(dy)) {
              p.vx = -p.vx;
            } else {
              p.vy = -p.vy;
            }
            p.x += Math.sign(dx || p.vx) * (p.radius + 2);
            p.y += Math.sign(dy || p.vy) * (p.radius + 2);
            if (p.ricochetLeft > 0) p.ricochetLeft -= 1;
            else p.overclocked = false;
            this.spawnBurst(nearestX, nearestY, '#FFE066', 4);
          } else {
            this.spawnBurst(nearestX, nearestY, '#F5B73B', 3);
            p.active = false;
            hitWall = true;
          }
          break;
        }
      }
      if (hitWall) continue;

      for (const e of this.enemies.items) {
        if (!e.active) continue;
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        if (dist < e.radius + p.radius) {
          this.damageEnemy(e, p.damage, p.overclocked ? '#FFE066' : p.color);
          if (p.ricochetLeft > 0) {
            const nextTarget = this.findNearestEnemyExcluding(e, p.x, p.y, 260);
            if (nextTarget) {
              p.ricochetLeft -= 1;
              const spd = Math.hypot(p.vx, p.vy);
              const ang = Math.atan2(nextTarget.y - p.y, nextTarget.x - p.x);
              p.vx = Math.cos(ang) * spd;
              p.vy = Math.sin(ang) * spd;
              p.x += Math.cos(ang) * (e.radius + 4);
              p.y += Math.sin(ang) * (e.radius + 4);
              this.spawnBurst(p.x, p.y, '#2EC4B6', 4);
              break;
            }
          }
          if (p.pierce > 0) {
            p.pierce -= 1;
          } else {
            p.active = false;
            break;
          }
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies.items) {
      if (!e.active) continue;

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.wobblePhase += dt * 7;

      if (e.kind === 'friday_boss') {
        this.updateBossBehavior(e, dt);
      } else {
        const dx = this.px - e.x;
        const dy = this.py - e.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        let slowMult = 1;
        for (const pud of this.puddles) {
          if (Math.hypot(e.x - pud.x, e.y - pud.y) <= pud.radius) {
            slowMult = 0.6;
            break;
          }
        }
        let vx = (dx / dist) * e.speed * slowMult;
        let vy = (dy / dist) * e.speed * slowMult;

        if (e.kind === 'lag_drone') {
          // Playful sinusoidal weave
          const perpX = -dy / dist;
          const perpY = dx / dist;
          const weave = Math.sin(e.wobblePhase) * 55;
          vx += perpX * weave;
          vy += perpY * weave;
        }

        e.x += vx * dt;
        e.y += vy * dt;
      }

      // Smoothly slide enemies around diner obstacles
      const resE = this.resolveObstacles(e.x, e.y, e.radius);
      e.x = Math.max(24, Math.min(WORLD_WIDTH - 24, resE.x));
      e.y = Math.max(24, Math.min(WORLD_HEIGHT - 24, resE.y));

      // Check collision with player
      const distPlayer = Math.hypot(e.x - this.px, e.y - this.py);
      if (distPlayer < e.radius + 16 && this.invulnTimer <= 0) {
        this.hp = Math.max(0, this.hp - e.damage);
        this.invulnTimer = 0.55;
        this.addShake(0.2, 7);
        soundEngine.playDamage();
        this.spawnBurst(this.px, this.py, '#F25F5C', 10);
        this.spawnFloatingText(this.px, this.py - 20, `-${e.damage}`, '#F25F5C');

        if (this.hp <= 0) {
          this.finishShift(false);
          return;
        }
      }
    }
  }

  private updateBossBehavior(boss: Enemy, dt: number): void {
    boss.bossTimer -= dt;

    if (boss.bossTelegraph > 0) {
      boss.bossTelegraph -= dt;
      if (boss.bossTelegraph <= 0) {
        boss.bossCharging = true;
        boss.bossTimer = 0.65;
        const dx = boss.bossTargetX - boss.x;
        const dy = boss.bossTargetY - boss.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        boss.vx = (dx / dist) * 430;
        boss.vy = (dy / dist) * 430;
        soundEngine.playDash();
      }
      return;
    }

    if (boss.bossCharging) {
      boss.x = Math.max(50, Math.min(WORLD_WIDTH - 50, boss.x + boss.vx * dt));
      boss.y = Math.max(50, Math.min(WORLD_HEIGHT - 50, boss.y + boss.vy * dt));
      if (boss.bossTimer <= 0) {
        boss.bossCharging = false;
        boss.bossTimer = 3.0;
        this.addShake(0.18, 6);
      }
      return;
    }

    // Normal chase + trigger telegraphed charge
    const dx = this.px - boss.x;
    const dy = this.py - boss.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    boss.x += (dx / dist) * boss.speed * dt;
    boss.y += (dy / dist) * boss.speed * dt;

    if (boss.bossTimer <= 0) {
      boss.bossTelegraph = 0.75;
      boss.bossTargetX = this.px;
      boss.bossTargetY = this.py;
    }
  }

  private damageEnemy(e: Enemy, dmg: number, color: string): void {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    this.spawnFloatingText(e.x, e.y - e.radius, `${dmg}`, color);

    if (e.hp <= 0) {
      e.active = false;
      this.bugsSquashed += 1;
      const streakMult = 1 + this.rushStreak * 0.15;
      this.score += Math.round((e.kind === 'friday_boss' ? 1200 : e.xpValue * 5) * streakMult);
      this.addHotfixCharge(e.kind === 'spaghetti_brute' ? 14 : 6.5);

      // Squashing bugs inside or near the active Diner Order Bell surges its brew progress!
      if (
        this.bell.active &&
        (Math.hypot(e.x - this.bell.x, e.y - this.bell.y) <= this.bell.radius + 55 ||
          Math.hypot(this.px - this.bell.x, this.py - this.bell.y) <= this.bell.radius)
      ) {
        this.bell.progress = Math.min(100, this.bell.progress + 22);
        this.spawnBurst(this.bell.x, this.bell.y, '#F5B73B', 6);
        if (this.bell.progress >= 100) {
          this.completeOrderBell();
        }
      }

      soundEngine.playKill();
      this.spawnBurst(e.x, e.y, e.kind === 'leak_slime' ? '#2EC4B6' : '#F25F5C', 8);

      // Drop XP gem
      const gem = this.pickups.acquire();
      if (gem) {
        gem.x = e.x;
        gem.y = e.y;
        gem.kind = 'xp';
        gem.value = e.xpValue;
        gem.bobPhase = Math.random() * Math.PI * 2;
      }

      // Chance to drop Tip coin
      if (Math.random() < e.tipChance) {
        const tip = this.pickups.acquire();
        if (tip) {
          tip.x = e.x + (Math.random() - 0.5) * 20;
          tip.y = e.y + (Math.random() - 0.5) * 20;
          tip.kind = 'tip';
          tip.value = e.kind === 'spaghetti_brute' ? 5 : 2;
          tip.bobPhase = Math.random() * Math.PI * 2;
        }
      }
    } else {
      soundEngine.playHit();
    }
  }

  private updatePickups(dt: number): void {
    for (const g of this.pickups.items) {
      if (!g.active) continue;
      g.bobPhase += dt * 5;
      const dx = this.px - g.x;
      const dy = this.py - g.y;
      const dist = Math.hypot(dx, dy);

      if (dist < this.pickupRange) {
        const pull = 390;
        g.x += (dx / Math.max(1, dist)) * pull * dt;
        g.y += (dy / Math.max(1, dist)) * pull * dt;
      }

      if (dist < 22) {
        g.active = false;
        soundEngine.playPickup();
        if (g.kind === 'xp') {
          this.xp += g.value * this.xpGainMult;
          if (this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.level += 1;
            // Slow the early upgrade cadence and widen the gap by 20 XP per level.
            this.xpToNext += 20;
            this.triggerLevelUp();
            return;
          }
        } else {
          const gained = Math.max(1, Math.round(g.value * this.tipBonusMult));
          this.tipsEarned += gained;
          this.score += gained * 10;
          this.spawnFloatingText(this.px, this.py - 26, `+${gained} TIP`, '#F5B73B');
        }
      }
    }
  }

  private triggerLevelUp(): void {
    this.paused = true;
    this.keys.clear();
    soundEngine.playLevelUp();

    const eligible = ARENA_UPGRADE_CARDS.filter((c) => (this.cardRanks[c.id] ?? 0) < c.maxRank);
    const pool = eligible.length >= 3 ? eligible : ARENA_UPGRADE_CARDS;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    this.emitHud();
    this.callbacks.onLevelUpChoices(shuffled.slice(0, 3));
  }

  private updateEffects(dt: number): void {
    for (const p of this.particles.items) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) p.active = false;
    }

    for (const txt of this.texts.items) {
      if (!txt.active) continue;
      txt.y += txt.vy * dt;
      txt.life -= dt;
      if (txt.life <= 0) txt.active = false;
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const ratio = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = r.maxRadius * ratio;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
  }

  private finishShift(won: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.running = false;
    cancelAnimationFrame(this.rafId);

    const order = getDayOrder(this.run.day);
    const orderBonusTips = won ? Math.round(order.rewardTips * this.tipBonusMult) : 0;

    if (won) {
      soundEngine.playVictory();
    } else {
      soundEngine.playGameOver();
    }

    this.callbacks.onShiftComplete({
      day: this.run.day,
      won,
      isFinalVictory: won && this.run.day >= 5,
      scoreEarned: this.score + (won ? 300 : 0),
      tipsEarned: this.tipsEarned,
      orderBonusTips,
      bugsSquashed: this.bugsSquashed,
      hotfixesLanded: this.hotfixesLanded,
      levelReached: this.level,
    });
  }

  private updatePuddlesAndBell(dt: number): void {
    // 1. Caffeine Rush Streak decay
    if (this.rushStreak > 0) {
      this.rushTimer -= dt;
      if (this.rushTimer <= 0) {
        this.rushStreak = Math.max(0, this.rushStreak - 1);
        this.rushTimer = this.rushStreak > 0 ? this.rushDurationMax * 0.65 : 0;
      }
    }

    // 2. Boiling Espresso Puddles (burn bugs walking through them)
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const pud = this.puddles[i];
      pud.life -= dt;
      if (pud.life <= 0) {
        this.puddles.splice(i, 1);
        continue;
      }
      pud.burnTick -= dt;
      if (pud.burnTick <= 0) {
        pud.burnTick = 0.45;
        const burnDmg = Math.max(4, Math.round(7 * this.weaponDamageMult));
        for (const e of this.enemies.items) {
          if (!e.active) continue;
          if (Math.hypot(e.x - pud.x, e.y - pud.y) <= pud.radius + e.radius * 0.5) {
            this.damageEnemy(e, burnDmg, '#F5B73B');
          }
        }
      }
    }

    // 3. Live Diner Order Bell Station
    if (!this.bell.active) {
      this.bellRespawnTimer -= dt;
      if (this.bellRespawnTimer <= 0) {
        let bx = WORLD_WIDTH / 2;
        let by = WORLD_HEIGHT / 2;
        for (let attempt = 0; attempt < 16; attempt++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 260 + Math.random() * 280;
          const cx = Math.max(180, Math.min(WORLD_WIDTH - 180, this.px + Math.cos(ang) * dist));
          const cy = Math.max(180, Math.min(WORLD_HEIGHT - 180, this.py + Math.sin(ang) * dist));
          if (!this.isPointBlocked(cx, cy, this.bell.radius * 0.72)) {
            bx = cx;
            by = cy;
            break;
          }
        }
        this.bell.x = bx;
        this.bell.y = by;
        this.bell.progress = 0;
        this.bell.pulsePhase = 0;
        this.bell.active = true;
        soundEngine.playClick();
      }
    } else {
      this.bell.pulsePhase += dt * 4;
      const playerInside = Math.hypot(this.px - this.bell.x, this.py - this.bell.y) <= this.bell.radius;
      if (playerInside) {
        this.bell.progress = Math.min(100, this.bell.progress + 18 * dt);
        if (this.bell.progress >= 100) {
          this.completeOrderBell();
        }
      }
    }
  }

  private addHotfixCharge(base: number): void {
    if (this.hotfixLockTimer > 0 || this.qte.active) return;
    this.hotfixCharge = Math.min(100, this.hotfixCharge + base * this.hotfixChargeMult);
  }

  private boostRushStreak(): void {
    this.rushStreak = Math.min(5, this.rushStreak + 1);
    this.rushTimer = this.rushDurationMax;
  }

  private completeOrderBell(): void {
    const bx = this.bell.x;
    const by = this.bell.y;
    this.bell.active = false;
    this.bell.progress = 0;
    this.bellRespawnTimer = 4.8;
    this.ordersServed += 1;
    this.boostRushStreak();

    const bonusTips = Math.round(14 * this.tipBonusMult);
    const bonusScore = Math.round(220 * (1 + this.rushStreak * 0.15));
    this.tipsEarned += bonusTips;
    this.score += bonusScore;
    this.hp = Math.min(this.maxHp, this.hp + 12);
    this.addHotfixCharge(24);

    this.addShake(0.2, 6);
    soundEngine.playBrew();
    this.spawnBurst(bx, by, '#F5B73B', 20);
    this.spawnFloatingText(
      bx,
      by - 28,
      this.rushStreak >= 3
        ? `ORDER SERVED! +${bonusTips}T • RICOCHET x${this.rushStreak}`
        : `ORDER SERVED! +${bonusTips}T • RUSH x${this.rushStreak}`,
      '#F5B73B',
    );

    this.rings.push({
      x: bx,
      y: by,
      radius: 16,
      maxRadius: 230,
      color: '#F5B73B',
      life: 0.35,
      maxLife: 0.35,
    });

    // Knockback & steam-blast nearby bugs
    const blastDmg = Math.round(28 * this.weaponDamageMult);
    for (const e of this.enemies.items) {
      if (!e.active) continue;
      const dist = Math.hypot(e.x - bx, e.y - by);
      if (dist <= 230) {
        this.damageEnemy(e, blastDmg, '#F5B73B');
        if (e.active && e.kind !== 'friday_boss' && dist > 1) {
          e.x += ((e.x - bx) / dist) * 58;
          e.y += ((e.y - by) / dist) * 58;
        }
      }
    }
    this.emitHud();
  }

  private isPointBlocked(x: number, y: number, margin: number): boolean {
    for (const obs of this.obstacles) {
      if (
        x + margin > obs.x &&
        x - margin < obs.x + obs.w &&
        y + margin > obs.y &&
        y - margin < obs.y + obs.h
      ) {
        return true;
      }
    }
    return false;
  }

  private resolveObstacles(x: number, y: number, radius: number): { x: number; y: number } {
    let rx = x;
    let ry = y;
    for (const obs of this.obstacles) {
      const nearestX = Math.max(obs.x, Math.min(rx, obs.x + obs.w));
      const nearestY = Math.max(obs.y, Math.min(ry, obs.y + obs.h));
      const dx = rx - nearestX;
      const dy = ry - nearestY;
      const distSq = dx * dx + dy * dy;
      if (distSq < radius * radius) {
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          ry += (dy / dist) * overlap;
        } else {
          // Circle center is inside AABB — push out along shallowest axis
          const leftPen = rx - obs.x;
          const rightPen = obs.x + obs.w - rx;
          const topPen = ry - obs.y;
          const bottomPen = obs.y + obs.h - ry;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) rx = obs.x - radius;
          else if (minPen === rightPen) rx = obs.x + obs.w + radius;
          else if (minPen === topPen) ry = obs.y - radius;
          else ry = obs.y + obs.h + radius;
        }
      }
    }
    return { x: rx, y: ry };
  }

  private findNearestEnemy(maxDist: number): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = maxDist;
    for (const e of this.enemies.items) {
      if (!e.active) continue;
      const d = Math.hypot(e.x - this.px, e.y - this.py);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private findNearestEnemyExcluding(
    exclude: Enemy,
    fromX: number,
    fromY: number,
    maxDist: number,
  ): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = maxDist;
    for (const e of this.enemies.items) {
      if (!e.active || e === exclude) continue;
      const d = Math.hypot(e.x - fromX, e.y - fromY);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private pointToSegmentDist(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): number {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  private addShake(duration: number, intensity: number): void {
    if (!this.options.screenShake) return;
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        2.5 + Math.random() * 3,
        0.25 + Math.random() * 0.2,
        color,
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    life: number,
    color: string,
  ): void {
    const p = this.particles.acquire();
    if (!p) return;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.radius = radius;
    p.life = life;
    p.maxLife = life;
    p.color = color;
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const t = this.texts.acquire();
    if (!t) return;
    t.x = x;
    t.y = y;
    t.vy = -42;
    t.text = text;
    t.color = color;
    t.life = 0.55;
    t.maxLife = 0.55;
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      xp: Math.floor(this.xp),
      xpToNext: this.xpToNext,
      level: this.level,
      elapsedSec: this.elapsedSec,
      durationSec: this.durationSec,
      score: this.score,
      tipsEarned: this.tipsEarned,
      bugsSquashed: this.bugsSquashed,
      hotfixesLanded: this.hotfixesLanded,
      hotfixCharge: Math.floor(this.hotfixCharge),
      dashReadyRatio: Math.max(0, Math.min(1, 1 - this.dashCooldown / this.dashCooldownMax)),
      fps: this.currentFps,
      bossHp: this.bossRef && this.bossRef.active ? Math.ceil(this.bossRef.hp) : 0,
      bossMaxHp: this.bossRef ? this.bossRef.maxHp : 0,
      bossActive: Boolean(this.bossRef && this.bossRef.active),
      rushStreak: this.rushStreak,
      rushTimerRatio:
        this.rushStreak > 0 ? Math.max(0, Math.min(1, this.rushTimer / this.rushDurationMax)) : 0,
      ordersServed: this.ordersServed,
      bellActive: this.bell.active,
      bellProgress: Math.floor(this.bell.progress),
      qte: { ...this.qte, sequence: [...this.qte.sequence] },
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const isLight = this.options.theme === 'light';
    ctx.fillStyle = isLight ? '#F6EFE2' : '#0F172A';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Camera centered on player, clamped to world
    let camX = this.px - this.viewW / 2;
    let camY = this.py - this.viewH / 2;
    camX = Math.max(-40, Math.min(WORLD_WIDTH - this.viewW + 40, camX));
    camY = Math.max(-40, Math.min(WORLD_HEIGHT - this.viewH + 40, camY));

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0 && this.options.screenShake) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity * 2;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * 2;
    }

    ctx.save();
    ctx.translate(-camX + shakeX, -camY + shakeY);

    // Retro Arcade Diner Floor Tiles
    const tile = 64;
    const startX = Math.max(0, Math.floor(camX / tile) * tile);
    const endX = Math.min(WORLD_WIDTH, camX + this.viewW + tile);
    const startY = Math.max(0, Math.floor(camY / tile) * tile);
    const endY = Math.min(WORLD_HEIGHT, camY + this.viewH + tile);

    ctx.fillStyle = isLight ? '#ECE3D2' : '#131D31';
    for (let y = startY; y < endY; y += tile) {
      for (let x = startX; x < endX; x += tile) {
        if ((Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0) {
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }

    // Playable Diner Counter Border
    ctx.strokeStyle = isLight ? '#B4690E' : '#F5B73B';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, WORLD_WIDTH - 16, WORLD_HEIGHT - 16);

    // Per-Day Themed Diner Obstacles
    for (const obs of this.obstacles) {
      this.drawObstacle(ctx, obs);
    }

    // Boiling Espresso Puddles (Dash spill zones that Overclock shots!)
    for (const pud of this.puddles) {
      const alpha = Math.min(1, pud.life / 1.2);
      ctx.save();
      ctx.globalAlpha = alpha * 0.34;
      ctx.fillStyle = '#F5B73B';
      ctx.beginPath();
      ctx.arc(pud.x, pud.y, pud.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.restore();
    }

    // Live Diner Order Bell Spotlight Station
    if (this.bell.active) {
      const b = this.bell;
      const pulse = Math.sin(b.pulsePhase) * 4;
      ctx.save();
      ctx.fillStyle = 'rgba(245, 183, 59, 0.12)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#F5B73B';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Progress arc around the bell
      if (b.progress > 0) {
        ctx.strokeStyle = '#2EC4B6';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(
          b.x,
          b.y,
          b.radius - 7,
          -Math.PI / 2,
          -Math.PI / 2 + (Math.PI * 2 * b.progress) / 100,
        );
        ctx.stroke();
      }

      // Center Diner Bell emblem
      ctx.fillStyle = '#162033';
      ctx.strokeStyle = '#F5B73B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F5B73B';
      ctx.font = '800 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.floor(b.progress)}%`, b.x, b.y + 0.5);
      ctx.restore();
    }

    // Expanding Shockwave Rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Frother Beams
    for (const b of this.beams) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.strokeStyle = '#F25F5C';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#F8F4E6';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Pickups (XP Gems & Tip Coins)
    for (const g of this.pickups.items) {
      if (!g.active) continue;
      const bob = Math.sin(g.bobPhase) * 2.5;
      if (g.kind === 'xp') {
        ctx.fillStyle = '#2EC4B6';
        ctx.beginPath();
        ctx.moveTo(g.x, g.y - 7 + bob);
        ctx.lineTo(g.x + 6, g.y + bob);
        ctx.lineTo(g.x, g.y + 7 + bob);
        ctx.lineTo(g.x - 6, g.y + bob);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#F5B73B';
        ctx.beginPath();
        ctx.arc(g.x, g.y + bob, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Enemies
    for (const e of this.enemies.items) {
      if (!e.active) continue;
      this.drawEnemy(ctx, e);
    }

    // Orbiting Steam Mugs
    if (this.cardRanks.steam_orbit > 0) {
      const mugCount = this.cardRanks.steam_orbit + 1;
      for (let m = 0; m < mugCount; m++) {
        const ang = this.orbitAngle + (m * Math.PI * 2) / mugCount;
        const mx = this.px + Math.cos(ang) * 78;
        const my = this.py + Math.sin(ang) * 78;
        ctx.fillStyle = '#2EC4B6';
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(mx - 4, my - 4, 8, 8);
      }
    }

    // Projectiles
    for (const p of this.projectiles.items) {
      if (!p.active) continue;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8F4E6';
      ctx.beginPath();
      ctx.arc(p.x - 1.5, p.y - 1.5, p.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player (Barista Character)
    this.drawPlayer(ctx);

    // Particles
    for (const p of this.particles.items) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Damage Numbers
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (const txt of this.texts.items) {
      if (!txt.active) continue;
      ctx.globalAlpha = Math.max(0, txt.life / txt.maxLife);
      ctx.fillStyle = txt.color;
      ctx.fillText(txt.text, txt.x, txt.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Off-screen directional arrow pointing to the active Diner Order Bell
    if (this.bell.active) {
      const sx = this.bell.x - camX;
      const sy = this.bell.y - camY;
      const pad = 42;
      if (sx < pad || sx > this.viewW - pad || sy < pad || sy > this.viewH - pad) {
        const ang = Math.atan2(sy - this.viewH / 2, sx - this.viewW / 2);
        const ix = Math.max(pad, Math.min(this.viewW - pad, sx));
        const iy = Math.max(pad + 50, Math.min(this.viewH - pad, sy));
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(ang);
        ctx.fillStyle = '#F5B73B';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -9);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Compact Retro Mini-Map (helps navigate the larger 2400x1650 floor & obstacles)
    this.drawMiniMap(ctx);
  }

  private drawObstacle(ctx: CanvasRenderingContext2D, obs: ArenaObstacle): void {
    const isLight = this.options.theme === 'light';
    ctx.save();
    // Ground drop shadow
    ctx.fillStyle = isLight ? 'rgba(31, 26, 23, 0.16)' : 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);

    const fillColor = isLight
      ? obs.style === 'server_rack'
        ? '#E6DCD0'
        : obs.style === 'booth'
          ? '#F1E3CE'
          : '#FFF8EB'
      : obs.style === 'server_rack'
        ? '#141E33'
        : obs.style === 'booth'
          ? '#261C2C'
          : obs.style === 'pillar'
            ? '#1E293B'
            : obs.style === 'divider'
              ? '#1B283C'
              : '#1E293B';

    const borderColor = isLight
      ? obs.style === 'server_rack'
        ? '#C83E3B'
        : obs.style === 'pillar'
          ? '#0F766E'
          : obs.style === 'divider'
            ? '#7C6D5C'
            : '#B4690E'
      : obs.style === 'server_rack'
        ? '#F25F5C'
        : obs.style === 'booth'
          ? '#F5B73B'
          : obs.style === 'pillar'
            ? '#2EC4B6'
            : obs.style === 'divider'
              ? '#94A3B8'
              : '#F5B73B';

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

    // Style-specific arcade diner details
    if (obs.style === 'server_rack') {
      const blink = Math.floor(this.elapsedSec * 4) % 2 === 0;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = (i + (blink ? 1 : 0)) % 2 === 0 ? '#2EC4B6' : '#F25F5C';
        ctx.fillRect(obs.x + 12 + i * 16, obs.y + 12, 8, 5);
      }
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(obs.x + 10, obs.y + obs.h - 16);
      ctx.lineTo(obs.x + obs.w - 10, obs.y + obs.h - 16);
      ctx.stroke();
    } else if (obs.style === 'booth') {
      // Twin diner cushion strips
      ctx.fillStyle = 'rgba(245, 183, 59, 0.16)';
      ctx.fillRect(obs.x + 8, obs.y + 8, obs.w - 16, 14);
      ctx.fillRect(obs.x + 8, obs.y + obs.h - 22, obs.w - 16, 14);
    } else if (obs.style === 'pillar') {
      ctx.strokeStyle = '#2EC4B6';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x + 14, obs.y + 14, obs.w - 28, obs.h - 28);
    } else if (obs.style === 'counter') {
      ctx.fillStyle = 'rgba(248, 244, 230, 0.08)';
      ctx.fillRect(obs.x + 6, obs.y + 6, obs.w - 12, obs.h * 0.35);
    }

    if (obs.label) {
      ctx.fillStyle = borderColor;
      ctx.font = '800 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + obs.h / 2 + 2);
    }
    ctx.restore();
  }

  private drawMiniMap(ctx: CanvasRenderingContext2D): void {
    // Only show on desktop-sized viewports so it never overlaps mobile portrait/landscape touch joystick
    if (this.viewW < 768 || this.viewH < 520) return;

    const mapW = 144;
    const mapH = Math.round((WORLD_HEIGHT / WORLD_WIDTH) * mapW);
    const mx = 16;
    const my = this.viewH - mapH - 16;
    const sx = mapW / WORLD_WIDTH;
    const sy = mapH / WORLD_HEIGHT;

    const isLight = this.options.theme === 'light';
    ctx.save();
    ctx.fillStyle = isLight ? 'rgba(255, 250, 240, 0.9)' : 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = isLight ? '#CBBCA3' : '#334155';
    ctx.lineWidth = 2;
    ctx.fillRect(mx, my, mapW, mapH);
    ctx.strokeRect(mx, my, mapW, mapH);

    // Obstacles
    ctx.fillStyle = isLight ? '#A8967E' : '#475569';
    for (const obs of this.obstacles) {
      ctx.fillRect(mx + obs.x * sx, my + obs.y * sy, Math.max(2, obs.w * sx), Math.max(2, obs.h * sy));
    }

    // Active Order Bell
    if (this.bell.active) {
      ctx.fillStyle = '#F5B73B';
      ctx.beginPath();
      ctx.arc(mx + this.bell.x * sx, my + this.bell.y * sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boss
    if (this.bossRef && this.bossRef.active) {
      ctx.fillStyle = '#F25F5C';
      ctx.beginPath();
      ctx.arc(mx + this.bossRef.x * sx, my + this.bossRef.y * sy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player
    ctx.fillStyle = '#2EC4B6';
    ctx.beginPath();
    ctx.arc(mx + this.px * sx, my + this.py * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const blink = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;
    if (blink) return;

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 16, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Apron Body
    ctx.fillStyle = '#F8F4E6';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Warm Amber Diner Visor
    const ang = Math.atan2(this.pFacingY, this.pFacingX);
    ctx.fillStyle = '#F5B73B';
    ctx.beginPath();
    ctx.arc(this.px + Math.cos(ang) * 7, this.py + Math.sin(ang) * 7, 7, 0, Math.PI * 2);
    ctx.fill();

    // Cute Arcade Eyes
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(this.px + Math.cos(ang) * 9 - 2.5, this.py + Math.sin(ang) * 9 - 1, 2, 0, Math.PI * 2);
    ctx.arc(this.px + Math.cos(ang) * 9 + 2.5, this.py + Math.sin(ang) * 9 - 1, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
    // Boss telegraph laser line
    if (e.kind === 'friday_boss' && e.bossTelegraph > 0) {
      ctx.save();
      ctx.strokeStyle = '#F25F5C';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.bossTargetX, e.bossTargetY);
      ctx.stroke();
      ctx.restore();
    }

    const bodyColor =
      e.hitFlash > 0
        ? '#F8F4E6'
        : e.kind === 'glitch_beetle'
          ? '#F25F5C'
          : e.kind === 'leak_slime'
            ? '#2EC4B6'
            : e.kind === 'lag_drone'
              ? '#F5B73B'
              : e.kind === 'spaghetti_brute'
                ? '#E06D53'
                : '#F25F5C';

    const wobble = Math.sin(e.wobblePhase) * 2;
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(e.x, e.y + wobble, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = e.kind === 'friday_boss' ? 4 : 2.5;
    ctx.stroke();

    // Expressive eyes
    ctx.fillStyle = '#0F172A';
    const eyeOffset = e.radius * 0.34;
    const eyeR = Math.max(2.2, e.radius * 0.14);
    ctx.beginPath();
    ctx.arc(e.x - eyeOffset, e.y - 2 + wobble, eyeR, 0, Math.PI * 2);
    ctx.arc(e.x + eyeOffset, e.y - 2 + wobble, eyeR, 0, Math.PI * 2);
    ctx.fill();

    // Small HP bar for Brutes
    if (e.kind === 'spaghetti_brute' && e.hp < e.maxHp) {
      const barW = 38;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(e.x - barW / 2, e.y - e.radius - 10, barW, 5);
      ctx.fillStyle = '#F5B73B';
      ctx.fillRect(e.x - barW / 2, e.y - e.radius - 10, barW * (e.hp / e.maxHp), 5);
    }
  }
}
