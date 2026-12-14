import { catAudio } from '../audio/catAudio';
import { CATS } from '../data/cats';
import { dict, t } from '../i18n';
import { drawCat } from '../render/catRenderer';
import { saveStore } from '../store/saveStore';
import type { CatDef, Lang } from '../types';

export interface SuikaTier {
  tier: number;
  radius: number;
  score: number;
  color: string;
  emoji: string;
  catIndex?: number; // Renders full Memeow vector cat if set!
  name: { zh: string; en: string };
}

export const SUIKA_TIERS: SuikaTier[] = [
  { tier: 0, radius: 15, score: 2, color: '#2ed573', emoji: '🫛', name: { zh: '绿豆', en: 'Mung Bean' } },
  { tier: 1, radius: 21, score: 4, color: '#f9ca24', emoji: '🍯', name: { zh: '蜂蜜滴', en: 'Honey Drop' } },
  { tier: 2, radius: 27, score: 8, color: '#ff9ff3', emoji: '🧶', name: { zh: '毛线球', en: 'Yarn Ball' } },
  { tier: 3, radius: 34, score: 16, color: '#48dbfb', emoji: '🐟', name: { zh: '小鱼干', en: 'Dried Fish' } },
  { tier: 4, radius: 41, score: 32, color: '#ff9f43', emoji: '🐱', catIndex: 0, name: { zh: '小橘猫', en: 'Mini Orange' } },
  { tier: 5, radius: 49, score: 64, color: '#7bed9f', emoji: '🌱', catIndex: 1, name: { zh: '绿豆精', en: 'Bean Cat' } },
  { tier: 6, radius: 57, score: 128, color: '#ffffff', emoji: '🐮', catIndex: 3, name: { zh: '奶牛猫', en: 'Cow Cat' } },
  { tier: 7, radius: 66, score: 256, color: '#f6e58d', emoji: '😿', catIndex: 4, name: { zh: '哭哭猫', en: 'Sobbing Cat' } },
  { tier: 8, radius: 76, score: 512, color: '#95a5a6', emoji: '🕶️', catIndex: 5, name: { zh: '墨镜大佬', en: 'Cool Boss' } },
  { tier: 9, radius: 87, score: 1024, color: '#ff6b9d', emoji: '⚡', catIndex: 2, name: { zh: '曼波猫', en: 'Mambo Cat' } },
  { tier: 10, radius: 100, score: 2048, color: '#ffd32a', emoji: '👑', catIndex: 11, name: { zh: '哈基米之神', en: 'Hakimi God' } },
];

export interface PhysicsBall {
  id: number;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angVel: number;
  age: number;
  popScale: number;
}

interface MergeFx {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  text: string;
}

export class SuikaGame {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sideEl: HTMLElement;

  private active = false;
  private rafId: number | null = null;
  private lastTs = 0;

  private jarX = 30;
  private jarY = 58;
  private jarW = 400;
  private jarH = 490;
  private dangerY = 128;

  private balls: PhysicsBall[] = [];
  private fx: MergeFx[] = [];
  private nextId = 1;

  private aimX = 230;
  private currentTier = 0;
  private nextTier = 1;
  private dropCooldown = 0;
  private score = 0;
  private merges = 0;
  private maxTierReached = 0;
  private combo = 0;
  private comboTimer = 0;
  private overflowTimer = 0;
  private gameOver = false;

