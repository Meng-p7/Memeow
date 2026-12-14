import { catAudio } from '../audio/catAudio';
import { getCatById } from '../data/cats';
import { dict, t } from '../i18n';
import { drawCat } from '../render/catRenderer';
import { saveStore } from '../store/saveStore';
import type { CatDef, CatExpression, Lang } from '../types';

type WeaponId = 'beans' | 'hiss' | 'paws' | 'churu' | 'honey' | 'laser';
type PassiveId = 'catnip' | 'zoomies' | 'magnet' | 'heart' | 'tempo' | 'bell';

interface UpgradeDef {
  id: string;
  kind: 'weapon' | 'passive';
  key: WeaponId | PassiveId;
  icon: string;
  maxLevel: number;
  name: { zh: string; en: string };
  desc: { zh: string; en: string };
  synergyWith?: string;
}

const UPGRADES: UpgradeDef[] = [
  {
    id: 'beans',
    kind: 'weapon',
    key: 'beans',
    icon: '🫘',
    maxLevel: 5,
    name: { zh: '南北绿豆弹', en: 'Mung Bean Volley' },
    desc: { zh: '发射高弹力绿豆在敌人之间疯狂弹射！', en: 'Fires bouncing mung beans that ricochet across foes!' },
    synergyWith: 'tempo',
  },
  {
    id: 'hiss',
    kind: 'weapon',
    key: 'hiss',
    icon: '💨',
    maxLevel: 5,
    name: { zh: '哈气冲击波', en: 'Hiss Shockwave' },
    desc: { zh: '周期性发出「哈——！」声波击退周围天敌', en: 'Periodic radial HISS blast knocking back nearby foes' },
    synergyWith: 'catnip',
  },
  {
    id: 'paws',
    kind: 'weapon',
    key: 'paws',
    icon: '🐾',
    maxLevel: 5,
    name: { zh: '天降猫爪拍', en: 'Bongo Paw Slam' },
    desc: { zh: '在敌人头顶砸下巨型肉垫猫爪造成范围重击', en: 'Slams giant cartoon cat paws onto enemy clusters' },
  },
  {
    id: 'churu',
    kind: 'weapon',
    key: 'churu',
    icon: '🍖',
    maxLevel: 5,
    name: { zh: '旋转猫条护盾', en: 'Orbiting Churu' },
    desc: { zh: '美味猫条环绕猫猫高速旋转，切碎贴脸敌人', en: 'Spinning cat treats orbit you and shred enemies' },
  },
  {
    id: 'honey',
    kind: 'weapon',
    key: 'honey',
    icon: '🍯',
    maxLevel: 5,
    name: { zh: '蜂蜜粘液陷阱', en: 'Sticky Honey Pool' },
    desc: { zh: '在战场泼洒高甜蜂蜜，减速天敌并持续烫伤', en: 'Drops sweet honey puddles that slow & melt enemies' },
  },
  {
    id: 'laser',
    kind: 'weapon',
    key: 'laser',
    icon: '🌈',
    maxLevel: 5,
    name: { zh: '曼波激光眼', en: 'Mambo Laser Eyes' },
    desc: { zh: '向最密集的敌人射出穿透彩虹猫眼激光！', en: 'Fires piercing rainbow beams at the densest pack!' },
  },
  {
    id: 'catnip',
    kind: 'passive',
    key: 'catnip',
    icon: '🌿',
    maxLevel: 5,
    name: { zh: '特级猫薄荷', en: 'Premium Catnip' },
    desc: { zh: '全部武器伤害 +20%', en: '+20% All Weapon Damage' },
  },
  {
    id: 'tempo',
    kind: 'passive',
    key: 'tempo',
    icon: '🎵',
    maxLevel: 5,
    name: { zh: '鬼畜倍速节拍', en: 'Hyperpop Tempo' },
    desc: { zh: '攻击冷却缩短 12%', en: '-12% Attack Cooldown' },
  },
  {
    id: 'zoomies',
    kind: 'passive',
    key: 'zoomies',
    icon: '⚡',
    maxLevel: 5,
    name: { zh: '凌晨三点跑酷', en: '3AM Zoomies' },
    desc: { zh: '移动速度 +12%，冲刺冷却更快', en: '+12% Move Speed & faster Dash' },
  },
  {
    id: 'magnet',
    kind: 'passive',
    key: 'magnet',
    icon: '🧲',
    maxLevel: 5,
    name: { zh: '自动吸猫碗', en: 'Auto Bowl Magnet' },
    desc: { zh: '经验绿豆与小鱼干拾取范围 +45%', en: '+45% Pickup Magnet Range' },
  },
  {
    id: 'heart',
    kind: 'passive',
    key: 'heart',
    icon: '💖',
    maxLevel: 5,
    name: { zh: '九条命铁胃', en: 'Nine Lives Vitality' },
    desc: { zh: '最大生命 +25 并立即回满一部分血量', en: '+25 Max HP & heal 30 HP' },
  },
  {
    id: 'bell',
    kind: 'passive',
    key: 'bell',
    icon: '🐟',
    maxLevel: 5,
    name: { zh: '招财小鱼铃', en: 'Lucky Fish Bell' },
    desc: { zh: '经验与小鱼干掉落收益 +25%', en: '+25% XP & Fish Gain' },
  },
];

type EnemyKind = 'cucumber' | 'roomba' | 'shower' | 'clipper' | 'boss_vacuum' | 'boss_vet';

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  hitFlash: number;
  slowTimer: number;
  shootTimer: number;
  isBoss: boolean;
  xpValue: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  bounces: number;
  pierce: number;
  color: string;
  fromEnemy?: boolean;
  hitIds: Set<number>;
}

interface HoneyPool {
  x: number;
  y: number;
  radius: number;
  life: number;
  tickTimer: number;
  damage: number;
}

interface PawSlam {
  x: number;
  y: number;
  radius: number;
  delay: number;
  exploded: boolean;
  fade: number;
  damage: number;
}

