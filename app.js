// WORDWISE VERSION 6 COMPLETE
// Smarter display logic: avoids weak synonyms for concrete nouns like "apple".

const MW_DICTIONARY_KEY = "89f7895d-0edd-4083-a6a0-fa640a67364f";
const MW_THESAURUS_KEY = "df2c5e4e-ed5c-4999-bcc4-bccaf846328c";

const $ = id => document.getElementById(id);

const wordInput = $("wordInput");
const searchBtn = $("searchBtn");
const statusText = $("status");
const resultCard = $("resultCard");
const wordTitle = $("wordTitle");
const pronunciation = $("pronunciation");
const partOfSpeech = $("partOfSpeech");
const definition = $("definition");
const otherMeanings = $("otherMeanings");
const simpleExplain = $("simpleExplain");
const synonymsBox = $("synonyms");
const antonymsBox = $("antonyms");
const relatedWordsBox = $("relatedWords");
const originBox = $("origin");
const rootExplorer = $("rootExplorer");
const audioBtn = $("audioBtn");
const sentenceInput = $("sentenceInput");
const addSentenceBtn = $("addSentenceBtn");
const sentenceList = $("sentenceList");
const notes = $("notes");
const favourite = $("favourite");
const saveBtn = $("saveBtn");
const filterInput = $("filterInput");
const lettersBox = $("letters");
const savedWords = $("savedWords");
const count = $("count");

let currentWord = null;
let activeLetter = "All";

const CONCRETE_NOUN_WORDS = [
  "apple", "banana", "orange", "pear", "grape", "table", "chair", "spoon", "fork",
  "car", "bus", "train", "dog", "cat", "elephant", "house", "tree", "book", "phone"
];

const THESAURUS_BEST_FOR = ["adjective", "adverb", "verb"];

const ROOT_LIBRARY = [
  { match: ["bene", "ben"], meaning: "good or well", examples: ["benefit", "beneficial", "benediction", "benign", "benevolent"], explanation: "Words with bene/ben often have something to do with goodness, help, or kindness." },
  { match: ["mal"], meaning: "bad or wrong", examples: ["malfunction", "malnutrition", "malice", "malpractice"], explanation: "Mal often means bad, wrong, or harmful." },
  { match: ["bio"], meaning: "life", examples: ["biology", "biography", "biodegradable", "biosphere"], explanation: "Bio means life." },
  { match: ["photo"], meaning: "light", examples: ["photograph", "photosynthesis", "photocopy"], explanation: "Photo means light." },
  { match: ["tele"], meaning: "far away", examples: ["telephone", "television", "telescope"], explanation: "Tele means far away or over a distance." },
  { match: ["micro"], meaning: "small", examples: ["microscope", "microbe", "microphone"], explanation: "Micro means small." },
  { match: ["macro"], meaning: "large", examples: ["macrocosm", "macroeconomics"], explanation: "Macro means large or big-picture." },
  { match: ["scope"], meaning: "to look or see", examples: ["telescope", "microscope", "periscope"], explanation: "Scope is connected with looking or seeing." },
  { match: ["geo"], meaning: "earth", examples: ["geography", "geology", "geometry"], explanation: "Geo means earth." },
  { match: ["graph", "gram"], meaning: "writing or recording", examples: ["photograph", "autograph", "paragraph", "telegram"], explanation: "Graph/gram often means writing, drawing or recording." },
  { match: ["auto"], meaning: "self", examples: ["autograph", "automatic", "autobiography"], explanation: "Auto means self." },
  { match: ["aqua"], meaning: "water", examples: ["aquarium", "aquatic", "aqueduct"], explanation: "Aqua means water." },
  { match: ["dict"], meaning: "say or speak", examples: ["dictionary", "predict", "dictate", "contradict"], explanation: "Dict is connected with speaking or saying." },
  { match: ["scrib", "script"], meaning: "write", examples: ["describe", "prescription", "manuscript", "inscription"], explanation: "Scrib/script means write." },
  { match: ["port"], meaning: "carry", examples: ["transport", "import", "export", "portable"], explanation: "Port means carry." },
  { match: ["spect"], meaning: "look or see", examples: ["inspect", "respect", "spectator", "spectacle"], explanation: "Spect means look or see." },
  { match: ["therm"], meaning: "heat", examples: ["thermometer", "thermal", "thermostat"], explanation: "Therm is connected with heat." },
  { match: ["chrono"], meaning: "time", examples: ["chronology", "chronicle", "synchronise"], explanation: "Chrono means time." },
  { match: ["astro"], meaning: "star or space", examples: ["astronomy", "astronaut", "asteroid"], explanation: "Astro is connected with stars or space." }
];

