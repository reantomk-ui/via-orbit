# Orbit for Via

Orbit browser features ported to Via as a user script. Zero APK changes.

## What it does

- **Cosmetic filtering** — Orbit's 8 core `##` rules plus fetched uBlock/EasyList/AdGuard cosmetic rules, applied as CSS. Via's built-in AdBlock handles network-level blocking.
- **Popup blocking** — overrides `window.open` to block ad-domain popups.
- **In-page translation** — walks text nodes, viewport-priority, 3 concurrent requests, 300-node limit. Uses Google Translate endpoint via `GM_xmlhttpRequest`. No native engine needed.
- **Per-site toggle** — enable/disable all features per hostname.
- **Stats** — blocked element count and page count, persisted via `GM_setValue`.
- **Floating O button** — panel UI (Via does not render `GM_registerMenuCommand` entries).

## Install

1. Copy `orbit-for-via.user.js` to Via's user scripts folder.
2. In Via: Settings → Customization → User scripts → enable.
3. (Optional) Add filter list URLs from `orbit-filter-lists.txt` to Via AdBlock subscriptions.

## Files

- `orbit-for-via.user.js` — the user script (16 KB)
- `orbit-filter-lists.txt` — 28 Orbit filter list URLs for Via AdBlock
- `test/parse.test.mjs` — parser tests

## Translation

Target language defaults to English. Change via the panel or `GM_setValue('orbit_targetlang', 'tr')`.

Source language is auto-detected from `<html lang>` or the page's declared language.

## Limitations

- No native adblock engine (`libadblock_jni.so` cannot be injected into Via). Network blocking relies on Via's built-in AdBlock.
- Cosmetic filtering is CSS-based only; no generic class/id matching without the native engine.
- Filter lists are fetched and cached for 24 hours.
- Orbit runtime scripts (cosmetic + translate) are fetched from GitHub and cached for 7 days.

## License

MIT. Orbit browser is by egeeuzun. This port is independent.
