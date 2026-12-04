import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMotion';

export interface LoadingProgressInput {
  fontsReady: boolean;
  heroArtReady: boolean;
  dataReady: boolean;
}

export function computeLoadingTarget(input: LoadingProgressInput): number {
  let pct = 14;
  if (input.fontsReady) pct += 22;
  if (input.heroArtReady) pct += 32;
  if (input.dataReady) pct += 32;
  return Math.min(100, pct);
}

export function describeLoadingStage(input: LoadingProgressInput): string {
  if (!input.heroArtReady || !input.fontsReady) {
    return 'Đang tải hình ảnh và phông chữ…';
  }
  if (!input.dataReady) {
    return 'Đang kiểm tra phiên bản mới nhất…';
  }
  return 'Sẵn sàng';
}

interface LoadingScreenProps {
  fontsReady: boolean;
  heroArtReady: boolean;
  dataReady: boolean;
  onFinished: () => void;
}

// Exit choreography (ms): content fades -> slash draws -> curtain halves part
const EXIT_REVEAL_MS = 430; // hero entrance starts while halves are still parting
const EXIT_TOTAL_MS = 980;

/**
 * Restrained Chaos Zero Nightmare loading curtain: void + film grain, one slow
 * heartbeat glow, the official logo, and a single hairline progress line.
 * Exits with one diagonal slash along which the curtain splits (transform only).
 * Unconditional 2.6s fail-safe timer, instant release under reduced motion.
 */
export function LoadingScreen({
  fontsReady,
  heroArtReady,
  dataReady,
  onFinished,
}: LoadingScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [displayPct, setDisplayPct] = useState(reducedMotion ? 100 : 6);
  const [phase, setPhase] = useState<'loading' | 'exiting' | 'done'>('loading');
  const [minHoldPassed, setMinHoldPassed] = useState(reducedMotion);
  const [safetyUnlocked, setSafetyUnlocked] = useState(false);

  const allReady = (fontsReady && heroArtReady && dataReady) || safetyUnlocked;
  const targetPct = allReady
    ? 100
    : computeLoadingTarget({ fontsReady, heroArtReady, dataReady });
  const stageText = allReady
    ? displayPct >= 99
      ? 'Sẵn sàng'
      : 'Đang mở trang…'
    : describeLoadingStage({ fontsReady, heroArtReady, dataReady });

  // Lock background scroll only while loading; always restore on cleanup
  useEffect(() => {
    if (phase !== 'loading') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Hard fail-safe cap ALWAYS runs regardless of reduced-motion preference (QA-V4-01)
  useEffect(() => {
    const maxTimer = window.setTimeout(() => setSafetyUnlocked(true), 2600);
    return () => window.clearTimeout(maxTimer);
  }, []);

  // Short minimum beat so the logo entrance registers; instant in reduced motion
  useEffect(() => {
    if (reducedMotion) {
      setMinHoldPassed(true);
      return;
    }
    const minTimer = window.setTimeout(() => setMinHoldPassed(true), 900);
    return () => window.clearTimeout(minTimer);
  }, [reducedMotion]);

  // Keep the diagonal slash line exactly on the curtain cut for any viewport
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      // Cut runs from (0, 60%) to (100%, 40%)
      const dy = -0.2 * h;
      const angle = (Math.atan2(dy, w) * 180) / Math.PI;
      const len = Math.sqrt(w * w + dy * dy) + 4;
      el.style.setProperty('--cut-angle', `${angle.toFixed(3)}deg`);
      el.style.setProperty('--cut-len', `${len.toFixed(1)}px`);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  // Ease the visible percentage toward the real readiness target
  useEffect(() => {
    if (reducedMotion) {
      setDisplayPct(100);
      return;
    }
    let rafId = 0;
    const tick = () => {
      setDisplayPct((prev) => {
        if (prev >= targetPct) return prev;
        const delta = Math.max(0.9, (targetPct - prev) * 0.12);
        const next = Math.min(targetPct, prev + delta);
        if (next < targetPct) rafId = window.requestAnimationFrame(tick);
        return next;
      });
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [targetPct, reducedMotion]);

  useEffect(() => {
    if (phase !== 'loading') return;
    if (allReady && minHoldPassed && displayPct >= 99.2) {
      setDisplayPct(100);
      setPhase('exiting');
    }
  }, [allReady, minHoldPassed, displayPct, phase]);

  useEffect(() => {
    if (phase !== 'exiting') return;
    const revealMs = reducedMotion ? 0 : EXIT_REVEAL_MS;
    const totalMs = reducedMotion ? 60 : EXIT_TOTAL_MS;
    const revealTimer = window.setTimeout(() => onFinished(), revealMs);
    const doneTimer = window.setTimeout(() => setPhase('done'), totalMs);
    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(doneTimer);
    };
  }, [phase, reducedMotion, onFinished]);

  if (phase === 'done') return null;

  const roundedPct = Math.round(displayPct);

  return (
    <div
      ref={rootRef}
      className={`czn-loader ${allReady ? 'czn-loader--ready' : ''} ${
        phase === 'exiting' ? 'czn-loader--exiting' : ''
      }`}
      role="status"
      aria-live="polite"
      aria-label={`Đang tải trang ${roundedPct}%`}
      data-testid="czn-loading-screen"
    >
      {/* Two curtain halves meeting on one shallow diagonal */}
      <div className="czn-loader-half czn-loader-half--top" aria-hidden="true" />
      <div className="czn-loader-half czn-loader-half--bottom" aria-hidden="true" />

      {/* Slow heartbeat glow */}
      <div className="czn-loader-pulse" aria-hidden="true" />

      <div className="czn-loader-core">
        <img
          src="./assets/ui/logo_czn_stacked.png"
          alt="Chaos Zero Nightmare"
          className="czn-loader-logo"
        />

        <div className="czn-loader-meter">
          <div className="czn-loader-track" aria-hidden="true">
            <div
              className="czn-loader-fill"
              style={{ transform: `scaleX(${displayPct / 100})` }}
            />
            <div
              className="czn-loader-head"
              style={{ left: `${displayPct}%` }}
            />
          </div>
          <div className="czn-loader-row">
            <span className="czn-loader-stage">{stageText}</span>
            <span className="czn-loader-pct">{String(roundedPct).padStart(3, '0')}</span>
          </div>
        </div>
      </div>

      {/* The slash that cuts the curtain open */}
      <div className="czn-loader-slash" aria-hidden="true" />
    </div>
  );
}