const SPECIAL_ROOTS = {
  benevolent: {
    language: "Latin",
    parts: [{ part: "bene", meaning: "well or good" }, { part: "volens", meaning: "wishing or wanting" }],
    literal: "wishing good",
    child: "A benevolent person wants good things for other people and acts kindly towards them.",
    family: ["benefit", "beneficial", "benediction", "benign"]
  },
  biology: {
    language: "Greek",
    parts: [{ part: "bio", meaning: "life" }, { part: "logy", meaning: "study of" }],
    literal: "the study of life",
    child: "Biology is the study of living things.",
    family: ["biography", "biodegradable", "biosphere"]
  },
  photosynthesis: {
    language: "Greek",
    parts: [{ part: "photo", meaning: "light" }, { part: "synthesis", meaning: "putting together" }],
    literal: "putting together using light",
    child: "Photosynthesis is how plants use light to make their own food.",
    family: ["photograph", "photocopy", "synthesise"]
  },
  telephone: {
    language: "Greek",
    parts: [{ part: "tele", meaning: "far away" }, { part: "phone", meaning: "sound or voice" }],
    literal: "sound from far away",
    child: "A telephone lets you hear someone’s voice from far away.",
    family: ["television", "telescope", "microphone", "phonics"]
  },
  apple: {
    language: "Old English",
    parts: [],
    literal: "apple",
    child: "Apple is an old English word for the fruit. It does not have a useful root breakdown like benevolent or biology.",
    family: ["apples", "apple tree", "crabapple", "applesauce", "apple pie"]
  }
};

function getSaved() {
  return JSON.parse(localStorage.getItem("wordwiseWordsV6") || localStorage.getItem("wordwiseWordsV5") || localStorage.getItem("wordwiseWordsV4") || "[]");
}

function setSaved(words) {
  localStorage.setItem("wordwiseWordsV6", JSON.stringify(words));
}

function clean(word) {
  return word.trim().toLowerCase();
}

function cap(word) {
  return word ? word.charAt(0).toUpperCase() + word.slice(1) : "";
}

function showStatus(message) {
  statusText.textContent = message;
}

async function searchWord() {
  const word = clean(wordInput.value);
  if (!word) return showStatus("Please enter a word first.");

  resultCard.classList.add("hidden");
  showStatus("Searching...");

  try {
    const [dictData, thesData, relatedData] = await Promise.all([
      fetchDictionary(word),
      fetchThesaurus(word),
      fetchRelatedWords(word)
    ]);

    const parsed = parseDictionary(dictData, word);
    const rawThesaurus = parseThesaurus(thesData);
    const smartLinks = makeSmartWordLinks(parsed, rawThesaurus, relatedData);
    const rootData = makeRootExplanation(parsed.word);

    currentWord = {
      word: parsed.word,
      partOfSpeech: parsed.partOfSpeech,
      definition: parsed.definition,
      shortDefinitions: parsed.shortDefinitions,
      pronunciation: parsed.pronunciation,
      audioUrl: parsed.audioUrl,
      etymology: parsed.etymology,
      synonyms: smartLinks.synonyms,
      antonyms: smartLinks.antonyms,
      relatedWords: smartLinks.relatedWords,
      synonymNote: smartLinks.synonymNote,
      antonymNote: smartLinks.antonymNote,
      relatedNote: smartLinks.relatedNote,
      rootData,
      simple: makeSimpleExplanation(parsed.word, parsed.definition, smartLinks.synonyms),
      sentences: [],
      notes: "",
      favourite: false,
      savedAt: new Date().toISOString()
    };

    renderCurrentWord();
    showStatus("");
  } catch (err) {
    console.error(err);
    showStatus("Sorry, I could not find a strong result. Check spelling or try another word.");
  }
}

