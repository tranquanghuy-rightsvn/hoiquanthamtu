/* Popup quảng cáo ủng hộ HQTT (link tiếp thị Shopee, ảnh boardgame Crazy Sherlock).
   window.hqQC.show(text, from, onClose) để mở từ game; text là dòng năn nỉ, bỏ trống thì dùng câu mặc định;
   onClose (không bắt buộc) chạy một lần sau khi popup đóng; popup chỉ đóng sau khi người đọc bấm sang Shopee.
   window.hqQC.once(text, from, onClose) dùng cho game: mỗi game (from) chỉ hiện 1 lần trong một phiên truy cập;
   đã hiện rồi thì bỏ qua popup và chạy onClose ngay.
   Tự gắn sẵn:
   - Trang đọc truyện (/truyen/...): hiện sau 30 giây người đọc ở lại trang (chỉ đếm lúc tab đang mở).
   Khối Donate trên trang chủ dùng mã VietQR viết thẳng trong index.html, không dùng file này. */
(function () {
  'use strict';

  var LINK = 'https://s.shopee.vn/9KjBEwM2b4';
  var IMG = '/assets/cua-hang/crazy-sherlock/1.webp';
  var DEFAULT_TEXT = 'Click để ủng hộ đội ngũ HQTT';
  var box = null;
  var lastFocus = null;
  var closed = null;

  /* Giống banner của trangsaotruyen: không có nút ×, không có "Để lần sau", bấm ra ngoài hay Esc
     cũng không đóng. Người đọc chỉ thoát được bằng cách bấm ảnh hoặc nút, tức là mở Shopee.
     Ảnh và nút là thẻ <a target="_blank"> thật (không dùng window.open) nên không bị trình duyệt
     chặn popup, và Shopee ghi nhận đây là lượt bấm thật của người dùng. */
  function build() {
    box = document.createElement('div');
    box.className = 'qc-overlay';
    box.hidden = true;
    var a = 'href="' + LINK + '" target="_blank" rel="nofollow sponsored noopener noreferrer" data-qc-ad';
    box.innerHTML =
      '<div class="qc-card" role="dialog" aria-modal="true" aria-labelledby="qc-title">' +
        '<p class="qc-tag">Quảng cáo</p>' +
        '<a class="qc-media" ' + a + ' aria-label="Xem boardgame Crazy Sherlock trên Shopee">' +
          '<img src="' + IMG + '" width="900" height="900" alt="Hộp game Crazy Sherlock" loading="lazy">' +
        '</a>' +
        '<p class="qc-plea" id="qc-title"></p>' +
        '<p class="qc-sub">Mỗi lượt bấm giúp Gà và Hiraku có thêm thời gian viết vụ án mới. Cảm ơn bạn rất nhiều!</p>' +
        '<a class="qc-btn" ' + a + '>Xem Crazy Sherlock <span>&rarr;</span></a>' +
      '</div>';
    document.body.appendChild(box);

    box.addEventListener('click', function (e) {
      if (!e.target.closest('[data-qc-ad]')) return;
      if (typeof window.gtag === 'function') window.gtag('event', 'qc_click', { qc_from: box.dataset.from || '' });
      /* Để trình duyệt mở tab Shopee xong rồi mới đóng popup */
      window.setTimeout(hide, 300);
    });
  }

  function show(text, from, onClose) {
    if (!document.body) return;
    if (!box) build();
    if (!box.hidden) return;
    box.querySelector('.qc-plea').textContent = text || DEFAULT_TEXT;
    box.dataset.from = from || '';
    closed = onClose || null;
    lastFocus = document.activeElement;
    box.hidden = false;
    document.documentElement.classList.add('qc-open');
    box.querySelector('.qc-btn').focus();
    if (typeof window.gtag === 'function') window.gtag('event', 'qc_show', { qc_from: from || '' });
  }

  var seen = {};
  function once(text, from, onClose) {
    var key = 'hqtt-qc-' + from;
    var done = seen[key];
    try { done = done || sessionStorage.getItem(key) === '1'; } catch (e) {}
    if (done) {
      if (onClose) onClose();
      return;
    }
    seen[key] = true;
    try { sessionStorage.setItem(key, '1'); } catch (e) {}
    show(text, from, onClose);
  }

  function hide() {
    if (!box || box.hidden) return;
    box.hidden = true;
    document.documentElement.classList.remove('qc-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    var done = closed;
    closed = null;
    if (done) done();
  }

  /* Chuyển sang Shopee bằng JS, mở tab mới (dành cho phần tử data-qc-go viết sẵn trong trang). */
  function go(from) {
    if (typeof window.gtag === 'function') window.gtag('event', 'qc_click', { qc_from: from || '' });
    var w = window.open(LINK, '_blank');
    if (w) w.opener = null;
    else location.href = LINK;
    return !!w;
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-qc-go]');
    if (t) go(t.getAttribute('data-qc-go'));
  });

  window.hqQC = { show: show, once: once, hide: hide, go: go };

  function init() {
    var path = location.pathname;

    /* Đọc truyện: đủ 30 giây người đọc thật sự ở trên trang thì hiện một lần. */
    if (/^\/truyen\/[^/]+/.test(path)) {
      var seconds = 0;
      var timer = window.setInterval(function () {
        if (document.hidden) return;
        if (++seconds >= 30) {
          window.clearInterval(timer);
          show('Click để ủng hộ đội ngũ HQTT', 'doc-truyen');
        }
      }, 1000);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
