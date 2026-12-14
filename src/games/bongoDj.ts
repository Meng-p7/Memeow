import { BEAT_PRESETS, decodeBeatState, encodeBeatState, type BeatState } from '../audio/beatCodec';
import { catAudio, noteIndexToFreq } from '../audio/catAudio';
import { getCatById } from '../data/cats';
import { dict, MEME_CAPTIONS, t } from '../i18n';
import { drawCat } from '../render/catRenderer';
import { saveStore } from '../store/saveStore';
import type { CatExpression, Lang, VoiceMode } from '../types';

const NOTE_LABELS = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5'];
const KEY_MAP_PIANO = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k'];

interface PopNote {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

export class BongoDjGame {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private controlsEl: HTMLElement;

  private active = false;
  private rafId: number | null = null;
  private lastTs = 0;

  private state: BeatState;
  private playing = false;
  private currentStep = -1;

  // Stage animation state
  private leftPaw = 0;
  private rightPaw = 0;
  private nextPawLeft = true;
  private catExpr: CatExpression = 'idle';
  private exprTimer = 0;
  private bounce = 0;
  private popNotes: PopNote[] = [];

  // Meme studio inputs
  private topCaption = '哈基米 哈基米';
  private bottomCaption = '南北绿豆 曼波！';
  private memeExpr: CatExpression = 'happy';

  constructor(root: HTMLElement) {
    this.root = root;
    const preset = BEAT_PRESETS[0];
    this.state = {
      bpm: preset.bpm,
      voiceMode: preset.voiceMode,
      lead: [...preset.lead],
      bass: [...preset.bass],
      kick: [...preset.kick],
      snare: [...preset.snare],
      mambo: [...preset.mambo],
    };

    // Check URL hash for shared beat
    if (window.location.hash.startsWith('#beat=')) {
      const decoded = decodeBeatState(window.location.hash.slice(6));
      if (decoded) this.state = decoded;
    }

    this.root.innerHTML = `
      <div class="dj-layout">
        <div class="dj-stage-col">
          <div class="dj-canvas-card">
            <canvas class="dj-canvas" width="540" height="360"></canvas>
          </div>
          <div class="dj-pads-card" data-pads></div>
        </div>
        <div class="dj-seq-col" data-controls></div>
      </div>
    `;
    this.canvas = this.root.querySelector('canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.controlsEl = this.root.querySelector('[data-controls]')!;

    this.bindKeyboard();
    this.renderPads();
    this.renderControls();
  }

  private getLang(): Lang {
    return saveStore.get().lang;
  }

  mount(): void {
    this.active = true;
    this.renderPads();
    this.renderControls();
    this.startLoop();
  }

  unmount(): void {
    this.active = false;
    this.stopSequencer();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  refreshLang(): void {
    this.renderPads();
    this.renderControls();
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.repeat) return;

      const k = e.key.toLowerCase();
      const noteIdx = KEY_MAP_PIANO.indexOf(k);
      if (noteIdx >= 0) {
        catAudio.unlock();
        this.triggerNote(noteIdx);
        return;
      }

      if (k === 'z') {
        catAudio.unlock();
        this.triggerDrum('kick');
      } else if (k === 'x') {
        catAudio.unlock();
        this.triggerDrum('snare');
      } else if (k === 'c') {
        catAudio.unlock();
        this.triggerDrum('ha');
      } else if (k === 'v') {
        catAudio.unlock();
        this.triggerDrum('mambo');
      }
    });
  }

  private triggerNote(noteIdx: number): void {
    const cat = getCatById(saveStore.get().selectedCatId);
    const freq = noteIndexToFreq(noteIdx, 60, cat.stats.pitchFactor);
    catAudio.playMeow(freq, 0.24, this.state.voiceMode);
    this.slamPaw('sing', NOTE_LABELS[noteIdx], '#ff6b9d');
    saveStore.incrementBeatsPlayed();
  }

  private triggerDrum(kind: 'kick' | 'snare' | 'ha' | 'mambo'): void {
    if (kind === 'kick') {
      catAudio.playKick();
      this.slamPaw('happy', 'BONGO!', '#ffd32a');
    } else if (kind === 'snare') {
      catAudio.playSnare();
      this.slamPaw('cool', 'SNAP!', '#48dbfb');
    } else if (kind === 'ha') {
      catAudio.playHa();
      this.slamPaw('hiss', '哈——！', '#ff4757');
    } else {
      catAudio.playMambo();
      this.slamPaw('shock', '曼波~!', '#2ed573');
    }
  }