async function fetchDictionary(word) {
  const url = `https://www.dictionaryapi.com/api/v3/references/collegiate/json/${encodeURIComponent(word)}?key=${MW_DICTIONARY_KEY}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Dictionary lookup failed");
  return response.json();
}

async function fetchThesaurus(word) {
  const url = `https://www.dictionaryapi.com/api/v3/references/thesaurus/json/${encodeURIComponent(word)}?key=${MW_THESAURUS_KEY}`;
  const response = await fetch(url);
  if (!response.ok) return [];
  return response.json();
}

async function fetchRelatedWords(word) {
  try {
    const url = `https://api.datamuse.com/words?ml=${encodeURIComponent(word)}&max=12`;
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    return data.map(x => x.word).filter(Boolean).slice(0, 12);
  } catch {
    return [];
  }
}

function parseDictionary(data, searchedWord) {
  const entry = data.find(item => typeof item === "object" && item.meta);
  if (!entry) throw new Error("No dictionary entry");

  const word = entry.hwi?.hw?.replaceAll("*", "") || searchedWord;
  const part = normalisePartOfSpeech(entry.fl || "Not listed");
  const shortDefinitions = entry.shortdef || [];
  const def = shortDefinitions[0] || "No simple definition found.";
  const prs = entry.hwi?.prs?.[0];
  const pron = prs?.mw ? `/${prs.mw}/` : "";
  const etymology = cleanMerriamText(entry.et?.flat?.().join(" ") || "");

  let audioUrl = "";
  const audio = prs?.sound?.audio;
  if (audio) {
    let subdir = audio.charAt(0);
    if (audio.startsWith("bix")) subdir = "bix";
    if (audio.startsWith("gg")) subdir = "gg";
    if (/^[0-9_]/.test(audio)) subdir = "number";
    audioUrl = `https://media.merriam-webster.com/audio/prons/en/us/mp3/${subdir}/${audio}.mp3`;
  }

  return { word, partOfSpeech: part, definition: def, shortDefinitions, pronunciation: pron, audioUrl, etymology };
}

function normalisePartOfSpeech(part) {
  const p = String(part).toLowerCase();
  if (p.includes("noun")) return "noun";
  if (p.includes("verb")) return "verb";
  if (p.includes("adjective")) return "adjective";
  if (p.includes("adverb")) return "adverb";
  return part;
}

