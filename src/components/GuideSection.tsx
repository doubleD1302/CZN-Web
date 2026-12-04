import { useCallback, useRef, useState } from 'react';
import { useScrollReveal, useSectionParallax } from '../hooks/useMotion';
import { GameIcon } from './GameIcon';
import { PlatformIcon } from './PlatformIcon';

interface GuideSectionProps {
  defaultTab: 'windows' | 'android';
}

interface GuideStep {
  num: string;
  title: string;
  bullets: string[];
  note?: string;
}

const WINDOWS_STEPS: GuideStep[] = [
  {
    num: '01',
    title: 'Tải sẵn gói Tiếng Nhật trong game (chỉ làm lần đầu)',
    bullets: [
      'Mở Chaos Zero Nightmare → vào Cài đặt (hình bánh răng) → Ngôn ngữ văn bản → chọn 日本語 (Tiếng Nhật).',
      'Chờ game tải xong gói ngôn ngữ (khoảng 1 phút), sau đó tắt hẳn game.',
    ],
    note: 'Nếu trước đó bạn đã để sẵn Tiếng Nhật trong game thì chỉ cần tắt game và chuyển sang bước 2.',
  },
  {
    num: '02',
    title: 'Tải và mở tệp cài đặt Windows',
    bullets: [
      'Bấm nút Tải cho Windows ở trên rồi mở tệp .exe vừa tải về.',
      'Nếu Windows hiện bảng cảnh báo màu xanh "Windows protected your PC", bấm "More info" (Thông tin thêm) → "Run anyway" (Vẫn chạy).',
    ],
    note: 'Cảnh báo này xuất hiện vì đây là công cụ cộng đồng chưa đăng ký chứng thư trả phí với Microsoft.',
  },
  {
    num: '03',
    title: 'Chọn thư mục game và cài Tiếng Việt',
    bullets: [
      'Ứng dụng tự tìm thư mục game STOVE mặc định. Nếu bạn cài game ở ổ đĩa khác, bấm "Chọn thư mục" rồi trỏ vào thư mục ChaosZeroNightmare.',
      'Bấm nút [ Cài Tiếng Việt ] và chờ vài giây để ứng dụng tự sao lưu tệp gốc rồi cài bản dịch mới nhất.',
    ],
  },
  {
    num: '04',
    title: 'Mở game và kiểm tra ngôn ngữ',
    bullets: [
      'Mở lại game như bình thường và giữ ngôn ngữ văn bản là 日本語 (Tiếng Nhật) để hiển thị Tiếng Việt.',
      'Tên thẻ bài và tên kỹ năng được giữ tiếng Anh để bạn dễ tra cứu hướng dẫn chơi.',
    ],
  },
];

