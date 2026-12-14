export type Lang = 'zh' | 'en';

export type GameMode = 'survivors' | 'suika' | 'dj';

export type CatExpression =
  | 'idle'
  | 'happy'
  | 'sing'
  | 'hiss'
  | 'shock'
  | 'hurt'
  | 'cool';

export type CatPattern =
  | 'tabby'
  | 'bean'
  | 'mambo'
  | 'cow'
  | 'cry'
  | 'boss'
  | 'honey'
  | 'cloud'
  | 'siamese'
  | 'calico'
  | 'cyber'
  | 'golden';

export type CatHat =
  | 'none'
  | 'leaf'
  | 'headband'
  | 'lightning'
  | 'shades'
  | 'honeyjar'
  | 'crown'
  | 'visor'
  | 'bell'
  | 'halo';

export interface CatStats {
  hpBonus: number;       // flat HP bonus in Survivors
  speedMult: number;     // movement speed multiplier
  damageMult: number;    // attack damage multiplier
  fishMult: number;      // fish drop multiplier
  magnetBonus: number;   // pickup radius bonus
  pitchFactor: number;   // vocal synth pitch multiplier
}

export interface CatDef {
  id: string;
  name: { zh: string; en: string };
  title: { zh: string; en: string };
  lore: { zh: string; en: string };
  perkText: { zh: string; en: string };
  cost: number; // 0 = starter, -1 = secret/achievement or fish unlockable
  secretHint?: { zh: string; en: string };
  primaryColor: string;
  secondaryColor: string;
  bellyColor: string;
  cheekColor: string;
  pattern: CatPattern;
  hat: CatHat;
  stats: CatStats;
}

export interface SaveData {
  fish: number;
  totalFishEarned: number;
  selectedCatId: string;
  unlockedCats: string[];
  bestSurvivorsTime: number;
  bestSurvivorsKills: number;
  bestSuikaScore: number;
  bestSuikaTier: number;
  totalMerges: number;
  totalBeatsPlayed: number;
  lang: Lang;
  muted: boolean;
  volume: number;
  konamiUnlocked: boolean;
}

export interface BeatPreset {
  id: string;
  name: { zh: string; en: string };
  bpm: number;
  voiceMode: VoiceMode;
  /** 5 rows (Meow Lead pitches 0..7 or -1, Bass 0/1, Kick 0/1, Snare 0/1, Mambo 0/1) x 16 steps */
  lead: number[];   // -1 = off, 0..7 = scale note index
  bass: number[];   // 0 or 1
  kick: number[];   // 0 or 1
  snare: number[];  // 0 or 1
  mambo: number[];  // 0 or 1
}

export type VoiceMode = 'meow' | 'chip' | 'robot' | 'choir';
