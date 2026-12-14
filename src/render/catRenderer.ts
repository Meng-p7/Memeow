import type { CatDef, CatExpression } from '../types';

export interface CatDrawOptions {
  x: number;
  y: number;
  radius: number;
  expression?: CatExpression;
  time?: number;
  squashX?: number;
  squashY?: number;
  rotation?: number;
  leftPawDown?: number;   // 0 (up) .. 1 (slammed down)
  rightPawDown?: number;  // 0 (up) .. 1 (slammed down)
  showPaws?: boolean;
  fever?: boolean;
  hurtFlash?: boolean;
  facing?: number;        // 1 right, -1 left
}

const OUTLINE = '#1e1b2e';

export function drawCat(
  ctx: CanvasRenderingContext2D,
  cat: CatDef,
  opts: CatDrawOptions
): void {
  const {
    x,
    y,
    radius,
    expression = 'idle',
    time = 0,
    squashX = 1,
    squashY = 1,
    rotation = 0,
    leftPawDown = 0,
    rightPawDown = 0,
    showPaws = false,
    fever = false,
    hurtFlash = false,
    facing = 1,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(squashX, squashY);

  const lineWidth = Math.max(2, radius * 0.075);

  // Rainbow Fever Aura
  if (fever) {
    const hue = (time * 240) % 360;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.24, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${hue}, 95%, 65%, 0.35)`;
    ctx.fill();
    ctx.lineWidth = lineWidth * 1.2;
    ctx.strokeStyle = `hsl(${(hue + 60) % 360}, 95%, 60%)`;
    ctx.stroke();
    ctx.restore();
  }

  // Soft ground shadow (subtle)
  ctx.fillStyle = 'rgba(30, 27, 46, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.94, radius * 0.85, radius * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  const earWiggle = Math.sin(time * 7) * 0.05;

  // Ears (Left & Right)
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(side * radius * 0.56, -radius * 0.68);
    ctx.rotate(side * (0.28 + earWiggle * side));
    ctx.beginPath();
    ctx.moveTo(-radius * 0.28, radius * 0.15);
    ctx.quadraticCurveTo(0, -radius * 0.45, radius * 0.28, radius * 0.15);
    ctx.closePath();
    ctx.fillStyle = hurtFlash
      ? '#ffffff'
      : cat.pattern === 'calico' && side === 1
        ? '#2c3e50'
        : cat.pattern === 'siamese'
          ? cat.secondaryColor
          : cat.primaryColor;
    ctx.fill();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();

    // Inner pink ear
    ctx.beginPath();
    ctx.moveTo(-radius * 0.13, radius * 0.08);
    ctx.quadraticCurveTo(0, -radius * 0.24, radius * 0.13, radius * 0.08);
    ctx.closePath();
    ctx.fillStyle = cat.cheekColor;
    ctx.fill();
    ctx.restore();
  }

  // Main squishy chubby round head/body silhouette
  ctx.beginPath();
  if (cat.pattern === 'cloud') {
    // Extra fluffy scalloped silhouette
    const lobes = 10;
    for (let i = 0; i <= lobes * 4; i++) {
      const a = (i / (lobes * 4)) * Math.PI * 2;
      const bump = 1 + Math.sin(a * lobes) * 0.065;
      const rx = Math.cos(a) * radius * bump;
      const ry = Math.sin(a) * radius * 0.94 * bump;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
  } else {
    ctx.ellipse(0, 0, radius, radius * 0.92, 0, 0, Math.PI * 2);
  }
  ctx.fillStyle = hurtFlash ? '#ffffff' : cat.primaryColor;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();

  // Clip patterns inside main body
  if (!hurtFlash) {
    ctx.save();
    ctx.clip();

    // Belly patch
    ctx.fillStyle = cat.bellyColor;
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.56, radius * 0.62, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pattern-specific markings
    if (cat.pattern === 'tabby' || cat.pattern === 'honey') {
      ctx.fillStyle = cat.secondaryColor;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(i * radius * 0.18, -radius * 0.72, radius * 0.055, radius * 0.18, i * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cat.pattern === 'cow') {
      ctx.fillStyle = cat.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(-radius * 0.45, -radius * 0.45, radius * 0.42, radius * 0.32, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(radius * 0.62, radius * 0.15, radius * 0.3, radius * 0.36, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (cat.pattern === 'calico') {
      ctx.fillStyle = cat.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(-radius * 0.48, -radius * 0.38, radius * 0.38, radius * 0.3, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath();
      ctx.ellipse(radius * 0.52, -radius * 0.34, radius * 0.36, radius * 0.28, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (cat.pattern === 'siamese') {
      ctx.fillStyle = cat.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, radius * 0.02, radius * 0.56, radius * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cat.pattern === 'cyber') {
      ctx.strokeStyle = '#ff00ff';
      ctx.lineWidth = Math.max(1.5, radius * 0.045);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.75, -radius * 0.15);
      ctx.lineTo(-radius * 0.48, -radius * 0.15);
      ctx.moveTo(radius * 0.48, -radius * 0.15);
      ctx.lineTo(radius * 0.75, -radius * 0.15);
      ctx.stroke();
    } else if (cat.pattern === 'golden') {
      const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      grad.addColorStop(0, 'rgba(255,255,255,0.45)');
      grad.addColorStop(0.5, 'rgba(255,211,42,0)');
      grad.addColorStop(1, 'rgba(255,255,255,0.35)');
      ctx.fillStyle = grad;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    }

    ctx.restore();
    // Re-stroke clean body outline
    ctx.beginPath();
    if (cat.pattern === 'cloud') {
      const lobes = 10;
      for (let i = 0; i <= lobes * 4; i++) {
        const a = (i / (lobes * 4)) * Math.PI * 2;
        const bump = 1 + Math.sin(a * lobes) * 0.065;
        const rx = Math.cos(a) * radius * bump;
        const ry = Math.sin(a) * radius * 0.94 * bump;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
    } else {
      ctx.ellipse(0, 0, radius, radius * 0.92, 0, 0, Math.PI * 2);
    }
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }

  // Face offset slightly in facing direction
  const fx = facing * radius * 0.04;
  const eyeY = -radius * 0.06;
  const eyeSpacing = radius * 0.34;
  const blink = expression === 'idle' && Math.sin(time * 2.3) > 0.965;

  // Blush cheeks
  ctx.fillStyle = cat.cheekColor;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(fx - radius * 0.48, radius * 0.12, radius * 0.13, radius * 0.08, 0, 0, Math.PI * 2);
  ctx.ellipse(fx + radius * 0.48, radius * 0.12, radius * 0.13, radius * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Eyes
  for (const side of [-1, 1] as const) {
    const ex = fx + side * eyeSpacing;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(2, radius * 0.065);
    ctx.lineCap = 'round';

    if (expression === 'happy' || expression === 'sing') {
      // Joyful ^ ^ eyes
      ctx.beginPath();
      ctx.arc(ex, eyeY + radius * 0.04, radius * 0.13, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (expression === 'hurt') {
      // > < squeezed eyes
      ctx.beginPath();
      if (side === -1) {
        ctx.moveTo(ex - radius * 0.1, eyeY - radius * 0.08);
        ctx.lineTo(ex + radius * 0.08, eyeY);
        ctx.lineTo(ex - radius * 0.1, eyeY + radius * 0.08);
      } else {
        ctx.moveTo(ex + radius * 0.1, eyeY - radius * 0.08);
        ctx.lineTo(ex - radius * 0.08, eyeY);
        ctx.lineTo(ex + radius * 0.1, eyeY + radius * 0.08);
      }
      ctx.stroke();
    } else if (blink) {
      ctx.beginPath();
      ctx.moveTo(ex - radius * 0.12, eyeY);
      ctx.lineTo(ex + radius * 0.12, eyeY);
      ctx.stroke();
    } else {
      // Huge shiny anime/meme cat eyes!
      const eyeR =
        expression === 'shock' || cat.pattern === 'cry' ? radius * 0.175 : radius * 0.145;
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.32, eyeR * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + eyeR * 0.32, eyeY + eyeR * 0.25, eyeR * 0.18, 0, Math.PI * 2);
      ctx.fill();

      // Watery tears for Cry Cat
      if (cat.pattern === 'cry') {
        ctx.fillStyle = '#74b9ff';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY + eyeR * 0.95, eyeR * 0.55, eyeR * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Mouth (w / O / hiss)
  const mouthY = radius * 0.14;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(1.8, radius * 0.055);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expression === 'sing' || expression === 'shock') {
    ctx.fillStyle = '#ff6b81';
    ctx.beginPath();
    ctx.ellipse(fx, mouthY + radius * 0.06, radius * 0.11, radius * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'hiss') {
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.ellipse(fx, mouthY + radius * 0.05, radius * 0.17, radius * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute sharp fangs!
    ctx.fillStyle = '#ffffff';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx + side * radius * 0.09, mouthY - radius * 0.01);
      ctx.lineTo(fx + side * radius * 0.13, mouthY + radius * 0.07);
      ctx.lineTo(fx + side * radius * 0.05, mouthY + radius * 0.03);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Classic :3 mouth
    ctx.beginPath();
    ctx.arc(fx - radius * 0.075, mouthY, radius * 0.075, 0.1, Math.PI - 0.1);
    ctx.arc(fx + radius * 0.075, mouthY, radius * 0.075, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

  // Whiskers
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(1.4, radius * 0.04);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(fx + side * radius * 0.56, radius * 0.04);
    ctx.lineTo(fx + side * radius * 0.92, -radius * 0.02);
    ctx.moveTo(fx + side * radius * 0.56, radius * 0.16);
    ctx.lineTo(fx + side * radius * 0.92, radius * 0.22);
    ctx.stroke();
  }

  // Hats & Accessories
  drawCatHat(ctx, cat.hat, radius, lineWidth, time, fx, eyeY);

  // Bongo Paws!
  if (showPaws) {
    drawBongoPaw(ctx, -radius * 0.72, radius * 0.52, radius * 0.27, leftPawDown, cat, lineWidth);
    drawBongoPaw(ctx, radius * 0.72, radius * 0.52, radius * 0.27, rightPawDown, cat, lineWidth);
  }

  ctx.restore();
}

function drawBongoPaw(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  pawR: number,
  down: number,
  cat: CatDef,
  lineWidth: number
): void {
  ctx.save();
  const offsetY = down * pawR * 0.95 - (1 - down) * pawR * 0.65;
  ctx.translate(bx, by + offsetY);
  ctx.rotate((1 - down) * (bx < 0 ? -0.35 : 0.35));

  ctx.fillStyle = cat.bellyColor;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.ellipse(0, 0, pawR, pawR * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pink toe beans when raised!
  if (down < 0.6) {
    ctx.fillStyle = cat.cheekColor;
    ctx.beginPath();
    ctx.arc(0, pawR * 0.1, pawR * 0.3, 0, Math.PI * 2);
    ctx.fill();
    for (const dx of [-0.36, 0, 0.36]) {
      ctx.beginPath();
      ctx.arc(dx * pawR, -pawR * 0.24, pawR * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCatHat(
  ctx: CanvasRenderingContext2D,
  hat: CatDef['hat'],
  r: number,
  lineWidth: number,
  time: number,
  fx: number,
  eyeY: number
): void {
  if (hat === 'none') return;
  ctx.save();
  ctx.lineWidth = lineWidth * 0.85;
  ctx.strokeStyle = OUTLINE;

  if (hat === 'leaf') {
    // Sprouting mung bean leaf!
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.86);
    ctx.quadraticCurveTo(r * 0.06, -r * 1.18, r * 0.02, -r * 1.24);
    ctx.stroke();

    ctx.fillStyle = '#2ed573';
    ctx.beginPath();
    ctx.ellipse(r * 0.18, -r * 1.22, r * 0.2, r * 0.1, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-r * 0.15, -r * 1.18, r * 0.17, r * 0.085, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'shades') {
    // Deal-with-it shades!
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(fx - r * 0.56, eyeY - r * 0.12, r * 0.45, r * 0.24);
    ctx.fillRect(fx + r * 0.11, eyeY - r * 0.12, r * 0.45, r * 0.24);
    ctx.fillRect(fx - r * 0.12, eyeY - r * 0.08, r * 0.24, r * 0.08);
    // White glint
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - r * 0.48, eyeY - r * 0.07, r * 0.14, r * 0.05);
    ctx.fillRect(fx + r * 0.19, eyeY - r * 0.07, r * 0.14, r * 0.05);
  } else if (hat === 'visor') {
    // Glowing cyan cyber visor
    ctx.fillStyle = 'rgba(0, 240, 255, 0.85)';
    ctx.beginPath();
    ctx.roundRect(fx - r * 0.6, eyeY - r * 0.13, r * 1.2, r * 0.26, r * 0.1);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'crown') {
    ctx.fillStyle = '#ffd32a';
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.82);
    ctx.lineTo(-r * 0.38, -r * 1.16);
    ctx.lineTo(-r * 0.14, -r * 0.98);
    ctx.lineTo(0, -r * 1.24);
    ctx.lineTo(r * 0.14, -r * 0.98);
    ctx.lineTo(r * 0.38, -r * 1.16);
    ctx.lineTo(r * 0.34, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'halo') {
    const bob = Math.sin(time * 4) * r * 0.05;
    ctx.strokeStyle = '#ffd32a';
    ctx.lineWidth = Math.max(3, r * 0.11);
    ctx.beginPath();
    ctx.ellipse(0, -r * 1.18 + bob, r * 0.44, r * 0.13, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (hat === 'honeyjar') {
    ctx.fillStyle = '#f9ca24';
    ctx.beginPath();
    ctx.roundRect(-r * 0.34, -r * 1.16, r * 0.68, r * 0.36, r * 0.1);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'lightning') {
    ctx.fillStyle = '#ffeaa7';
    ctx.beginPath();
    ctx.moveTo(r * 0.04, -r * 1.28);
    ctx.lineTo(-r * 0.14, -r * 0.98);
    ctx.lineTo(r * 0.02, -r * 0.98);
    ctx.lineTo(-r * 0.06, -r * 0.72);
    ctx.lineTo(r * 0.18, -r * 1.04);
    ctx.lineTo(r * 0.02, -r * 1.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'headband') {
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, -r * 0.62, r * 1.24, r * 0.18, r * 0.06);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'bell') {
    ctx.fillStyle = '#ffd32a';
    ctx.beginPath();
    ctx.arc(0, r * 0.86, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
