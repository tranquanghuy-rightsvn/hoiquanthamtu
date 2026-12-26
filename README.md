# Hội Quán Thám Tử

Website tĩnh cho Hội Quán Thám Tử, dẫn chuyện bằng hai nhân vật Gà và Hiraku.
Không cần cài package, không có bước build.

## Chạy trên máy

```bash
cd html
python3 -m http.server 8080
```

Mở `http://localhost:8080`.

Mọi đường dẫn đều tuyệt đối dạng `/slug/` (mỗi trang là `slug/index.html`),
nên phải chạy qua web server tĩnh với `html/` làm gốc, không mở thẳng file.

## Cấu trúc

```
html/
├── index.html                 Trang chủ, tổng hợp mọi mục
├── vu-an/                     19 vụ án lấy từ fanpage thamtuvui, ảnh ở assets/vu-an/
├── cau-do/                    46 câu đố lấy từ fanpage, ảnh ở assets/cau-do/ (mục Lời giải chờ cập nhật)
├── game/                      Sảnh game + game/<slug>/
├── truyen-ngan/               Tab Tất cả / Miễn phí / Trả phí
├── truyen-dai/                Tab Tất cả / Miễn phí / Trả phí
├── truyen/                    Nội dung truyện, gồm mục lục và từng chương
├── blog/                   Nhật ký của Gà, đọc trọn trong danh sách
├── ve-chung-toi/
├── cua-hang/                  Cửa hàng: 3 quầy boardgame, sách, phụ kiện
├── video/                     Video (sắp ra mắt)
└── assets/
```

## Tài nguyên

| Tệp | Vai trò |
| --- | --- |
| `style.css` | Giao diện gốc của trang chủ. Không sửa. |
| `site.css` | Header mới, component dùng chung, mọi trang được thêm vào |
| `game.css` | Bảng màu tối riêng cho khu game |
| `site.js` | Dropdown, drawer menu, bộ lọc, tìm kiếm |
| `app.js` | Tương tác riêng của trang chủ |
| `paywall.js` | Ví Xu và cổng nội dung trả phí |
| `riddle.js` | Chấm đáp án câu đố và mở gợi ý |
| `reader.js` | Cỡ chữ và nền khi đọc truyện |
| `boc-soi.js` | Game Bốc Sỏi: lượt chơi, thoại và nước đi của Hiraku |
| `doc-suy-nghi.js` | Game Đọc Suy Nghĩ: Hiraku đoán lá bài người chơi nghĩ (ảnh lá bài trong `assets/bai/`) |
| `la-bai-boc-chay.js` | Game Lá Bài Bốc Cháy: 6 lá J, Q, K, khi úp bài cả 6 lá bị đổi sang lá cùng chữ cùng màu khác chất; Hiraku đốt 1 lá (lửa bằng mask + hạt), lật 5 lá còn lại |
| `nhat-ky-cua-vy.js`, `nhat-ky-cua-vy.css` | Game Nhật Ký Của Vỹ ở `/game/nhat-ky-cua-vy/`: một game ba phòng chơi nối tiếp, căn phòng 3D bằng Babylon.js (tải từ CDN jsdelivr), trang toàn màn hình không dùng header chung, chỉ có nút về sảnh game. `nhat-ky-cua-vy.js` là phòng thẩm vấn. Trang nhớ phòng đang chơi trong `sessionStorage` (`nkv-room`), lấy giao diện riêng của phòng đó từ `<template id="roomN">` rồi nạp script của phòng; hết phòng thì lưu phòng kế tiếp và tải lại trang |
| `nhat-ky-cua-vy-2.js` | Phòng thứ hai của Nhật Ký Của Vỹ (phòng điều tra, ghép ảnh bị xé lên khung để ra mật mã). Ảnh trong khung là `nhat-ky-cua-vy-anh-bien.jpg` |
| `nhat-ky-cua-vy-3.js` | Phòng thứ ba của Nhật Ký Của Vỹ (phòng bệnh án) |
| `/game/nghia-trang-so-9/` | Game Nghĩa Trang Số 9 (Three.js, trang toàn màn hình). Mọi file của game nằm gọn trong thư mục này, không nằm ở `assets/`; `luat.js` (luật sinh ván) và `ten.js` (che bí danh bậy) được API dùng chung. Ảnh bìa: `assets/nghia-trang-cover.jpg` |
| `con-mat-ngan-nam.js` | Game Con Mắt Ngàn Năm: bảng 100 số kèm ký tự cổ, con mắt đoán ký tự |
| `tim-thoi-vang-gia.js` | Game Tìm Thỏi Vàng Giả: kéo thả thỏi vàng lên cân, máy không chọn trước thỏi giả; mỗi vòng 3 lượt theo 3 kịch bản cân cố định, xáo thứ tự |
| `share.js` | Nút chia sẻ Facebook và copy link ở cuối các game (ảnh con mắt ở `assets/mat/`) |
| `shop.css`, `shop.js` | Cửa hàng: thẻ sản phẩm, trang chi tiết dạng khối, khung ảnh trượt (ảnh ở `assets/cua-hang/`) |
| `qc.js` | Popup quảng cáo ủng hộ HQTT (ảnh Crazy Sherlock `assets/cua-hang/crazy-sherlock/1.webp`, link Shopee): Bốc Sỏi vòng 2 sang 3, Cân Vàng vòng 1 sang 2, đọc truyện sau 30 giây. Khối Donate trang chủ không dùng file này: mã VietQR `assets/qc/donate-qr.png` viết thẳng trong `index.html`. Trang truyện mới phải thêm `<script src="/assets/qc.js">` |
| `auth.js` | Popup đăng nhập / đăng ký (demo, không gửi dữ liệu) |

