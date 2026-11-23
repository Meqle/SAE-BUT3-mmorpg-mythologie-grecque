// fond de l'Agora pour la minimap et la carte : memes zones de sol que la scene pixel art
import { AGORA_GROUND, SOL_COLORS } from '../../game/data/agoraLayout';

export function drawAgoraGroundMap(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
  for (const layer of AGORA_GROUND) {
    const color = SOL_COLORS[layer.tile];
    if (!color) continue;
    ctx.fillStyle = color;
    const s = layer.shape;
    if (s.kind === 'rect') {
      ctx.fillRect(s.x * sx, s.y * sy, s.w * sx, s.h * sy);
    } else {
      ctx.beginPath();
      ctx.ellipse(s.cx * sx, s.cy * sy, s.r * sx, s.r * sy, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
