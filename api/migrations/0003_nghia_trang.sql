-- Game "Nghĩa trang số 9": ván đang chơi (đáp án chỉ nằm ở máy chủ) và bảng xếp hạng.
CREATE TABLE ngt_van (
  id TEXT PRIMARY KEY,
  hat INTEGER NOT NULL,        -- hạt giống sinh ván, không gửi cho người chơi
  mau INTEGER NOT NULL,        -- hạt giống màu sắc, cảnh vật
  tao INTEGER NOT NULL,        -- các mốc giờ tính bằng mili giây
  bat INTEGER,                 -- lúc bấm "Bước vào"
  dao INTEGER,                 -- số mộ đã đào
  khoa INTEGER NOT NULL DEFAULT 0, -- sai mã thì chờ tới lúc này mới được thử lại
  xong INTEGER,
  goi TEXT NOT NULL DEFAULT '', -- các gợi ý đã xin
  ip TEXT
);
CREATE INDEX ngt_van_tao ON ngt_van(tao);
CREATE INDEX ngt_van_ip ON ngt_van(ip, tao);

CREATE TABLE ngt_diem (
  van TEXT PRIMARY KEY,
  may TEXT NOT NULL,           -- mã ngẫu nhiên của trình duyệt, không trả ra ngoài
  ten TEXT NOT NULL,
  goi INTEGER NOT NULL,
  tong INTEGER NOT NULL,       -- thời gian chơi + 1 phút mỗi gợi ý
  luc INTEGER NOT NULL,
  ngay TEXT NOT NULL           -- ngày theo giờ Việt Nam
);
CREATE INDEX ngt_diem_ngay ON ngt_diem(ngay, tong);
CREATE INDEX ngt_diem_tong ON ngt_diem(tong);
