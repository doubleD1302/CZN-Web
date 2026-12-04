import { useRef, type MouseEvent } from 'react';
import { smoothScrollToSection, useSectionParallax } from '../hooks/useMotion';
import { GITHUB_RELEASES_URL } from '../services/githubSync';
import type { PortalReleaseData } from '../types/release';
import { GameIcon } from './GameIcon';
import { PlatformIcon } from './PlatformIcon';
import { SocialIcon } from './SocialIcon';

interface FooterProps {
  data: PortalReleaseData | null;
}

export function Footer({ data }: FooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  useSectionParallax(footerRef);

  const jump = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    smoothScrollToSection(id);
  };

  const win = data?.windows;
  const adb = data?.androidLocalAdb;

  return (
    <footer ref={footerRef} className="czn-footer">
      <div className="czn-footer-art" aria-hidden="true" />
      <div className="czn-footer-veil" aria-hidden="true" />
      <img
        src="./assets/ui/deco_astrolabe_arc.png"
        alt=""
        aria-hidden="true"
        className="czn-footer-astrolabe"
      />

      <div className="czn-container czn-footer-shell">
        {/* Official game ornamental divider cleanly introducing the Footer realm */}
        <div className="czn-footer-ornament" aria-hidden="true">
          <span className="czn-footer-ornament-line" />
          <img
            src="./assets/ui/logo_czn_mark.png"
            alt=""
            className="czn-footer-ornament-mark"
          />
          <span className="czn-footer-ornament-line czn-footer-ornament-line--right" />
        </div>

        {/* Clearly divided 4-column editorial Footer grid */}
        <div className="czn-footer-grid">
          {/* Column 1: Brand Identity & Live Version Summary */}
          <div className="czn-footer-col czn-footer-col--brand">
            <img
              src="./assets/ui/logo_czn_stacked.png"
              alt="Chaos Zero Nightmare"
              className="czn-footer-logo"
            />
            <p className="czn-footer-lead">
              Dự án Việt hóa cộng đồng dành cho người chơi Chaos Zero Nightmare trên máy tính
              Windows và điện thoại Android.
            </p>
            <div className="czn-footer-ver-line">
              <span className="czn-footer-ver-accent">
                Bản dịch {data?.translationVersion ? `v${data.translationVersion}` : '—'}
              </span>
              <span className="czn-ledger-dot" aria-hidden="true" />
              <span>Windows {win ? `v${win.version}` : '—'}</span>
              <span className="czn-ledger-dot" aria-hidden="true" />
              <span>Android {adb ? `v${adb.version}` : '—'}</span>
            </div>
          </div>

          {/* Column 2: Site Navigation */}
          <nav className="czn-footer-col" aria-label="Điều hướng chân trang">
            <h3 className="czn-footer-heading">Điều hướng</h3>
            <ul className="czn-footer-list">
              <li>
                <a href="#top" onClick={jump('top')} className="czn-footer-nav-link">
                  <GameIcon name="home" size={14} className="czn-footer-link-icon" />
                  <span>Đầu trang</span>
                </a>
              </li>
              <li>
                <a href="#download" onClick={jump('download')} className="czn-footer-nav-link">
                  <GameIcon name="update" size={14} className="czn-footer-link-icon" />
                  <span>Tải bộ cài</span>
                </a>
              </li>
              <li>
                <a href="#guide" onClick={jump('guide')} className="czn-footer-nav-link">
                  <GameIcon name="unlock" size={14} className="czn-footer-link-icon" />
                  <span>Hướng dẫn cài đặt</span>
                </a>
              </li>
              <li>
                <a href="#changelog" onClick={jump('changelog')} className="czn-footer-nav-link">
                  <GameIcon name="notice" size={14} className="czn-footer-link-icon" />
                  <span>Bản cập nhật</span>
                </a>
              </li>
              <li>
                <a href="#faq" onClick={jump('faq')} className="czn-footer-nav-link">
                  <GameIcon name="info" size={14} className="czn-footer-link-icon" />
                  <span>Hỏi đáp</span>
                </a>
              </li>
            </ul>
          </nav>

          {/* Column 3: Direct Platform Downloads */}
          <div className="czn-footer-col">
            <h3 className="czn-footer-heading">Tải nhanh bộ cài</h3>
            <ul className="czn-footer-list">
              <li>
                <a
                  href={win?.downloadUrl ?? '#download'}
                  download={win?.fileName}
                  className="czn-footer-nav-link"
                >
                  <PlatformIcon platform="windows" size={14} className="czn-footer-link-icon" />
                  <span>Windows {win ? `(v${win.version})` : '(.exe)'}</span>
                </a>
              </li>
              <li>
                <a
                  href={adb?.downloadUrl ?? '#download'}
                  download={adb?.fileName}
                  className="czn-footer-nav-link"
                >
                  <PlatformIcon platform="android" size={15} className="czn-footer-link-icon" />
                  <span>Android {adb ? `(v${adb.version})` : '(.apk)'}</span>
                </a>
              </li>
              <li>
                <a href="#download" onClick={jump('download')} className="czn-footer-nav-link">
                  <GameIcon name="shield" size={14} className="czn-footer-link-icon" />
                  <span>Kiểm tra mã SHA-256</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Community & Support with Brand Vector Logos */}
          <div className="czn-footer-col">
            <h3 className="czn-footer-heading">Cộng đồng &amp; Hỗ trợ</h3>
            <ul className="czn-footer-list">
              <li>
                <a
                  href={data?.htmlUrl ?? GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="czn-footer-nav-link czn-footer-nav-link--brand"
                >
                  <SocialIcon brand="github" size={15} className="czn-footer-link-icon" />
                  <span>GitHub Phát hành</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/datnguyen.kei"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="czn-footer-nav-link czn-footer-nav-link--brand"
                >
                  <SocialIcon brand="facebook" size={15} className="czn-footer-link-icon" />
                  <span>Facebook hỗ trợ</span>
                </a>
              </li>
            </ul>
            <p className="czn-footer-note">
              Báo lỗi cài đặt hoặc góp ý câu chữ trực tiếp qua Facebook hỗ trợ.
            </p>
          </div>
        </div>

        {/* Distinct Bottom Attribution & Back-to-Top Bar */}
        <div className="czn-footer-bottom">
          <p className="czn-footer-disclaimer">
            Bản Việt hóa cộng đồng phi lợi nhuận. Không trực thuộc Smilegate hay Super Creative.
            Tài nguyên gốc của trò chơi thuộc bản quyền ©Smilegate.
          </p>
          <a href="#top" onClick={jump('top')} className="czn-footer-top-btn">
            <span>Về đầu trang</span>
            <span className="czn-footer-top-arrow" aria-hidden="true">
              ↑
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