  private shakeCooldown = 0;
  private jarShakeX = 0;
  private jarShakeY = 0;
  private zapMode = false;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <div class="suika-layout">
        <div class="suika-stage-card">
          <canvas class="suika-canvas" width="460" height="580"></canvas>
        </div>
        <aside class="suika-sidebar" data-side></aside>
      </div>
    `;
    this.canvas = this.root.querySelector('canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.sideEl = this.root.querySelector('[data-side]')!;

    this.bindEvents();
    this.reset();
  }

  private getLang(): Lang {
    return saveStore.get().lang;
  }

  mount(): void {
    this.active = true;
    this.renderSidebar();
    this.startLoop();
  }

  unmount(): void {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  refreshLang(): void {
    this.renderSidebar();
  }

  private reset(): void {
    this.balls = [];
    this.fx = [];
    this.score = 0;
    this.merges = 0;
    this.maxTierReached = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.overflowTimer = 0;
    this.gameOver = false;
    this.zapMode = false;
    this.dropCooldown = 0;
    this.currentTier = this.rollDropTier();
    this.nextTier = this.rollDropTier();
    this.aimX = this.jarX + this.jarW / 2;
    this.renderSidebar();
  }

  private rollDropTier(): number {
    // Drops tiers 0..4
    const weights = [0.28, 0.27, 0.22, 0.14, 0.09];
    const r = Math.random();
    let acc = 0;
    for (let i = 0; i < weights.length; i++) {
      acc += weights[i];
      if (r <= acc) return i;
    }
    return 0;
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointermove', (e) => {
      const pos = this.canvasPos(e);
      const r = SUIKA_TIERS[this.currentTier].radius;
      this.aimX = Math.max(this.jarX + r + 4, Math.min(this.jarX + this.jarW - r - 4, pos.x));
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      catAudio.unlock();
      if (this.gameOver) return;
      const pos = this.canvasPos(e);

      if (this.zapMode) {
        const hitIdx = this.balls.findIndex(
          (b) => Math.hypot(b.x - pos.x, b.y - pos.y) <= SUIKA_TIERS[b.tier].radius + 4
        );
        if (hitIdx >= 0 && saveStore.spendFish(20)) {
          const b = this.balls[hitIdx];
          this.fx.push({
            x: b.x,
            y: b.y,
            radius: SUIKA_TIERS[b.tier].radius * 1.4,
            color: '#00d2d3',
            life: 0.4,
            text: 'ZAP! ⚡',
          });
          this.balls.splice(hitIdx, 1);
          catAudio.playHa();
          this.zapMode = false;
          this.renderSidebar();
        }
        return;
      }

      const r = SUIKA_TIERS[this.currentTier].radius;
      this.aimX = Math.max(this.jarX + r + 4, Math.min(this.jarX + this.jarW - r - 4, pos.x));
      this.dropCurrent();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.active || this.gameOver) return;
      const r = SUIKA_TIERS[this.currentTier].radius;
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        this.aimX = Math.max(this.jarX + r + 4, this.aimX - 18);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        this.aimX = Math.min(this.jarX + this.jarW - r - 4, this.aimX + 18);
      } else if (e.code === 'Space') {
        e.preventDefault();
        catAudio.unlock();
        this.dropCurrent();
      }
    });
  }

  private canvasPos(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.canvas.width,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.canvas.height,
    };
  }

  private dropCurrent(): void {
    if (this.dropCooldown > 0 || this.gameOver) return;
    const tier = this.currentTier;
    const r = SUIKA_TIERS[tier].radius;
    const x = Math.max(this.jarX + r + 4, Math.min(this.jarX + this.jarW - r - 4, this.aimX));

    this.balls.push({
      id: this.nextId++,
      tier,
      x,
      y: this.jarY + 26,
      vx: (Math.random() - 0.5) * 14,
      vy: 40,
      angle: 0,
      angVel: 0,
      age: 0,
      popScale: 1.15,
    });
    catAudio.playBonk();
    this.dropCooldown = 0.42;
    this.currentTier = this.nextTier;
    this.nextTier = this.rollDropTier();
    this.renderSidebar();
  }

  private triggerShakeSkill(): void {
    if (this.shakeCooldown > 0 || this.gameOver) return;
    this.shakeCooldown = 12;
    catAudio.playHa();
    this.jarShakeX = 10;
    this.jarShakeY = -8;
    for (const b of this.balls) {
      b.vy -= 260 + Math.random() * 140;
      b.vx += (Math.random() - 0.5) * 260;
    }
    this.renderSidebar();
  }

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (!this.active) return;
      const dt = Math.min(0.033, (now - this.lastTs) / 1000);
      this.lastTs = now;
      if (!this.gameOver) {
        this.stepPhysics(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepPhysics(dt: number): void {
    if (this.dropCooldown > 0) this.dropCooldown -= dt;
    if (this.shakeCooldown > 0) {
      const prev = Math.ceil(this.shakeCooldown);
      this.shakeCooldown = Math.max(0, this.shakeCooldown - dt);
      if (Math.ceil(this.shakeCooldown) !== prev) this.renderSidebar();
    }
    this.jarShakeX *= 0.82;
    this.jarShakeY *= 0.82;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.renderSidebar();
      }
    }

    for (let i = this.fx.length - 1; i >= 0; i--) {
      this.fx[i].life -= dt;
      if (this.fx[i].life <= 0) this.fx.splice(i, 1);
    }

    const subSteps = 6;
    const subDt = dt / subSteps;
    const gravity = 1200;
    const left = this.jarX;
    const right = this.jarX + this.jarW;
    const bottom = this.jarY + this.jarH;

    for (let s = 0; s < subSteps; s++) {
      for (const b of this.balls) {
        b.age += subDt;
        b.popScale += (1 - b.popScale) * Math.min(1, subDt * 14);
        b.vy += gravity * subDt;
        b.vx *= 0.996;
        b.vy *= 0.996;
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.angle += b.angVel * subDt;
        b.angVel *= 0.985;

        const r = SUIKA_TIERS[b.tier].radius;
        if (b.x - r < left) {
          b.x = left + r;
          b.vx = Math.abs(b.vx) * 0.4;
        } else if (b.x + r > right) {
          b.x = right - r;
          b.vx = -Math.abs(b.vx) * 0.4;
        }
        if (b.y + r > bottom) {
          b.y = bottom - r;
          b.vy = -Math.abs(b.vy) * 0.25;
          b.vx *= 0.92;
          b.angVel = b.vx / Math.max(10, r);
        }
      }

      // Pairwise collisions & merging
      const mergePairs: Array<[number, number]> = [];
      const mergedIds = new Set<number>();

      for (let i = 0; i < this.balls.length; i++) {
        const a = this.balls[i];
        const ra = SUIKA_TIERS[a.tier].radius;
        for (let j = i + 1; j < this.balls.length; j++) {
          const b = this.balls[j];
          const rb = SUIKA_TIERS[b.tier].radius;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = ra + rb;

          if (dist < minDist) {
            if (a.tier === b.tier && !mergedIds.has(a.id) && !mergedIds.has(b.id)) {
              mergedIds.add(a.id);
              mergedIds.add(b.id);
              mergePairs.push([a.id, b.id]);
              continue;
            }

            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : -1;
            const overlap = minDist - dist;
            const ma = ra * ra;
            const mb = rb * rb;
            const totalM = ma + mb;

            a.x -= nx * overlap * (mb / totalM);
            a.y -= ny * overlap * (mb / totalM);
            b.x += nx * overlap * (ma / totalM);
            b.y += ny * overlap * (ma / totalM);

            // Impulse
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const restitution = 0.22;
              const jImp = (-(1 + restitution) * velAlongNormal) / (1 / ma + 1 / mb);
              a.vx -= (jImp / ma) * nx;
              a.vy -= (jImp / ma) * ny;
              b.vx += (jImp / mb) * nx;
              b.vy += (jImp / mb) * ny;

              // Spin
              const tangent = rvx * -ny + rvy * nx;
              a.angVel -= tangent * 0.008;
              b.angVel += tangent * 0.008;
            }
          }
        }
      }

      if (mergePairs.length > 0) {
        for (const [idA, idB] of mergePairs) {
          this.resolveMerge(idA, idB);
        }
      }
    }

    // Overflow danger check
    const overflowing = this.balls.some(
      (b) => b.age > 1.3 && b.y - SUIKA_TIERS[b.tier].radius < this.dangerY
    );
    if (overflowing) {
      this.overflowTimer += dt;
      if (this.overflowTimer >= 2.1) {
        this.gameOver = true;
        catAudio.playMeow(260, 0.3, 'meow');
        saveStore.recordSuika(this.score, this.maxTierReached, this.merges);
        this.renderSidebar();
      }
    } else {
      this.overflowTimer = Math.max(0, this.overflowTimer - dt * 2);
    }
  }

  private resolveMerge(idA: number, idB: number): void {
    const idxA = this.balls.findIndex((b) => b.id === idA);
    const idxB = this.balls.findIndex((b) => b.id === idB);
    if (idxA < 0 || idxB < 0) return;

    const a = this.balls[idxA];
    const b = this.balls[idxB];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const oldTier = a.tier;

    // Remove higher index first
    if (idxA > idxB) {
      this.balls.splice(idxA, 1);
      this.balls.splice(idxB, 1);
    } else {
      this.balls.splice(idxB, 1);
      this.balls.splice(idxA, 1);
    }

    this.merges += 1;
    this.combo += 1;
    this.comboTimer = 1.6;

    const nextTier = oldTier + 1;
    const tierDef = SUIKA_TIERS[Math.min(nextTier, SUIKA_TIERS.length - 1)];
    const gained = tierDef.score * Math.min(4, this.combo);
    this.score += gained;
    this.maxTierReached = Math.max(this.maxTierReached, Math.min(nextTier, SUIKA_TIERS.length - 1));

    // Award fish on merges!
    const fishBonus = Math.max(1, Math.floor(oldTier / 2)) + (this.combo >= 3 ? 2 : 0);
    saveStore.addFish(fishBonus);
    saveStore.recordSuika(this.score, this.maxTierReached, 1);

    catAudio.playMerge(oldTier);

    if (nextTier < SUIKA_TIERS.length) {
      this.balls.push({
        id: this.nextId++,
        tier: nextTier,
        x: mx,
        y: my,
        vx: (a.vx + b.vx) * 0.4,
        vy: -90,
        angle: 0,
        angVel: 0,
        age: 1.0,
        popScale: 1.38,
      });
      this.fx.push({
        x: mx,
        y: my,
        radius: tierDef.radius * 1.4,
        color: tierDef.color,
        life: 0.45,
        text: this.combo >= 2 ? `曼波 x${this.combo}! +${gained}` : `+${gained}`,
      });
    } else {
      // Two Hakimi Gods merged!! Mega fireworks!
      saveStore.addFish(30);
      catAudio.playFeverStart();
      this.fx.push({
        x: mx,
        y: my,
        radius: 150,
        color: '#ffd32a',
        life: 0.9,
        text: '👑 SUPER HAKIMI! +30🐟',
      });
    }
    this.renderSidebar();
  }

  private renderSidebar(): void {
    const lang = this.getLang();
    const save = saveStore.get();
    const nextDef = SUIKA_TIERS[this.nextTier];
    const chainHtml = SUIKA_TIERS.map(
      (tr) => `<span class="tier-chip" title="${t(tr.name, lang)}">${tr.emoji}</span>`
    ).join('→');

    this.sideEl.innerHTML = `
      <div class="suika-panel">
        <h2>🟢 ${t(dict.suika.title, lang)}</h2>
        <p class="side-desc">${t(dict.suika.desc, lang)}</p>

