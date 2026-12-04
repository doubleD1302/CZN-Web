import { useEffect, useState, type MouseEvent } from 'react';
import { smoothScrollToSection } from '../hooks/useMotion';
import { GITHUB_RELEASES_URL } from '../services/githubSync';
import type { SyncState } from '../types/release';
import { GameIcon } from './GameIcon';
import { SocialIcon } from './SocialIcon';

interface NavbarProps {
  syncState: SyncState;
  onRefresh: () => void;
  scrollProgress: number;
  activeSection: string;
}

const NAV_ITEMS = [
  { id: 'download', label: 'Tải về' },
  { id: 'guide', label: 'Hướng dẫn' },
  { id: 'changelog', label: 'Bản cập nhật' },
  { id: 'faq', label: 'Hỏi đáp' },
] as const;

export function Navbar({
  syncState,
  onRefresh,
  scrollProgress,
  activeSection,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    smoothScrollToSection(id);
  };

  const versionLabel = syncState.data?.translationVersion
    ? `v${syncState.data.translationVersion}`
    : '…';

  const statusText = syncState.syncing
    ? 'Đang kiểm tra…'
    : syncState.source === 'live'
      ? 'Bản mới nhất'
      : syncState.source === 'cached'
        ? 'Đã lưu gần đây'
        : 'Bản lưu sẵn';

  const dotClass = syncState.syncing
    ? 'czn-status-dot--syncing'
    : syncState.source === 'live'
      ? 'czn-status-dot--live'
      : 'czn-status-dot--muted';

  return (
    <header className={`czn-nav ${scrolled ? 'czn-nav--scrolled' : ''}`}>
      <div className="czn-container czn-nav-inner">
        <a
          href="#top"
          onClick={handleNavClick('top')}
          className="czn-brand"
          aria-label="Chaos Zero Nightmare Việt Hóa"
        >
          <img
            src="./assets/ui/logo_czn_stacked.png"
            alt="Chaos Zero Nightmare"
            className="czn-brand-logo"
          />
          <span className="czn-brand-meta">
            <span>Việt Hóa</span>
            <span className="czn-brand-sep" aria-hidden="true" />
            <span className="czn-brand-ver">{versionLabel}</span>
          </span>
        </a>

        <nav className="czn-nav-links" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={handleNavClick(item.id)}
              className={`czn-nav-link ${activeSection === item.id ? 'czn-nav-link--active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="czn-nav-actions">
          <button
            type="button"
            className={`czn-sync-pill ${syncState.syncing ? 'czn-sync-pill--syncing' : ''}`}
            onClick={onRefresh}
            disabled={syncState.syncing}
            title="Kiểm tra lại phiên bản mới trên trang phát hành"
          >
            <span className={`czn-status-dot ${dotClass}`} aria-hidden="true" />
            <span>{statusText}</span>
            <GameIcon
              name="update"
              size={14}
              className={syncState.syncing ? 'czn-icon-spin' : ''}
            />
          </button>

          <a
            href={GITHUB_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="czn-repo-btn"
            aria-label="Mở trang phát hành trên GitHub"
          >
            <SocialIcon brand="github" size={16} />
            <span className="czn-repo-btn-label">GitHub</span>
          </a>
        </div>
      </div>

      {/* Live sync scanline OR continuous vermilion scroll laser */}
      <div className="czn-nav-progress-track" aria-hidden="true">
        {syncState.syncing ? (
          <div className="czn-nav-sync-scan" />
        ) : (
          <div
            className="czn-nav-progress-bar"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        )}
      </div>
    </header>
  );
}
