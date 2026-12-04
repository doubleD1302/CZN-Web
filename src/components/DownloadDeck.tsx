import { useRef, useState } from 'react';
import {
  usePrefersReducedMotion,
  useScrollReveal,
  useSectionParallax,
} from '../hooks/useMotion';
import {
  formatBytes,
  formatViDateTime,
  formatViNumber,
} from '../services/githubSync';
import type { PlatformArtifact, SyncState } from '../types/release';
import { GameIcon } from './GameIcon';
import { PlatformIcon } from './PlatformIcon';

interface DownloadDeckProps {
  syncState: SyncState;
  visitorPlatform: 'windows' | 'android' | 'other';
}

interface PlatformStageMeta {
  indexNum: string;
  os: 'windows' | 'android';
  title: string;
  subtitle: string;
  osTag: string;
  bannerSrc: string;
  videoSrc?: string;
  bannerAlt: string;
  tone: 'vermilion' | 'brass';
  ctaLabel: string;
  packNote: string;
  points: string[];
}

const WINDOWS_STAGE: PlatformStageMeta = {
  indexNum: '01',
  os: 'windows',
  title: 'Windows',
  subtitle: 'Bản PC trên STOVE · Windows 10 / 11',
  osTag: 'WINDOWS PC',
  bannerSrc: './assets/art/windows-bridge.webp',
  bannerAlt: 'Bản cài đặt cho máy tính Windows',
  tone: 'vermilion',
  ctaLabel: 'Tải cho Windows',
  packNote: 'Bộ cài tự tải gói này khi cài, bạn không cần tải riêng trừ khi cần cài thủ công.',
  points: [
    'Tự tìm thư mục game STOVE, có nút chọn thư mục riêng nếu cài ở ổ đĩa khác.',
    'Khi có bản dịch mới chỉ cần mở lại ứng dụng để cập nhật, không cần tải lại bộ cài.',
    'Tự sao lưu dữ liệu gốc trước khi cài, có sẵn nút khôi phục về bản gốc.',
  ],
};

const ANDROID_STAGE: PlatformStageMeta = {
  indexNum: '02',
  os: 'android',
  title: 'Android',
  subtitle: 'Android 11 trở lên · Cài trực tiếp trên điện thoại',
  osTag: 'ANDROID',
  bannerSrc: './assets/art/android-zerosystem.webp',
  videoSrc: './assets/video/eclipse-rift.mp4',
  bannerAlt: 'Bản cài đặt cho điện thoại Android',
  tone: 'brass',
  ctaLabel: 'Tải cho Android',
  packNote: 'Ứng dụng tự tải bản dịch này bên trong, bạn không cần tải riêng.',
  points: [
    'Cài trực tiếp bằng Wi-Fi trên điện thoại, không cần máy tính hay Root máy.',
    'Không cần cài thêm ứng dụng trung gian từ bên thứ ba.',
    'Hỗ trợ tự tắt chế độ gỡ lỗi sau khi cài xong để mở game bình thường.',
  ],
};

interface PlatformStageProps {
  artifact: PlatformArtifact | undefined;
  meta: PlatformStageMeta;
  recommended: boolean;
  reverse?: boolean;
}