Header (menu) và footer viết cứng trong HTML của từng trang, không dùng
JavaScript để dựng, để link thật nằm sẵn trong mã nguồn cho SEO. Sửa menu thì
sửa đồng loạt cả 26 file `index.html` (popup đăng nhập/đăng ký cũng
viết cứng ở cuối mỗi trang); mục đang chọn đánh dấu bằng
`class="nav-link is-active" aria-current="page"`. `site.js` chỉ gắn hành vi
mở/đóng dropdown và menu mobile.

Card trong trang danh sách là HTML tĩnh; JavaScript chỉ lọc và ẩn hiện theo
thuộc tính `data-*`. Tắt JavaScript vẫn đọc được toàn bộ nội dung.

## Ghi chú

Ví Xu, việc mở khoá chương trả phí, biểu mẫu liên hệ và bốn màn game đều là
bản mô phỏng. Không có giao dịch thật và không có dữ liệu nào rời khỏi trình
duyệt — tất cả lưu trong `localStorage`.

## SEO

- Mỗi trang có khối `<!-- seo --> … <!-- /seo -->` trong `<head>`: canonical, Open Graph, Twitter card, JSON-LD (website, bài viết, sản phẩm, breadcrumb). Tên miền chính: `https://hoiquanthamtu.com`.
- Ảnh chia sẻ 1200×630 cho từng trang ở `assets/og/` (tên file = đường dẫn trang, `/` đổi thành `--`; trang chủ là `trang-chu.jpg`).
- `sitemap.xml`, `robots.txt` ở gốc `html/`. Trang Truyện dài và Video đang trống nên chưa đưa vào sitemap.
- `404.html` là trang báo không tìm thấy (noindex).
- Đường dẫn cũ `/blog-ga/…` chuyển 301 sang `/blog/…` (khai ở `vercel.json` và `_redirects`).
- Thêm trang mới: nhớ thêm khối SEO, ảnh OG và một dòng trong `sitemap.xml`.

## Tài khoản (đăng ký, đăng nhập, trang cá nhân)

- Giao diện: popup đăng nhập/đăng ký có sẵn trên mọi trang, `assets/auth.js` gọi API và bật/tắt nút tài khoản trên header; trang cá nhân `/tai-khoan/` (`assets/account.js`).
- API: Cloudflare Worker trong thư mục `api/` (`api/src/index.js`), dữ liệu ở D1 (`api/migrations/`). Chỉ chạy ở `hoiquanthamtu.com/api/*`; trên bản `*.vercel.app` không có API.
- Mật khẩu băm PBKDF2-SHA256 có salt; phiên đăng nhập là cookie HttpOnly, D1 chỉ lưu SHA-256 của token; sai mật khẩu 8 lần trong 15 phút thì bị chặn tạm.
- Chạy thử trên máy: `cd api && npm install && npm run migrate:local && npm run dev`, mở `http://127.0.0.1:8787`.
- Deploy: đăng nhập wrangler bằng tài khoản Cloudflare đang giữ tên miền, rồi `npm run deploy` và `npm run migrate:remote` trong `api/`.

## Xếp hạng Nghĩa Trang Số 9

- API ở `api/src/nghia-trang.js` (`/api/nghia-trang/van|vao|goi|dao|mo|bang`), bảng D1 trong `api/migrations/0003_nghia_trang.sql`. Máy chủ phát ván không kèm đáp án, tự bấm giờ và chấm; mỗi gợi ý cộng 1 phút, thắng dưới 1 phút không lên bảng.
- Chưa deploy API thì game vẫn chơi được, chỉ không có bảng xếp hạng.
- Bật xếp hạng: trong `api/` chạy `npm install`, `npm run migrate:remote` rồi `npm run deploy` (cần Node 22 trở lên, đăng nhập wrangler bằng tài khoản Cloudflare giữ tên miền). Sửa `luat.js` hoặc `ten.js` thì phải deploy lại API.

## Cửa hàng

- 3 quầy: `/cua-hang/boardgame/`, `/cua-hang/sach/`, `/cua-hang/phu-kien-trinh-tham/`. Trang `/cua-hang/` hiện tối đa 6 sản phẩm nổi bật mỗi quầy; quầy chưa có hàng hiện "Sắp có sản phẩm".
- Sản phẩm vẫn ở `/cua-hang/<tên-sản-phẩm>/` (breadcrumb có thêm cấp quầy). Thêm sản phẩm mới: tạo trang sản phẩm, chép thẻ `.shop-card` vào quầy tương ứng ở `/cua-hang/` và trang quầy, thêm link mua vào `LINKS` trong `assets/shop.js`, cập nhật số sản phẩm trong menu dropdown "Cửa hàng".
- Link mua của mọi sản phẩm nằm trong `LINKS` của `assets/shop.js`, khóa trùng tên thư mục `/cua-hang/<khóa>/` (5 boardgame cũ đi qua `CARD_KEY`). Bấm thẻ hoặc "Xem chi tiết" mở Shopee, "Xem giới thiệu" mở trang chi tiết. Ngày 06/12/2026 thêm 16 món có trang chi tiết: 12 món lấy ảnh, giá, thông tin từ chính trang Shopee affiliate; 4 boardgame (Conan – Hồi Kết, Hanamikoji, Secret Hitler, Betrayal) lấy ảnh từ nguồn khác và chưa ghi giá vì Shopee chặn truy cập lúc lấy dữ liệu.