const ANDROID_STEPS: GuideStep[] = [
  {
    num: '01',
    title: 'Chuẩn bị trước khi cài',
    bullets: [
      'Điện thoại cần chạy Android 11 trở lên và đang kết nối Wi-Fi (bước ghép nối lần đầu cần Wi-Fi, không dùng 4G/5G).',
      'Mở game tải sẵn ngôn ngữ văn bản 日本語 (Tiếng Nhật) trong Cài đặt game, sau đó thoát hẳn game.',
    ],
  },
  {
    num: '02',
    title: 'Tải và cài ứng dụng Việt hóa (.apk)',
    bullets: [
      'Bấm nút Tải cho Android ở trên, tải xong chạm mở tệp .apk để cài đặt.',
      'Nếu điện thoại hỏi quyền "Cài đặt ứng dụng từ nguồn không xác định", bật cho phép đối với trình duyệt đang dùng rồi bấm Cài đặt.',
    ],
  },
  {
    num: '03',
    title: 'Bật Tùy chọn nhà phát triển & Gỡ lỗi không dây',
    bullets: [
      'Vào Cài đặt điện thoại → Giới thiệu điện thoại (hoặc Thông tin phần mềm) → chạm liên tiếp 7 lần vào dòng "Số bản dựng" (máy Xiaomi chạm 7 lần vào Phiên bản HyperOS / MIUI).',
      'Quay ra mục Cài đặt bổ sung / Hệ thống → mở Tùy chọn nhà phát triển → gạt bật "Gỡ lỗi không dây" và chọn Cho phép khi máy hỏi.',
    ],
  },
  {
    num: '04',
    title: 'Ghép nối điện thoại bằng mã 6 số (chỉ làm 1 lần đầu)',
    bullets: [
      'Mở ứng dụng CZN Việt Hóa → vào mục Kết nối → chọn "Ghép nối lần đầu" → bấm "Ghép nối qua Thông báo" để ứng dụng mở sẵn mục Gỡ lỗi không dây.',
      'Chạm dòng "Ghép nối thiết bị bằng mã ghép nối" để hiện mã 6 số và 5 số cổng.',
      'Kéo thanh thông báo từ cạnh trên màn hình xuống và nhập 6 số đó vào ô trả lời (hoặc dùng Chia đôi màn hình).',
    ],
    note: 'Không bấm nút thoát làm tắt hộp thoại mã 6 số vì mã sẽ đổi ngay. Từ những lần sau chỉ cần bấm "Kết nối nhanh".',
  },
  {
    num: '05',
    title: 'Cài Tiếng Việt và vào game',
    bullets: [
      'Quay lại màn hình chính ứng dụng, bấm [ Cài Tiếng Việt ] và chờ khoảng 10–30 giây để ứng dụng tự tải bản dịch và áp dụng.',
      'Ứng dụng hỗ trợ tự tắt Gỡ lỗi không dây sau khi cài xong. Vào game và giữ ngôn ngữ văn bản là 日本語 (Tiếng Nhật).',
    ],
  },
];

const OEM_NOTES = [
  {
    oem: 'Xiaomi / POCO / Redmi',
    tip: 'Vào Tùy chọn nhà phát triển, bật thêm "Gỡ lỗi USB (Cài đặt bảo mật)". Nếu báo lỗi không ghi được tệp, tắt thêm "Tối ưu hóa hệ thống / MIUI" rồi cài lại.',
  },
  {
    oem: 'Samsung (Galaxy)',
    tip: 'Không thoát khỏi màn hình mã 6 số vì mã sẽ đóng ngay. Hãy kéo thanh thông báo xuống để nhập mã, hoặc dùng Chia đôi màn hình.',
  },
  {
    oem: 'OPPO / Realme / OnePlus',
    tip: 'Vào Tùy chọn nhà phát triển, kéo xuống cuối và bật dòng "Tắt giám sát quyền" (Disable permission monitoring) để tránh bị chặn khi chép bản dịch.',
  },
  {
    oem: 'Vivo / iQOO',
    tip: 'Giữ Wi-Fi ổn định trong lúc ghép nối và bật quyền hiển thị thông báo cho ứng dụng CZN Việt Hóa để hiện ô nhập mã 6 số.',
  },
];

