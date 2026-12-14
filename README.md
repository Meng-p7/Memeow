<div align="center">

<img src="./assets/memeow-banner.svg" alt="MEMEOW Hakimi Arcade Banner" width="100%" />

# 🐱 MEMEOW · 哈基米大暴走 (Hakimi Meme Arcade)

**「哈基米 哈基米 南北绿豆 曼波~！」**  
一个 **零外部素材依赖**、纯代码实时合成猫叫鬼畜音效 & 矢量软萌猫猫的网页街机宇宙！

[![Build & Test](https://img.shields.io/badge/Vite-TypeScript-ffd32a?style=for-the-badge&logo=vite&logoColor=1e1b2e)](./package.json)
[![Web Audio](https://img.shields.io/badge/Web_Audio-Formant_Cat_Synth-ff6b9d?style=for-the-badge)](#-核心黑科技)
[![License](https://img.shields.io/badge/License-Apache_2.0-2ed573?style=for-the-badge)](./LICENSE)

[中文说明](#-三大魔性玩法) · [English Guide](#-whats-inside) · [Secret Easter Egg](#-神秘彩蛋)

</div>

---

## 🎮 三大魔性玩法

### 1. 🔥 哈基米大暴走 (`Hakimi Survivors`)
踩在 **128 BPM** 节拍上的肉鸽幸存者！
- **踩拍「哈气冲刺」**：按 `Space` 释放「哈——！」冲击波；踩中节拍触发 **2 倍伤害「曼波暴击」** 并狂涨 Fever 槽！
- **6 种魔性梗武器 & 联动进化**：
  - 🫛 **南北绿豆弹**：高弹力绿豆在敌群间疯狂弹射（搭配节拍被动进化为黄金风暴）
  - 💨 **哈气冲击波**：声波震飞一切贴脸天敌
  - 🐾 **天降猫爪拍**：肉垫从天而降砸扁敌人
  - 🍖 **旋转猫条护盾** / 🍯 **蜂蜜粘液陷阱** / 🌈 **曼波激光眼**
- **经典天敌 & 大魔王**：🥒偷袭黄瓜、🤖扫地机器人、🚿花洒恶魔、✂️指甲剪刺客，以及 **🌪️吸尘器巨兽** & **🩺绝育大魔王 Boss**！
- **⚡ MAMBO FEVER!!**：能量满格进入 10 秒全屏霓虹狂热时刻，BGM 升八度加速，攻击翻倍！

### 2. 🟢 合成大哈基米 (`Suika Memeow`)
从 **🫛 绿豆 → 🍯 蜂蜜 → 🧶 毛线球 → 🐟 小鱼干 → 🐱 各路哈基米 → 👑 哈基米之神** 的 11 阶物理碰撞合成！
- 自研 2D 刚体圆球物理引擎（6 子步迭代 + 旋转滚动 + 连击倍率 + 弹跳音效）
- **专属救场技能**：
  - 💨 **哈气震箱**：物理摇晃整个罐子，把卡住的猫猫震到一起合体！
  - ⚡ **绿豆消除**：花 20 小鱼干直接汽化挡路的小球！

### 3. 🎹 鬼畜 Bongo DJ 台 & 📸 表情包工坊 (`Bongo DJ Studio`)
把你的键盘变成一只疯狂拍桌的鬼畜哈基米！
- **实时共振峰猫叫合成器**：按 `A S D F G H J K` 弹奏五声音阶猫叫，`Z X C V` 敲击 Bongo 鼓与「哈！」「曼波！」采样。
- **16 步 × 5 轨循环编曲器**：内置 **4 首鬼畜预设**（哈基米进行曲 / 曼波电音暴走 / 南北绿豆 Lo-Fi / 猫薄荷派对），支持调节 BPM 与切换 `Meow / 8-Bit / Robot / Choir` 声线！
- **🔗 一键分享鬼畜链接**：把你的编曲编码进 URL Hash (`#beat=...`)，发给朋友点开直接开蹦！
- **📸 一键导出表情包 PNG**：自定义顶部/底部搞笑文案与猫猫表情，一键导出 600×600 高清贴纸表情包！

---

## ✨ 12 只可解锁哈基米图鉴

使用各模式赚取的 **🐟 小鱼干** 在【🐱 哈基米图鉴】解锁并切换出战猫猫，每只猫都有**独特外观、专属被动属性、甚至不同的猫叫音高**：

- 🟠 **经典橘座** / 🌱 **南北绿豆精** / ⚡ **曼波暴走猫** / 🐮 **奶牛拆家王**
- 😿 **哭哭委屈猫** / 🕶️ **墨镜大佬猫** / 🍯 **蜂蜜罐憨憨** / 🌸 **三花招财猫**
- 🥷 **暹罗黑脸侠** / ☁️ **棉花糖波斯** / 🤖 **赛博霓虹猫** / 👑 **黄金哈基米之神**

### 🕵️ 神秘彩蛋
> 试试在任意界面依次输入经典秘籍：`↑ ↑ ↓ ↓ ← → ← → B A`  
> 另外，多戳戳左上角看板猫会有惊喜哦 🐱

---

## 🛠️ 核心黑科技

- **100% 零外部资源依赖**：无需加载任何 `.mp3` / `.png` / 字体包，全靠浏览器原生 Canvas2D + Web Audio API 驱动，秒开且永不 404！
- **Web Audio 双共振峰猫叫引擎 (`src/audio/catAudio.ts`)**：通过双带通滤波器（F1/F2）模拟真实猫叫元音滑音轮廓，配合动态压缩器与 Lookahead 节拍调度器实现不卡顿的 16 分音符编曲。
- **即刻部署 GitHub Pages**：已内置 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)，推送后在仓库 `Settings → Pages → Source` 选择 `GitHub Actions` 即可一键上线试玩！

---

## 🚀 本地运行 / Development

```bash
git clone https://github.com/Meng-p7/Memeow.git
cd Memeow
npm install
npm run dev
```

运行测试与生产构建：

```bash
npm test
npm run build
```

---

## 🌍 What's Inside (English Summary)

**MEMEOW** is a zero-asset, bilingual (中文 / English) chaotic cat-meme web arcade built with TypeScript, HTML5 Canvas, and a procedural Web Audio formant cat synthesizer:
- **Hakimi Survivors**: Beat-synced roguelite arena with 6 meme weapons, synergy evolutions, Hiss Dash on-beat crits, Mambo Fever mode, and silly cat-nightmare bosses.
- **Suika Memeow**: 11-tier 2D rigid-body physics merge game with combo chains, Box-Shake, and Zap skills.
- **Bongo DJ & Meme Studio**: Live playable Bongo Cat keyboard synth (`A-K`, `Z-V`), 16-step sequencer, URL hash beat sharing (`#beat=...`), and instant 600×600 PNG meme card export.
- **12 Unlockable Cats** with distinct procedural vector art, hats, passive buffs, and vocal pitches (plus a Konami Code secret!).

如果这只哈基米让你嘴角上扬了，欢迎点一颗 **⭐ Star** 投喂小鱼干！🐟
