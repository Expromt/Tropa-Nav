/*
 * Уведомление об использовании cookie (уведомительный порядок).
 * Яндекс.Метрика подключается сразу при заходе на страницу; баннер сообщает
 * об этом и скрывается после нажатия «Понятно».
 */
(function () {
  var KEY = 'tropa_cookie_consent';

  function loadMetrika() {
    var s = document.createElement('script');
    s.src = '/assets/metrika.js';
    s.async = true;
    document.head.appendChild(s);
  }

  function isAcknowledged() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return false;
      if (raw === 'accepted' || raw === 'declined' || raw === 'acknowledged') return true;
      var data = JSON.parse(raw);
      return !!(data && data.choice);
    } catch (e) {
      return false;
    }
  }

  function saveAcknowledged() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ choice: 'acknowledged', ts: Date.now() }));
    } catch (e) {}
  }

  loadMetrika();

  var acknowledged = isAcknowledged();

  function initBanner() {
    var banner = document.getElementById('cookieBanner');
    if (!banner) return;
    if (acknowledged) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    var okBtn = document.getElementById('cookieAccept');
    if (okBtn) {
      okBtn.addEventListener('click', function () {
        saveAcknowledged();
        banner.hidden = true;
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBanner);
  } else {
    initBanner();
  }
})();