        <div class="suika-stats">
          <div class="stat-box">
            <span>${t(dict.suika.score, lang)}</span>
            <strong>${this.score}</strong>
          </div>
          <div class="stat-box">
            <span>${t(dict.suika.best, lang)}</span>
            <strong>${Math.max(save.bestSuikaScore, this.score)}</strong>
          </div>
          <div class="stat-box next-box">
            <span>${t(dict.suika.next, lang)}</span>
            <strong>${nextDef.emoji} ${t(nextDef.name, lang)}</strong>
          </div>
        </div>

        ${this.combo >= 2 ? `<div class="combo-pill">🔥 ${t(dict.suika.combo, lang)} x${this.combo}!</div>` : ''}

        <div class="suika-skills">
          <button class="btn-secondary" data-shake ${this.shakeCooldown > 0 ? 'disabled' : ''}>
            ${t(dict.suika.shakeSkill, lang)} ${this.shakeCooldown > 0 ? `(${Math.ceil(this.shakeCooldown)}s)` : ''}
          </button>
          <button class="btn-secondary ${this.zapMode ? 'is-active' : ''}" data-zap ${save.fish < 20 ? 'disabled' : ''}>
            ${t(dict.suika.laserSkill, lang)}
          </button>
        </div>
        ${this.zapMode ? `<div class="zap-hint">${t(dict.suika.laserActiveHint, lang)}</div>` : ''}

