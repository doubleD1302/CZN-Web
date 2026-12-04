import { useState } from 'react';
import { smoothScrollToSection } from '../hooks/useMotion';
import type { PortalReleaseData } from '../types/release';
import { GameIcon } from './GameIcon';
import { PlatformIcon } from './PlatformIcon';
import { SocialIcon } from './SocialIcon';

interface CompanionWidgetProps {
  data: PortalReleaseData | null;
}

export function CompanionWidget({ data }: CompanionWidgetProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="czn-companion-dock">
      {open && (
        <div className="czn-panel czn-companion-card" role="dialog" aria-label="Lối tắt tải nhanh">
          <img
            src="./assets/ui/corner_triangle.png"
            alt=""
            aria-hidden="true"
            className="czn-panel-notch czn-panel-notch--orange"
          />
          <div className="czn-companion-head">
            <span className="czn-companion-title">Lối tắt nhanh</span>
            <button
              type="button"
              className="czn-companion-close"
              aria-label="Đóng lối tắt"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <div className="czn-companion-actions">
            {data?.windows && (
              <a
                href={data.windows.downloadUrl}
                download={data.windows.fileName}
                className="czn-companion-action"
              >
                <span>Tải bản Windows (v{data.windows.version})</span>
                <PlatformIcon platform="windows" size={15} />
              </a>
            )}
            {data?.androidLocalAdb && (
              <a
                href={data.androidLocalAdb.downloadUrl}
                download={data.androidLocalAdb.fileName}
                className="czn-companion-action"
              >
                <span>Tải bản Android (v{data.androidLocalAdb.version})</span>
                <PlatformIcon platform="android" size={17} />
              </a>
            )}
            <a
              href="#guide"
              className="czn-companion-action"
              onClick={(e) => {
                e.preventDefault();
                setOpen(false);
                smoothScrollToSection('guide');
              }}
            >
              <span>Xem hướng dẫn cài đặt</span>
              <GameIcon name="unlock" size={14} />
            </a>
            <a
              href="https://www.facebook.com/datnguyen.kei"
              target="_blank"
              rel="noopener noreferrer"
              className="czn-companion-action"
            >
              <span>Nhắn Facebook hỗ trợ</span>
              <SocialIcon brand="facebook" size={15} />
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        className="czn-companion-fab"
        aria-label={open ? 'Đóng lối tắt nhanh' : 'Mở lối tắt nhanh'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        title="Lối tắt nhanh"
      >
        <img src="./assets/brand/companion.png" alt="Trợ lý CZN" />
      </button>
    </div>
  );
}
