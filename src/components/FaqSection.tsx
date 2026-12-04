import { useState } from 'react';
import { useScrollReveal } from '../hooks/useMotion';

const FAQ_ITEMS = [
  {
    q: 'Cài xong vẫn thấy tiếng Anh hoặc tiếng Nhật thì chỉnh ở đâu?',
    a: 'Game chưa có mục Tiếng Việt riêng nên bản dịch được gán vào mục Tiếng Nhật. Bạn mở game → vào Cài đặt (hình bánh răng) → Ngôn ngữ văn bản → chọn 日本語 (Tiếng Nhật) để hiện Tiếng Việt. Phần lồng tiếng vẫn chỉnh tự do theo ý muốn.',
  },
  {
    q: 'Cài trên Android có cần Root máy, cắm máy tính hay cài thêm ứng dụng phụ không?',
    a: 'Không cần. Ứng dụng sử dụng tính năng Gỡ lỗi không dây có sẵn từ Android 11 trở lên, thao tác thẳng trên điện thoại qua Wi-Fi. Bạn chỉ cần ghép nối mã 6 số ở lần đầu, các lần sau bấm Kết nối nhanh là xong.',
  },
  {
    q: 'Tại sao Windows hoặc Android hiện cảnh báo khi mở tệp tải về?',
    a: 'Vì bộ cài do cộng đồng tự làm, không mua chứng thư trả phí từ Microsoft hay đưa lên Google Play nên hệ điều hành thường hiện cảnh báo tệp lạ. Trên Windows bạn chọn "More info" → "Run anyway"; trên Android bạn bật cho phép cài từ nguồn không xác định cho trình duyệt là cài được bình thường.',
  },
  {
    q: 'Cài Việt hóa có ảnh hưởng tới tài khoản game không?',
    a: 'Bộ cài chỉ thay đổi các tệp văn bản hiển thị trên máy (lời thoại, giao diện, mô tả kỹ năng), không sửa lối chơi và không can thiệp máy chủ game.',
  },
  {
    q: 'Game cập nhật phiên bản mới bị mất Tiếng Việt thì làm sao?',
    a: 'Mỗi khi game có bản cập nhật mới, hệ thống game sẽ tải lại bộ chữ gốc. Bạn chỉ cần mở lại ứng dụng Việt hóa đã cài sẵn, cập nhật bản dịch mới (nếu có) rồi bấm Cài Tiếng Việt lại một lần là được.',
  },
  {
    q: 'Dùng mạng 4G/5G có cài trên Android được không?',
    a: 'Riêng lúc ghép nối Gỡ lỗi không dây lần đầu, hệ điều hành Android yêu cầu máy đang kết nối Wi-Fi (có thể dùng Wi-Fi nhà hoặc bắt tạm điểm phát Wi-Fi từ máy khác). Sau khi cài xong, bạn tắt Wi-Fi và chơi game bằng 4G/5G bình thường.',
  },
  {
    q: 'Muốn gỡ Tiếng Việt để về bản gốc thì làm thế nào?',
    a: 'Trước khi cài, ứng dụng luôn tự sao lưu dữ liệu gốc của bạn. Bạn mở ứng dụng → vào mục Thiết lập → bấm "Khôi phục bản gốc" để đưa game về nguyên bản tiếng Nhật.',
  },
];

export function FaqSection() {
  const { ref, visible } = useScrollReveal<HTMLElement>(0.04);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section
      id="faq"
      ref={ref}
      className={`czn-section czn-faq-section czn-reveal ${visible ? 'czn-reveal--visible' : ''}`}
    >
      <div className="czn-container">
        <div className="czn-section-head">
          <div className="czn-section-title-row">
            <span className="czn-accent-bar" aria-hidden="true" />
            <h2 className="czn-section-title">CÂU HỎI THƯỜNG GẶP</h2>
            <span className="czn-stripe-fill" aria-hidden="true" />
          </div>
          <p className="czn-section-sub">
            Bấm vào từng câu hỏi bên dưới để xem câu trả lời chi tiết.
          </p>
        </div>

        {/* Open numbered hairline index — zero stacked rectangular card boxes */}
        <div className="czn-faq-index">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openIndex === idx;
            const num = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={idx}
                className={`czn-faq-row czn-reveal-item ${open ? 'czn-faq-row--open' : ''}`}
                style={{ transitionDelay: `${idx * 42}ms` }}
              >
                <button
                  type="button"
                  className="czn-faq-trigger"
                  aria-expanded={open}
                  onClick={() => setOpenIndex(open ? null : idx)}
                >
                  <span className="czn-faq-num" aria-hidden="true">
                    {num}
                  </span>
                  <span className="czn-faq-q">{item.q}</span>
                  <span
                    className={`czn-faq-plus ${open ? 'czn-faq-plus--open' : ''}`}
                    aria-hidden="true"
                  >
                    +
                  </span>
                </button>
                <div
                  className={`czn-collapse ${open ? 'czn-collapse--open' : ''}`}
                  aria-hidden={!open}
                >
                  <div className="czn-collapse-inner">
                    <div className="czn-faq-answer">{item.a}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