function cleanMerriamText(text) {
  if (!text) return "";
  return text
    .replace(/\{it\}/g, "")
    .replace(/\{\/it\}/g, "")
    .replace(/\{bc\}/g, ": ")
    .replace(/\{dx\}|\{\/dx\}/g, "")
    .replace(/\{dxt\|([^|}]+)\|[^}]*\}/g, "$1")
    .replace(/\{a_link\|([^}]+)\}/g, "$1")
    .replace(/\{[^}]+\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseThesaurus(data) {
  const entry = data.find(item => typeof item === "object" && item.meta);
  if (!entry) return { synonyms: [], antonyms: [] };

  const synonyms = [...new Set((entry.meta?.syns || []).flat())].slice(0, 14);
  const antonyms = [...new Set((entry.meta?.ants || []).flat())].slice(0, 14);
  return { synonyms, antonyms };
}

function makeSmartWordLinks(parsed, raw, relatedData) {
  const word = clean(parsed.word);
  const part = parsed.partOfSpeech;
  const isConcreteNoun = CONCRETE_NOUN_WORDS.includes(word) || (part === "noun" && looksLikeConcreteThing(parsed.definition));

  let synonyms = raw.synonyms || [];
  let antonyms = raw.antonyms || [];
  let relatedWords = relatedData || [];

  let synonymNote = "";
  let antonymNote = "";
  let relatedNote = "";

  if (isConcreteNoun) {
    synonyms = [];
    antonyms = [];
    relatedWords = cleanRelatedWords(word, relatedWords);
    synonymNote = "This word has no common synonyms. It names a specific thing.";
    antonymNote = "This word has no useful opposite.";
    relatedNote = "These are connected words, not synonyms.";
  } else if (!THESAURUS_BEST_FOR.includes(part) && synonyms.length === 0) {
    synonymNote = "No common synonyms found.";
    antonymNote = antonyms.length ? "" : "No common antonyms found.";
    relatedWords = cleanRelatedWords(word, relatedWords);
    relatedNote = "These are connected words, not synonyms.";
  } else {
    synonyms = cleanWordList(word, synonyms);
    antonyms = cleanWordList(word, antonyms);
    relatedWords = cleanRelatedWords(word, relatedWords);
    if (!synonyms.length) synonymNote = "No common synonyms found.";
    if (!antonyms.length) antonymNote = "No common antonyms found.";
    relatedNote = "These are connected words, not synonyms.";
  }

  return { synonyms, antonyms, relatedWords, synonymNote, antonymNote, relatedNote };
}

function looksLikeConcreteThing(definition) {
  const d = String(definition).toLowerCase();
  return d.includes("fruit") || d.includes("animal") || d.includes("plant") || d.includes("object") || d.includes("device") || d.includes("piece of");
}

function cleanWordList(original, list) {
  return [...new Set(list)]
    .filter(w => w && clean(w) !== original)
    .filter(w => !w.includes(" "))
    .slice(0, 10);
}

function cleanRelatedWords(original, list) {
  return [...new Set(list)]
    .filter(w => w && clean(w) !== original)
    .filter(w => w.length <= 22)
    .slice(0, 10);
}

function makeSimpleExplanation(word, def, syns) {
  const simpleSyns = syns && syns.length ? ` Similar words include: ${syns.slice(0, 4).join(", ")}.` : "";
  return `${cap(word)} means: ${def}.${simpleSyns} Try writing your own sentence below to make sure you understand it.`;
}

function makeRootExplanation(word) {
  const lower = clean(word);

  if (SPECIAL_ROOTS[lower]) return SPECIAL_ROOTS[lower];

  const matched = ROOT_LIBRARY.find(root => root.match.some(piece => lower.includes(piece)));
  if (!matched) return null;

  return {
    language: "Root clue",
    parts: [{ part: matched.match[0], meaning: matched.meaning }],
    literal: matched.explanation,
    child: `This word appears to contain the root "${matched.match[0]}", which means "${matched.meaning}".`,
    family: matched.examples
  };
}

function renderCurrentWord() {
  wordTitle.textContent = cap(currentWord.word);
  pronunciation.textContent = currentWord.pronunciation || "";
  partOfSpeech.textContent = currentWord.partOfSpeech;
  definition.textContent = currentWord.definition;

  otherMeanings.innerHTML = currentWord.shortDefinitions.length > 1
    ? `<strong>Other meanings:</strong> ${currentWord.shortDefinitions.slice(1, 4).map(escapeHTML).join("; ")}`
    : "";

  simpleExplain.textContent = currentWord.simple || "";
  synonymsBox.innerHTML = chipsOrNote(currentWord.synonyms, "syn", currentWord.synonymNote || "No common synonyms found.");
  antonymsBox.innerHTML = chipsOrNote(currentWord.antonyms, "ant", currentWord.antonymNote || "No common antonyms found.");
  relatedWordsBox.innerHTML = chipsOrNote(currentWord.relatedWords, "related", currentWord.relatedNote || "No related words found.");
  originBox.innerHTML = renderEtymology(currentWord.etymology);
  rootExplorer.innerHTML = renderRoot(currentWord.rootData, currentWord.word);

  notes.value = currentWord.notes || "";
  favourite.checked = !!currentWord.favourite;

  renderSentences();

  if (currentWord.audioUrl) audioBtn.classList.remove("hidden");
  else audioBtn.classList.add("hidden");

  resultCard.classList.remove("hidden");
}

function renderEtymology(etymology) {
  if (!etymology) {
    return `<div class="origin-box"><p>No clear word origin found in Merriam-Webster for this word.</p></div>`;
  }

  return `
    <div class="origin-box">
      <p><strong>Merriam-Webster origin:</strong></p>
      <p>${escapeHTML(etymology)}</p>
    </div>
  `;
}

function renderRoot(root, word) {
  if (!root) {
    return `<div class="root-box"><p>No clear root breakdown available for this word yet.</p></div>`;
  }

  const partsHTML = root.parts && root.parts.length
    ? `<p><strong>Build the word:</strong></p><ul>${root.parts.map(p => `<li><strong>${escapeHTML(p.part)}</strong> = ${escapeHTML(p.meaning)}</li>`).join("")}</ul>`
    : "";

  const familyHTML = root.family && root.family.length
    ? `<p><strong>Word family:</strong><br>${root.family.map(w => `<span class="chip related">${escapeHTML(w)}</span>`).join(" ")}</p>`
    : "";

  return `
    <div class="root-box">
      <p><strong>${escapeHTML(cap(word))}</strong></p>
      <p><strong>Clue:</strong> ${escapeHTML(root.language || "Root clue")}</p>
      ${partsHTML}
      ${root.literal ? `<p><strong>Literal idea:</strong> ${escapeHTML(root.literal)}</p>` : ""}
      <p><strong>Easy meaning:</strong> ${escapeHTML(root.child || "")}</p>
      ${familyHTML}
    </div>
  `;
}

function chipsOrNote(items, cls, note) {
  return items && items.length
    ? items.map(w => `<span class="chip ${cls}">${escapeHTML(w)}</span>`).join("")
    : `<span class="chip empty-chip">${escapeHTML(note)}</span>`;
}

function renderSentences() {
  sentenceList.innerHTML = currentWord.sentences.length
    ? currentWord.sentences.map((s, i) => `<li>${escapeHTML(s)} <button onclick="removeSentence(${i})">Remove</button></li>`).join("")
    : `<li>No sentences added yet.</li>`;
}

function addSentence() {
  if (!currentWord) return;
  const sentence = sentenceInput.value.trim();
  if (!sentence) return;
  currentWord.sentences.push(sentence);
  sentenceInput.value = "";
  renderSentences();
}

function removeSentence(index) {
  currentWord.sentences.splice(index, 1);
  renderSentences();
}

function saveWord() {
  if (!currentWord) return;

  currentWord.notes = notes.value.trim();
  currentWord.favourite = favourite.checked;
  currentWord.savedAt = new Date().toISOString();

  const words = getSaved();
  const index = words.findIndex(w => w.word.toLowerCase() === currentWord.word.toLowerCase());

  if (index >= 0) words[index] = currentWord;
  else words.push(currentWord);

  setSaved(words);
  renderSaved();
  showStatus(`${cap(currentWord.word)} saved.`);
}

function renderSaved() {
  const all = getSaved().sort((a, b) => a.word.localeCompare(b.word));
  const filter = filterInput.value.trim().toLowerCase();

  const filtered = all.filter(item => {
    const matchesText =
      item.word.toLowerCase().includes(filter) ||
      item.definition.toLowerCase().includes(filter) ||
      (item.notes || "").toLowerCase().includes(filter);
    const matchesLetter = activeLetter === "All" || item.word.toUpperCase().startsWith(activeLetter);
    return matchesText && matchesLetter;
  });

  count.textContent = `${all.length} word${all.length === 1 ? "" : "s"}`;

  savedWords.innerHTML = filtered.length ? filtered.map(item => `
    <li class="word-item">
      <h3>${item.favourite ? "⭐ " : ""}${cap(item.word)}</h3>
      <p>${escapeHTML(item.definition)}</p>
      ${item.sentences?.length ? `<p><strong>My sentence:</strong> ${escapeHTML(item.sentences[0])}</p>` : ""}
      <div class="actions">
        <button onclick="openSaved('${escapeQuotes(item.word)}')">Open</button>
        <button onclick="deleteSaved('${escapeQuotes(item.word)}')">Delete</button>
      </div>
    </li>
  `).join("") : `<li class="word-item">No saved words yet.</li>`;
}

function openSaved(word) {
  const item = getSaved().find(w => w.word.toLowerCase() === word.toLowerCase());
  if (!item) return;
  currentWord = item;
  renderCurrentWord();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteSaved(word) {
  setSaved(getSaved().filter(w => w.word.toLowerCase() !== word.toLowerCase()));
  renderSaved();
}

function buildLetters() {
  const letters = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  lettersBox.innerHTML = letters.map(l => `<button class="${l === activeLetter ? "active" : ""}" onclick="setLetter('${l}')">${l}</button>`).join("");
}

function setLetter(letter) {
  activeLetter = letter;
  buildLetters();
  renderSaved();
}

function escapeQuotes(text) {
  return String(text).replace(/'/g, "\\'");
}

function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

audioBtn.addEventListener("click", () => {
  if (currentWord?.audioUrl) new Audio(currentWord.audioUrl).play();
});

searchBtn.addEventListener("click", searchWord);
wordInput.addEventListener("keydown", e => {
  if (e.key === "Enter") searchWord();
});
addSentenceBtn.addEventListener("click", addSentence);
saveBtn.addEventListener("click", saveWord);
filterInput.addEventListener("input", renderSaved);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js");
}

buildLetters();
renderSaved();
