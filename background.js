// LexiHover — Offline-First Dictionary & Translation Worker
importScripts("offline_dict.js");

async function backfillLexiHover() {
  try {
    const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
    for (const tab of tabs) {
      if (!tab.id) continue;
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content/lexihover.js"]
      }).catch(() => {});
    }
  } catch {
    // Ignore restricted tab query errors
  }
}

chrome.runtime.onInstalled.addListener(() => {
  backfillLexiHover();
});

chrome.runtime.onStartup.addListener(() => {
  backfillLexiHover();
});

async function fetchRemoteDictionary(word) {
  const candidates = generateStemCandidates(word);
  for (const cand of candidates) {
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`);
      if (!res.ok) continue;
      const json = await res.json();
      const first = json?.[0];
      const m0 = first?.meanings?.[0];
      const defObj = m0?.definitions?.[0];
      if (!first || !defObj?.definition) continue;

      const syns = [];
      (m0?.synonyms || []).forEach((s) => { if (!syns.includes(s)) syns.push(s); });
      (defObj?.synonyms || []).forEach((s) => { if (!syns.includes(s)) syns.push(s); });

      return {
        word: first.word || cand,
        phonetic: first.phonetic || first.phonetics?.find((p) => p.text)?.text || "",
        pos: m0?.partOfSpeech || "",
        def: defObj.definition || "",
        example: defObj.example || "",
        synonyms: syns.slice(0, 4),
        source: "online"
      };
    } catch {
      // Network error or offline: stop retrying remote
      return null;
    }
  }
  return null;
}

chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
  if (msg?.type === "LOOKUP_WORD") {
    (async () => {
      const w = (msg.word || "").toLowerCase().trim();
      if (!w) return sendResponse({ ok: false });

      const { lhCache = {} } = await chrome.storage.local.get("lhCache");
      if (lhCache[w]) return sendResponse({ ok: true, data: lhCache[w] });

      // 1. Check built-in offline dictionary + stemmer first
      const offlineHit = lookupOfflineDictionary(w);
      if (offlineHit) {
        lhCache[w] = offlineHit;
        await chrome.storage.local.set({ lhCache });
        return sendResponse({ ok: true, data: offlineHit });
      }

      // 2. Fallback to optional external dictionary API
      const remoteHit = await fetchRemoteDictionary(w);
      if (remoteHit) {
        lhCache[w] = remoteHit;
        await chrome.storage.local.set({ lhCache });
        return sendResponse({ ok: true, data: remoteHit });
      }

      sendResponse({ ok: false });
    })();
    return true;
  }

  if (msg?.type === "TRANSLATE_PHRASE") {
    (async () => {
      const text = (msg.text || "").trim();
      const lang = (msg.lang || "es").trim();
      if (!text) return sendResponse({ ok: false });
      try {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=autodetect|${encodeURIComponent(lang)}`;
        const res = await fetch(url);
        if (!res.ok) return sendResponse({ ok: false });
        const json = await res.json();
        const translated = (json?.responseData?.translatedText || "").trim();
        const isWarning = !translated ||
          json?.quotaFinished === true ||
          json?.responseStatus !== 200 ||
          /^MYMEMORY WARNING:/i.test(translated) ||
          /PLEASE SELECT TWO DISTINCT/i.test(translated) ||
          /INVALID LANGUAGE/i.test(translated);

        if (isWarning) {
          return sendResponse({ ok: false, error: "Translation unavailable or quota reached." });
        }
        sendResponse({ ok: true, translated });
      } catch {
        sendResponse({ ok: false, error: "Offline or network unavailable." });
      }
    })();
    return true;
  }
});