  private slamPaw(expr: CatExpression, label: string, color: string): void {
    if (this.nextPawLeft) this.leftPaw = 1;
    else this.rightPaw = 1;
    this.nextPawLeft = !this.nextPawLeft;
    this.bounce = 1;
    this.catExpr = expr;
    this.exprTimer = 0.32;
    this.popNotes.push({
      x: 150 + Math.random() * 240,
      y: 120 + Math.random() * 40,
      vy: -65,
      text: `♪ ${label}`,
      color,
      life: 0.8,
    });
  }

  private toggleSequencer(): void {
    catAudio.unlock();
    if (this.playing) {
      this.stopSequencer();
    } else {
      this.playing = true;
      const cat = getCatById(saveStore.get().selectedCatId);
      catAudio.setCatPitchFactor(cat.stats.pitchFactor);
      catAudio.startCustomSequencer(this.state.bpm, (step, time) => {
        this.currentStep = step;
        if (this.state.kick[step]) {
          catAudio.playKick(time);
        }
        if (this.state.snare[step]) {
          catAudio.playSnare(time);
        }
        if (this.state.bass[step]) {
          const bassFreq = noteIndexToFreq(step % 4 === 0 ? 0 : 3, 45, 1);
          catAudio.playBass(bassFreq, 0.16, time, 0.25);
        }
        const leadNote = this.state.lead[step];
        if (leadNote >= 0) {
          const freq = noteIndexToFreq(leadNote, 60, cat.stats.pitchFactor);
          catAudio.playMeow(freq, 0.18, this.state.voiceMode, time, 0.24);
        }
        if (this.state.mambo[step]) {
          catAudio.playMambo(time);
        }

        // Schedule visual step highlight
        window.setTimeout(() => {
          if (!this.active || !this.playing) return;
          if (this.state.kick[step] || leadNote >= 0 || this.state.mambo[step]) {
            this.slamPaw(
              this.state.mambo[step] ? 'shock' : leadNote >= 0 ? 'sing' : 'happy',
              this.state.mambo[step] ? '曼波!' : leadNote >= 0 ? NOTE_LABELS[leadNote] : '🥁',
              this.state.mambo[step] ? '#2ed573' : '#ff6b9d'
            );
          }
          this.highlightStepColumn(step);
        }, 10);
      });
    }
    this.renderControls();
  }

  private stopSequencer(): void {
    this.playing = false;
    this.currentStep = -1;
    catAudio.stopSequencer();
    this.highlightStepColumn(-1);
    this.renderControls();
  }

  private highlightStepColumn(step: number): void {
    this.controlsEl.querySelectorAll<HTMLElement>('[data-step]').forEach((el) => {
      el.classList.toggle('is-current', Number(el.dataset.step) === step);
    });
  }

  private renderPads(): void {
    const padsEl = this.root.querySelector('[data-pads]')!;
    const pianoBtns = NOTE_LABELS.map(
      (lbl, idx) => `
      <button class="synth-pad" data-note="${idx}">
        <span class="pad-key">${KEY_MAP_PIANO[idx].toUpperCase()}</span>
        <span class="pad-note">${lbl}</span>
      </button>`
    ).join('');

    padsEl.innerHTML = `
      <div class="pads-row">${pianoBtns}</div>
      <div class="pads-drums">
        <button class="drum-pad kick" data-drum="kick">🥁 Kick [Z]</button>
        <button class="drum-pad snare" data-drum="snare">💥 Snare [X]</button>
        <button class="drum-pad ha" data-drum="ha">💨 哈!! [C]</button>
        <button class="drum-pad mambo" data-drum="mambo">⚡ 曼波! [V]</button>
      </div>
    `;

    padsEl.querySelectorAll<HTMLElement>('[data-note]').forEach((btn) => {
      btn.addEventListener('pointerdown', () => {
        catAudio.unlock();
        this.triggerNote(Number(btn.dataset.note));
      });
    });
    padsEl.querySelectorAll<HTMLElement>('[data-drum]').forEach((btn) => {
      btn.addEventListener('pointerdown', () => {
        catAudio.unlock();
        this.triggerDrum(btn.dataset.drum as 'kick' | 'snare' | 'ha' | 'mambo');
      });
    });
  }

