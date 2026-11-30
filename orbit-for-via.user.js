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
        var source = (