function PlatformStage({ artifact, meta, recommended, reverse = false }: PlatformStageProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  useSectionParallax(stageRef);

  const [showDetails, setShowDetails] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isBrass = meta.tone === 'brass';

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn quyền sao chép
    }
  };

  return (
    <article
      ref={stageRef}
      className={`czn-stage czn-reveal-item ${reverse ? 'czn-stage--reverse' : ''} ${
        isBrass ? 'czn-stage--brass' : ''
      } ${recommended ? 'czn-stage--recommended' : ''}`}
    >
      {/* Diagonal-slashed cinematic visual stage (pure game art / live H.264 eclipse loop) */}
      <div className="czn-stage-visual">
        <div className="czn-stage-media-clip">
          <div className="czn-stage-parallax">
            <img
              src={meta.bannerSrc}
              alt={meta.bannerAlt}
              className="czn-stage-img"
              loading="lazy"
            />
            {meta.videoSrc && !reducedMotion && (
              <video
                className="czn-stage-video"
                src={meta.videoSrc}
                poster={meta.bannerSrc}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
              />
            )}
          </div>
          <div className="czn-stage-media-scrim" aria-hidden="true" />
          <div className="czn-stage-sheen" aria-hidden="true" />
        </div>

        {/* Floating authentic game geometric watermark orbiting on scroll */}
        <img
          src={isBrass ? './assets/ui/symbol_zero.png' : './assets/ui/deco_astrolabe_arc.png'}
          alt=""
          aria-hidden="true"
          className={`czn-stage-ornament ${isBrass ? 'czn-stage-ornament--zero' : ''}`}
        />

        <span className="czn-stage-ghost-num" aria-hidden="true">
          {meta.indexNum}
        </span>

        <div className="czn-stage-float-tags">
          <span className={`czn-stage-tag ${isBrass ? 'czn-stage-tag--brass' : ''}`}>
            <PlatformIcon platform={meta.os} size={14} />
            <span>{meta.osTag}</span>
          </span>
          {recommended && <span className="czn-stage-rec">Thiết bị của bạn</span>}
        </div>
      </div>

      {/* Open editorial content column — zero enclosing box border */}
      <div className="czn-stage-info">
        <div className="czn-stage-head">
          <div className="czn-stage-title-row">
            <span className={`czn-stage-emblem ${isBrass ? 'czn-stage-emblem--brass' : ''}`}>
              <PlatformIcon platform={meta.os} size={22} />
            </span>
            <div>
              <h3 className="czn-stage-title">{meta.title}</h3>
              <p className="czn-stage-sub">{meta.subtitle}</p>
            </div>
          </div>
          <span className={`czn-stage-version ${isBrass ? 'czn-stage-version--brass' : ''}`}>
            {artifact ? `v${artifact.version}` : '—'}
          </span>
        </div>

        {/* Open hairline spec strip (no grey nested boxes) */}
        <div className="czn-spec-row">
          <div className="czn-spec-item">
            <span className="czn-spec-k">Dung lượng</span>
            <span className="czn-spec-v">{artifact ? formatBytes(artifact.size) : '—'}</span>
          </div>
          <div className="czn-spec-item">
            <span className="czn-spec-k">Cập nhật</span>
            <span className="czn-spec-v">{formatViDateTime(artifact?.updatedAt)}</span>
          </div>
          <div className="czn-spec-item">
            <span className="czn-spec-k">Lượt tải</span>
            <span className="czn-spec-v">
              {artifact?.downloadCount !== null && artifact?.downloadCount !== undefined
                ? formatViNumber(artifact.downloadCount)
                : '—'}
            </span>
          </div>
        </div>

        <ul className="czn-stage-points">
          {meta.points.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>

        <div className="czn-stage-actions">
          <a
            href={artifact?.downloadUrl ?? '#'}
            download={artifact?.fileName}
            className={`czn-capsule-btn czn-btn-shimmer ${
              isBrass ? 'czn-capsule-btn--brass' : 'czn-capsule-btn--primary'
            }`}
            aria-disabled={!artifact}
          >
            <PlatformIcon platform={meta.os} size={20} />
            <span className="czn-btn-title">
              {meta.ctaLabel}
              {artifact ? ` · v${artifact.version}` : ''}
            </span>
            <span className="czn-capsule-ring-accent" aria-hidden="true" />
          </a>

          <button
            type="button"
            className="czn-hairline-toggle"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((v) => !v)}
          >
            <span>Chi tiết tệp tải &amp; mã kiểm tra</span>
            <span className={`czn-chevron ${showDetails ? 'czn-chevron--open' : ''}`}>▼</span>
          </button>
        </div>

        {/* Unclipped expandable CZN data textbox readout */}
        <div
          className={`czn-collapse ${showDetails ? 'czn-collapse--open' : ''}`}
          aria-hidden={!showDetails}
        >
          <div className="czn-collapse-inner">
            {artifact && (
              <div className="czn-data-drawer">
                <div className="czn-detail-line">
                  <span className="czn-spec-k">Tên tệp</span>
                  <code className="czn-inline-code">{artifact.fileName}</code>
                </div>

                <div>
                  <div className="czn-spec-k" style={{ marginBottom: 6 }}>
                    Mã kiểm tra tệp (SHA-256)
                  </div>
                  {artifact.sha256 ? (
                    <div className="czn-textbox-field">
                      <code className="czn-hash-code">{artifact.sha256}</code>
                      <button
                        type="button"
                        className={`czn-copy-btn ${
                          copiedKey === `${artifact.platform}-app` ? 'czn-copy-btn--done' : ''
                        }`}
                        onClick={() => handleCopy(artifact.sha256!, `${artifact.platform}-app`)}
                      >
                        <GameIcon
                          name={copiedKey === `${artifact.platform}-app` ? 'check' : 'copy'}
                          size={13}
                        />
                        {copiedKey === `${artifact.platform}-app` ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--czn-muted)' }}>
                      Chưa có mã kiểm tra cho bản này.
                    </span>
                  )}
                </div>

                {artifact.translationPack && (
                  <div className="czn-pack-row">
                    <div>
                      <div className="czn-spec-k">
                        Gói dữ liệu Tiếng Việt v{artifact.translationPack.version} (
                        {formatBytes(artifact.translationPack.size)})
                      </div>
                      <div style={{ color: 'var(--czn-muted)', marginTop: 3 }}>
                        {meta.packNote}
                      </div>
                    </div>
                    <a
                      href={artifact.translationPack.downloadUrl}
                      download={artifact.translationPack.fileName}
                      className="czn-inline-link"
                    >
                      Tải gói lẻ
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function DownloadDeck({ syncState, visitorPlatform }: DownloadDeckProps) {
  const { ref, visible } = useScrollReveal<HTMLElement>(0.04);
  const data = syncState.data;

  return (
    <section
      id="download"
      ref={ref}
      className={`czn-section czn-download-section czn-reveal ${visible ? 'czn-reveal--visible' : ''}`}
    >
      <div className="czn-container">
        <div className="czn-section-head">
          <div className="czn-section-title-row">
            <span className="czn-accent-bar" aria-hidden="true" />
            <h2 className="czn-section-title">TẢI BỘ CÀI</h2>
            <span className="czn-stripe-fill" aria-hidden="true" />
          </div>
          <p className="czn-section-sub">
            Chọn đúng phiên bản theo máy bạn đang chơi. Tệp tải thẳng từ máy chủ GitHub, không qua
            link rút gọn.
          </p>
        </div>

        <div className="czn-stages-stack">
          <PlatformStage
            artifact={data?.windows}
            meta={WINDOWS_STAGE}
            recommended={visitorPlatform === 'windows'}
          />
          <PlatformStage
            artifact={data?.androidLocalAdb}
            meta={ANDROID_STAGE}
            recommended={visitorPlatform === 'android'}
            reverse
          />
        </div>
      </div>
    </section>
  );
}
