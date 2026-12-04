import { useState } from 'react';
import { useScrollReveal, useSectionParallax } from '../hooks/useMotion';
import {
  formatViDateTime,
  GITHUB_RELEASES_URL,
  parsePublicNoticeLines,
  parseReleaseNotes,
} from '../services/githubSync';
import type { SyncState } from '../types/release';
import { SafeText } from './SafeText';
import { SocialIcon } from './SocialIcon';

interface ChangelogSectionProps {
  syncState: SyncState;
}

export function ChangelogSection({ syncState }: ChangelogSectionProps) {
  const { ref, visible } = useScrollReveal<HTMLElement>(0.04);
  useSectionParallax(ref);
  const [activeTab, setActiveTab] = useState<'changes' | 'notice'>('changes');
  const data = syncState.data;
  const notes = parseReleaseNotes(data?.releaseBody ?? '');
  const noticeLines = parsePublicNoticeLines(data?.notice?.body ?? '');
  const displayVer = data?.releaseName || data?.translationVersion || '2.2';

  return (
    <section
      id="changelog"
      ref={ref}
      className={`czn-section czn-changelog-section czn-reveal ${
        visible ? 'czn-reveal--visible' : ''
      }`}
    >
      <div className="czn-changelog-bg" aria-hidden="true" />
      <div className="czn-changelog-veil" aria-hidden="true" />
      <span className="czn-changelog-ghost-ver" aria-hidden="true">
        v{displayVer}
      </span>

      <div className="czn-container" style={{ position: 'relative', zIndex: 2 }}>
        <div className="czn-section-head">
          <div className="czn-section-title-row">
            <span className="czn-accent-bar" aria-hidden="true" />
            <h2 className="czn-section-title">BẢN CẬP NHẬT MỚI NHẤT</h2>
            <span className="czn-stripe-fill" aria-hidden="true" />
          </div>
          <p className="czn-section-sub">
            Ghi chú thay đổi và thông báo mới nhất từ trang phát hành của dự án.
          </p>
        </div>

        {/* Open editorial split — zero rectangular card borders */}
        <div className="czn-changelog-split">
          <article className="czn-release-editorial czn-reveal-item">
            <div
              className="czn-editorial-tabs"
              role="tablist"
              aria-label="Xem ghi chú cập nhật hoặc thông báo"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'changes'}
                className={`czn-editorial-tab ${
                  activeTab === 'changes' ? 'czn-editorial-tab--active' : ''
                }`}
                onClick={() => setActiveTab('changes')}
              >
                Nội dung cập nhật {data?.releaseName ? `v${data.releaseName}` : ''}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'notice'}
                className={`czn-editorial-tab ${
                  activeTab === 'notice' ? 'czn-editorial-tab--active' : ''
                }`}
                onClick={() => setActiveTab('notice')}
              >
                Thông báo từ người dịch
              </button>
            </div>

            {activeTab === 'changes' ? (
              <div key="changes" className="czn-tab-panel czn-tab-fade" role="tabpanel">
                <div className="czn-release-meta">
                  <span className="czn-meta-accent">Phiên bản v{displayVer}</span>
                  <span className="czn-ledger-dot" aria-hidden="true" />
                  <span className="czn-meta-muted">
                    Cập nhật {formatViDateTime(data?.lastUpdatedAt)}
                  </span>
                </div>

                {notes.intro.map((line, i) => (
                  <p key={i} className="czn-release-intro">
                    <SafeText text={line} />
                  </p>
                ))}

                {notes.bullets.length > 0 && (
                  <ul className="czn-release-bullets">
                    {notes.bullets.map((bullet, i) => (
                      <li key={i} className="czn-release-bullet">
                        {bullet.label ? (
                          <>
                            <strong>{bullet.label}:</strong> <SafeText text={bullet.text} />
                          </>
                        ) : (
                          <SafeText text={bullet.text} />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div key="notice" className="czn-tab-panel czn-tab-fade" role="tabpanel">
                <div className="czn-release-meta">
                  <span className="czn-meta-accent">
                    {data?.notice?.title || 'Thông báo mới nhất'}
                  </span>
                  {data?.snapshotVersion && (
                    <>
                      <span className="czn-ledger-dot" aria-hidden="true" />
                      <span className="czn-meta-muted">Bản {data.snapshotVersion}</span>
                    </>
                  )}
                </div>

                <div className="czn-notice-body">
                  {noticeLines.length > 0 ? (
                    noticeLines.map((line, idx) => (
                      <p key={idx} style={{ margin: 0 }}>
                        <SafeText text={line} />
                      </p>
                    ))
                  ) : (
                    <p style={{ margin: 0 }}>
                      Nếu gặp lỗi trong quá trình cài đặt hoặc thấy đoạn dịch nào chưa khớp, bạn có
                      thể nhắn trực tiếp qua Facebook hỗ trợ bên cạnh.
                    </p>
                  )}
                </div>
              </div>
            )}
          </article>

          <aside
            className="czn-support-rail czn-reveal-item"
            style={{ transitionDelay: '110ms' }}
          >
            <img
              src="./assets/ui/emblem_nightmare.png"
              alt=""
              aria-hidden="true"
              className="czn-support-emblem"
            />
            <span className="czn-support-kicker">Kênh hỗ trợ trực tiếp</span>
            <h3 className="czn-support-title">Cần hỗ trợ hoặc báo lỗi?</h3>
            <p className="czn-support-desc">
              Gặp trục trặc khi cài, thiếu dòng dịch hay game vừa có bản cập nhật mới — bạn nhắn trực
              tiếp để được kiểm tra sớm nhất.
            </p>
            <div className="czn-support-stack">
              <a
                href="https://www.facebook.com/datnguyen.kei"
                target="_blank"
                rel="noopener noreferrer"
                className="czn-capsule-link czn-capsule-link--accent"
              >
                <SocialIcon brand="facebook" size={16} />
                <span>Nhắn Facebook hỗ trợ</span>
              </a>
              <a
                href={data?.htmlUrl ?? GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="czn-capsule-link"
              >
                <SocialIcon brand="github" size={16} />
                <span>Xem bài đăng gốc trên GitHub</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
