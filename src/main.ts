import './styles/main.css';
import { catAudio } from './audio/catAudio';
import { getCatById } from './data/cats';
import { BongoDjGame } from './games/bongoDj';
import { SuikaGame } from './games/suika';
import { SurvivorsGame } from './games/survivors';
import { dict, t } from './i18n';
import { drawCat } from './render/catRenderer';
import { saveStore } from './store/saveStore';
import type { CatExpression, GameMode } from './types';
import { CatDexModal } from './ui/catDexModal';

const KONAMI = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
];

class MemeowApp {
  private root: HTMLElement;
  private navEl!: HTMLElement;
  private stageEl!: HTMLElement;
  private toastEl!: HTMLElement;

  private mode: GameMode = 'survivors';
  private survivors?: SurvivorsGame;
  private suika?: SuikaGame;
  private dj?: BongoDjGame;
  private dexModal: CatDexModal;

  private mascotExpr: CatExpression = 'happy';
  private mascotClicks = 0;
  private konamiIndex = 0;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <header class="top-nav" data-nav></header>
      <main data-stage></main>
      <div class="memeow-toast" data-toast></div>
    `;
    this.navEl = this.root.querySelector('[data-nav]')!;
    this.stageEl = this.root.querySelector('[data-stage]')!;
    this.toastEl = this.root.querySelector('[data-toast]')!;

    const initSave = saveStore.get();
    catAudio.setMuted(initSave.muted);
    catAudio.setVolume(initSave.volume);
    catAudio.setCatPitchFactor(getCatById(initSave.selectedCatId).stats.pitchFactor);

    this.dexModal = new CatDexModal(() => {
      this.renderNav();
      this.drawMascot();
    });

    if (window.location.hash.startsWith('#beat=')) {
      this.mode = 'dj';
    }

    saveStore.subscribe(() => this.renderNav());
    window.addEventListener('memeow-toast', (e) => {
      const msg = (e as CustomEvent<string>).detail;
      if (msg) this.showToast(msg);
    });
    window.addEventListener('keydown', (e) => this.handleKonami(e));

    // Single delegated click listener on top-nav so re-renders never drop clicks
    this.navEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (target.closest('[data-mascot-tap]')) {
        catAudio.unlock();
        this.mascotClicks += 1;
        const expressions: CatExpression[] = ['happy', 'sing', 'hiss', 'shock', 'cool'];
        this.mascotExpr = expressions[this.mascotClicks % expressions.length];
        if (this.mascotClicks % 5 === 0) {
          catAudio.playMambo();
          this.showToast('⚡ 曼波~！MAMBO!');
        } else {
          catAudio.playMeow(480 + (this.mascotClicks % 6) * 55, 0.2, 'meow');
        }
        this.drawMascot();
        return;
      }

      const modeBtn = target.closest<HTMLElement>('[data-mode]');
      if (modeBtn?.dataset.mode) {
        catAudio.unlock();
        catAudio.playUiPop();
        this.switchMode(modeBtn.dataset.mode as GameMode);
        return;
      }

      if (target.closest('[data-open-dex]')) {
        catAudio.unlock();
        catAudio.playUiPop();
        this.dexModal.open();
        return;
      }

      if (target.closest('[data-mute]')) {
        const nextMuted = !saveStore.get().muted;
        saveStore.setMuted(nextMuted);
        catAudio.setMuted(nextMuted);
        return;
      }

      if (target.closest('[data-lang]')) {
        catAudio.playUiPop();
        const nextLang = saveStore.get().lang === 'zh' ? 'en' : 'zh';
        saveStore.setLang(nextLang);
        this.survivors?.refreshLang();
        this.suika?.refreshLang();
        this.dj?.refreshLang();
      }
    });

    this.renderNav();
    this.switchMode(this.mode);
  }

  private handleKonami(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    if (key === KONAMI[this.konamiIndex]) {
      this.konamiIndex += 1;
      if (this.konamiIndex === KONAMI.length) {
        this.konamiIndex = 0;
        catAudio.unlock();
        if (saveStore.triggerKonami()) {
          catAudio.playFeverStart();
          this.showToast(t(dict.nav.secretUnlocked, saveStore.get().lang));
          this.renderNav();
        } else {
          catAudio.playMambo();
        }
      }
    } else {
      this.konamiIndex = key === KONAMI[0] ? 1 : 0;
    }
  }

  private showToast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, 2800);
  }

  private renderNav(): void {
    const save = saveStore.get();
    const lang = save.lang;
    const cat = getCatById(save.selectedCatId);

    this.navEl.innerHTML = `
      <div class="brand-box" data-mascot-tap title="Pet the Hakimi!">
        <canvas class="brand-mascot" width="60" height="56"></canvas>
        <div class="brand-text">
          <h1>${t(dict.appTitle, lang)}</h1>
          <p>${t(dict.subtitle, lang)}</p>
        </div>
      </div>

      <nav class="mode-tabs">
        <button class="mode-tab ${this.mode === 'survivors' ? 'active' : ''}" data-mode="survivors">${t(dict.modes.survivors, lang)}</button>
        <button class="mode-tab ${this.mode === 'suika' ? 'active' : ''}" data-mode="suika">${t(dict.modes.suika, lang)}</button>
        <button class="mode-tab ${this.mode === 'dj' ? 'active' : ''}" data-mode="dj">${t(dict.modes.dj, lang)}</button>
      </nav>

      <div class="nav-utils">
        <button class="btn-secondary" data-open-dex>
          ${t(dict.nav.catDex, lang)} (${t(cat.name, lang)})
        </button>
        <span class="hud-pill fish">🐟 ${save.fish}</span>
        <button class="btn-secondary" data-mute>
          ${save.muted ? t(dict.nav.soundOff, lang) : t(dict.nav.soundOn, lang)}
        </button>
        <button class="btn-secondary" data-lang>${t(dict.nav.langToggle, lang)}</button>
      </div>
    `;

    this.drawMascot();
  }

  private drawMascot(): void {
    const cv = this.navEl.querySelector<HTMLCanvasElement>('.brand-mascot');
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const cat = getCatById(saveStore.get().selectedCatId);
    ctx.clearRect(0, 0, cv.width, cv.height);
    drawCat(ctx, cat, {
      x: cv.width / 2,
      y: cv.height / 2 + 4,
      radius: 20,
      expression: this.mascotExpr,
      time: performance.now() / 1000,
    });
  }

  private switchMode(next: GameMode): void {
    this.survivors?.unmount();
    this.suika?.unmount();
    this.dj?.unmount();

    this.mode = next;
    this.stageEl.innerHTML = '';
    const container = document.createElement('div');
    this.stageEl.appendChild(container);

    if (next === 'survivors') {
      this.survivors = new SurvivorsGame(container);
      this.survivors.mount();
    } else if (next === 'suika') {
      this.suika = new SuikaGame(container);
      this.suika.mount();
    } else {
      this.dj = new BongoDjGame(container);
      this.dj.mount();
    }

    this.renderNav();
  }
}

const appRoot = document.getElementById('app');
if (appRoot) {
  new MemeowApp(appRoot);
}
