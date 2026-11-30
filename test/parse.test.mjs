import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Test the filter list parser logic (extracted from orbit-for-via.user.js)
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
  return selectors;
}

describe('parseFilterLists', () => {
  it('extracts generic ## selectors', () => {
    var text = '##.adsbygoogle\n##.ad-banner\n##[id^="google_ads_iframe"]';
    var result = parseFilterLists([text]);
    assert.deepEqual(result, ['.adsbygoogle', '.ad-banner', '[id^="google_ads_iframe"]']);
  });

  it('skips comments and headers', () => {
    var text = '! comment\n[header]\n##.real-rule';
    var result = parseFilterLists([text]);
    assert.deepEqual(result, ['.real-rule']);
  });

  it('skips domain-specific rules', () => {
    var text = 'example.com##.specific\n##.generic';
    var result = parseFilterLists([text]);
    assert.deepEqual(result, ['.generic']);
  });

  it('skips scriptlet rules', () => {
    var text = '##+js(nobab)\n##.real-rule';
    var result = parseFilterLists([text]);
    assert.deepEqual(result, ['.real-rule']);
  });

  it('deduplicates selectors', () => {
    var text = '##.dup\n##.dup\n##.other';
    var result = parseFilterLists([text]);
    assert.deepEqual(result, ['.dup', '.other']);
  });

  it('handles empty input', () => {
    var result = parseFilterLists(['']);
    assert.deepEqual(result, []);
  });

  it('handles multiple texts', () => {
    var result = parseFilterLists(['##.a', '##.b']);
    assert.deepEqual(result, ['.a', '.b']);
  });
});

// Test host matching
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

describe('isAdUrl', () => {
  it('detects ad domains', () => {
    assert.equal(isAdUrl('https://doubleclick.net/ad'), true);
    assert.equal(isAdUrl('https://example.com/page'), false);
  });

  it('is case insensitive', () => {
    assert.equal(isAdUrl('https://DOUBLECLICK.NET/ad'), true);
  });
});

// Test lang normalization
function normalizeLang(raw) {
  var lang = (raw || '').trim().toLowerCase().replace(/_/g, '-');
  var primary = lang.split('-')[0];
  if (!/^[a-zAZ]{2,3}$/.test(primary)) return null;
  if (primary === 'zh') return (lang.indexOf('hant') >= 0 || lang.indexOf('tw') >= 0 || lang.indexOf('hk') >= 0) ? 'zh-TW' : 'zh-CN';
  if (primary === 'he') return 'iw';
  if (primary === 'jv') return 'jw';
  return primary;
}

describe('normalizeLang', () => {
  it('normalizes simple codes', () => {
    assert.equal(normalizeLang('en'), 'en');
    assert.equal(normalizeLang('tr'), 'tr');
  });

  it('normalizes zh variants', () => {
    assert.equal(normalizeLang('zh-CN'), 'zh-CN');
    assert.equal(normalizeLang('zh-TW'), 'zh-TW');
    assert.equal(normalizeLang('zh-Hant'), 'zh-TW');
  });

  it('normalizes special cases', () => {
    assert.equal(normalizeLang('he'), 'iw');
    assert.equal(normalizeLang('jv'), 'jw');
  });

  it('rejects invalid input', () => {
    assert.equal(normalizeLang(''), null);
    assert.equal(normalizeLang('123'), null);
  });
});
