import type { Lang } from './types';

const dict = {
  appTitle: { zh: 'MEMEOW · 哈基米宇宙', en: 'MEMEOW · Hakimi Universe' },
  subtitle: {
    zh: '南北绿豆 × 节奏幸存者 × 鬼畜合成器',
    en: 'Hakimi Meme Arcade × Beat Survivors × Cat Synth',
  },
  modes: {
    survivors: { zh: '🔥 哈基米大暴走', en: '🔥 Hakimi Survivors' },
    suika: { zh: '🟢 合成大哈基米', en: '🟢 Suika Memeow' },
    dj: { zh: '🎹 鬼畜 Bongo DJ', en: '🎹 Bongo DJ Studio' },
  },
  nav: {
    catDex: { zh: '🐱 哈基米图鉴', en: '🐱 Cat Dex' },
    fishLabel: { zh: '小鱼干', en: 'Fish' },
    soundOn: { zh: '🔊 音效开', en: '🔊 Audio ON' },
    soundOff: { zh: '🔇 已静音', en: '🔇 Muted' },
    langToggle: { zh: 'EN', en: '中文' },
    secretUnlocked: {
      zh: '🌈 触发神秘指令！解锁【黄金哈基米之神】+ 888 小鱼干！',
      en: '🌈 SECRET CODE! Unlocked Golden Hakimi God + 888 Fish!',
    },
  },
  dex: {
    title: { zh: '🐱 哈基米全明星图鉴', en: '🐱 Memeow All-Star Dex' },
    subtitle: {
      zh: '用小鱼干解锁更多魔性猫猫，每位猫猫都有专属被动技能和声线！',
      en: 'Unlock meme cats with Dried Fish! Each brings unique passives & meow pitch.',
    },
    equipped: { zh: '✓ 出战中', en: '✓ Equipped' },
    equip: { zh: '派它出战', en: 'Select Cat' },
    unlockFor: { zh: '解锁', en: 'Unlock' },
    notEnoughFish: { zh: '小鱼干不够！再去暴走一局吧~', en: 'Not enough fish! Play a round!' },
    secretLocked: { zh: '🔒 神秘彩蛋解锁', en: '🔒 Secret Easter Egg' },
    close: { zh: '关闭', en: 'Close' },
  },
  survivors: {
    startTitle: { zh: '哈基米大暴走！', en: 'HAKIMI SURVIVORS!' },
    startDesc: {
      zh: '踩在节拍上移动和冲刺，用【南北绿豆】【哈气冲击波】【天降猫爪】击退偷袭黄瓜、扫地机器人和绝育大魔王！',
      en: 'Move & Dash to the BPM! Blast sneaky cucumbers, rogue Roombas & Dr. Snip-Snip with Mung Beans and Hiss Waves!',
    },
    controlsHint: {
      zh: 'WASD / 方向键 / 鼠标跟随移动 · 空格键【哈气冲刺】(踩拍翻倍伤害！)',
      en: 'WASD / Arrows / Mouse Follow · SPACE for Hiss Dash (2x damage on beat!)',
    },
    mouseFollowOn: { zh: '🖱️ 鼠标跟随: 开', en: '🖱️ Mouse Follow: ON' },
    mouseFollowOff: { zh: '⌨️ 鼠标跟随: 关', en: '⌨️ Mouse Follow: OFF' },
    startBtn: { zh: '⚡ 曼波启动！', en: '⚡ MAMBO START!' },
    resumeBtn: { zh: '继续暴走', en: 'Resume' },
    restartBtn: { zh: '再来一局', en: 'Play Again' },
    feverBanner: { zh: '⚡ 哈基米狂热时刻 · MAMBO FEVER!! ⚡', en: '⚡ HAKIMI MAMBO FEVER!! ⚡' },
    bossIncoming: { zh: '⚠️ 高能预警：大魔王降临！', en: '⚠️ WARNING: BOSS APPROACHING!' },
    levelUpTitle: { zh: '✨ 哈基米进化！选一个梗力强化：', en: '✨ LEVEL UP! Pick a Meme Power:' },
    gameOverTitle: { zh: '😿 哈基米累趴了...', en: '😿 Memeow Wiped Out...' },
    victoryTitle: { zh: '👑 称霸猫猫星球！', en: '👑 HAKIMI CHAMPION!' },
    time: { zh: '存活时间', en: 'Time' },
    kills: { zh: '击退天敌', en: 'Defeated' },
    level: { zh: '等级', en: 'LV' },
    fishEarned: { zh: '收获小鱼干', en: 'Fish Earned' },
    bestRecord: { zh: '最佳纪录', en: 'Best' },
    synergyTag: { zh: '★ 黄金联动进化！', en: '★ SYNERGY EVOLUTION!' },
    newTag: { zh: 'NEW!', en: 'NEW!' },
  },
  suika: {
    title: { zh: '合成大哈基米', en: 'Suika Memeow' },
    desc: {
      zh: '点击或拖动瞄准投放，相同哈基米碰撞合成更大猫神！小心别堆过红色警戒线！',
      en: 'Aim & drop meme items! Merge identical Hakimis all the way to Hakimi God without overflowing!',
    },
    score: { zh: '当前得分', en: 'Score' },
    best: { zh: '最高纪录', en: 'Best' },
    next: { zh: '下一个', en: 'Next' },
    combo: { zh: '曼波连击', en: 'Mambo Combo' },
    shakeSkill: { zh: '💨 哈气震箱 (免费/冷却)', en: '💨 Hiss Shake Box' },
    laserSkill: { zh: '⚡ 绿豆消除 (20🐟)', en: '⚡ Bean Zap (20🐟)' },
    laserActiveHint: { zh: '👆 点击罐子里任意小猫将它汽化！', en: '👆 Click any item in jar to zap!' },
    restart: { zh: '重新开局', en: 'New Jar' },
    gameOver: { zh: '📦 猫罐头装满啦！', en: '📦 Jar Overflowed!' },
    tierGuide: { zh: '合成进化链', en: 'Merge Chain' },
  },
  dj: {
    title: { zh: '哈基米鬼畜 Bongo DJ 台', en: 'Hakimi Bongo DJ & Meme Studio' },
    playHint: {
      zh: '键盘 A-K 弹奏猫叫旋律 · Z/X/C/V 触发鼓点与「曼波！」· 下方编排 16 步鬼畜循环',
      en: 'Keys A-K play Meow Synth · Z/X/C/V trigger Drums & Mambo! · Edit the 16-step beat grid below',
    },
    play: { zh: '▶ 播放节拍', en: '▶ Play Loop' },
    stop: { zh: '⏹ 停止', en: '⏹ Stop' },
    randomize: { zh: '🎲 随机鬼畜', en: '🎲 Randomize' },
    clear: { zh: '🧹 清空', en: '🧹 Clear' },
    share: { zh: '🔗 分享节拍链接', en: '🔗 Share Beat URL' },
    sharedToast: { zh: '✅ 节拍链接已复制到剪贴板！', en: '✅ Beat URL copied to clipboard!' },
    memeCardTitle: { zh: '📸 表情包工坊', en: '📸 Meme PNG Studio' },
    topCaption: { zh: '顶部文字', en: 'Top Caption' },
    bottomCaption: { zh: '底部文字', en: 'Bottom Caption' },
    randomMeme: { zh: '🎰 随机梗图词', en: '🎰 Random Meme' },
    exportPng: { zh: '⬇️ 导出表情包 PNG', en: '⬇️ Download PNG' },
    exportedToast: { zh: '🎉 表情包已下载！快去发给群友！', en: '🎉 Meme PNG downloaded!' },
    voiceMode: { zh: '声线', en: 'Voice' },
    presets: { zh: '经典预设', en: 'Presets' },
  },
} as const;

