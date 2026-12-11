const $ = (id) => document.getElementById(id);

function toast(m) {
  const t = $("toast");
  if (!t) return;
  t.textContent = m;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1600);
}

async function render() {
  const {
    lhEnabled = true,
    lhLang = "es",
    lhLookupMode = "pill",
    lhWordbook = []
  } = await chrome.storage.local.get(["lhEnabled", "lhLang", "lhLookupMode", "lhWordbook"]);

  $("enToggle").checked = lhEnabled;
  $("langSel").value = lhLang;
  $("modeSel").value = lhLookupMode;
  $("wbCount").textContent = String(lhWordbook.length);

  const q = $("wbSearch").value.trim().toLowerCase();
  const list = $("wbList");
  list.textContent = "";

  const filtered = lhWordbook.filter((w) =>
    !q || `${w.word} ${w.def} ${w.example || ""} ${(w.synonyms || []).join(" ")} ${w.sentence || ""}`.toLowerCase().includes(q)
  );

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = lhWordbook.length ? "No wordbook entries match your search." : "No saved words yet.";
    list.appendChild(empty);
    return;
  }

  filtered.forEach((w) => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.style.alignItems = "flex-start";

    const info = document.createElement("div");
    info.style.cssText = "flex:1;min-width:0;";

    const top = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = w.word + " ";
    const pos = document.createElement("span");
    pos.style.cssText = "color:var(--muted);font-size:11px";
    pos.textContent = [w.pos, w.phonetic].filter(Boolean).join(" · ");
    top.append(strong, pos);

    const def = document.createElement("div");
    def.style.cssText = "font-size:11.5px;color:var(--muted);margin-top:2px;";
    def.textContent = w.def + (w.sentence ? ` — "${w.sentence}"` : "");
    info.append(top, def);

    if (w.example) {
      const ex = document.createElement("div");
      ex.style.cssText = "font-size:11px;font-style:italic;color:var(--muted);margin-top:3px;";
      ex.textContent = `Ex: "${w.example}"`;
      info.appendChild(ex);
    }

    if (Array.isArray(w.synonyms) && w.synonyms.length) {
      const syn = document.createElement("div");
      syn.style.cssText = "font-size:10.5px;color:var(--primary);margin-top:3px;";
      syn.textContent = `Synonyms: ${w.synonyms.join(", ")}`;
      info.appendChild(syn);
    }

    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:2px;flex-shrink:0;";
    const spk = document.createElement("button");
    spk.className = "btn btn-ghost";
    spk.textContent = "🔊";
    spk.title = "Pronounce";
    spk.style.padding = "2px 6px";
    spk.addEventListener("click", () => window.speechSynthesis?.speak(new SpeechSynthesisUtterance(w.word)));

    const rm = document.createElement("button");
    rm.className = "btn btn-ghost";
    rm.textContent = "×";
    rm.title = "Remove word";
    rm.style.padding = "2px 6px";
    rm.addEventListener("click", async () => {
      const cur = await chrome.storage.local.get("lhWordbook");
      await chrome.storage.local.set({ lhWordbook: (cur.lhWordbook || []).filter((x) => x.word !== w.word) });
      render();
    });

    actions.append(spk, rm);
    row.append(info, actions);
    list.appendChild(row);
  });
}

$("enToggle").addEventListener("change", (e) => chrome.storage.local.set({ lhEnabled: e.target.checked }));
$("langSel").addEventListener("change", (e) => chrome.storage.local.set({ lhLang: e.target.value }));
$("modeSel").addEventListener("change", (e) => chrome.storage.local.set({ lhLookupMode: e.target.value }));
$("wbSearch").addEventListener("input", render);

$("goBtn").addEventListener("click", async () => {
  const word = $("qInp").value.trim();
  if (!word) return;
  $("resBox").textContent = "Looking up...";
  const res = await chrome.runtime.sendMessage({ type: "LOOKUP_WORD", word });
  if (!res?.ok) {
    $("resBox").textContent = "Definition not found.";
    return;
  }
  const d = res.data;
  const parts = [`${d.word}${d.pos ? ` (${d.pos})` : ""}: ${d.def}`];
  if (d.example) parts.push(`Example: "${d.example}"`);
  if (d.synonyms?.length) parts.push(`Synonyms: ${d.synonyms.join(", ")}`);
  $("resBox").textContent = parts.join(" · ");
});

$("trBtn").addEventListener("click", async () => {
  const text = $("qInp").value.trim();
  if (!text) return;
  $("resBox").textContent = "Translating...";
  const res = await chrome.runtime.sendMessage({ type: "TRANSLATE_PHRASE", text, lang: $("langSel").value });
  $("resBox").textContent = res?.ok && res.translated
    ? `${$("langSel").value.toUpperCase()}: ${res.translated}`
    : (res?.error || "Translation unavailable offline.");
});

$("exportTsvBtn").addEventListener("click", async () => {
  const { lhWordbook = [] } = await chrome.storage.local.get("lhWordbook");
  if (!lhWordbook.length) { toast("Wordbook is empty"); return; }
  const cleanCell = (s) => String(s || "").replace(/[\t\r\n]+/g, " ").trim();
  const rows = lhWordbook.map((w) => [
    cleanCell(w.word),
    cleanCell(w.pos),
    cleanCell(w.phonetic),
    cleanCell(w.def),
    cleanCell(w.example),
    cleanCell((w.synonyms || []).join(", ")),
    cleanCell(w.sentence)
  ].join("\t"));
  const blobUrl = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/tab-separated-values" }));
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = "lexihover-anki-wordbook.tsv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
  toast("Exported Anki TSV!");
});

$("clearWbBtn").addEventListener("click", () => {
  $("wbConfirmBar").hidden = false;
});
$("wbCancelBtn").addEventListener("click", () => {
  $("wbConfirmBar").hidden = true;
});
$("wbConfirmOkBtn").addEventListener("click", async () => {
  $("wbConfirmBar").hidden = true;
  await chrome.storage.local.set({ lhWordbook: [] });
  toast("Wordbook cleared");
  render();
});

$("clearCacheBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ lhCache: {} });
  toast("Lookup cache cleared");
});

$("resetBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ lhEnabled: true, lhLang: "es", lhLookupMode: "pill" });
  toast("Settings reset to defaults");
  render();
});

render();
