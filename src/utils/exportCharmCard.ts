import type { PersonPayload } from '../types/story';
import { pickReadableInk } from './colorContrast';

export async function exportCharmCard(
  person: PersonPayload,
  webglSnapshotDataUrl: string | null
): Promise<void> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bg = person.special && person.theme.newsprint
    ? person.theme.newsprint
    : person.theme.primary;
  const fg = pickReadableInk(bg, [
    person.theme.inkOnPrimary,
    person.theme.secondary,
    person.theme.tertiary,
  ]);
  const accent = person.theme.accent;

  // Solid architectural background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top accent band
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, width, 24);

  // Wait for fonts to be ready before rendering text
  await document.fonts.ready;

  // Top label (no code anywhere on the card)
  ctx.fillStyle = fg;
  ctx.globalAlpha = 0.72;
  ctx.font = '500 28px "JetBrains Mono", monospace';
  ctx.fillText('OBVIA / NEW YEAR KEEPSAKE', 88, 128);
  ctx.globalAlpha = 1;

  // Person name
  ctx.fillStyle = fg;
  ctx.font = '800 128px "Bricolage Grotesque", sans-serif';
  ctx.fillText(person.name, 88, 280);

  // Subtle rule line
  ctx.fillStyle = accent;
  ctx.fillRect(88, 326, 120, 6);

  // Render 3D charm snapshot (or fallback emblem) centered in card frame
  const boxX = 88;
  const boxY = 390;
  const boxW = width - 176;
  const boxH = 980;

  ctx.fillStyle = person.theme.surfaceAlt;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 32);
  ctx.fill();

  if (webglSnapshotDataUrl) {
    const img = await loadImage(webglSnapshotDataUrl);
    // Cover-crop or contain inside charm frame cleanly
    const scale = Math.min(boxW / img.width, boxH / img.height) * 0.92;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const drawX = boxX + (boxW - drawW) / 2;
    const drawY = boxY + (boxH - drawH) / 2;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    // Minimal architectural geometric fallback mark
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(width / 2, boxY + boxH / 2, 180, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = '800 64px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(person.name.slice(0, 2).toUpperCase(), width / 2, boxY + boxH / 2 + 22);
    ctx.textAlign = 'left';
  }

  // Charm caption (verbatim)
  ctx.fillStyle = fg;
  ctx.font = 'italic 400 54px "Instrument Serif", serif';
  const lines = wrapText(ctx, person.charmCaption, width - 176);
  let yCursor = 1490;
  for (const line of lines) {
    ctx.fillText(line, 88, yCursor);
    yCursor += 68;
  }

  // Bottom signoff (no code!)
  ctx.fillStyle = fg;
  ctx.globalAlpha = 0.78;
  ctx.font = '500 30px "JetBrains Mono", monospace';
  ctx.fillText('happy new year', 88, 1744);
  ctx.fillText('from Vansh, OBVIA', 88, 1796);
  ctx.globalAlpha = 1;

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `obvia-${person.id}.png`;
  link.href = dataUrl;
  link.click();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}