  private renderControls(): void {
    const lang = this.getLang();
    const presetsHtml = BEAT_PRESETS.map(
      (p) => `<button class="chip-btn" data-preset="${p.id}">${t(p.name, lang)}</button>`
    ).join('');

    const voiceOpts: Array<{ id: VoiceMode; label: string }> = [
      { id: 'meow', label: '🐱 Meow' },
      { id: 'chip', label: '👾 8-Bit' },
      { id: 'robot', label: '🤖 Robot' },
      { id: 'choir', label: '👼 Choir' },
    ];

    const renderBinaryRow = (track: 'bass' | 'kick' | 'snare' | 'mambo', label: string) => {
      const cells = this.state[track]
        .map(
          (val, idx) =>
            `<button class="seq-cell ${val ? 'on' : ''} ${idx % 4 === 0 ? 'beat-head' : ''}" data-track="${track}" data-step="${idx}"></button>`
        )
        .join('');
      return `<div class="seq-row"><span class="seq-label">${label}</span><div class="seq-cells">${cells}</div></div>`;
    };

    const leadCells = this.state.lead
      .map(
        (val, idx) =>
          `<button class="seq-cell lead ${val >= 0 ? 'on' : ''} ${idx % 4 === 0 ? 'beat-head' : ''}" data-track="lead" data-step="${idx}">${val >= 0 ? NOTE_LABELS[val] : ''}</button>`
      )
      .join('');

    this.controlsEl.innerHTML = `
      <div class="dj-panel">
        <div class="dj-header">
          <h2>🎹 ${t(dict.dj.title, lang)}</h2>
          <p class="side-desc">${t(dict.dj.playHint, lang)}</p>
        </div>

        <div class="dj-transport">
          <button class="btn-primary" data-play-toggle>${this.playing ? t(dict.dj.stop, lang) : t(dict.dj.play, lang)}</button>
          <label class="bpm-control">
            <span>BPM <strong>${this.state.bpm}</strong></span>
            <input type="range" min="80" max="180" value="${this.state.bpm}" data-bpm />
          </label>
          <select class="voice-select" data-voice>
            ${voiceOpts.map((v) => `<option value="${v.id}" ${this.state.voiceMode === v.id ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
        </div>

        <div class="preset-strip">
          <span>${t(dict.dj.presets, lang)}:</span>
          ${presetsHtml}
        </div>

        <div class="seq-grid">
          <div class="seq-row"><span class="seq-label">🐱 Meow</span><div class="seq-cells">${leadCells}</div></div>
          ${renderBinaryRow('bass', '🎸 Bass')}
          ${renderBinaryRow('kick', '🥁 Kick')}
          ${renderBinaryRow('snare', '💥 Snare')}
          ${renderBinaryRow('mambo', '⚡ 曼波')}
        </div>

        <div class="dj-actions">
          <button class="btn-secondary" data-rand>${t(dict.dj.randomize, lang)}</button>
          <button class="btn-secondary" data-clear>${t(dict.dj.clear, lang)}</button>
          <button class="btn-secondary" data-share>${t(dict.dj.share, lang)}</button>
        </div>

        <div class="meme-studio">
          <h3>${t(dict.dj.memeCardTitle, lang)}</h3>
          <div class="meme-inputs">
            <input type="text" value="${this.escapeAttr(this.topCaption)}" placeholder="${t(dict.dj.topCaption, lang)}" data-top-cap />
            <input type="text" value="${this.escapeAttr(this.bottomCaption)}" placeholder="${t(dict.dj.bottomCaption, lang)}" data-bot-cap />
          </div>
          <div class="meme-actions">
            <select data-meme-expr>
              <option value="happy" ${this.memeExpr === 'happy' ? 'selected' : ''}>😸 Happy</option>
              <option value="hiss" ${this.memeExpr === 'hiss' ? 'selected' : ''}>😾 Hiss 哈!</option>
              <option value="shock" ${this.memeExpr === 'shock' ? 'selected' : ''}>🙀 Shock</option>
              <option value="sing" ${this.memeExpr === 'sing' ? 'selected' : ''}>🎤 Sing</option>
              <option value="cool" ${this.memeExpr === 'cool' ? 'selected' : ''}>😎 Cool</option>
            </select>
            <button class="btn-secondary" data-rand-meme>${t(dict.dj.randomMeme, lang)}</button>
            <button class="btn-primary" data-export-png>${t(dict.dj.exportPng, lang)}</button>
          </div>
        </div>
      </div>
    `;

    this.controlsEl.querySelector('[data-play-toggle]')?.addEventListener('click', () => this.toggleSequencer());

    const bpmInput = this.controlsEl.querySelector<HTMLInputElement>('[data-bpm]');
    bpmInput?.addEventListener('input', () => {
      this.state.bpm = Number(bpmInput.value);
      catAudio.setBpm(this.state.bpm);
      const strong = this.controlsEl.querySelector('.bpm-control strong');
      if (strong) strong.textContent = String(this.state.bpm);
    });

    const voiceSelect = this.controlsEl.querySelector<HTMLSelectElement>('[data-voice]');
    voiceSelect?.addEventListener('change', () => {
      this.state.voiceMode = voiceSelect.value as VoiceMode;
      this.triggerNote(4);
    });

    this.controlsEl.querySelectorAll<HTMLElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        catAudio.playUiPop();
        const preset = BEAT_PRESETS.find((p) => p.id === btn.dataset.preset);
        if (!preset) return;
        this.state = {
          bpm: preset.bpm,
          voiceMode: preset.voiceMode,
          lead: [...preset.lead],
          bass: [...preset.bass],
          kick: [...preset.kick],
          snare: [...preset.snare],
          mambo: [...preset.mambo],
        };
        catAudio.setBpm(this.state.bpm);
        this.renderControls();
      });
    });

    this.controlsEl.querySelectorAll<HTMLElement>('[data-track]').forEach((cell) => {
      cell.addEventListener('click', () => {
        catAudio.unlock();
        const track = cell.dataset.track as 'lead' | 'bass' | 'kick' | 'snare' | 'mambo';
        const step = Number(cell.dataset.step);
        if (track === 'lead') {
          const cur = this.state.lead[step];
          const next = cur >= 7 ? -1 : cur + 1;
          this.state.lead[step] = next;
          if (next >= 0) this.triggerNote(next);
        } else {
          this.state[track][step] = this.state[track][step] ? 0 : 1;
          catAudio.playUiPop();
        }
        this.renderControls();
        if (this.currentStep >= 0) this.highlightStepColumn(this.currentStep);
      });
    });

    this.controlsEl.querySelector('[data-rand]')?.addEventListener('click', () => {
      catAudio.playMambo();
      for (let i = 0; i < 16; i++) {
        this.state.lead[i] = Math.random() < 0.45 ? Math.floor(Math.random() * 8) : -1;
        this.state.bass[i] = i % 2 === 0 && Math.random() < 0.65 ? 1 : 0;
        this.state.kick[i] = i % 4 === 0 || Math.random() < 0.15 ? 1 : 0;
        this.state.snare[i] = i % 8 === 4 || Math.random() < 0.12 ? 1 : 0;
        this.state.mambo[i] = i === 14 || Math.random() < 0.06 ? 1 : 0;
      }
      this.renderControls();
    });

    this.controlsEl.querySelector('[data-clear]')?.addEventListener('click', () => {
      catAudio.playUiPop();
      this.state.lead.fill(-1);
      this.state.bass.fill(0);
      this.state.kick.fill(0);
      this.state.snare.fill(0);
      this.state.mambo.fill(0);
      this.renderControls();
    });

    this.controlsEl.querySelector('[data-share]')?.addEventListener('click', async () => {
      const encoded = encodeBeatState(this.state);
      const url = `${window.location.origin}${window.location.pathname}#beat=${encoded}`;
      window.location.hash = `beat=${encoded}`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Clipboard fallback ignored
      }
      this.showToast(t(dict.dj.sharedToast, lang));
    });

    const topIn = this.controlsEl.querySelector<HTMLInputElement>('[data-top-cap]');
    const botIn = this.controlsEl.querySelector<HTMLInputElement>('[data-bot-cap]');
    topIn?.addEventListener('input', () => {
      this.topCaption = topIn.value;
    });
    botIn?.addEventListener('input', () => {
      this.bottomCaption = botIn.value;
    });

    const exprSel = this.controlsEl.querySelector<HTMLSelectElement>('[data-meme-expr]');
    exprSel?.addEventListener('change', () => {
      this.memeExpr = exprSel.value as CatExpression;
    });

    this.controlsEl.querySelector('[data-rand-meme]')?.addEventListener('click', () => {
      catAudio.playMeow(580, 0.2, this.state.voiceMode);
      const item = MEME_CAPTIONS[Math.floor(Math.random() * MEME_CAPTIONS.length)];
      this.topCaption = t(item.top, lang);
      this.bottomCaption = t(item.bottom, lang);
      this.renderControls();
    });

    this.controlsEl.querySelector('[data-export-png]')?.addEventListener('click', () => {
      this.exportMemePng();
    });
  }

  private exportMemePng(): void {
    const off = document.createElement('canvas');
    off.width = 600;
    off.height = 600;
    const octx = off.getContext('2d')!;
    const cat = getCatById(saveStore.get().selectedCatId);

    // Vibrant sticker background
    const grad = octx.createLinearGradient(0, 0, 600, 600);
    grad.addColorStop(0, '#ffeaa7');
    grad.addColorStop(1, '#ff9ff3');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, 600, 600);

    // Sunburst rays
    octx.save();
    octx.translate(300, 310);
    octx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 12; i++) {
      octx.rotate(Math.PI / 6);
      octx.beginPath();
      octx.moveTo(0, 0);
      octx.lineTo(-40, -450);
      octx.lineTo(40, -450);
      octx.closePath();
      octx.fill();
    }
    octx.restore();

    drawCat(octx, cat, {
      x: 300,
      y: 310,
      radius: 145,
      expression: this.memeExpr,
      showPaws: true,
      leftPawDown: 0.2,
      rightPawDown: 0.85,
      fever: true,
      time: 0.5,
    });

    // Captions
    octx.textAlign = 'center';
    octx.lineJoin = 'round';
    octx.strokeStyle = '#1e1b2e';
    octx.fillStyle = '#ffffff';
    octx.lineWidth = 10;
    octx.font = '900 44px system-ui, sans-serif';
    octx.strokeText(this.topCaption, 300, 74, 560);
    octx.fillText(this.topCaption, 300, 74, 560);

    octx.font = '900 42px system-ui, sans-serif';
    octx.strokeText(this.bottomCaption, 300, 548, 560);
    octx.fillText(this.bottomCaption, 300, 548, 560);

    octx.font = '700 14px system-ui, sans-serif';
    octx.fillStyle = 'rgba(30,27,46,0.65)';
    octx.fillText('MEMEOW · 哈基米宇宙', 300, 584);

    const link = document.createElement('a');
    link.download = `memeow-${cat.id}-${Date.now()}.png`;
    link.href = off.toDataURL('image/png');
    link.click();
    catAudio.playMambo();
    this.showToast(t(dict.dj.exportedToast, this.getLang()));
  }

  private showToast(msg: string): void {
    window.dispatchEvent(new CustomEvent('memeow-toast', { detail: msg }));
  }

  private escapeAttr(s: string): string {
    return s.replace(/"/g, '&quot;');
  }

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;

      this.leftPaw = Math.max(0, this.leftPaw - dt * 5.2);
      this.rightPaw = Math.max(0, this.rightPaw - dt * 5.2);
      this.bounce = Math.max(0, this.bounce - dt * 6);
      if (this.exprTimer > 0) {
        this.exprTimer -= dt;
        if (this.exprTimer <= 0) this.catExpr = 'idle';
      }
      for (let i = this.popNotes.length - 1; i >= 0; i--) {
        this.popNotes[i].y += this.popNotes[i].vy * dt;
        this.popNotes[i].life -= dt;
        if (this.popNotes[i].life <= 0) this.popNotes.splice(i, 1);
      }

      this.render(now / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private render(nowSec: number): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cat = getCatById(saveStore.get().selectedCatId);

    ctx.clearRect(0, 0, w, h);

    // Club disco stage background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, this.playing ? '#2c1654' : '#ffeaa7');
    bgGrad.addColorStop(1, this.playing ? '#1e1b2e' : '#ffccd5');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Stage floor / DJ table
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e1b2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(24, h - 108, w - 48, 92, 16);
    ctx.fill();
    ctx.stroke();

    // Bongo Drums!
    for (const bx of [w / 2 - 125, w / 2 + 125]) {
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.ellipse(bx, h - 82, 46, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5eb';
      ctx.beginPath();
      ctx.ellipse(bx, h - 86, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Giant Bongo Cat!
    const sq = 1 + this.bounce * 0.1;
    drawCat(ctx, cat, {
      x: w / 2,
      y: h - 168,
      radius: 82,
      expression: this.catExpr,
      time: nowSec,
      squashX: sq,
      squashY: 2 - sq,
      showPaws: true,
      leftPawDown: this.leftPaw,
      rightPawDown: this.rightPaw,
      fever: this.playing,
    });

    // Live caption preview on stage
    ctx.textAlign = 'center';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillStyle = this.playing ? '#ffd32a' : '#1e1b2e';
    ctx.fillText(this.topCaption, w / 2, 32);

    // Floating musical notes
    for (const n of this.popNotes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, n.life * 1.3);
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.strokeStyle = '#1e1b2e';
      ctx.lineWidth = 4;
      ctx.strokeText(n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
      ctx.restore();
    }
  }
}
