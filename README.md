<p align="center"><img src="brand/github-social-1280x640.png" alt="Jester AI: fake logins, stopped before they load" width="720"></p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-8A6BFF">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-FFC247">
  <img alt="No server, no account" src="https://img.shields.io/badge/no%20server-no%20account-3DDC97">
  <img alt="Languages" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20AZ%20%C2%B7%20RU%20%C2%B7%20TR-8A6BFF">
</p>

**Jester AI** is a free, open-source Chrome extension that stops phishing pages before they can steal your login. It checks every address as you browse, blocks known and lookalike fake sites before they load, and shows in plain language *why* a page was flagged. There is no account and no server: the checks run in your browser.

<p align="center"><img src="store/images/screenshot-1-block.png" alt="The block page, explaining why a page was stopped" width="640"></p>

## What it does

- **Blocks before the page loads.** Known phishing addresses (OpenPhish, Phishing Army, optional URLhaus) and lookalike addresses such as `paypa1-secure-login.xyz` never get to run.
- **Explains every decision.** Each block and warning lists the signals behind it: copycat names, look-alike letters from other alphabets, brand names in the wrong place, login forms that send your data elsewhere, pressure wording, brand-new domains, and mismatched logos.
- **Password reuse guard (opt-in).** Warns you if you type a password from a trusted site into a different site. Only a slow, salted fingerprint is stored, never the password.
- **Webmail link checks.** Hover a link in Gmail, Outlook or Yahoo Mail to see where it really goes. Clicks on known phishing links are stopped.
- **Optional AI second opinion.** With your own free Gemini key, doubtful pages get a second look. Page text is treated as untrusted, so a fake page cannot tell the AI to call it safe.
- **Stays out of your way.** Time-limited "Open anyway" with one-click undo, your own trusted and blocked lists, and a weekly summary with a shareable card.
- **Four languages**, light and dark themes: English, Azərbaycan, Русский, Türkçe.

<p align="center">
  <img src="store/images/screenshot-2-verdicts.png" alt="Safe, careful and blocked verdicts" width="430">
  <img src="store/images/screenshot-4-week.png" alt="Weekly activity chart" width="430">
</p>

## Install

**From source (today):**

1. Download this repository (green **Code** button, then **Download ZIP**) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.

A Chrome Web Store link will be added here once the listing is live.

To try it safely, serve the harmless demo pages: `python3 -m http.server 8765 --directory demo`, then open `http://localhost:8765`.

## Privacy

Everything Jester can send off your device, and when:

| Service | When | What it gets |
| --- | --- | --- |
| OpenPhish and other lists | Every 12 hours | A request to download a public list. Matching happens on your device. |
| Brand websites (for icons) | About every 14 days, and when you open a login page | Ordinary image requests, to compare icons locally. |
| rdap.org (optional) | Doubtful pages | The domain name, to look up its registration date. |
| Google Gemini (optional, off until you add a key) | Doubtful pages | Address, title, headings, button labels and a few yes/no facts, with your own key. Screenshots only if you turn them on. |

No analytics, no ads, no tracking, and nothing you type is ever read or sent. Your Gemini key is stored unencrypted in Chrome's extension storage, so use a key meant for this. Full details are in [`docs/privacy-policy.html`](docs/privacy-policy.html).

## How it decides

Signals are combined with a noisy-OR into a 0 to 100 risk score ([`lib/engine.js`](lib/engine.js)). Thresholds per sensitivity are in [`lib/shared.js`](lib/shared.js). `urlSignals` runs before the page loads, `pageSignals` after, and the AI and icon checks add evidence only when it is needed.

Heuristics can be evaded by a determined attacker. Jester is one layer of protection, not a guarantee. Keep using unique passwords and two-step verification.

## Project layout

| Path | Role |
| --- | --- |
| `background.js` | Service worker: lists, pre-navigation blocking, analysis pipeline, Gemini, password fingerprints |
| `content.js`, `mail.js` | Page scanner and submit guards; webmail link checker |
| `lib/` | Detection engine, settings and trust rules, translations, in-page UI |
| `popup.*`, `options.*`, `blocked.*`, `ui.css` | The interface |
| `demo/` | Harmless pages that trigger each state |
| `tests/` | Unit, corpus, UI and end-to-end tests |
| `store/`, `brand/`, `video/` | Web Store assets, logo and brand files, the demo video (a pure-CSS animation) |

## Development

```
node tests/engine.test.js       # unit tests
node tests/corpus.test.js       # false positives and recall per sensitivity (you can pass your own URL lists)
python3 tests/ui-smoke.py       # every page in headless Chromium with a mocked chrome API
python3 tests/e2e.py            # loads the real extension and drives the demo pages
python3 scripts/package-extension.py    # builds the Web Store zip
```

The Python tests need `pip install playwright && playwright install chromium`.

## Contributing

Bug reports and pull requests are welcome. If Jester wrongly flags a legitimate site, the **False positive** issue template asks for exactly what is needed (the site and which signals fired, never your browsing history). Good first contributions: more brands and public-suffix entries in `lib/engine.js`, more test URLs in `tests/corpus.test.js`, and translations.

## License

[MIT](LICENSE). Free to use, change and share.
