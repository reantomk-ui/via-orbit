// ==UserScript==
// @name        Orbit for Via
// @namespace   orbit-for-via
// @version     1.0.0
// @description Orbit features for Via: cosmetic filtering, popup blocking, in-page translation, per-site toggle, stats
// @match       *://*/*
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_registerMenuCommand
// @grant       GM_xmlhttpRequest
// @grant       GM_addStyle
// @run-at      document-start
// ==/UserScript==

(function () {
  'use strict';

  /* ---------- constants ---------- */
  var P = 'orbit_';
  var CACHE_KEY = P + 'fc';
  var CACHE_TIME_KEY = P + 'fct';
  var CACHE_TTL = 86400000;
  var SITE_KEY = P + 'sites';
  var STATS_KEY = P + 'stats';
  var TARGET_LANG_KEY = P + 'targetlang';
  var POPUP_KEY = P + 'popup';
  var COSMETIC_KEY = P + 'cosmetic';
  var SCRIPT_CACHE_KEY = P + 'scripts';
  var SCRIPT_CACHE_TIME_KEY = P + 'scriptst';
  var SCRIPT_TTL = 604800000; // 7 days

  /* ---------- storage helpers ---------- */
  function getJSON(key, def) {
    try { var v = GM_getValue(key, null); return v ? JSON.parse(v) : def; }
    catch (e) { return def; }
  }
  function setJSON(key, val) { GM_setValue(key, JSON.stringify(val)); }

  /* ---------- per-site settings ---------- */
  function siteSettings() { return getJSON(SITE_KEY, {}); }
  function saveSiteSettings(s) { setJSON(SITE_KEY, s); }
  function siteEnabled() {
    var s = siteSettings();
    return s[location.hostname] !== false;
  }
  function toggleSite() {
    var s = siteSettings();
    s[location.hostname] = !siteEnabled();
    saveSiteSettings(s);
    location.reload();
  }

  /* ---------- stats ---------- */
  function getStats() { return getJSON(STATS_KEY, { blocked: 0, pages: 0 }); }
  function saveStats(s) { setJSON(STATS_KEY, s); }
  function bumpBlocked(n) {
    var s = getStats();
    s.blocked += (n || 1);
    saveStats(s);
    updateBadge();
  }
  function bumpPage() {
    var s = getStats();
    s.pages++;
    saveStats(s);
  }

  /* ---------- target language ---------- */
  function getTargetLang() { return GM_getValue(TARGET_LANG_KEY, 'en'); }
  function setTargetLang(lang) { GM_setValue(TARGET_LANG_KEY, lang); }

  /* ---------- popup blocking ---------- */
  function popupBlocked() { return GM_getValue(POPUP_KEY, true); }

  /* ---------- cosmetic toggle ---------- */
  function cosmeticEnabled() { return GM_getValue(COSMETIC_KEY, true); }

  /* ---------- floating O button + panel ---------- */
  var panelOpen = false;
  var btn, panel;

  function createUI() {
    if (document.getElementById('__orbit_btn')) return;
    btn = document.createElement('div');
    btn.id = '__orbit_btn';
    btn.textContent = 'O';
    btn.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647;width:40px;height:40px;border-radius:50%;background:#1a73e8;color:#fff;font:bold 18px/40px sans-serif;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3);user-select:none;-webkit-tap-highlight-color:transparent;';
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      togglePanel();
    });
    document.documentElement.appendChild(btn);

    panel = document.createElement('div');
    panel.id = '__orbit_panel';
    panel.style.cssText = 'position:fixed;right:12px;bottom:60px;z-index:2147483647;background:#1e1e2e;color:#e0e0e0;border-radius:12px;padding:12px;min-width:220px;font:13px/1.5 sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.4);display:none;';
    document.documentElement.appendChild(panel);
    renderPanel();
  }

  function togglePanel() {
    panelOpen = !panelOpen;
    panel.style.display = panelOpen ? 'block' : 'none';
    if (panelOpen) renderPanel();
  }

  function renderPanel() {
    var s = getStats();
    var host = location.hostname;
    panel.innerHTML =
      '<div style="font-weight:bold;margin-bottom:8px;color:#fff;">Orbit for Via</div>' +
      '<div style="margin-bottom:6px;">Site: ' + esc(host) + '</div>' +
      '<div style="margin-bottom:6px;">Cosmetic: ' + (cosmeticEnabled() ? 'ON' : 'OFF') + '</div>' +
      '<div style="margin-bottom:6px;">Popup block: ' + (popupBlocked() ? 'ON' : 'OFF') + '</div>' +
      '<div style="margin-bottom:6px;">Translate: ' + (translationActive ? 'ON' : 'OFF') + '</div>' +
      '<div style="margin-bottom:8px;">Blocked: ' + s.blocked + ' | Pages: ' + s.pages + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
        '<button id="__op_toggle_site" style="flex:1;padding:6px;border:none;border-radius:6px;background:#333;color:#fff;cursor:pointer;">Toggle site</button>' +
        '<button id="__op_toggle_cosmetic" style="flex:1;padding:6px;border:none;border-radius:6px;background:#333;color:#fff;cursor:pointer;">Toggle cosmetic</button>' +
        '<button id="__op_toggle_popup" style="flex:1;padding:6px;border:none;border-radius:6px;background:#333;color:#fff;cursor:pointer;">Toggle popup</button>' +
        '<button id="__op_translate" style="flex:1;padding:6px;border:none;border-radius:6px;background:#1a73e8;color:#fff;cursor:pointer;">Translate page</button>' +
        '<button id="__op_restore" style="flex:1;padding:6px;border:none;border-radius:6px;background:#555;color:#fff;cursor:pointer;">Restore original</button>' +
      '</div>' +
      '<div style="margin-top:8px;font-size:11px;color:#888;">Target lang: ' + getTargetLang() + '</div>';

    bindPanelButtons();
  }

  function bindPanelButtons() {
    var b;
    b = document.getElementById('__op_toggle_site');
    if (b) b.addEventListener('click', toggleSite);
    b = document.getElementById('__op_toggle_cosmetic');
    if (b) b.addEventListener('click', function () {
      GM_setValue(COSMETIC_KEY, !cosmeticEnabled());
      location.reload();
    });
    b = document.getElementById('__op_toggle_popup');
    if (b) b.addEventListener('click', function () {
      GM_setValue(POPUP_KEY, !popupBlocked());
      renderPanel();
    });
    b = document.getElementById('__op_translate');
    if (b) b.addEventListener('click', startTranslation);
    b = document.getElementById('__op_restore');
    if (b) b.addEventListener('click', restoreTranslation);
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function updateBadge() {
    if (!btn) return;
    var s = getStats();
    btn.title = 'Orbit: ' + s.blocked + ' blocked';
  }

  /* ---------- translation state ---------- */
  var translationActive = false;
  var pageLang = '';

  function targetLangActive() { return translationActive; }

  function normalizeLang(raw) {
    var lang = (raw || '').trim().toLowerCase().replace(/_/g, '-');
    var primary = lang.split('-')[0];
    if (!/^[a-z]{2,3}$/.test(primary)) return null;
    if (primary === 'zh') return (lang.indexOf('hant') >= 0 || lang.indexOf('tw') >= 0 || lang.indexOf('hk') >= 0) ? 'zh-TW' : 'zh-CN';
    if (primary === 'he') return 'iw';
    if (primary === 'jv') return 'jw';
    return primary;
  }

  /* ---------- translation bridge ---------- */
  function setupTranslationBridge() {
    window.__orbitPageLang = '';
    window.OrbitTranslate = {
      setPageLanguage: function (token, lang) {
        pageLang = normalizeLang(lang) || pageLang;
        window.__orbitPageLang = pageLang || '';
      },
      request: function (token, id, payload) {
        var texts;
        try { texts = JSON.parse(payload); } catch (e) { if (window.__orbitTr) window.__orbitTr.fail(id); return; }
        var source = (pageLang || 'auto');
        var target = getTargetLang();
        if (source === target || (source.split('-')[0] === target.split('-')[0] && source.indexOf('zh') !== 0)) {
          if (window.__orbitTr) window.__orbitTr.done(id, texts);
          return;
        }
        var url = 'https://translate.googleapis.com/translate_a/t?client=gtx&format=html' +
          '&sl=' + encodeURIComponent(source) +
          '&tl=' + encodeURIComponent(target);
        var body = texts.map(function (t) { return 'q=' + encodeURIComponent(t); }).join('&');
        GM_xmlhttpRequest({
          method: 'POST',
          url: url,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'User-Agent': navigator.userAgent
          },
          data: body,
          onload: function (resp) {
            try {
              if (resp.status < 200 || resp.status > 299) throw new Error('HTTP ' + resp.status);
              var raw = JSON.parse(resp.responseText);
              if (raw.length !== texts.length) throw new Error('length mismatch');
              var out = [];
              for (var i = 0; i < raw.length; i++) {
                var item = raw[i];
                out.push(Array.isArray(item) ? (item[0] || '') : String(item));
              }
              if (window.__orbitTr) window.__orbitTr.done(id, out);
            } catch (e) {
              if (window.__orbitTr) window.__orbitTr.fail(id);
            }
          },
          onerror: function () {
            if (window.__orbitTr) window.__orbitTr.fail(id);
          }
        });
      }
    };
  }

  function startTranslation() {
    translationActive = true;
    loadOrbitScript('translate', function (code) {
      if (!code) { translationActive = false; return; }
      try {
        window.eval(code);
        if (window.__orbitTr) window.__orbitTr.start(1);
      } catch (e) {
        translationActive = false;
      }
      renderPanel();
    });
  }

  function restoreTranslation() {
    if (window.__orbitTr) window.__orbitTr.restore();
    translationActive = false;
    renderPanel();
  }

  /* ---------- popup blocking ---------- */
  function setupPopupBlocking() {
    if (!popupBlocked()) return;
    var origOpen = window.open;
    window.open = function (url, target, features) {
      if (url && isAdUrl(String(url))) {
        bumpBlocked(1);
        return null;
      }
      return origOpen.apply(window, arguments);
    };
  }

  function isAdUrl(url) {
    var adPatterns = [
      'doubleclick', 'googlesyndication', 'googleadservices', 'adnxs', 'outbrain',
      'taboola', 'mgid', 'revcontent', 'propellerads', 'popads', 'exoclick',
      'juicyads', 'adsterra', 'hilltopads', 'adcolony', 'vungle', 'mopub'
    ];
    var lower = url.toLowerCase();
    for (var i = 0; i < adPatterns.length; i++) {
      if (lower.indexOf(adPatterns[i]) >= 0) return true;
    }
    return false;
  }

  /* ---------- cosmetic filtering ---------- */
  function setupCosmetic() {
    if (!cosmeticEnabled() || !siteEnabled()) return;

    var coreCss = '.adsbygoogle,.ad-banner,.ad-container,.advertisement,.reklam-alani,[id^="google_ads_iframe"],[id^="div-gpt-ad"],ins.adsbygoogle{display:none!important;}';
    try { GM_addStyle(coreCss); } catch (e) { injectStyle(coreCss); }

    loadOrbitScript('cosmetic', function (code) {
      if (!code) return;
      try {
        var s = document.createElement('script');
        s.textContent = code;
        (document.head || document.documentElement).appendChild(s);
      } catch (e) { /* ignore */ }
    });

    window.__orbit = {
      css: function (css) { if (css) injectStyle(css); },
      procedural: function (json) { /* handled by cosmetic runtime */ },
      generic: function (on) { /* no native engine; skip */ }
    };

    window.OrbitCosmetic = {
      requestGenericCss: function (classesJson, idsJson) {
        // Without native engine, skip generic matching
      }
    };

    bumpPage();
  }

  function injectStyle(css) {
    var style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ---------- script loading (cached) ---------- */
  var ORBIT_SCRIPTS = {
    cosmetic: 'https://raw.githubusercontent.com/egeeuzun/orbit/master/app/src/main/assets/orbit_cosmetic.js',
    translate: 'https://raw.githubusercontent.com/egeeuzun/orbit/master/app/src/main/assets/orbit_translate.js'
  };

  function loadOrbitScript(name, callback) {
    var cache = getJSON(SCRIPT_CACHE_KEY, {});
    var cacheTime = getJSON(SCRIPT_CACHE_TIME_KEY, {});
    if (cache[name] && cacheTime[name] && (Date.now() - cacheTime[name] < SCRIPT_TTL)) {
      callback(cache[name]);
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url: ORBIT_SCRIPTS[name],
      onload: function (resp) {
        if (resp.status >= 200 && resp.status < 300 && resp.responseText) {
          cache[name] = resp.responseText;
          cacheTime[name] = Date.now();
          setJSON(SCRIPT_CACHE_KEY, cache);
          setJSON(SCRIPT_CACHE_TIME_KEY, cacheTime);
          callback(resp.responseText);
        } else {
          callback(cache[name] || null);
        }
      },
      onerror: function () {
        callback(cache[name] || null);
      }
    });
  }

  /* ---------- filter list fetching (optional, cached) ---------- */
  var FILTER_LISTS = [
    'https://ublockorigin.github.io/uAssets/filters/filters.txt',
    'https://ublockorigin.github.io/uAssets/filters/badware.txt',
    'https://ublockorigin.github.io/uAssets/filters/privacy.txt',
    'https://ublockorigin.github.io/uAssets/filters/quick-fixes.txt',
    'https://ublockorigin.github.io/uAssets/filters/unbreak.txt',
    'https://easylist.to/easylist/easylist.txt',
    'https://easylist.to/easylist/easyprivacy.txt',
    'https://pgl.yoyo.org/adservers/serverlist.php?hostformat=adblockplus&mimetype=plaintext',
    'https://filters.adtidy.org/extension/ublock/filters/11.txt',
    'https://filters.adtidy.org/extension/ublock/filters/13.txt',
    'https://filters.adtidy.org/extension/ublock/filters/1.txt',
    'https://easylist-downloads.adblockplus.org/advblock.txt'
  ];

  function fetchAndApplyLists() {
    var cache = GM_getValue(CACHE_KEY, null);
    var cacheTime = GM_getValue(CACHE_TIME_KEY, 0);
    if (cache && (Date.now() - cacheTime < CACHE_TTL)) {
      applyFilterCss(cache);
      return;
    }
    var results = [];
    var pending = FILTER_LISTS.length;
    FILTER_LISTS.forEach(function (url) {
      GM_xmlhttpRequest({
        method: 'GET',
        url: url,
        onload: function (resp) {
          results.push(resp.responseText || '');
          if (--pending === 0) {
            var css = parseFilterLists(results);
            GM_setValue(CACHE_KEY, css);
            GM_setValue(CACHE_TIME_KEY, Date.now());
            applyFilterCss(css);
          }
        },
        onerror: function () {
          if (--pending === 0) {
            var css = parseFilterLists(results);
            applyFilterCss(css);
          }
        }
      });
    });
  }

  function parseFilterLists(texts) {
    var selectors = [];
    var seen = {};
    texts.forEach(function (text) {
      var lines = (text || '').split('\n');
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (line.indexOf('##') < 0) continue;
        if (line.charAt(0) === '!' || line.charAt(0) === '[') continue;
        var idx = line.indexOf('##');
        var sel = line.substring(idx + 2).trim();
        if (!sel || sel.indexOf('+js') === 0) continue;
        if (line.substring(0, idx).trim() !== '') continue;
        if (!seen[sel]) {
          seen[sel] = 1;
          selectors.push(sel);
        }
      }
    });
    if (selectors.length > 500) selectors = selectors.slice(0, 500);
    return selectors.length ? selectors.join(',') + '{display:none!important;}' : '';
  }

  function applyFilterCss(css) {
    if (css) injectStyle(css);
  }

  /* ---------- GM menu commands ---------- */
  try {
    GM_registerMenuCommand('Orbit: Toggle site', toggleSite);
    GM_registerMenuCommand('Orbit: Toggle cosmetic', function () {
      GM_setValue(COSMETIC_KEY, !cosmeticEnabled());
      location.reload();
    });
    GM_registerMenuCommand('Orbit: Translate page', startTranslation);
    GM_registerMenuCommand('Orbit: Restore original', restoreTranslation);
  } catch (e) { /* ignore */ }

  /* ---------- init ---------- */
  function init() {
    if (!siteEnabled()) return;
    bumpPage();
    createUI();
    setupPopupBlocking();
    setupCosmetic();
    setupTranslationBridge();

    try { fetchAndApplyLists(); } catch (e) { /* ignore */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
