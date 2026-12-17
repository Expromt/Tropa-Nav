(function () {
  var KEY = 'tropa_cookie_consent';
  var DECLINE_TTL = 24 * 60 * 60 * 1000;
  var metrikaRequested = false;

  function loadMetrika() {
    if (metrikaRequested) return;
    metrikaRequested = true;
    var s = document.createElement('script');
    s.src = '/assets/metrika.js';
    s.async = true;
    document.head.appendChild(s);
  }

  function readState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      if (raw === 'accepted') return { choice: 'accepted', ts: 0 };
      if (raw === 'declined') return { choice: 'declined', ts: 0 };
      var data = JSON.parse(raw);
      if (data && (data.choice === 'accepted' || data.choice === 'declined')) {
        return { choice: data.choice, ts: Number(data.ts) || 0 };
      }
    } catch (e) {}
    return null;
  }

  function saveState(choice) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ choice: choice, ts: Date.now() }));
    } catch (e) {}
  }

  var state = readState();
  var showBanner = true;

  if (state && state.choice === 'accepted') {
    showBanner = false;
    loadMetrika();
  } else if (state && state.choice === 'declined' && state.ts && (Date.now() - state.ts) < DECLINE_TTL) {
    showBanner = false;
  }

  function initBanner() {
    var banner = document.getElementById('cookieBanner');
    if (!banner) return;
    if (!showBanner) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    var acceptBtn = document.getElementById('cookieAccept');
    var declineBtn = document.getElementById('cookieDecline');
    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        saveState('accepted');
        banner.hidden = true;
        loadMetrika();
      });
    }
    if (declineBtn) {
      declineBtn.addEventListener('click', function () {
        saveState('declined');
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
