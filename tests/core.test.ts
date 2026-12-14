import { describe, expect, it } from 'vitest';
import { BEAT_PRESETS, decodeBeatState, encodeBeatState } from '../src/audio/beatCodec';
import { noteIndexToFreq } from '../src/audio/catAudio';
import { CATS, getCatById } from '../src/data/cats';
import { SUIKA_TIERS } from '../src/games/suika';
import { saveStore } from '../src/store/saveStore';

describe('Memeow core systems', () => {
  it('defines 12 unique playable cats with valid stats', () => {
    expect(CATS).toHaveLength(12);
    const ids = new Set(CATS.map((c) => c.id));
    expect(ids.size).toBe(12);
    expect(getCatById('nonexistent').id).toBe('orange');
    for (const cat of CATS) {
      expect(cat.stats.speedMult).toBeGreaterThan(0);
      expect(cat.stats.damageMult).toBeGreaterThan(0);
      expect(cat.stats.pitchFactor).toBeGreaterThan(0);
    }
  });

  it('round-trips beat presets cleanly via URL codec', () => {
    const p = BEAT_PRESETS[1];
    const encoded = encodeBeatState({
      bpm: p.bpm,
      voiceMode: p.voiceMode,
      lead: p.lead,
      bass: p.bass,
      kick: p.kick,
      snare: p.snare,
      mambo: p.mambo,
    });
    const decoded = decodeBeatState(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.bpm).toBe(p.bpm);
    expect(decoded?.voiceMode).toBe(p.voiceMode);
    expect(decoded?.lead).toEqual(p.lead);
    expect(decoded?.mambo).toEqual(p.mambo);
    expect(decodeBeatState('not-valid-base64!!!')).toBeNull();
  });

  it('computes monotonically rising pentatonic frequencies', () => {
    const freqs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => noteIndexToFreq(i, 60, 1));
    for (let i = 1; i < freqs.length; i++) {
      expect(freqs[i]).toBeGreaterThan(freqs[i - 1]);
    }
  });

  it('has strictly increasing Suika radii and scores', () => {
    expect(SUIKA_TIERS).toHaveLength(11);
    for (let i = 1; i < SUIKA_TIERS.length; i++) {
      expect(SUIKA_TIERS[i].radius).toBeGreaterThan(SUIKA_TIERS[i - 1].radius);
      expect(SUIKA_TIERS[i].score).toBeGreaterThan(SUIKA_TIERS[i - 1].score);
    }
  });

  it('handles fish economy, cat unlocking, and Konami unlock', () => {
    const before = saveStore.get();
    expect(before.unlockedCats).toContain('orange');
    expect(saveStore.unlockCat('golden')).toBe(false);

    saveStore.addFish(100);
    expect(saveStore.unlockCat('mungbean')).toBe(true);
    expect(saveStore.get().selectedCatId).toBe('mungbean');

    expect(saveStore.triggerKonami()).toBe(true);
    expect(saveStore.get().unlockedCats).toContain('golden');
    expect(saveStore.get().selectedCatId).toBe('golden');
  });
});
