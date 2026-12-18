# LexiHover — Instant Inline Dictionary & Phrase Translator

> Double-click any word for crisp definitions, spoken pronunciation, and synonyms—plus a local context-sentence Wordbook.

**Manifest V3 (`v1.0.0`)** · Local-First · Zero Login · Zero Tracking

![LexiHover Preview](docs/preview.png)

## What It Can Do (Screenshots)

| 1. LexiHover Lookup Bar | 2. Instant Word Definition |
| :---: | :---: |
| ![1. LexiHover Lookup Bar](docs/01-overview.png)<br>_Configure Alt+Hover / Selection popup lookup and target language._ | ![2. Instant Word Definition](docs/02-action.png)<br>_Shows part of speech, phonetic details, definition, and pronunciation._ |

| 3. Quick Translation | 4. Saved Personal Wordbook |
| :---: | :---: |
| ![3. Quick Translation](docs/03-controls.png)<br>_Translate words and phrases quickly into your selected language._ | ![4. Saved Personal Wordbook](docs/04-result.png)<br>_Review saved vocabulary with one-click audio speech and delete controls._ |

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
  01-overview.png
  02-action.png
  03-controls.png
  04-result.png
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
