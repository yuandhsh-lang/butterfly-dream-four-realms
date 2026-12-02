/**
 * Authentic Chinese Water-Ink Diffusion Engine (水墨晕染特效画布)
 * Directly inspired by Awwwards Ink-Wash UI, 故宫《名画记》 & 《黑神话：悟空》影神图:
 * - Organic multi-lobe wet sumi-ink & mineral celadon/gold capillary blooms spreading on Xuan rice paper
 * - Live SVG <feTurbulence> + <feDisplacementMap> animation driving real ink-bleed transitions!
 * - Zero overhead when idle (pauses RAF automatically once all ink blooms finish dissolving!)
 */

interface InkBloomDrop {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  age: number;
  duration: number;
  color: string;
  goldDust: boolean;
  lobes: Array<{ angle: number; radiusMul: number; phase: number }>;
}

export class InkWashFXCanvas {
  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly drops: InkBloomDrop[] = [];
  private rafId: number | null = null;
  private lastTime = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'ink-wash-fx-canvas';
    this.canvas.className = 'ink-wash-fx-canvas';
    this.ctx = this.canvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Spawn an organic wet-ink capillary bloom at normalized screen coordinates (0..1) */
  public spawnBloom(
    nx: number,
    ny: number,
    maxRadius = 280,
    color = 'rgba(14, 20, 26, 0.58)',
    duration = 1.9,
    goldDust = true
  ): void {
    const lobes = Array.from({ length: 14 }, (_, i) => ({
      angle: (i / 14) * Math.PI * 2,
      radiusMul: 0.72 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
    }));
    this.drops.push({
      x: nx * window.innerWidth,
      y: ny * window.innerHeight,
      radius: 12,
      maxRadius,
      age: 0,
      duration,
      color,
      goldDust,
      lobes,
    });
    this.ensureLoop();
  }

  /** Grand multi-drop ink-wash transition sweeping organically across the entire viewport */
  public playRealmTransitionWash(tint: 'indigo' | 'qinglv' | 'liuli' | 'obsidian' = 'obsidian'): void {
    const palette: Record<string, string> = {
      indigo: 'rgba(11, 22, 46, 0.72)',
      qinglv: 'rgba(26, 56, 54, 0.68)',
      liuli: 'rgba(32, 20, 56, 0.68)',
      obsidian: 'rgba(10, 14, 20, 0.78)',
    };
    const col = palette[tint] || palette.obsidian;
    const spots = [
      [0.2, 0.3],
      [0.5, 0.5],
      [0.82, 0.35],
      [0.35, 0.75],
      [0.72, 0.72],
    ];
    spots.forEach(([x, y], idx) => {
      window.setTimeout(() => {
        this.spawnBloom(x, y, Math.max(window.innerWidth, window.innerHeight) * 0.52, col, 1.85, true);
      }, idx * 70);
    });
    this.animateSvgInkBleed(62, 1100);
  }

  /** Gentle ink cloud bloom right behind the vertical poetry calligraphy stage (upper right) */
  public playPoetryInkWash(accentTint = 'rgba(15, 22, 28, 0.52)'): void {
    this.spawnBloom(0.86, 0.28, 240, accentTint, 2.4, true);
    this.spawnBloom(0.90, 0.42, 180, 'rgba(217, 167, 74, 0.16)', 2.1, false);
    this.animateSvgInkBleed(26, 850);
  }

  /** Cinnabar seal stamp crimson-gold ink burst */
  public playSealStampSplash(nx = 0.88, ny = 0.24): void {
    this.spawnBloom(nx, ny, 145, 'rgba(181, 52, 37, 0.38)', 1.45, true);
  }

  /** Smoothly animate the SVG feDisplacementMap scale for genuine wet-paper capillary edge distortion! */
  public animateSvgInkBleed(peakScale = 48, durationMs = 900): void {
    const disp = document.querySelector('#ink-transition-bloom feDisplacementMap');
    if (!disp) return;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Fast capillary burst then slow calm absorption into rice paper
      const env = Math.sin(t * Math.PI) * (1 - t * 0.25);
      disp.setAttribute('scale', (peakScale * env).toFixed(1));
      if (t < 1) requestAnimationFrame(step);
      else disp.setAttribute('scale', '0');
    };
    requestAnimationFrame(step);
  }

  private ensureLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    const dt = Math.min(0.05, (now - this.lastTime) * 0.001);
    this.lastTime = now;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      const t = d.age / d.duration;
      if (t >= 1) {
        this.drops.splice(i, 1);
        continue;
      }

      // Ease-out capillary expansion + gentle late-stage feather evaporation
      const spread = 1 - Math.pow(1 - Math.min(1, t * 1.45), 3);
      const fade = t < 0.22 ? t / 0.22 : 1 - Math.pow((t - 0.22) / 0.78, 1.5);
      d.radius = 18 + d.maxRadius * spread;

      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);

      // Draw organic watercolor/sumi-e irregular multi-lobe silhouette with radial gradient
      const grad = ctx.createRadialGradient(d.x, d.y, d.radius * 0.08, d.x, d.y, d.radius);
      grad.addColorStop(0, d.color);
      grad.addColorStop(0.58, d.color);
      grad.addColorStop(1, 'rgba(10, 14, 20, 0)');
      ctx.fillStyle = grad;

      ctx.beginPath();
      const count = d.lobes.length;
      for (let k = 0; k <= count; k++) {
        const l = d.lobes[k % count];
        const nextL = d.lobes[(k + 1) % count];
        const r1 = d.radius * (l.radiusMul + Math.sin(t * 4 + l.phase) * 0.06);
        const r2 = d.radius * (nextL.radiusMul + Math.sin(t * 4 + nextL.phase) * 0.06);
        const x1 = d.x + Math.cos(l.angle) * r1;
        const y1 = d.y + Math.sin(l.angle) * r1;
        const x2 = d.x + Math.cos(nextL.angle) * r2;
        const y2 = d.y + Math.sin(nextL.angle) * r2;
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5;
        if (k === 0) ctx.moveTo(mx, my);
        else ctx.quadraticCurveTo(x1, y1, mx, my);
      }
      ctx.closePath();
      ctx.fill();

      // Delicate gold-leaf flecks drifting along the wet ink outer rim (洒金宣纸效果!)
      if (d.goldDust) {
        ctx.fillStyle = `rgba(245, 211, 136, ${fade * 0.65})`;
        for (let g = 0; g < 10; g++) {
          const l = d.lobes[g];
          const gr = d.radius * (0.45 + (g % 5) * 0.11);
          const gx = d.x + Math.cos(l.angle + t * 0.35) * gr;
          const gy = d.y + Math.sin(l.angle + t * 0.35) * gr;
          ctx.beginPath();
          ctx.arc(gx, gy, 1.2 + (g % 3) * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    if (this.drops.length > 0) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = null;
    }
  };
}