        <button class="btn-primary" data-reset-suika>${t(dict.suika.restart, lang)}</button>

        <div class="tier-chain-box">
          <div class="chain-label">${t(dict.suika.tierGuide, lang)}</div>
          <div class="chain-list">${chainHtml}</div>
        </div>
      </div>
    `;

    this.sideEl.querySelector('[data-shake]')?.addEventListener('click', () => {
      catAudio.unlock();
      this.triggerShakeSkill();
    });
    this.sideEl.querySelector('[data-zap]')?.addEventListener('click', () => {
      catAudio.unlock();
      catAudio.playUiPop();
      this.zapMode = !this.zapMode;
      this.renderSidebar();
    });
    this.sideEl.querySelector('[data-reset-suika]')?.addEventListener('click', () => {
      catAudio.playUiPop();
      this.reset();
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const nowSec = performance.now() / 1000;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.save();
    ctx.translate(this.jarShakeX, this.jarShakeY);

    // Cream arcade backdrop
    ctx.fillStyle = '#fff5d6';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Aim guide line & preview ball
    if (!this.gameOver && !this.zapMode) {
      const curDef = SUIKA_TIERS[this.currentTier];
      ctx.save();
      ctx.strokeStyle = 'rgba(30,27,46,0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.aimX, this.jarY + 18);
      ctx.lineTo(this.aimX, this.jarY + this.jarH);
      ctx.stroke();
      ctx.restore();

      if (this.dropCooldown <= 0.1) {
        this.drawTierBall(ctx, curDef, this.aimX, this.jarY + 22, 0, 1, nowSec);
      }
    }

    // Jar interior
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(this.jarX, this.jarY, this.jarW, this.jarH);

    // Danger line
    const dangerPulse = this.overflowTimer > 0 ? 0.5 + Math.sin(nowSec * 16) * 0.5 : 0.45;
    ctx.strokeStyle = `rgba(255, 71, 87, ${dangerPulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(this.jarX, this.dangerY);
    ctx.lineTo(this.jarX + this.jarW, this.dangerY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Balls
    for (const b of this.balls) {
      const def = SUIKA_TIERS[b.tier];
      this.drawTierBall(ctx, def, b.x, b.y, b.angle, b.popScale, nowSec);
    }

    // Merge effects
    for (const f of this.fx) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life * 2);
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius * (1.2 - f.life), 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1e1b2e';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y - (0.5 - f.life) * 40);
      ctx.fillStyle = '#ffd32a';
      ctx.fillText(f.text, f.x, f.y - (0.5 - f.life) * 40);
      ctx.restore();
    }

    // Jar U-shaped thick neo-brutalist walls
    ctx.strokeStyle = '#1e1b2e';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(this.jarX, this.jarY);
    ctx.lineTo(this.jarX, this.jarY + this.jarH);
    ctx.lineTo(this.jarX + this.jarW, this.jarY + this.jarH);
    ctx.lineTo(this.jarX + this.jarW, this.jarY);
    ctx.stroke();
    ctx.restore();

    // Game over banner
    if (this.gameOver) {
      ctx.fillStyle = 'rgba(30, 27, 46, 0.72)';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.fillStyle = '#ffd32a';
      ctx.font = '900 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t(dict.suika.gameOver, this.getLang()), this.canvas.width / 2, this.canvas.height / 2 - 14);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillText(`Score: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 24);
    }

    ctx.restore();
  }

  private drawTierBall(
    ctx: CanvasRenderingContext2D,
    def: SuikaTier,
    x: number,
    y: number,
    angle: number,
    scale: number,
    nowSec: number
  ): void {
    const r = def.radius * scale;
    if (def.catIndex !== undefined) {
      const cat: CatDef = CATS[def.catIndex] ?? CATS[0];
      drawCat(ctx, cat, {
        x,
        y,
        radius: r * 0.96,
        rotation: angle,
        expression: def.tier === 10 ? 'happy' : def.tier === 7 ? 'shock' : 'idle',
        time: nowSec,
        fever: def.tier === 10,
      });
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = def.color;
    ctx.strokeStyle = '#1e1b2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `${Math.round(r * 1.15)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.emoji, 0, 2);
    ctx.restore();
  }
}
