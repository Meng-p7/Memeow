import { catAudio } from '../audio/catAudio';
import { CATS } from '../data/cats';
import { dict, t } from '../i18n';
import { drawCat } from '../render/catRenderer';
import { saveStore } from '../store/saveStore';
import type { CatDef } from '../types';

export class CatDexModal {
  private backdrop: HTMLElement;
  private onChanged: () => void;

  constructor(onChanged: () => void) {
    this.onChanged = onChanged;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'dex-backdrop';
    this.backdrop.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (target === this.backdrop || target?.closest('[data-close-dex]')) {
        catAudio.playUiPop();
        this.close();
        return;
      }
      const equipBtn = target?.closest<HTMLElement>('[data-equip]');
      if (equipBtn) {
        const id = equipBtn.dataset.equip!;
        const cat = CATS.find((c) => c.id === id);
        if (cat && saveStore.selectCat(id)) {
          catAudio.setCatPitchFactor(cat.stats.pitchFactor);
          catAudio.playMeow(540 * cat.stats.pitchFactor, 0.2, 'meow');
          this.onChanged();
          this.render();
        }
        return;
      }
      const unlockBtn = target?.closest<HTMLElement>('[data-unlock]');
      if (unlockBtn) {
        const id = unlockBtn.dataset.unlock!;
        const cat = CATS.find((c) => c.id === id);
        if (!cat) return;
        const lang = saveStore.get().lang;
        if (saveStore.unlockCat(id)) {
          catAudio.setCatPitchFactor(cat.stats.pitchFactor);
          catAudio.playMambo();
          this.onChanged();
          this.render();
        } else {
          catAudio.playHa();
          window.dispatchEvent(
            new CustomEvent('memeow-toast', { detail: t(dict.dex.notEnoughFish, lang) })
          );
        }
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.backdrop.classList.contains('open')) {
        this.close();
      }
    });
    document.body.appendChild(this.backdrop);
  }

  open(): void {
    this.render();
    this.backdrop.classList.add('open');
  }

  close(): void {
    this.backdrop.classList.remove('open');
  }

  private render(): void {
    const save = saveStore.get();
    const lang = save.lang;

    const cards = CATS.map((cat) => {
      const unlocked = save.unlockedCats.includes(cat.id);
      const equipped = save.selectedCatId === cat.id;
      const canAfford = save.fish >= cat.cost;

      let actionHtml = '';
      if (equipped) {
        actionHtml = `<button class="btn-equipped" disabled>${t(dict.dex.equipped, lang)}</button>`;
      } else if (unlocked) {
        actionHtml = `<button class="btn-primary" data-equip="${cat.id}">${t(dict.dex.equip, lang)}</button>`;
      } else {
        actionHtml = `<button class="btn-unlock ${canAfford ? '' : 'locked'}" data-unlock="${cat.id}">
          🐟 ${cat.cost} · ${t(dict.dex.unlockFor, lang)}
        </button>`;
      }

      return `
        <div class="dex-card ${unlocked ? 'is-unlocked' : 'is-locked'} ${equipped ? 'is-equipped' : ''}">
          <canvas class="dex-preview" width="110" height="100" data-cat-canvas="${cat.id}"></canvas>
          <div class="dex-info">
            <div class="dex-name-row">
              <strong>${t(cat.name, lang)}</strong>
              <span class="dex-title-tag">${t(cat.title, lang)}</span>
            </div>
            <p class="dex-lore">${t(cat.lore, lang)}</p>
            <div class="dex-perk">${t(cat.perkText, lang)}</div>
            ${!unlocked && cat.secretHint ? `<div class="dex-secret">${t(cat.secretHint, lang)}</div>` : ''}
            <div class="dex-action">${actionHtml}</div>
          </div>
        </div>
      `;
    }).join('');

    this.backdrop.innerHTML = `
      <div class="dex-modal">
        <div class="dex-header">
          <div>
            <h2>${t(dict.dex.title, lang)} (${save.unlockedCats.length}/${CATS.length})</h2>
            <p>${t(dict.dex.subtitle, lang)}</p>
          </div>
          <div class="dex-header-right">
            <span class="hud-pill fish">🐟 ${save.fish}</span>
            <button class="btn-secondary" data-close-dex>${t(dict.dex.close, lang)}</button>
          </div>
        </div>
        <div class="dex-grid">${cards}</div>
      </div>
    `;

    // Render crisp procedural cat avatars into each preview canvas
    this.backdrop.querySelectorAll<HTMLCanvasElement>('[data-cat-canvas]').forEach((cv) => {
      const cat = CATS.find((c) => c.id === cv.dataset.catCanvas) as CatDef;
      const ctx = cv.getContext('2d')!;
      const unlocked = save.unlockedCats.includes(cat.id);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (!unlocked) ctx.filter = 'grayscale(0.75) opacity(0.78)';
      drawCat(ctx, cat, {
        x: cv.width / 2,
        y: cv.height / 2 + 6,
        radius: 34,
        expression: cat.id === 'crycat' ? 'shock' : unlocked ? 'happy' : 'idle',
        time: 0.4,
        fever: cat.id === 'golden' && unlocked,
      });
    });
  }
}
