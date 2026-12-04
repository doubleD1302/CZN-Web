import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMotion';

type EmberTone = 'vermilion' | 'crimson' | 'gold' | 'starlight';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  depth: number;
  tone: EmberTone;
}

/**
 * Pre-renders a soft radial glow sprite once per tone to eliminate expensive
 * per-particle `ctx.shadowBlur` calls on Android/mobile GPUs.
 */
function createGlowSprite(coreRgba: string, midRgba: string): HTMLCanvasElement {
  const size = 32;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const c = off.getContext('2d');
  if (!c) return off;

  const half = size / 2;
  const grad = c.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, coreRgba);
  grad.addColorStop(0.26, midRgba);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = grad;
  c.fillRect(0, 0, size, size);
  return off;
}

/**
 * Full-viewport Chaos Zero Nightmare atmosphere canvas (vermilion, nightmare crimson,
 * astral gold embers + deep starlight motes). Uses sprite caching (zero shadowBlur),
 * mobile-capped DPR/particle counts, scroll-velocity updraft, visibility pause, and
 * automatic prefers-reduced-motion disablement.
 */
export function EmberCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const sprites: Record<EmberTone, HTMLCanvasElement> = {
      vermilion: createGlowSprite('rgba(255, 226, 196, 1)', 'rgba(243, 115, 33, 0.72)'),
      crimson: createGlowSprite('rgba(255, 195, 200, 0.95)', 'rgba(200, 50, 63, 0.68)'),
      gold: createGlowSprite('rgba(255, 244, 220, 0.92)', 'rgba(196, 164, 114, 0.56)'),
      starlight: createGlowSprite('rgba(241, 242, 244, 0.85)', 'rgba(210, 218, 232, 0.25)'),
    };

    let width = 0;
    let height = 0;
    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPx = 0;
    let smoothPy = 0;
    let lastScrollY = window.scrollY;
    let scrollBoost = 0;

    const particles: EmberParticle[] = [];

    const spawn = (randomY: boolean): EmberParticle => {
      const roll = Math.random();
      const tone: EmberTone =
        roll < 0.42
          ? 'vermilion'
          : roll < 0.66
            ? 'crimson'
            : roll < 0.84
              ? 'gold'
              : 'starlight';
      const depth = tone === 'starlight' ? 0.4 + Math.random() * 0.45 : 0.7 + Math.random() * 0.9;
      const maxLife = 280 + Math.random() * 340;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 18 + Math.random() * 50,
        vx: (Math.random() - 0.36) * 0.24 * depth,
        vy: -(0.16 + Math.random() * 0.42) * depth,
        size: tone === 'starlight' ? 3.5 + Math.random() * 3.5 : 5 + Math.random() * 8.5,
        alpha: tone === 'starlight' ? 0.14 + Math.random() * 0.26 : 0.22 + Math.random() * 0.48,
        life: randomY ? Math.random() * maxLife : 0,
        maxLife,
        depth,
        tone,
      };
    };

    const resize = () => {
      const isMobile = window.innerWidth <= 780;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = isMobile ? 22 : 44;
      while (particles.length < targetCount) {
        particles.push(spawn(true));
      }
      if (particles.length > targetCount) {
        particles.length = targetCount;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || width <= 0 || height <= 0) return;
      pointerX = (e.clientX / width - 0.5) * 16;
      pointerY = (e.clientY / height - 0.5) * 10;
    };

    const onScroll = () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      scrollBoost = Math.max(-5.5, Math.min(5.5, scrollBoost + dy * 0.04));
    };

    const draw = () => {
      rafId = 0;
      if (document.visibilityState === 'hidden') return;

      ctx.clearRect(0, 0, width, height);
      scrollBoost *= 0.89;
      smoothPx += (pointerX - smoothPx) * 0.06;
      smoothPy += (pointerY - smoothPy) * 0.06;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += 1;
        p.x += p.vx + Math.sin(p.life * 0.018 + i) * 0.14 * p.depth;
        p.y += p.vy - scrollBoost * (0.22 + p.depth * 0.24);

        if (
          p.life >= p.maxLife ||
          p.y < -30 ||
          p.y > height + 90 ||
          p.x < -30 ||
          p.x > width + 30
        ) {
          particles[i] = spawn(false);
          continue;
        }

        const progress = p.life / p.maxLife;
        const fade =
          progress < 0.16
            ? progress / 0.16
            : progress > 0.76
              ? (1 - progress) / 0.24
              : 1;
        const twinkle = 0.84 + 0.16 * Math.sin(p.life * 0.07 + i * 1.7);
        const opacity = p.alpha * fade * twinkle;

        const px = p.x + smoothPx * p.depth;
        const py = p.y + smoothPy * p.depth;
        const r = p.size * (0.85 + 0.15 * twinkle);

        ctx.globalAlpha = opacity;
        ctx.drawImage(sprites[p.tone], px - r, py - r, r * 2, r * 2);
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    rafId = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return <canvas ref={canvasRef} className="czn-ember-canvas" aria-hidden="true" />;
}
