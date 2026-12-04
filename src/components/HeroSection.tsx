import { useEffect, useRef } from 'react';
import {
  useCountUp,
  usePrefersReducedMotion,
  useSectionParallax,
} from '../hooks/useMotion';
import {
  formatBytes,
  formatViNumber,
} from '../services/githubSync';
import type { SyncState } from '../types/release';
import { EcgWaveCanvas } from './EcgWaveCanvas';
import { GameIcon } from './GameIcon';
import { PlatformIcon } from './PlatformIcon';

interface HeroSectionProps {
  syncState: SyncState;
  visitorPlatform: 'windows' | 'android' | 'other';
  revealed: boolean;
}

function splitDateParts(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: '—', time: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '' };
  const date = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
  const time = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
  return { date, time };
}

export function HeroSection({
  syncState,
  visitorPlatform,
  revealed,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  useSectionParallax(heroRef);

  const data = syncState.data;
  const win = data?.windows;
  const adb = data?.androidLocalAdb;

  const isAndroidVisitor = visitorPlatform === 'android';
  const progressMatchesLive =
    Boolean(data?.snapshotVersion) &&
    data?.snapshotVersion === data?.translationVersion;

  const textCount = data?.progress?.textApplied ?? 0;
  const storyCount = data?.progress?.storyApplied ?? 0;
  const totalLines = textCount + storyCount;
  const textRatio = totalLines > 0 ? Math.round((textCount / totalLines) * 100) : 60;
  const animatedTotalLines = useCountUp(totalLines, revealed && totalLines > 0, 1050);

  const updated = splitDateParts(data?.lastUpdatedAt);
  const checked = splitDateParts(syncState.lastCheckedAt);

  // Smooth desktop mouse-driven 2.5D depth parallax across hero layers
  useEffect(() => {
    if (reducedMotion) return;
    const el = heroRef.current;
    if (!el) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const animate = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      el.style.setProperty('--hero-px', currentX.toFixed(3));
      el.style.setProperty('--hero-py', currentY.toFixed(3));

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(animate);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      schedule();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [reducedMotion]);

  const statusHeadline =
    syncState.source === 'live'
      ? 'Đang đồng bộ'
      : syncState.source === 'cached'
        ? 'Bản lưu gần đây'
        : 'Bản lưu sẵn';

  const primaryPlatform = isAndroidVisitor
    ? {
        os: 'android' as const,
        label: 'Tải bản Android',
        href: adb?.downloadUrl ?? '#download',
        fileName: adb?.fileName,
        sub: adb ? `v${adb.version} · ${formatBytes(adb.size)}` : 'Đang kiểm tra…',
      }
    : {
        os: 'windows' as const,
        label: 'Tải bản Windows',
        href: win?.downloadUrl ?? '#download',
        fileName: win?.fileName,
        sub: win ? `v${win.version} · ${formatBytes(win.size)}` : 'Đang kiểm tra…',
      };

  const secondaryPlatform = isAndroidVisitor
    ? {
        os: 'windows' as const,
        label: 'Tải bản Windows',
        href: win?.downloadUrl ?? '#download',
        fileName: win?.fileName,
        sub: win ? `v${win.version} · ${formatBytes(win.size)}` : 'Đang kiểm tra…',
      }
    : {
        os: 'android' as const,
        label: 'Tải bản Android',
        href: adb?.downloadUrl ?? '#download',
        fileName: adb?.fileName,
        sub: adb ? `v${adb.version} · ${formatBytes(adb.size)}` : 'Đang kiểm tra…',
      };

  return (
    <section
      id="top"
      ref={heroRef}
      className={`czn-hero ${revealed ? 'czn-hero--revealed' : ''}`}
    >
      <div className="czn-hero-backdrop" aria-hidden="true">
        <div className="czn-hero-art-layer">
          <img
            src="./assets/art/hero-keyart.webp"
            alt=""
            className="czn-hero-img czn-hero-img--desktop"
          />
          <img
            src="./assets/art/hero-portrait.webp"
            alt=""
            className="czn-hero-img czn-hero-img--mobile"
          />
        </div>
        <div className="czn-hero-scrim" />
        <div className="czn-hero-rift-glow" />
        {/* Official game golden astrolabe & tactical reticle drifting in ambient depth */}
        <img src="./assets/ui/deco_astrolabe_arc.png" alt="" className="czn-hero-astrolabe" />
        <img src="./assets/ui/deco_reticle.png" alt="" className="czn-hero-reticle" />
        <img src="./assets/ui/emblem_nightmare.png" alt="" className="czn-hero-emblem" />
      </div>

      <div className="czn-container czn-hero-content">
        <div className="czn-hero-copy">
          <div className="czn-hero-kicker czn-enter czn-enter--1">
            <img src="./assets/ui/logo_czn_mark.png" alt="" aria-hidden="true" className="czn-hero-kicker-mark" />
            <span>Bản Việt hóa cộng đồng · Đồng bộ trực tiếp GitHub</span>
          </div>

          <h1 className="czn-hero-title czn-enter czn-enter--1">
            VIỆT HÓA{' '}
            <span className="czn-hero-title-accent">CHAOS ZERO NIGHTMARE</span>
          </h1>

          <p className="czn-hero-lead czn-enter czn-enter--2">
            Bộ cài Tiếng Việt cho máy tính Windows và điện thoại Android. Link tải lấy trực tiếp từ
            trang phát hành chính thức, luôn cập nhật theo bản mới nhất.
          </p>

          {/* Signature CZN Capsule CTA Buttons inspired by official in-game orange & carbon capsules */}
          <div className="czn-hero-actions czn-enter czn-enter--3">
            <a
              href={primaryPlatform.href}
              className="czn-capsule-btn czn-capsule-btn--primary czn-btn-shimmer"
              download={primaryPlatform.fileName}
            >
              <PlatformIcon
                platform={primaryPlatform.os}
                size={primaryPlatform.os === 'android' ? 22 : 20}
              />
              <span className="czn-btn-meta">
                <span className="czn-btn-title">{primaryPlatform.label}</span>
                <span className="czn-btn-sub">{primaryPlatform.sub}</span>
              </span>
              <span className="czn-capsule-ring-accent" aria-hidden="true" />
            </a>

            <a
              href={secondaryPlatform.href}
              className="czn-capsule-btn czn-capsule-btn--dark"
              download={secondaryPlatform.fileName}
            >
              <PlatformIcon
                platform={secondaryPlatform.os}
                size={secondaryPlatform.os === 'android' ? 22 : 19}
              />
              <span className="czn-btn-meta">
                <span className="czn-btn-title">{secondaryPlatform.label}</span>
                <span className="czn-btn-sub">{secondaryPlatform.sub}</span>
              </span>
            </a>
          </div>

          {/* Ink-wash brush ribbon inspired by in-game story option bar (zero rectangular alert box) */}
          <div className="czn-ink-ribbon czn-enter czn-enter--4">
            <GameIcon name="language" size={16} className="czn-ink-ribbon-icon" />
            <span>
              Cài xong, vào Cài đặt trong game đổi ngôn ngữ chữ sang{' '}
              <span className="jp-text">日本語</span> để hiện Tiếng Việt.
            </span>
          </div>
        </div>
      </div>

      {/* Open Architectural Telemetry Ledger — zero enclosing boxes, hairline dividers + live game ECG */}
      <div className="czn-container">
        <div
          className="czn-ledger czn-enter czn-enter--5"
          role="region"
          aria-label="Thông tin bản hiện tại"
        >
          <div className="czn-ledger-grid">
            {/* Metric 01 */}
            <div className="czn-ledger-cell">
              <div className="czn-ledger-top">
                <span className="czn-ledger-index">01</span>
                <span className="czn-ledger-label">Bản dịch hiện tại</span>
              </div>
              <div className="czn-ledger-value czn-ledger-value--accent">
                {data?.translationVersion ? `v${data.translationVersion}` : '—'}
              </div>
              <div className="czn-ledger-meta">
                <span>Windows v{win?.version ?? '—'}</span>
                <span className="czn-ledger-dot" aria-hidden="true" />
                <span>Android v{adb?.version ?? '—'}</span>
              </div>
            </div>

            {/* Metric 02 */}
            <div className="czn-ledger-cell">
              <div className="czn-ledger-top">
                <span className="czn-ledger-index">02</span>
                <span className="czn-ledger-label">Cập nhật gần nhất</span>
              </div>
              <div className="czn-ledger-value">
                <span>{updated.date}</span>
                {updated.time && <span className="czn-ledger-time">{updated.time}</span>}
              </div>
              <div className="czn-ledger-meta">Theo thời điểm tải tệp mới lên GitHub</div>
            </div>

            {/* Metric 03 */}
            <div className="czn-ledger-cell">
              <div className="czn-ledger-top">
                <span className="czn-ledger-index">03</span>
                <span className="czn-ledger-label">Khối lượng đã dịch</span>
              </div>
              <div className="czn-ledger-value">
                {totalLines > 0 ? `${formatViNumber(animatedTotalLines)} dòng` : '—'}
              </div>
              {totalLines > 0 && (
                <>
                  <div className="czn-ledger-bar" aria-hidden="true">
                    <span className="czn-ledger-bar-text" style={{ width: `${textRatio}%` }} />
                    <span
                      className="czn-ledger-bar-story"
                      style={{ width: `${100 - textRatio}%` }}
                    />
                  </div>
                  <div className="czn-ledger-meta">
                    <span>{formatViNumber(textCount)} giao diện</span>
                    <span className="czn-ledger-dot" aria-hidden="true" />
                    <span>{formatViNumber(storyCount)} thoại</span>
                    {!progressMatchesLive && data?.snapshotVersion
                      ? ` (v${data.snapshotVersion})`
                      : ''}
                  </div>
                </>
              )}
            </div>

            {/* Metric 04 */}
            <div className="czn-ledger-cell">
              <div className="czn-ledger-top">
                <span className="czn-ledger-index">04</span>
                <span className="czn-ledger-label">Nguồn phát hành</span>
              </div>
              <div className="czn-ledger-value">
                <span
                  className={`czn-hud-beacon ${
                    syncState.source === 'live' ? 'czn-hud-beacon--live' : 'czn-hud-beacon--muted'
                  }`}
                  aria-hidden="true"
                />
                <span>{statusHeadline}</span>
              </div>
              <div className="czn-ledger-meta">
                GitHub Releases{checked.time ? ` · kiểm tra ${checked.time}` : ''}
              </div>
            </div>
          </div>

          {/* Subtle live Chaos Zero Nightmare official electrocardiogram.frag pulse baseline */}
          <div className="czn-ledger-ecg-bar" aria-hidden="true">
            <EcgWaveCanvas
              stability={0.86}
              color={[0.953, 0.451, 0.129]}
              speed={1.8}
              active={revealed}
              className="czn-ledger-ecg"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