export function GuideSection({ defaultTab }: GuideSectionProps) {
  const { ref, visible } = useScrollReveal<HTMLElement>(0.04);
  const timelineRef = useRef<HTMLOListElement | null>(null);
  const [tab, setTab] = useState<'windows' | 'android'>(defaultTab);
  const [showOem, setShowOem] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const steps = tab === 'windows' ? WINDOWS_STEPS : ANDROID_STEPS;

  const handleTimelineProgress = useCallback(
    (progress: number) => {
      const nextIdx = Math.min(steps.length - 1, Math.floor(progress * steps.length));
      setActiveStepIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    },
    [steps.length]
  );

  // The timeline <ol> is keyed by tab (remounts on switch), so re-bind the
  // scroll coordinator to the new node whenever the tab changes.
  useSectionParallax(timelineRef, handleTimelineProgress, tab);

  return (
    <section
      id="guide"
      ref={ref}
      className={`czn-section czn-guide-section czn-reveal ${visible ? 'czn-reveal--visible' : ''}`}
    >
      <div className="czn-container">
        <div className="czn-section-head">
          <div className="czn-section-title-row">
            <span className="czn-accent-bar" aria-hidden="true" />
            <h2 className="czn-section-title">HƯỚNG DẪN CÀI ĐẶT</h2>
            <span className="czn-stripe-fill" aria-hidden="true" />
          </div>
          <p className="czn-section-sub">
            Chọn đúng thiết bị bên dưới để xem từng bước chi tiết.
          </p>
        </div>

        {/* Sleek capsule segment switch with gliding active pill */}
        <div
          className={`czn-pill-switch ${tab === 'android' ? 'czn-pill-switch--right' : ''}`}
          role="tablist"
          aria-label="Chọn thiết bị để xem hướng dẫn"
        >
          <span className="czn-pill-switch-thumb" aria-hidden="true" />
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'windows'}
            className={`czn-pill-tab ${tab === 'windows' ? 'czn-pill-tab--active' : ''}`}
            onClick={() => setTab('windows')}
          >
            <PlatformIcon platform="windows" size={17} />
            <span>Windows</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'android'}
            className={`czn-pill-tab ${tab === 'android' ? 'czn-pill-tab--active' : ''}`}
            onClick={() => setTab('android')}
          >
            <PlatformIcon platform="android" size={19} />
            <span>Android</span>
          </button>
        </div>

        {/* Open editorial timeline ledger — zero enclosing step cards */}
        <ol key={tab} ref={timelineRef} className="czn-timeline czn-tab-fade" role="tabpanel">
          <span className="czn-timeline-rail" aria-hidden="true">
            <span className="czn-timeline-rail-fill" />
          </span>

          {steps.map((step, idx) => {
            const lit = idx <= activeStepIdx;
            return (
              <li
                key={step.num}
                className={`czn-timeline-row czn-reveal-item ${
                  lit ? 'czn-timeline-row--active' : ''
                }`}
                style={{ transitionDelay: `${idx * 65}ms` }}
              >
                <div className={`czn-step-ring ${lit ? 'czn-step-ring--active' : ''}`}>
                  <span>{step.num}</span>
                </div>
                <div className="czn-timeline-body">
                  <h3 className="czn-step-title">{step.title}</h3>
                  <ul className="czn-step-bullets">
                    {step.bullets.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                  {step.note && (
                    <p className="czn-step-note">
                      <strong>Lưu ý:</strong> {step.note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {tab === 'android' && (
          <div className="czn-oem-drawer">
            <button
              type="button"
              className="czn-oem-toggle"
              aria-expanded={showOem}
              onClick={() => setShowOem((v) => !v)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <GameIcon name="warning" size={16} className="czn-feature-icon--brass" />
                <span>Lưu ý riêng cho các hãng máy: Xiaomi, Samsung, OPPO, Vivo</span>
              </span>
              <span className={`czn-chevron ${showOem ? 'czn-chevron--open' : ''}`}>▼</span>
            </button>

            <div
              className={`czn-collapse ${showOem ? 'czn-collapse--open' : ''}`}
              aria-hidden={!showOem}
            >
              <div className="czn-collapse-inner">
                <div className="czn-oem-ledger" aria-label="Lưu ý theo dòng máy Android">
                  {OEM_NOTES.map((item) => (
                    <div key={item.oem} className="czn-oem-entry">
                      <div className="czn-oem-name">{item.oem}</div>
                      <p className="czn-oem-tip">{item.tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Official CZN ink-brush ribbon reminder */}
        <div className="czn-ink-ribbon czn-ink-ribbon--wide">
          <GameIcon name="language" size={18} className="czn-ink-ribbon-icon" />
          <span>
            Nhớ đổi ngôn ngữ văn bản trong game sang <span className="jp-text">日本語</span>{' '}
            (Tiếng Nhật) sau khi cài để game hiển thị Tiếng Việt.
          </span>
        </div>
      </div>
    </section>
  );
}
