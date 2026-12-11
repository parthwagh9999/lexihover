# LexiHover — Instant Inline Dictionary & Phrase Translator

> Double-click any word for crisp definitions, spoken pronunciation, and synonyms—plus a local context-sentence Wordbook.

**Manifest V3 (`v1.0.0`)** · Local-First · Zero Login · Zero Tracking

![LexiHover Preview](docs/preview.png)

## Overview
Double-click any word for instant definitions, audio pronunciation, and personal wordbook. Built using `Toolbar Action Popup, Content Script Page Integration, Background Service Worker` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- Built-in offline English dictionary + morphology stemmer (`-s/-es/-ed/-ing/-ly/-er/-est`) with optional online API fallback
- Instant double-click Shadow DOM dictionary card with examples, synonyms, and spoken pronunciation
- Non-intrusive `Alt+Select` / Mini Pill phrase translation (plus optional Auto-Lookup toggle)
- Searchable personal Wordbook saving context sentences, examples, and synonyms, with Anki TSV export
- Offline local lookup cache & one-click Reset / Clear controls

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Clear`
- `Clear Cache`
- `Reset Settings`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `storage, scripting, tabs`

- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.
- **`tabs`**: Reads/manages open browser tabs, URLs, or titles only when performing user-initiated tab actions.

- **Host access (`<all_urls>, https://api.dictionaryapi.dev/*, https://api.mymemory.translated.net/*`)**: Used solely for local DOM integration without sending page data off-device.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/lexihover.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `lexihover` folder.

## Project Structure
```text
lexihover/
.gitignore
LICENSE.md
PRIVACY.md
README.md
background.js
manifest.json
offline_dict.js
content/
  lexihover.js
docs/
  preview.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
