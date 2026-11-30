# Orbit for Via

Orbit browser features ported to Via as a user script. Zero APK changes.

## What it does

- **Cosmetic filtering** — Orbit's 8 core `##` rules plus fetched uBlock/EasyList/AdGuard cosmetic rules, applied as CSS. Via's built-in AdBlock handles network-level blocking.
- **Popup blocking** — overrides `window.open` to block ad-domain popups.
- **In-page translation** — walks text nodes, viewport-priority, 3 concurrent requests, 300-node limit. Posts to the Google Translate endpoint through `GM_xmlhttpRequest`; no native engine needed.
- **Per-site toggle** — enable/disable all features per hostname.
- **Stats** — blocked element count and page count, persisted via `GM_setValue`.
- **Floating O button** — panel UI (Via does not render `GM_registerMenuCommand` entries).

## Install

1. Get `orbit-for-via.user.js` (see Assembling below, or the phone workspace copy).
2. In Via: Settings → Customization → User scripts → add the file.
3. Optional: add filter list URLs from `orbit-filter-lists.txt` to Via AdBlock subscriptions.

## Assembling `orbit-for-via.user.js`

The script is 16.4 KB, which exceeds the per-request limit of the tool used to push files here, so it is stored gzipped and base64-split under `.payload/`. The `assemble` workflow concatenates, decodes and gunzips the parts into `orbit-for-via.user.js` and commits the result. Run it from the Actions tab (workflow_dispatch) or push any change under `.payload/`.

Locally:

```sh
cat .payload/part*.b64 | tr -d '\n' | base64 -d | gunzip > orbit-for-via.user.js
```

## Files

- `orbit-filter-lists.txt` — Orbit's 28 filter list URLs for Via AdBlock
- `test/parse.test.mjs` — parser, host-match and language tests
- `.payload/part[1-3].b64` — gzipped script, base64, split
- `.github/workflows/assemble.yml` — rebuilds the script

## Translation

Target language defaults to English. Change it in the panel or with `GM_setValue('orbit_targetlang', 'tr')`. Source language comes from `<html lang>` or the page's declared language; `auto` is used when unknown.

## Limitations

- No native adblock engine: `libadblock_jni.so` cannot be injected into Via, so network blocking relies on Via's built-in AdBlock.
- Cosmetic filtering is CSS-based; generic class/id matching needs the native engine and is therefore absent.
- Filter lists are cached 24 h; Orbit runtime scripts are fetched from GitHub and cached 7 days.
- `orbit_cosmetic.js` / `orbit_translate.js` are pulled from the Orbit repo at runtime and remain the work of their author.

## License

MIT. Orbit browser is by egeeuzun. This port is independent.
