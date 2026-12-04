# Chaos Zero Nightmare Việt Hóa — Trang tải bộ cài

Trang web tải bộ cài Tiếng Việt cho **Chaos Zero Nightmare** trên **Windows** và **Android**.

**Địa chỉ:** https://doubled1302.github.io/CZN-Web/

## Trang này làm gì
- Lấy phiên bản, link tải, dung lượng và mã SHA-256 mới nhất trực tiếp từ GitHub Releases của [`doubleD1302/CZN-VH`](https://github.com/doubleD1302/CZN-VH) ngay trên trình duyệt người xem, nên có bản mới là trang tự hiện, không cần build lại.
- Chỉ trỏ tới hai loại tệp: `CZN_VietHoa_Windows_*.exe` và `CZN_VietHoa_LocalADB_v*.apk`.
- Có sẵn bản dữ liệu dự phòng `public/data/github-snapshot.json` để trang vẫn hiển thị khi GitHub tạm giới hạn truy cập.
- Hình ảnh, video, phông chữ và họa tiết giao diện lấy từ tài nguyên gốc của game (©Smilegate); nguồn gốc và SHA-256 từng tệp ghi ở `ASSET_PROVENANCE.json`.

## Lệnh
```bash
npm install
npm run sync:github   # cập nhật public/data/github-snapshot.json
npm test              # kiểm thử (Vitest)
npm run dev           # chạy thử tại http://127.0.0.1:5173
npm run build         # build trang tĩnh vào dist/
npm run preview       # xem bản build tại http://127.0.0.1:4173
```

`npm run sync:assets` chỉ chạy được trên máy có thư mục game (trích tài nguyên ở chế độ chỉ đọc); trên GitHub Actions dùng sẵn `public/assets/` trong repo.

## Deploy
Mỗi lần đẩy lên nhánh `main`, workflow `.github/workflows/deploy-pages.yml` tự build và đưa lên GitHub Pages. Workflow cũng chạy lại mỗi 6 tiếng để làm mới số dòng đã dịch và thông báo từ người dịch, và có thể chạy tay ở tab **Actions**.

Bản Việt hóa cộng đồng phi lợi nhuận, không trực thuộc Smilegate hay Super Creative.
