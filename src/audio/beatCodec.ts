import type { BeatPreset, VoiceMode } from '../types';

export interface BeatState {
  bpm: number;
  voiceMode: VoiceMode;
  lead: number[];   // length 16, values -1..7
  bass: number[];   // length 16, 0|1
  kick: number[];   // length 16, 0|1
  snare: number[];  // length 16, 0|1
  mambo: number[];  // length 16, 0|1
}

export const BEAT_PRESETS: BeatPreset[] = [
  {
    id: 'hakimi',
    name: { zh: '🎵 哈基米进行曲', en: '🎵 Hakimi March' },
    bpm: 128,
    voiceMode: 'meow',
    lead: [4, -1, 4, -1, 5, -1, 4, 2, -1, 0, 2, -1, 4, -1, 5, -1],
    bass: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    mambo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
  },
  {
    id: 'mambo',
    name: { zh: '⚡ 曼波电音暴走', en: '⚡ Mambo Hyperpop' },
    bpm: 146,
    voiceMode: 'chip',
    lead: [7, -1, 5, 7, 4, -1, 5, 4, 2, -1, 4, 5, 7, 5, 4, 2],
    bass: [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1],
    kick: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1],
    mambo: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
  },
  {
    id: 'lofi',
    name: { zh: '🫘 南北绿豆 Lo-Fi', en: '🫘 Mung Bean Chill' },
    bpm: 94,
    voiceMode: 'choir',
    lead: [2, -1, -1, 4, -1, 5, -1, -1, 4, -1, 2, -1, 0, -1, -1, -1],
    bass: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    mambo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  },
  {
    id: 'rave',
    name: { zh: '🔥 鬼畜猫薄荷派对', en: '🔥 Catnip Rave' },
    bpm: 162,
    voiceMode: 'robot',
    lead: [0, 4, 7, 4, 0, 4, 7, 5, 2, 5, 7, 5, 4, 7, 5, 2],
    bass: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1],
    mambo: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
  },
];

const VALID_VOICES: VoiceMode[] = ['meow', 'chip', 'robot', 'choir'];

export function encodeBeatState(state: BeatState): string {
  const payload = {
    b: Math.round(state.bpm),
    v: state.voiceMode,
    l: state.lead.slice(0, 16),
    s: state.bass.slice(0, 16),
    k: state.kick.slice(0, 16),
    n: state.snare.slice(0, 16),
    m: state.mambo.slice(0, 16),
  };
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeBeatState(encoded: string): BeatState | null {
  try {
    const json = decodeURIComponent(escape(atob(encoded)));
    const p = JSON.parse(json) as Partial<{
      b: number;
      v: VoiceMode;
      l: number[];
      s: number[];
      k: number[];
      n: number[];
      m: number[];
    }>;
    if (!Array.isArray(p.l) || p.l.length !== 16) return null;
    const normBin = (arr?: number[]) =>
      Array.from({ length: 16 }, (_, i) => (arr?.[i] ? 1 : 0));
    return {
      bpm: Math.max(60, Math.min(200, Number(p.b) || 128)),
      voiceMode: VALID_VOICES.includes(p.v as VoiceMode) ? (p.v as VoiceMode) : 'meow',
      lead: Array.from({ length: 16 }, (_, i) => {
        const val = Number(p.l?.[i] ?? -1);
        return Number.isInteger(val) && val >= -1 && val <= 7 ? val : -1;
      }),
      bass: normBin(p.s),
      kick: normBin(p.k),
      snare: normBin(p.n),
      mambo: normBin(p.m),
    };
  } catch {
    return null;
  }
}
