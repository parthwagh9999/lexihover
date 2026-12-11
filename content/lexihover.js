// LexiHover — Double-Click Dictionary & On-Demand Phrase Translator
(() => {
  if (window.__lexiHoverLoaded) return;
  window.__lexiHoverLoaded = true;

  let hostEl = null;
  let pillEl = null;
  let enabled = true;
  let targetLang = "es";
  let lookupMode = "pill"; // "pill" (Alt+Select / Mini Pill) | "alt" (Alt+Select only) | "auto" (Auto-Lookup)

  chrome.storage.local.get(["lhEnabled", "lhLang", "lhLookupMode"], ({ lhEnabled, lhLang, lhLookupMode }) => {
    if (typeof lhEnabled === "boolean") enabled = lhEnabled;
    if (lhLang) targetLang = lhLang;
    if (lhLookupMode) lookupMode = lhLookupMode;
  });

  chrome.storage.onChanged.addListener((c) => {
    if (typeof c.lhEnabled?.newValue === "boolean") enabled = c.lhEnabled.newValue;
    if (c.lhLang?.newValue) targetLang = c.lhLang.newValue;
    if (c.lhLookupMode?.newValue) lookupMode = c.lhLookupMode.newValue;
  });

  function closePop() {
    hostEl?.remove();
    hostEl = null;
  }

  function closePill() {
    pillEl?.remove();
    pillEl = null;
  }

  function cleanUnicodeWord(raw) {
    return (raw || "").trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  }

  function extractSelectionSentence(sel, fallbackEl) {
    try {
      const selected = (sel?.toString() || "").trim();
      const anchor = sel?.anchorNode;
      const container = (anchor?.nodeType === Node.TEXT_NODE ? anchor.parentElement : anchor) || fallbackEl;
      const block = container?.closest?.("p, li, td, th, blockquote, dd, dt, h1, h2, h3, h4, article, section, div") || container;
      const full = (block?.textContent || "").replace(/\s+/g, " ").trim();
      if (!full) return "";
      if (!selected) return full.slice(0, 180);

      const idx = full.toLowerCase().indexOf(selected.toLowerCase());
      if (idx === -1) return full.slice(0, 180);

      let start = idx;
      while (start > 0 && !/[.!?]\s/.test(full.slice(start - 2, start))) {
        start -= 1;
        if (idx - start > 140) break;
      }
      let end = idx + selected.length;
      while (end < full.length && !/[.!?]/.test(full[end])) {
        end += 1;
        if (end - (idx + selected.length) > 140) break;
      }
      if (end < full.length && /[.!?]/.test(full[end])) end += 1;
      return full.slice(start, end).trim().slice(0, 220);
    } catch {
      return "";
    }
  }

  function mountCard(x, y, { title, badge, phonetic, body, example, synonyms, speakText, savePayload }) {
    closePill();
    closePop();
    hostEl = document.createElement("div");
    const sh = hostEl.attachShadow({ mode: "open" });
    const left = Math.max(12, Math.min(x - 155, window.innerWidth - 344));
    const top = Math.max(12, Math.min(y + 18, window.innerHeight - 250));

    sh.innerHTML = `<style>
      .card{position:fixed;left:${left}px;top:${top}px;width:328px;z-index:2147483647;background:#FFFFFF;color:#0F172A;
        border:1px solid #E2E8F0;border-radius:16px;padding:14px;box-shadow:0 18px 44px rgba(15,23,42,0.22);
        font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px;line-height:1.5;}
      @media(prefers-color-scheme:dark){.card{background:#182030;color:#F8FAFC;border-color:#334155;}.ex{color:#94A3B8;}.syn{background:#1E293B;color:#93C5FD;border-color:#334155;}}
      .top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}
      .word{font:700 17px Georgia,serif;}
      .pill{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:9999px;background:#EFF6FF;color:#2563EB;}
      .ex{margin-top:8px;font-size:12px;font-style:italic;color:#475569;border-left:2px solid #93C5FD;padding-left:8px;}
      .syns{margin-top:8px;display:flex;flex-wrap:wrap;gap:5px;}
      .syn{font-size:11px;padding:2px 8px;border-radius:9999px;background:#F1F5F9;color:#1D4ED8;border:1px solid #E2E8F0;}
      button{border:1px solid rgba(148,163,184,0.4);background:transparent;color:inherit;border-radius:9999px;padding:3px 9px;font-size:11px;font-weight:600;cursor:pointer;}
      button:hover{background:#2563EB;color:#fff;border-color:#2563EB;}
    </style><div class="card">
      <div class="top">
        <div><span class="word" id="w"></span> <span style="opacity:0.65;font-size:12px" id="ipa"></span></div>
        <div style="display:flex;gap:4px"><button id="speakBtn" title="Pronounce">🔊</button>${savePayload ? '<button id="saveBtn">★ Save</button>' : ""}<button id="xBtn" title="Close">✕</button></div>
      </div>
      <div style="margin-bottom:6px"><span class="pill" id="pos"></span></div>
      <div id="def"></div>
      <div class="ex" id="exBox" hidden></div>
      <div class="syns" id="synBox" hidden></div>
    </div>`;

    sh.getElementById("w").textContent = title;
    sh.getElementById("ipa").textContent = phonetic || "";
    sh.getElementById("pos").textContent = badge;
    sh.getElementById("def").textContent = body;

    if (example) {
      const exBox = sh.getElementById("exBox");
      exBox.textContent = `"${example}"`;
      exBox.hidden = false;
    }

    if (Array.isArray(synonyms) && synonyms.length) {
      const synBox = sh.getElementById("synBox");
      synonyms.forEach((s) => {
        const chip = document.createElement("span");
        chip.className = "syn";
        chip.textContent = s;
        synBox.appendChild(chip);
      });
      synBox.hidden = false;
    }

    sh.getElementById("xBtn").addEventListener("click", closePop);
    sh.getElementById("speakBtn").addEventListener("click", () => {
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(speakText));
    });

    if (savePayload) {
      sh.getElementById("saveBtn").addEventListener("click", async (ev) => {
        const { lhWordbook = [] } = await chrome.storage.local.get("lhWordbook");
        if (!lhWordbook.some((x) => x.word.toLowerCase() === savePayload.word.toLowerCase())) {
          lhWordbook.unshift(savePayload);
          await chrome.storage.local.set({ lhWordbook });
        }
        ev.target.textContent = "Saved ✓";
      });
    }
    document.documentElement.appendChild(hostEl);
  }

  async function lookupAndShowWord(word, x, y, sentence) {
    const res = await chrome.runtime.sendMessage({ type: "LOOKUP_WORD", word });
    if (!res?.ok || !res.data?.def) return false;
    mountCard(x, y, {
      title: res.data.word,
      badge: res.data.pos || "word",
      phonetic: res.data.phonetic || "",
      body: res.data.def,
      example: res.data.example || "",
      synonyms: res.data.synonyms || [],
      speakText: res.data.word,
      savePayload: { ...res.data, sentence, at: Date.now() }
    });
    return true;
  }

  async function translateAndShowPhrase(text, x, y) {
    const res = await chrome.runtime.sendMessage({ type: "TRANSLATE_PHRASE", text, lang: targetLang });
    if (!res?.ok || !res.translated) {
      mountCard(x, y, {
        title: `Translate → ${targetLang.toUpperCase()}`,
        badge: "Unavailable",
        body: res?.error || "Translation unavailable offline or quota exceeded.",
        speakText: text,
        savePayload: null
      });
      return;
    }
    mountCard(x, y, {
      title: `Translate → ${targetLang.toUpperCase()}`,
      badge: "Phrase Translation",
      body: res.translated,
      speakText: res.translated,
      savePayload: null
    });
  }

  function showMiniPill(x, y, rawText, singleWord, sentence) {
    closePill();
    pillEl = document.createElement("div");
    const sh = pillEl.attachShadow({ mode: "open" });
    const left = Math.max(12, Math.min(x - 50, window.innerWidth - 190));
    const top = Math.max(10, y - 38);
    sh.innerHTML = `<style>
      .pillwrap{position:fixed;left:${left}px;top:${top}px;z-index:2147483647;display:flex;gap:4px;
        background:#0F172A;color:#F8FAFC;border-radius:9999px;padding:4px 8px;box-shadow:0 10px 24px rgba(0,0,0,0.28);
        font-family:-apple-system,sans-serif;}
      button{border:none;background:transparent;color:#F8FAFC;font-size:11px;font-weight:600;cursor:pointer;padding:2px 6px;border-radius:9999px;}
      button:hover{background:#2563EB;}
    </style><div class="pillwrap">${singleWord ? '<button id="defBtn">Define</button>' : ""}<button id="trBtn">Translate → ${targetLang.toUpperCase()}</button></div>`;

    sh.getElementById("defBtn")?.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      lookupAndShowWord(singleWord, x, y, sentence);
    });
    sh.getElementById("trBtn").addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      translateAndShowPhrase(rawText, x, y);
    });
    document.documentElement.appendChild(pillEl);
  }

  document.addEventListener("dblclick", async (e) => {
    if (!enabled) return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable)) return;
    const sel = window.getSelection();
    const clean = cleanUnicodeWord(sel?.toString() || "");
    if (!clean || clean.length < 2 || clean.length > 36 || /\s/.test(clean)) return;

    const contextSentence = extractSelectionSentence(sel, e.target);
    await lookupAndShowWord(clean, e.clientX, e.clientY, contextSentence);
  });

  document.addEventListener("mouseup", async (e) => {
    if (!enabled) return;
    if ((hostEl && hostEl.contains(e.target)) || (pillEl && pillEl.contains(e.target))) return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable)) return;

    const sel = window.getSelection();
    const raw = (sel?.toString() || "").trim();
    if (!raw || raw.length < 2 || raw.length > 260) {
      closePill();
      return;
    }

    const isMultiWord = /\s/.test(raw);
    const singleWord = !isMultiWord ? cleanUnicodeWord(raw) : "";
    const sentence = extractSelectionSentence(sel, e.target);

    if (e.altKey) {
      if (isMultiWord && raw.length >= 4) {
        await translateAndShowPhrase(raw, e.clientX, e.clientY);
      } else if (singleWord.length >= 2) {
        await lookupAndShowWord(singleWord, e.clientX, e.clientY, sentence);
      }
      return;
    }

    if (lookupMode === "auto") {
      if (isMultiWord && raw.length >= 6) {
        await translateAndShowPhrase(raw, e.clientX, e.clientY);
      }
      return;
    }

    if (lookupMode === "pill" && isMultiWord && raw.length >= 4) {
      showMiniPill(e.clientX, e.clientY, raw, singleWord, sentence);
    } else {
      closePill();
    }
  });

  document.addEventListener("mousedown", (e) => {
    if (hostEl && !hostEl.contains(e.target)) closePop();
    if (pillEl && !pillEl.contains(e.target)) closePill();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closePop();
      closePill();
    }
  });
})();