interface HissRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
  width: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'xp' | 'fish' | 'heal';
  value: number;
  bobOffset: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export class SurvivorsGame {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private overlayEl: HTMLElement;
  private hudEl: HTMLElement;

  private active = false;
  private running = false;
  private pausedForUpgrade = false;
  private ended = false;
  private rafId: number | null = null;
  private lastTs = 0;

  private worldSize = 2400;
  private elapsed = 0;
  private kills = 0;
  private fishEarned = 0;
  private nextEnemyId = 1;

  // Player state
  private px = 1200;
  private py = 1200;
  private pvx = 0;
  private pvy = 0;
  private hp = 100;
  private maxHp = 100;
  private xp = 0;
  private xpNeed = 12;
  private level = 1;
  private facing = 1;
  private invulnTimer = 0;
  private dashCooldown = 0;
  private dashTimer = 0;
  private dashDx = 1;
  private dashDy = 0;
  private fever = 0;
  private feverTimer = 0;
  private catExpr: CatExpression = 'idle';
  private exprTimer = 0;

  // Weapon & Passive levels
  private weapons: Record<WeaponId, number> = {
    beans: 1,
    hiss: 0,
    paws: 0,
    churu: 0,
    honey: 0,
    laser: 0,
  };
  private passives: Record<PassiveId, number> = {
    catnip: 0,
    zoomies: 0,
    magnet: 0,
    heart: 0,
    tempo: 0,
    bell: 0,
  };

  private weaponTimers: Record<WeaponId, number> = {
    beans: 0.2,
    hiss: 1.5,
    paws: 1.2,
    churu: 0,
    honey: 2.0,
    laser: 2.4,
  };

  private churuAngle = 0;
  private spawnTimer = 0;
  private boss75Spawned = false;
  private boss150Spawned = false;
  private bossWarningTimer = 0;
  private shakeTime = 0;
  private shakeMag = 0;
  private beatPulse = 0;

  // Entities
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private honeyPools: HoneyPool[] = [];
  private pawSlams: PawSlam[] = [];
  private hissRings: HissRing[] = [];
  private lasers: LaserBeam[] = [];
  private pickups: Pickup[] = [];
  private floatTexts: FloatingText[] = [];
  private particles: Particle[] = [];

  // Input
  private keys = new Set<string>();
  private mouseFollow = false;
  private pointerActive = false;
  private pointerCanvasX = 0;
  private pointerCanvasY = 0;

  private unsubBeat: (() => void) | null = null;
  private currentChoices: UpgradeDef[] = [];

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <div class="survivors-shell">
        <div class="survivors-hud" data-hud></div>
        <div class="canvas-stage">
          <canvas class="game-canvas" width="960" height="600"></canvas>
          <div class="stage-overlay" data-overlay></div>
        </div>
      </div>
    `;
    this.canvas = this.root.querySelector('canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.overlayEl = this.root.querySelector('[data-overlay]')!;
    this.hudEl = this.root.querySelector('[data-hud]')!;

    this.bindEvents();
    this.showStartOverlay();
  }

  private getLang(): Lang {
    return saveStore.get().lang;
  }

  private getCat(): CatDef {
    return getCatById(saveStore.get().selectedCatId);
  }

  mount(): void {
    this.active = true;
    this.resizeCanvas();
    this.unsubBeat = catAudio.onBeat((_step, isQuarter) => {
      if (isQuarter && this.running && !this.pausedForUpgrade) {
        this.beatPulse = 1;
      }
    });
    if (!this.running) {
      this.showStartOverlay();
    } else {
      catAudio.startBgm(this.feverTimer > 0 ? 144 : 128);
    }
    this.startLoop();
  }

  unmount(): void {
    this.active = false;
    this.unsubBeat?.();
    this.unsubBeat = null;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    catAudio.setFeverMode(false);
    catAudio.stopSequencer();
  }

  refreshLang(): void {
    this.renderHud();
    if (!this.running && !this.ended) {
      this.showStartOverlay();
    } else if (this.pausedForUpgrade) {
      this.showUpgradeOverlay();
    } else if (this.ended) {
      this.showEndOverlay(this.elapsed >= 180);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      if (this.active) this.resizeCanvas();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);

      if (this.pausedForUpgrade && (k === '1' || k === '2' || k === '3')) {
        const idx = Number(k) - 1;
        if (this.currentChoices[idx]) {
          this.applyUpgrade(this.currentChoices[idx]);
        }
        return;
      }

      if (this.running && !this.pausedForUpgrade && (e.code === 'Space' || k === 'shift')) {
        e.preventDefault();
        this.tryDash();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      catAudio.unlock();
      if (!this.running || this.pausedForUpgrade) return;
      if (e.button === 2) {
        this.tryDash();
        return;
      }
      this.pointerActive = true;
      this.updatePointerPos(e);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      this.updatePointerPos(e);
    });

    window.addEventListener('pointerup', () => {
      this.pointerActive = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private updatePointerPos(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / Math.max(1, rect.width);
    const scaleY = this.canvas.height / Math.max(1, rect.height);
    this.pointerCanvasX = (e.clientX - rect.left) * scaleX;
    this.pointerCanvasY = (e.clientY - rect.top) * scaleY;
  }

  private resizeCanvas(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    if (!rect || rect.width < 100) return;
    const w = Math.min(1040, Math.floor(rect.width));
    const h = Math.min(620, Math.max(420, Math.floor(window.innerHeight * 0.64)));
    this.canvas.width = w;
    this.canvas.height = h;
  }

  private resetRun(): void {
    const cat = this.getCat();
    this.elapsed = 0;
    this.kills = 0;
    this.fishEarned = 0;
    this.px = this.worldSize / 2;
    this.py = this.worldSize / 2;
    this.pvx = 0;
    this.pvy = 0;
    this.maxHp = 100 + cat.stats.hpBonus;
    this.hp = this.maxHp;
    this.xp = 0;
    this.xpNeed = 10;
    this.level = 1;
    this.invulnTimer = 0;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.fever = 0;
    this.feverTimer = 0;
    this.catExpr = 'idle';
    this.exprTimer = 0;

    this.weapons = { beans: 1, hiss: 0, paws: 0, churu: 0, honey: 0, laser: 0 };
    this.passives = { catnip: 0, zoomies: 0, magnet: 0, heart: 0, tempo: 0, bell: 0 };
    this.weaponTimers = { beans: 0.2, hiss: 1.5, paws: 1.0, churu: 0, honey: 1.5, laser: 2.0 };

    this.enemies = [];
    this.projectiles = [];
    this.honeyPools = [];
    this.pawSlams = [];
    this.hissRings = [];
    this.lasers = [];
    this.pickups = [];
    this.floatTexts = [];
    this.particles = [];
    this.spawnTimer = 0.4;
    this.boss75Spawned = false;
    this.boss150Spawned = false;
    this.bossWarningTimer = 0;

    this.ended = false;
    this.pausedForUpgrade = false;
    this.running = true;
    this.overlayEl.innerHTML = '';
    this.overlayEl.classList.remove('visible');

    catAudio.unlock();
    catAudio.setCatPitchFactor(cat.stats.pitchFactor);
    catAudio.setFeverMode(false);
    catAudio.startBgm(128);
    catAudio.playMambo();
    this.renderHud();
  }

  private showStartOverlay(): void {
    const lang = this.getLang();
    const save = saveStore.get();
    const cat = this.getCat();
    this.overlayEl.classList.add('visible');
    this.overlayEl.innerHTML = `
      <div class="arcade-modal">
        <div class="modal-badge">BPM 128 · ROGUELITE ARENA</div>
        <h2>${t(dict.survivors.startTitle, lang)}</h2>
        <p class="modal-desc">${t(dict.survivors.startDesc, lang)}</p>
        <div class="hero-cat-pill">
          <span>🐱 ${t(cat.name, lang)}</span>
          <small>${t(cat.perkText, lang)}</small>
        </div>
        <p class="controls-note">${t(dict.survivors.controlsHint, lang)}</p>
        <div class="modal-actions">
          <button class="btn-primary btn-lg" data-start>${t(dict.survivors.startBtn, lang)}</button>
          <button class="btn-secondary" data-toggle-mouse>
            ${this.mouseFollow ? t(dict.survivors.mouseFollowOn, lang) : t(dict.survivors.mouseFollowOff, lang)}
          </button>
        </div>
        <div class="record-strip">
          <span>🏆 ${t(dict.survivors.bestRecord, lang)}: ${this.formatTime(save.bestSurvivorsTime)} · ${save.bestSurvivorsKills} ${t(dict.survivors.kills, lang)}</span>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('[data-start]')?.addEventListener('click', () => {
      catAudio.playUiPop();
      this.resetRun();
    });
    this.overlayEl.querySelector('[data-toggle-mouse]')?.addEventListener('click', () => {
      catAudio.playUiPop();
      this.mouseFollow = !this.mouseFollow;
      this.showStartOverlay();
    });
  }

  private showUpgradeOverlay(): void {
    const lang = this.getLang();
    this.pausedForUpgrade = true;
    this.overlayEl.classList.add('visible');
    const cardsHtml = this.currentChoices
      .map((u, idx) => {
        const curLv = u.kind === 'weapon' ? this.weapons[u.key as WeaponId] : this.passives[u.key as PassiveId];
        const nextLv = curLv + 1;
        const isNew = curLv === 0;
        const synergyBadge =
          u.synergyWith && this.passives[u.synergyWith as PassiveId] > 0
            ? `<div class="synergy-badge">${t(dict.survivors.synergyTag, lang)}</div>`
            : '';
        return `
          <button class="upgrade-card" data-pick="${idx}">
            <div class="card-top">
              <span class="card-key">[${idx + 1}]</span>
              <span class="card-lv ${isNew ? 'is-new' : ''}">${isNew ? t(dict.survivors.newTag, lang) : `LV ${curLv} → ${nextLv}`}</span>
            </div>
            <div class="card-icon">${u.icon}</div>
            <div class="card-name">${t(u.name, lang)}</div>
            <div class="card-desc">${t(u.desc, lang)}</div>
            ${synergyBadge}
          </button>
        `;
      })
      .join('');

    this.overlayEl.innerHTML = `
      <div class="arcade-modal upgrade-modal">
        <h2>${t(dict.survivors.levelUpTitle, lang)}</h2>
        <div class="upgrade-grid">${cardsHtml}</div>
      </div>
    `;

    this.overlayEl.querySelectorAll<HTMLElement>('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pick);
        if (this.currentChoices[idx]) {
          this.applyUpgrade(this.currentChoices[idx]);
        }
      });
    });
  }

  private showEndOverlay(victory: boolean): void {
    const lang = this.getLang();
    this.overlayEl.classList.add('visible');
    this.overlayEl.innerHTML = `
      <div class="arcade-modal">
        <div class="modal-badge">${victory ? 'GG EZ MAMBO!' : 'NICE TRY!'}</div>
        <h2>${victory ? t(dict.survivors.victoryTitle, lang) : t(dict.survivors.gameOverTitle, lang)}</h2>
        <div class="end-stats">
          <div><span>⏱️ ${t(dict.survivors.time, lang)}</span><strong>${this.formatTime(this.elapsed)}</strong></div>
          <div><span>💥 ${t(dict.survivors.kills, lang)}</span><strong>${this.kills}</strong></div>
          <div><span>🐟 ${t(dict.survivors.fishEarned, lang)}</span><strong>+${this.fishEarned}</strong></div>
        </div>
        <div class="modal-actions">
          <button class="btn-primary btn-lg" data-restart>${t(dict.survivors.restartBtn, lang)}</button>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('[data-restart]')?.addEventListener('click', () => {
      catAudio.playUiPop();
      this.resetRun();
    });
  }

  private rollUpgrades(): UpgradeDef[] {
    const pool = UPGRADES.filter((u) => {
      const lv = u.kind === 'weapon' ? this.weapons[u.key as WeaponId] : this.passives[u.key as PassiveId];
      return lv < u.maxLevel;
    });
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }

  private applyUpgrade(u: UpgradeDef): void {
    catAudio.playUiPop();
    if (u.kind === 'weapon') {
      const key = u.key as WeaponId;
      this.weapons[key] = Math.min(u.maxLevel, this.weapons[key] + 1);
    } else {
      const key = u.key as PassiveId;
      this.passives[key] = Math.min(u.maxLevel, this.passives[key] + 1);
      if (key === 'heart') {
        this.maxHp += 25;
        this.hp = Math.min(this.maxHp, this.hp + 30);
      }
    }
    this.pausedForUpgrade = false;
    this.overlayEl.innerHTML = '';
    this.overlayEl.classList.remove('visible');
    this.renderHud();
  }

  private tryDash(): void {
    const cdMult = Math.max(0.55, 1 - this.passives.zoomies * 0.08);
    if (this.dashCooldown > 0) return;

    const onBeat = catAudio.isOnBeat(0.45);
    let dx = this.pvx;
    let dy = this.pvy;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) {
      dx = this.facing;
      dy = 0;
    } else {
      dx /= len;
      dy /= len;
    }

    this.dashDx = dx;
    this.dashDy = dy;
    this.dashTimer = 0.18;
    this.invulnTimer = Math.max(this.invulnTimer, 0.35);
    this.dashCooldown = 1.65 * cdMult;
    this.catExpr = 'hiss';
    this.exprTimer = 0.4;

    catAudio.playHa();
    if (onBeat) {
      catAudio.playMambo();
      this.addFever(16);
      this.spawnFloatText(this.px, this.py - 36, '曼波暴击! 2x', '#ff6b9d', 1.35);
    } else {
      this.addFever(6);
      this.spawnFloatText(this.px, this.py - 32, '哈——！', '#ffeaa7', 1.15);
    }

    // Dash radial blast
    const blastR = onBeat ? 145 : 105;
    const dmg = (onBeat ? 42 : 22) * this.getDamageMult();
    this.hissRings.push({
      x: this.px,
      y: this.py,
      radius: 18,
      maxRadius: blastR,
      alpha: 0.9,
      color: onBeat ? '#ff6b9d' : '#ffd32a',
    });
    this.shake(0.14, onBeat ? 7 : 4);
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.y - this.py);
      if (d <= blastR + e.radius) {
        this.damageEnemy(e, dmg, (e.x - this.px) / Math.max(1, d), (e.y - this.py) / Math.max(1, d), 220);
      }
    }
  }

  private getDamageMult(): number {
    const cat = this.getCat();
    const feverBonus = this.feverTimer > 0 ? 1.4 : 1.0;
    return cat.stats.damageMult * (1 + this.passives.catnip * 0.2) * feverBonus;
  }

  private getCooldownMult(): number {
    const feverFast = this.feverTimer > 0 ? 0.56 : 1.0;
    return Math.max(0.4, 1 - this.passives.tempo * 0.11) * feverFast;
  }

  private addFever(amount: number): void {
    if (this.feverTimer > 0) return;
    this.fever = Math.min(100, this.fever + amount);
    if (this.fever >= 100) {
      this.fever = 0;
      this.feverTimer = 10;
      catAudio.setFeverMode(true);
      catAudio.playFeverStart();
      this.shake(0.35, 8);
      this.spawnFloatText(this.px, this.py - 50, '⚡ MAMBO FEVER!! ⚡', '#00f0ff', 1.5);
    }
  }

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;

      if (this.running && !this.pausedForUpgrade && !this.ended) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    const cat = this.getCat();
    this.elapsed += dt;
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4.5);
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.shakeTime > 0) this.shakeTime -= dt;
    if (this.bossWarningTimer > 0) this.bossWarningTimer -= dt;
    if (this.exprTimer > 0) {
      this.exprTimer -= dt;
      if (this.exprTimer <= 0) this.catExpr = this.feverTimer > 0 ? 'sing' : 'idle';
    }

    if (this.feverTimer > 0) {
      this.feverTimer -= dt;
      if (this.feverTimer <= 0) {
        catAudio.setFeverMode(false);
        this.catExpr = 'idle';
      }
    }

    // Movement input
    let mx = 0;
    let my = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) my -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) my += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;

    if (mx === 0 && my === 0 && (this.mouseFollow || this.pointerActive)) {
      const dx = this.pointerCanvasX - this.canvas.width / 2;
      const dy = this.pointerCanvasY - this.canvas.height / 2;
      if (Math.hypot(dx, dy) > 16) {
        mx = dx;
        my = dy;
      }
    }

    const moveSpeed =
      215 * cat.stats.speedMult * (1 + this.passives.zoomies * 0.12) * (this.feverTimer > 0 ? 1.2 : 1.0);

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.px += this.dashDx * 640 * dt;
      this.py += this.dashDy * 640 * dt;
      this.spawnParticles(this.px, this.py, '#ff6b9d', 1, 70);
    } else {
      const mlen = Math.hypot(mx, my);
      if (mlen > 0.01) {
        this.pvx = mx / mlen;
        this.pvy = my / mlen;
        if (Math.abs(this.pvx) > 0.1) this.facing = this.pvx > 0 ? 1 : -1;
        this.px += this.pvx * moveSpeed * dt;
        this.py += this.pvy * moveSpeed * dt;
      } else {
        this.pvx = 0;
        this.pvy = 0;
      }
    }

    // Clamp to arena bounds
    const pad = 42;
    this.px = Math.max(pad, Math.min(this.worldSize - pad, this.px));
    this.py = Math.max(pad, Math.min(this.worldSize - pad, this.py));

    // Spawn enemies & bosses
    this.updateSpawning(dt);

    // Fire auto-weapons
    this.updateWeapons(dt);

    // Update projectiles
    this.updateProjectiles(dt);

    // Update honey pools & paw slams & rings & lasers
    this.updateEffects(dt);

    // Update enemies
    this.updateEnemies(dt);

    // Update pickups
    this.updatePickups(dt);

    // Update particles & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const f = this.floatTexts[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) this.floatTexts.splice(i, 1);
    }

    // Victory milestone at 3:00 (180s) -> awards huge bonus & can keep going or celebrate
    if (this.elapsed >= 180 && !this.ended) {
      this.finishRun(true);
    }

    this.renderHud();
  }

  private updateSpawning(dt: number): void {
    this.spawnTimer -= dt;
    const rate = Math.max(0.2, 1.05 - this.elapsed * 0.0045);
    if (this.spawnTimer <= 0 && this.enemies.length < 95) {
      this.spawnTimer = rate;
      const count = 1 + Math.floor(this.elapsed / 38);
      for (let i = 0; i < count; i++) {
        this.spawnRandomEnemy();
      }
    }

    if (this.elapsed >= 70 && !this.boss75Spawned) {
      this.boss75Spawned = true;
      this.spawnBoss('boss_vacuum');
    }
    if (this.elapsed >= 140 && !this.boss150Spawned) {
      this.boss150Spawned = true;
      this.spawnBoss('boss_vet');
    }
  }

  private spawnRandomEnemy(): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(this.canvas.width, this.canvas.height) * 0.62 + 60;
    const x = Math.max(40, Math.min(this.worldSize - 40, this.px + Math.cos(angle) * dist));
    const y = Math.max(40, Math.min(this.worldSize - 40, this.py + Math.sin(angle) * dist));

    const r = Math.random();
    let kind: EnemyKind = 'cucumber';
    if (this.elapsed > 25 && r > 0.45) kind = 'roomba';
    if (this.elapsed > 50 && r > 0.72) kind = 'clipper';
    if (this.elapsed > 80 && r > 0.85) kind = 'shower';

    const scale = 1 + this.elapsed * 0.015;
    const defs: Record<Exclude<EnemyKind, 'boss_vacuum' | 'boss_vet'>, { r: number; hp: number; spd: number; dmg: number; xp: number }> = {
      cucumber: { r: 16, hp: 20, spd: 112, dmg: 10, xp: 2 },
      roomba: { r: 22, hp: 48, spd: 78, dmg: 14, xp: 4 },
      clipper: { r: 17, hp: 32, spd: 132, dmg: 12, xp: 3 },
      shower: { r: 21, hp: 42, spd: 68, dmg: 12, xp: 5 },
    };
    const d = defs[kind];
    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: d.r,
      hp: Math.round(d.hp * scale),
      maxHp: Math.round(d.hp * scale),
      speed: d.spd + Math.min(45, this.elapsed * 0.25),
      damage: d.dmg,
      hitFlash: 0,
      slowTimer: 0,
      shootTimer: 1.5 + Math.random(),
      isBoss: false,
      xpValue: d.xp,
    });
  }

  private spawnBoss(kind: 'boss_vacuum' | 'boss_vet'): void {
    this.bossWarningTimer = 3.2;
    catAudio.playHa();
    this.shake(0.4, 9);
    const angle = Math.random() * Math.PI * 2;
    const x = Math.max(80, Math.min(this.worldSize - 80, this.px + Math.cos(angle) * 420));
    const y = Math.max(80, Math.min(this.worldSize - 80, this.py + Math.sin(angle) * 420));
    const hp = kind === 'boss_vacuum' ? 900 : 1850;
    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 44,
      hp,
      maxHp: hp,
      speed: kind === 'boss_vacuum' ? 88 : 98,
      damage: 22,
      hitFlash: 0,
      slowTimer: 0,
      shootTimer: 2.0,
      isBoss: true,
      xpValue: 40,
    });
  }

  private updateWeapons(dt: number): void {
    const cdMult = this.getCooldownMult();
    const dmgMult = this.getDamageMult();

    // 1. Mung Beans
    if (this.weapons.beans > 0) {
      this.weaponTimers.beans -= dt;
      if (this.weaponTimers.beans <= 0) {
        const lv = this.weapons.beans;
        const evolved = lv >= 5 && this.passives.tempo > 0;
        this.weaponTimers.beans = (evolved ? 0.36 : Math.max(0.42, 0.9 - lv * 0.08)) * cdMult;
        const count = evolved ? 4 : 1 + Math.floor(lv / 2);
        const targets = this.getNearestEnemies(count);
        for (let i = 0; i < count; i++) {
          const target = targets[i % Math.max(1, targets.length)];
          const angle = target
            ? Math.atan2(target.y - this.py, target.x - this.px)
            : Math.random() * Math.PI * 2;
          const spd = evolved ? 540 : 420;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            radius: evolved ? 10 : 8,
            damage: (16 + lv * 6) * dmgMult,
            life: 2.0,
            bounces: evolved ? 4 : 1 + Math.floor(lv / 2),
            pierce: evolved ? 2 : 1,
            color: evolved ? '#ffd32a' : '#2ed573',
            hitIds: new Set(),
          });
        }
      }
    }

    // 2. Hiss Shockwave
    if (this.weapons.hiss > 0) {
      this.weaponTimers.hiss -= dt;
      if (this.weaponTimers.hiss <= 0) {
        const lv = this.weapons.hiss;
        const evolved = lv >= 5 && this.passives.catnip > 0;
        this.weaponTimers.hiss = Math.max(1.1, 2.5 - lv * 0.22) * cdMult;
        const maxR = (evolved ? 230 : 120 + lv * 22);
        const dmg = (18 + lv * 8) * dmgMult;
        this.hissRings.push({
          x: this.px,
          y: this.py,
          radius: 14,
          maxRadius: maxR,
          alpha: 0.85,
          color: evolved ? '#ff4757' : '#70a1ff',
        });
        catAudio.playHa();
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - this.px, e.y - this.py);
          if (d <= maxR + e.radius) {
            this.damageEnemy(e, dmg, (e.x - this.px) / Math.max(1, d), (e.y - this.py) / Math.max(1, d), 140);
          }
        }
      }
    }

    // 3. Bongo Paw Slam
    if (this.weapons.paws > 0) {
      this.weaponTimers.paws -= dt;
      if (this.weaponTimers.paws <= 0) {
        const lv = this.weapons.paws;
        this.weaponTimers.paws = Math.max(0.8, 2.0 - lv * 0.18) * cdMult;
        const targets = this.getNearestEnemies(lv >= 4 ? 3 : lv >= 2 ? 2 : 1);
        for (const t of targets) {
          this.pawSlams.push({
            x: t.x,
            y: t.y,
            radius: 56 + lv * 8,
            delay: 0.24,
            exploded: false,
            fade: 0.32,
            damage: (28 + lv * 10) * dmgMult,
          });
        }
      }
    }

    // 4. Orbiting Churu
    if (this.weapons.churu > 0) {
      const lv = this.weapons.churu;
      this.churuAngle += dt * (3.2 + lv * 0.45);
      const count = 1 + lv;
      const orbitR = 74 + lv * 5;
      const dmg = (14 + lv * 5) * dmgMult * dt * 5;
      for (let i = 0; i < count; i++) {
        const a = this.churuAngle + (i * Math.PI * 2) / count;
        const cx = this.px + Math.cos(a) * orbitR;
        const cy = this.py + Math.sin(a) * orbitR;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - cx, e.y - cy) < e.radius + 16) {
            this.damageEnemy(e, dmg, Math.cos(a), Math.sin(a), 35, false);
          }
        }
      }
    }

    // 5. Honey Puddle
    if (this.weapons.honey > 0) {
      this.weaponTimers.honey -= dt;
      if (this.weaponTimers.honey <= 0) {
        const lv = this.weapons.honey;
        this.weaponTimers.honey = Math.max(1.3, 3.0 - lv * 0.25) * cdMult;
        const target = this.getNearestEnemies(1)[0];
        this.honeyPools.push({
          x: target ? target.x : this.px + (Math.random() - 0.5) * 140,
          y: target ? target.y : this.py + (Math.random() - 0.5) * 140,
          radius: 64 + lv * 10,
          life: 4.0 + lv * 0.4,
          tickTimer: 0,
          damage: (10 + lv * 4) * dmgMult,
        });
      }
    }

    // 6. Mambo Laser Eyes
    if (this.weapons.laser > 0) {
      this.weaponTimers.laser -= dt;
      if (this.weaponTimers.laser <= 0) {
        const lv = this.weapons.laser;
        this.weaponTimers.laser = Math.max(1.0, 2.4 - lv * 0.22) * cdMult;
        const target = this.getNearestEnemies(1)[0];
        const angle = target
          ? Math.atan2(target.y - this.py, target.x - this.px)
          : (this.facing > 0 ? 0 : Math.PI);
        const len = 540;
        const x2 = this.px + Math.cos(angle) * len;
        const y2 = this.py + Math.sin(angle) * len;
        this.lasers.push({ x1: this.px, y1: this.py, x2, y2, alpha: 1, width: 12 + lv * 3 });
        catAudio.playMeow(740, 0.14, 'chip', undefined, 0.2);

        const dmg = (32 + lv * 12) * dmgMult;
        for (const e of this.enemies) {
          if (this.pointToSegmentDist(e.x, e.y, this.px, this.py, x2, y2) <= e.radius + 14) {
            this.damageEnemy(e, dmg, Math.cos(angle), Math.sin(angle), 90);
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (p.fromEnemy) {
        if (Math.hypot(p.x - this.px, p.y - this.py) < p.radius + 18) {
          this.damagePlayer(p.damage);
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        for (const e of this.enemies) {
          if (p.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius) {
            p.hitIds.add(e.id);
            const spd = Math.hypot(p.vx, p.vy) || 1;
            this.damageEnemy(e, p.damage, p.vx / spd, p.vy / spd, 75);
            if (p.bounces > 0) {
              p.bounces -= 1;
              const next = this.enemies.find((other) => other.id !== e.id && !p.hitIds.has(other.id));
              if (next) {
                const a = Math.atan2(next.y - p.y, next.x - p.x);
                p.vx = Math.cos(a) * spd;
                p.vy = Math.sin(a) * spd;
              } else {
                p.vx = -p.vx;
              }
            } else {
              p.pierce -= 1;
            }
            break;
          }
        }
      }

      if (p.life <= 0 || (!p.fromEnemy && p.pierce <= 0 && p.bounces <= 0)) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.honeyPools.length - 1; i >= 0; i--) {
      const pool = this.honeyPools[i];
      pool.life -= dt;
      pool.tickTimer -= dt;
      const doTick = pool.tickTimer <= 0;
      if (doTick) pool.tickTimer = 0.35;

      for (const e of this.enemies) {
        if (Math.hypot(e.x - pool.x, e.y - pool.y) <= pool.radius + e.radius * 0.5) {
          e.slowTimer = 0.4;
          if (doTick) this.damageEnemy(e, pool.damage, 0, 0, 0, false);
        }
      }
      if (pool.life <= 0) this.honeyPools.splice(i, 1);
    }

    for (let i = this.pawSlams.length - 1; i >= 0; i--) {
      const slam = this.pawSlams[i];
      if (!slam.exploded) {
        slam.delay -= dt;
        if (slam.delay <= 0) {
          slam.exploded = true;
          catAudio.playBonk();
          this.shake(0.08, 4);
          this.spawnParticles(slam.x, slam.y, '#ff9f43', 10, 140);
          for (const e of this.enemies) {
            if (Math.hypot(e.x - slam.x, e.y - slam.y) <= slam.radius + e.radius) {
              this.damageEnemy(e, slam.damage, 0, -1, 110);
            }
          }
        }
      } else {
        slam.fade -= dt;
        if (slam.fade <= 0) this.pawSlams.splice(i, 1);
      }
    }

    for (let i = this.hissRings.length - 1; i >= 0; i--) {
      const r = this.hissRings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 14) + 120 * dt;
      r.alpha -= dt * 2.5;
      if (r.alpha <= 0) this.hissRings.splice(i, 1);
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].alpha -= dt * 4.2;
      if (this.lasers[i].alpha <= 0) this.lasers.splice(i, 1);
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.onEnemyKilled(e);
        this.enemies.splice(i, 1);
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;

      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spd = e.speed * (e.slowTimer > 0 ? 0.45 : 1);

      // Shower shoots water droplets
      if (e.kind === 'shower' || e.kind === 'boss_vet') {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && dist < 440) {
          e.shootTimer = e.isBoss ? 1.5 : 2.6;
          const count = e.isBoss ? 5 : 1;
          const baseA = Math.atan2(dy, dx);
          for (let s = 0; s < count; s++) {
            const a = baseA + (s - (count - 1) / 2) * 0.25;
            this.projectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 210,
              vy: Math.sin(a) * 210,
              radius: 7,
              damage: e.damage,
              life: 3.0,
              bounces: 0,
              pierce: 1,
              color: '#48dbfb',
              fromEnemy: true,
              hitIds: new Set(),
            });
          }
        }
      }

      const targetDist = e.kind === 'shower' ? 210 : 0;
      const dir = dist > targetDist ? 1 : -0.4;
      e.vx = e.vx * 0.85 + (dx / dist) * spd * dir * 0.15;
      e.vy = e.vy * 0.85 + (dy / dist) * spd * dir * 0.15;
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (dist < e.radius + 20) {
        this.damagePlayer(e.damage);
      }
    }
  }

  private updatePickups(dt: number): void {
    const cat = this.getCat();
    const magnetR = (92 + cat.stats.magnetBonus) * (1 + this.passives.magnet * 0.45);
    const bellMult = (1 + this.passives.bell * 0.25) * cat.stats.fishMult;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      const dx = this.px - p.x;
      const dy = this.py - p.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetR) {
        const pull = 390 + (magnetR - dist) * 2.2;
        p.x += (dx / Math.max(1, dist)) * pull * dt;
        p.y += (dy / Math.max(1, dist)) * pull * dt;
      }

      if (dist < 26) {
        if (p.kind === 'xp') {
          this.xp += p.value * (1 + this.passives.bell * 0.25);
          this.addFever(2.5);
          catAudio.playFishPickup();
          if (this.xp >= this.xpNeed) {
            this.xp -= this.xpNeed;
            this.level += 1;
            this.xpNeed = Math.round(this.xpNeed * 1.32 + 6);
            catAudio.playLevelUp();
            this.currentChoices = this.rollUpgrades();
            if (this.currentChoices.length > 0) {
              this.showUpgradeOverlay();
            }
          }
        } else if (p.kind === 'fish') {
          const gained = Math.max(1, Math.round(p.value * bellMult));
          this.fishEarned += gained;
          saveStore.addFish(gained);
          this.addFever(5);
          catAudio.playFishPickup();
          this.spawnFloatText(this.px, this.py - 28, `+${gained} 🐟`, '#ffd32a', 1.0);
        } else if (p.kind === 'heal') {
          this.hp = Math.min(this.maxHp, this.hp + 28);
          this.catExpr = 'happy';
          this.exprTimer = 0.6;
          this.spawnFloatText(this.px, this.py - 28, '+28 HP 💖', '#ff6b81', 1.1);
        }
        this.pickups.splice(i, 1);
      }
    }
  }

  private damageEnemy(
    e: Enemy,
    amount: number,
    kx: number,
    ky: number,
    knockback: number,
    showPopup = true
  ): void {
    e.hp -= amount;
    e.hitFlash = 0.08;
    if (knockback > 0) {
      const kScale = e.isBoss ? 0.15 : 1;
      e.vx += kx * knockback * kScale;
      e.vy += ky * knockback * kScale;
    }
    if (showPopup && Math.random() < 0.75) {
      this.spawnFloatText(e.x, e.y - e.radius, `${Math.round(amount)}`, '#ffffff', 0.9);
    }
  }

  private onEnemyKilled(e: Enemy): void {
    this.kills += 1;
    this.spawnParticles(e.x, e.y, e.isBoss ? '#ffd32a' : '#7bed9f', e.isBoss ? 28 : 8, 170);
    this.pickups.push({ x: e.x, y: e.y, kind: 'xp', value: e.xpValue, bobOffset: Math.random() * 6 });

    if (e.isBoss || Math.random() < 0.24) {
      this.pickups.push({
        x: e.x + (Math.random() - 0.5) * 20,
        y: e.y + (Math.random() - 0.5) * 20,
        kind: 'fish',
        value: e.isBoss ? 25 : 2,
        bobOffset: Math.random() * 6,
      });
    }
    if (e.isBoss || Math.random() < 0.035) {
      this.pickups.push({ x: e.x + 12, y: e.y - 8, kind: 'heal', value: 28, bobOffset: 0 });
    }
    if (e.isBoss) {
      catAudio.playMambo();
      this.spawnFloatText(e.x, e.y - 30, 'BOSS DEFEATED! 曼波!', '#ffd32a', 1.45);
    }
  }

  private damagePlayer(amount: number): void {
    if (this.invulnTimer > 0 || this.ended) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.55;
    this.catExpr = 'hurt';
    this.exprTimer = 0.45;
    this.shake(0.16, 6);
    catAudio.playMeow(320, 0.18, 'meow', undefined, 0.25);

    if (this.hp <= 0) {
      this.finishRun(false);
    }
  }

  private finishRun(victory: boolean): void {
    this.ended = true;
    this.running = false;
    catAudio.setFeverMode(false);
    catAudio.stopSequencer();
    if (victory) {
      const bonus = 60;
      this.fishEarned += bonus;
      saveStore.addFish(bonus);
      catAudio.playFeverStart();
    }
    saveStore.recordSurvivorsRun(this.elapsed, this.kills);
    this.showEndOverlay(victory);
  }

  private getNearestEnemies(count: number): Enemy[] {
    return [...this.enemies]
      .sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py))
      .slice(0, count);
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 3 + Math.random() * 4,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  private spawnFloatText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatTexts.push({ x, y, vy: -48, text, color, life: 0.75, maxLife: 0.75, scale });
  }

  private shake(time: number, mag: number): void {
    this.shakeTime = Math.max(this.shakeTime, time);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  private pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  private formatTime(sec: number): string {
    const s = Math.floor(sec);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  private renderHud(): void {
    const lang = this.getLang();
    const hpPct = Math.round((this.hp / Math.max(1, this.maxHp)) * 100);
    const xpPct = Math.round((this.xp / Math.max(1, this.xpNeed)) * 100);
    const feverPct = this.feverTimer > 0 ? Math.round((this.feverTimer / 10) * 100) : Math.round(this.fever);

    this.hudEl.innerHTML = `
      <div class="hud-group">
        <div class="hud-bar-wrap">
          <span>❤️ ${Math.ceil(this.hp)}/${this.maxHp}</span>
          <div class="hud-bar"><div class="hud-fill hp" style="width:${hpPct}%"></div></div>
        </div>
        <div class="hud-bar-wrap">
          <span>⚡ ${this.feverTimer > 0 ? 'FEVER!' : 'MAMBO'}</span>
          <div class="hud-bar"><div class="hud-fill fever" style="width:${feverPct}%"></div></div>
        </div>
      </div>
      <div class="hud-center">
        <span class="hud-pill">⏱️ ${this.formatTime(this.elapsed)}</span>
        <span class="hud-pill">💥 ${this.kills}</span>
        <span class="hud-pill">⭐ ${t(dict.survivors.level, lang)} ${this.level}</span>
        <span class="hud-pill fish">🐟 +${this.fishEarned}</span>
      </div>
      <div class="hud-xp-track"><div class="hud-xp-fill" style="width:${xpPct}%"></div></div>
    `;
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cat = this.getCat();
    const nowSec = performance.now() / 1000;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // Camera centered on player + micro shake
    const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const camX = this.px - w / 2 + sx;
    const camY = this.py - h / 2 + sy;

    // Warm Cozy Cat-Cafe Floor
    ctx.fillStyle = this.feverTimer > 0 ? '#2b1840' : '#fff8e7';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-camX, -camY);

    // Subtle tile grid
    const tile = 90;
    const startX = Math.max(0, Math.floor(camX / tile) * tile);
    const endX = Math.min(this.worldSize, camX + w + tile);
    const startY = Math.max(0, Math.floor(camY / tile) * tile);
    const endY = Math.min(this.worldSize, camY + h + tile);

    ctx.strokeStyle = this.feverTimer > 0 ? 'rgba(255, 107, 157, 0.2)' : 'rgba(30, 27, 46, 0.07)';
    ctx.lineWidth = 2;
    for (let x = startX; x <= endX; x += tile) {
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
      ctx.stroke();
    }
    for (let y = startY; y <= endY; y += tile) {
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
      ctx.stroke();
    }

    // Arena fence border
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, this.worldSize - 40, this.worldSize - 40);

    // Honey pools
    for (const pool of this.honeyPools) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, pool.life * 0.4);
      ctx.fillStyle = '#f9ca24';
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e67e22';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Hiss rings
    for (const r of this.hissRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pickups
    for (const p of this.pickups) {
      const bob = Math.sin(nowSec * 5 + p.bobOffset) * 3;
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      ctx.font = p.kind === 'xp' ? '18px sans-serif' : '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.kind === 'xp' ? '🫛' : p.kind === 'fish' ? '🐟' : '💖', 0, 0);
      ctx.restore();
    }

    // Enemies
    for (const e of this.enemies) {
      this.drawEnemy(ctx, e, nowSec);
    }

    // Orbiting Churu
    if (this.weapons.churu > 0) {
      const lv = this.weapons.churu;
      const count = 1 + lv;
      const orbitR = 74 + lv * 5;
      for (let i = 0; i < count; i++) {
        const a = this.churuAngle + (i * Math.PI * 2) / count;
        const cx = this.px + Math.cos(a) * orbitR;
        const cy = this.py + Math.sin(a) * orbitR;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a + Math.PI / 2);
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🍖', 0, 0);
        ctx.restore();
      }
    }

    // Beat pulse ring around player
    const beatAccuracy = catAudio.getBeatAccuracy();
    ctx.save();
    ctx.strokeStyle = beatAccuracy <= 0.42 ? '#ff6b9d' : 'rgba(30,27,46,0.18)';
    ctx.lineWidth = beatAccuracy <= 0.42 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(this.px, this.py, 32 + (1 - beatAccuracy) * 10 + this.beatPulse * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Player Cat!
    const sq = 1 + this.beatPulse * 0.1;
    drawCat(ctx, cat, {
      x: this.px,
      y: this.py,
      radius: 24,
      expression: this.catExpr,
      time: nowSec,
      squashX: sq,
      squashY: 2 - sq,
      fever: this.feverTimer > 0,
      hurtFlash: this.invulnTimer > 0.4,
      facing: this.facing,
    });

    // Paw slams
    for (const slam of this.pawSlams) {
      ctx.save();
      if (!slam.exploded) {
        ctx.strokeStyle = '#ff4757';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(slam.x, slam.y, slam.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = Math.max(0, slam.fade * 3);
        ctx.fillStyle = 'rgba(255, 159, 67, 0.35)';
        ctx.beginPath();
        ctx.arc(slam.x, slam.y, slam.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${Math.round(slam.radius * 0.95)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🐾', slam.x, slam.y);
      }
      ctx.restore();
    }

    // Lasers
    for (const l of this.lasers) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, l.alpha);
      const grad = ctx.createLinearGradient(l.x1, l.y1, l.x2, l.y2);
      grad.addColorStop(0, '#ff6b9d');
      grad.addColorStop(0.5, '#ffd32a');
      grad.addColorStop(1, '#00d2d3');
      ctx.strokeStyle = grad;
      ctx.lineWidth = l.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (const p of this.projectiles) {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1e1b2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }

    // Floating texts
    for (const f of this.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `900 ${Math.round(16 * f.scale)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e1b2e';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();

    // Screen-space Fever / Boss banners
    const lang = this.getLang();
    if (this.feverTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#ff6b9d';
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t(dict.survivors.feverBanner, lang), w / 2, 34);
      ctx.restore();
    }
    if (this.bossWarningTimer > 0 && Math.floor(nowSec * 8) % 2 === 0) {
      ctx.save();
      ctx.fillStyle = '#ff4757';
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t(dict.survivors.bossIncoming, lang), w / 2, 70);
      ctx.restore();
    }

    // Boss HP Bar if any boss alive
    const boss = this.enemies.find((e) => e.isBoss);
    if (boss) {
      const bw = Math.min(420, w * 0.6);
      const bx = (w - bw) / 2;
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(bx - 3, h - 32, bw + 6, 18);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(bx, h - 29, bw * Math.max(0, boss.hp / boss.maxHp), 12);
    }

    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, nowSec: number): void {
    ctx.save();
    ctx.translate(e.x, e.y);
    const wobble = Math.sin(nowSec * 8 + e.id) * 0.1;
    ctx.rotate(wobble);

    if (e.hitFlash > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const emojiMap: Record<EnemyKind, string> = {
      cucumber: '🥒',
      roomba: '🤖',
      shower: '🚿',
      clipper: '✂️',
      boss_vacuum: '🌪️',
      boss_vet: '🩺',
    };

    ctx.fillStyle = e.isBoss ? '#ff4757' : e.slowTimer > 0 ? '#f9ca24' : '#ffffff';
    ctx.strokeStyle = '#1e1b2e';
    ctx.lineWidth = e.isBoss ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `${Math.round(e.radius * 1.25)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emojiMap[e.kind], 0, 2);

    ctx.restore();
  }
}