export function t<T extends { zh: string; en: string }>(item: T, lang: Lang): string {
  return item[lang];
}

export { dict };

export const MEME_CAPTIONS: Array<{ top: { zh: string; en: string }; bottom: { zh: string; en: string } }> = [
  {
    top: { zh: '哈基米 哈基米', en: 'HAKIMI HAKIMI' },
    bottom: { zh: '南北绿豆 曼波！', en: 'MUNG BEANS MAMBO!' },
  },
  {
    top: { zh: '阿西噶哈雅库', en: 'MEOW SPEEDRUN' },
    bottom: { zh: '小鱼干全交出来！', en: 'HAND OVER THE FISH!' },
  },
  {
    top: { zh: '遇到偷袭黄瓜？', en: 'SNEAKY CUCUMBER?' },
    bottom: { zh: '哈——！！退！退！', en: 'HISSSS!! BACK OFF!' },
  },
  {
    top: { zh: '别问我为什么蹦迪', en: 'NO THOUGHTS' },
    bottom: { zh: '脑子里全是曼波', en: 'ONLY MAMBO BEATS' },
  },
  {
    top: { zh: '今天也是', en: 'JUST ANOTHER DAY' },
    bottom: { zh: '充满绿豆与猫条的一天', en: 'FULL OF BEANS & TREATS' },
  },
  {
    top: { zh: '已老实，求放过', en: 'I AM SORRY' },
    bottom: { zh: '下次还敢拆家 😼', en: 'WILL KNOCK CUP AGAIN' },
  },
];
