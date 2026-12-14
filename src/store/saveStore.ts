import { CATS } from '../data/cats';
import type { Lang, SaveData } from '../types';

const STORAGE_KEY = 'memeow_hakimi_save_v1';

const DEFAULT_SAVE: SaveData = {
  fish: 50,
  totalFishEarned: 50,
  selectedCatId: 'orange',
  unlockedCats: ['orange'],
  bestSurvivorsTime: 0,
  bestSurvivorsKills: 0,
  bestSuikaScore: 0,
  bestSuikaTier: 0,
  totalMerges: 0,
  totalBeatsPlayed: 0,
  lang: 'zh',
  muted: false,
  volume: 0.7,
  konamiUnlocked: false,
};

type Listener = (data: SaveData) => void;

class SaveStore {
  private data: SaveData;
  private listeners = new Set<Listener>();

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, unlockedCats: [...DEFAULT_SAVE.unlockedCats] };
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const validIds = new Set(CATS.map((c) => c.id));
      const unlocked = Array.isArray(parsed.unlockedCats)
        ? parsed.unlockedCats.filter((id) => validIds.has(id))
        : ['orange'];
      if (!unlocked.includes('orange')) unlocked.unshift('orange');
      const selectedCatId =
        parsed.selectedCatId && unlocked.includes(parsed.selectedCatId)
          ? parsed.selectedCatId
          : 'orange';

      return {
        ...DEFAULT_SAVE,
        ...parsed,
        unlockedCats: unlocked,
        selectedCatId,
        fish: Math.max(0, Number(parsed.fish ?? DEFAULT_SAVE.fish) || 0),
        volume: Math.min(1, Math.max(0, Number(parsed.volume ?? DEFAULT_SAVE.volume))),
        lang: parsed.lang === 'en' ? 'en' : 'zh',
      };
    } catch {
      return { ...DEFAULT_SAVE, unlockedCats: [...DEFAULT_SAVE.unlockedCats] };
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors in private mode
    }
    this.listeners.forEach((fn) => fn(this.get()));
  }

  get(): SaveData {
    return { ...this.data, unlockedCats: [...this.data.unlockedCats] };
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  addFish(amount: number): void {
    const clean = Math.max(0, Math.floor(amount));
    if (clean <= 0) return;
    this.data.fish += clean;
    this.data.totalFishEarned += clean;
    this.persist();
  }

  spendFish(amount: number): boolean {
    const clean = Math.max(0, Math.floor(amount));
    if (this.data.fish < clean) return false;
    this.data.fish -= clean;
    this.persist();
    return true;
  }

  selectCat(catId: string): boolean {
    if (!this.data.unlockedCats.includes(catId)) return false;
    this.data.selectedCatId = catId;
    this.persist();
    return true;
  }

  unlockCat(catId: string): boolean {
    if (this.data.unlockedCats.includes(catId)) return true;
    const cat = CATS.find((c) => c.id === catId);
    if (!cat) return false;
    if (!this.spendFish(cat.cost)) return false;
    this.data.unlockedCats.push(catId);
    this.data.selectedCatId = catId;
    this.persist();
    return true;
  }

  triggerKonami(): boolean {
    if (this.data.konamiUnlocked && this.data.unlockedCats.includes('golden')) {
      return false;
    }
    this.data.konamiUnlocked = true;
    if (!this.data.unlockedCats.includes('golden')) {
      this.data.unlockedCats.push('golden');
    }
    this.data.selectedCatId = 'golden';
    this.data.fish += 888;
    this.data.totalFishEarned += 888;
    this.persist();
    return true;
  }

  recordSurvivorsRun(timeSec: number, kills: number): void {
    let changed = false;
    if (timeSec > this.data.bestSurvivorsTime) {
      this.data.bestSurvivorsTime = Math.floor(timeSec);
      changed = true;
    }
    if (kills > this.data.bestSurvivorsKills) {
      this.data.bestSurvivorsKills = kills;
      changed = true;
    }
    if (changed) this.persist();
  }

  recordSuika(score: number, maxTier: number, merges: number): void {
    this.data.totalMerges += merges;
    if (score > this.data.bestSuikaScore) {
      this.data.bestSuikaScore = score;
    }
    if (maxTier > this.data.bestSuikaTier) {
      this.data.bestSuikaTier = maxTier;
    }
    this.persist();
  }

  incrementBeatsPlayed(): void {
    this.data.totalBeatsPlayed += 1;
    this.persist();
  }

  setLang(lang: Lang): void {
    this.data.lang = lang;
    this.persist();
  }

  setMuted(muted: boolean): void {
    this.data.muted = muted;
    this.persist();
  }

  setVolume(volume: number): void {
    this.data.volume = Math.min(1, Math.max(0, volume));
    this.persist();
  }
}

export const saveStore = new SaveStore();
