/* ==========================================================================
   Lexaora — Dictionary Script (Search, Form Validation, DOM + XML Viewer)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("dictSearchInput");
  const categorySelect = document.getElementById("dictCategorySelect");
  const posSelect = document.getElementById("dictPosSelect");
  const levelSelect = document.getElementById("dictLevelSelect");
  const savedOnlyCheckbox = document.getElementById("dictSavedOnly");
  const resetBtn = document.getElementById("dictResetBtn");
  const resultsCount = document.getElementById("dictResultsCount");
  const wordGrid = document.getElementById("wordGrid");

  // Add Custom Word form elements
  const toggleAddWordBtn = document.getElementById("toggleAddWordBtn");
  const cancelAddWordBtn = document.getElementById("cancelAddWordBtn");
  const addWordForm = document.getElementById("addWordForm");
  const addWordStatus = document.getElementById("addWordStatus");

  const newWordInput = document.getElementById("newWord");
  const newPhoneticInput = document.getElementById("newPhonetic");
  const newPosSelect = document.getElementById("newPos");
  const newCategorySelect = document.getElementById("newCategory");
  const newLevelSelect = document.getElementById("newLevel");
  const newMeaningInput = document.getElementById("newMeaning");
  const newExampleInput = document.getElementById("newExample");
  const newSynonymsInput = document.getElementById("newSynonyms");
  const newAntonymsInput = document.getElementById("newAntonyms");

  // XML Viewer elements
  const loadXmlBtn = document.getElementById("loadXmlBtn");
  const xmlStatusBox = document.getElementById("xmlStatusBox");
  const xmlTableWrap = document.getElementById("xmlTableWrap");
  const xmlTableBody = document.getElementById("xmlTableBody");
  const xmlRawPreview = document.getElementById("xmlRawPreview");
  const xmlRawCode = document.getElementById("xmlRawCode");

  // Embedded fallback snapshot in case file:// blocks fetch()
  const FALLBACK_XML = `<?xml version="1.0" encoding="UTF-8"?>
<vocabulary project="Lexaora" version="2.0">
  <category id="academic" name="Academic &amp; Exam" level="advanced">
    <word id="ubiquitous" pos="adjective" level="advanced">
      <term>Ubiquitous</term>
      <phonetic>/juːˈbɪk.wɪ.təs/</phonetic>
      <meaning>Present, appearing, or found everywhere at the same time.</meaning>
      <example>Smartphones have become ubiquitous in modern daily life.</example>
      <synonyms><synonym>omnipresent</synonym><synonym>pervasive</synonym><synonym>universal</synonym></synonyms>
      <antonyms><antonym>rare</antonym><antonym>scarce</antonym><antonym>uncommon</antonym></antonyms>
    </word>
  </category>
  <category id="business" name="Business &amp; Leadership" level="intermediate">
    <word id="pragmatic" pos="adjective" level="intermediate">
      <term>Pragmatic</term>
      <phonetic>/præɡˈmæt.ɪk/</phonetic>
      <meaning>Dealing with things sensibly and realistically based on practical considerations.</meaning>
      <example>The manager took a pragmatic approach to solving the budget shortfall.</example>
      <synonyms><synonym>practical</synonym><synonym>realistic</synonym><synonym>sensible</synonym></synonyms>
      <antonyms><antonym>idealistic</antonym><antonym>impractical</antonym><antonym>unrealistic</antonym></antonyms>
    </word>
  </category>
  <category id="everyday" name="Everyday Advanced" level="beginner">
    <word id="eloquent" pos="adjective" level="intermediate">
      <term>Eloquent</term>
      <phonetic>/ˈel.ə.kwənt/</phonetic>
      <meaning>Fluent, persuasive, and expressive in speaking or writing.</meaning>
      <example>She delivered an eloquent speech that moved the entire audience.</example>
      <synonyms><synonym>articulate</synonym><synonym>fluent</synonym><synonym>expressive</synonym></synonyms>
      <antonyms><antonym>inarticulate</antonym><antonym>hesitant</antonym><antonym>halting</antonym></antonyms>
    </word>
  </category>
</vocabulary>`;

  // Apply URL query parameters if present (?q=...&category=...)
  const initialQuery = LexiUI.getQueryParam("q");
  const initialCategory = LexiUI.getQueryParam("category");
  if (initialQuery && searchInput) {
    searchInput.value = initialQuery;
  }
  if (initialCategory && categorySelect && VOCAB_CATEGORIES[initialCategory]) {
    categorySelect.value = initialCategory;
  }

  function getFilteredWords() {
    const allWords = LexiStorage.getAllWords();
    const query = (searchInput?.value || "").trim().toLowerCase();
    const category = categorySelect?.value || "all";
    const pos = posSelect?.value || "all";
    const level = levelSelect?.value || "all";
    const savedOnly = Boolean(savedOnlyCheckbox?.checked);

    return allWords.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (pos !== "all" && item.pos !== pos) return false;
      if (level !== "all" && item.level !== level) return false;
      if (savedOnly && !LexiStorage.isSaved(item.id)) return false;

      if (query) {
        const haystack = [
          item.word,
          item.meaning,
          item.example,
          ...item.synonyms,
          ...item.antonyms
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }

  function buildWordCardHtml(item) {
    const isSaved = LexiStorage.isSaved(item.id);
    const isMastered = LexiStorage.isMastered(item.id);
    const categoryLabel = VOCAB_CATEGORIES[item.category]?.label || item.category;
    const levelLabel = LexiUI.capitalize(item.level);

    const synTags = item.synonyms
      .map(
        (syn) =>
          `<li><a href="dictionary.html?q=${encodeURIComponent(syn)}" class="tag tag-syn">${LexiUI.escapeHtml(syn)}</a></li>`
      )
      .join("");

    const antTags = item.antonyms
      .map(
        (ant) =>
          `<li><a href="dictionary.html?q=${encodeURIComponent(ant)}" class="tag tag-ant">${LexiUI.escapeHtml(ant)}</a></li>`
      )
      .join("");

    return `
      <article class="word-card" data-word-id="${LexiUI.escapeHtml(item.id)}">
        <div class="word-card-header">
          <div>
            <h2 class="word-title">${LexiUI.escapeHtml(item.word)}</h2>
            <p class="wotd-meta">
              ${item.phonetic ? `<span class="phonetic">${LexiUI.escapeHtml(item.phonetic)}</span>` : ""}
              <span class="pos-tag">${LexiUI.escapeHtml(item.pos)}</span>
              <span class="difficulty-badge difficulty-${LexiUI.escapeHtml(item.level)}">${LexiUI.escapeHtml(levelLabel)}</span>
              ${item.isCustom ? `<span class="badge badge-custom">Custom</span>` : ""}
            </p>
          </div>
          <div class="word-actions">
            <button
              type="button"
              class="icon-btn"
              data-action="speak"
              data-word="${LexiUI.escapeHtml(item.word)}"
              aria-label="Listen to ${LexiUI.escapeHtml(item.word)}"
            >
              🔊 Listen
            </button>
            <button
              type="button"
              class="icon-btn ${isSaved ? "is-active" : ""}"
              data-action="save"
              data-id="${LexiUI.escapeHtml(item.id)}"
              aria-pressed="${isSaved}"
              aria-label="Save ${LexiUI.escapeHtml(item.word)}"
            >
              ${isSaved ? "★ Saved" : "☆ Save"}
            </button>
          </div>
        </div>

        <p class="word-meaning">${LexiUI.escapeHtml(item.meaning)}</p>
        <blockquote class="word-example">“${LexiUI.escapeHtml(item.example)}”</blockquote>

        <div class="word-relations">
          <div class="relation-group">
            <h3>Synonyms</h3>
            <ul class="tag-list">${synTags}</ul>
          </div>
          <div class="relation-group">
            <h3>Antonyms</h3>
            <ul class="tag-list">${antTags}</ul>
          </div>
        </div>

        <div class="word-card-footer">
          <span class="badge">${LexiUI.escapeHtml(categoryLabel)}</span>
          <div class="word-actions">
            ${
              item.isCustom
                ? `<button type="button" class="btn btn-danger-outline btn-sm" data-action="delete" data-id="${LexiUI.escapeHtml(item.id)}">Delete</button>`
                : ""
            }
            <button
              type="button"
              class="btn btn-sm ${isMastered ? "btn-accent" : "btn-outline"}"
              data-action="master"
              data-id="${LexiUI.escapeHtml(item.id)}"
            >
              ${isMastered ? "✓ Mastered" : "✓ Mark Mastered"}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderWords() {
    const allWords = LexiStorage.getAllWords();
    const matches = getFilteredWords();
    if (resultsCount) {
      resultsCount.textContent = `Showing ${matches.length} of ${allWords.length} words`;
    }
    if (!wordGrid) return;

    if (matches.length === 0) {
      wordGrid.innerHTML = `
        <article class="panel" style="grid-column: 1 / -1; text-align: center;">
          <h2>No matching words found</h2>
          <p>Try clearing a filter or searching for a different word, synonym, or meaning.</p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyResetBtn">Reset Filters</button>
        </article>
      `;
      document.getElementById("emptyResetBtn")?.addEventListener("click", resetFilters);
      return;
    }

    wordGrid.innerHTML = matches.map(buildWordCardHtml).join("");
  }

  function resetFilters() {
    if (searchInput) searchInput.value = "";
    if (categorySelect) categorySelect.value = "all";
    if (posSelect) posSelect.value = "all";
    if (levelSelect) levelSelect.value = "all";
    if (savedOnlyCheckbox) savedOnlyCheckbox.checked = false;
    renderWords();
  }

  // Custom Word Form Toggle & Validation (Point 5)
  function setFieldError(inputEl, errId, message) {
    const errEl = document.getElementById(errId);
    if (inputEl) {
      inputEl.classList.toggle("is-invalid", Boolean(message));
    }
    if (errEl) {
      errEl.textContent = message || "";
    }
  }

  function parseCsvWords(rawText) {
    return rawText
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  function clearAllFormErrors() {
    [
      [newWordInput, "errNewWord"],
      [newPhoneticInput, "errNewPhonetic"],
      [newPosSelect, "errNewPos"],
      [newCategorySelect, "errNewCategory"],
      [newLevelSelect, "errNewLevel"],
      [newMeaningInput, "errNewMeaning"],
      [newExampleInput, "errNewExample"],
      [newSynonymsInput, "errNewSynonyms"],
      [newAntonymsInput, "errNewAntonyms"]
    ].forEach(([el, errId]) => setFieldError(el, errId, ""));
  }

  function validateCustomWordForm() {
    clearAllFormErrors();
    let isValid = true;

    const wordVal = newWordInput.value.trim();
    const phoneticVal = newPhoneticInput.value.trim();
    const posVal = newPosSelect.value;
    const categoryVal = newCategorySelect.value;
    const levelVal = newLevelSelect.value;
    const meaningVal = newMeaningInput.value.trim();
    const exampleVal = newExampleInput.value.trim();
    const synonymsArr = parseCsvWords(newSynonymsInput.value);
    const antonymsArr = parseCsvWords(newAntonymsInput.value);

    if (!wordVal) {
      setFieldError(newWordInput, "errNewWord", "Word is required.");
      isValid = false;
    } else if (!/^[a-zA-Z-]{2,30}$/.test(wordVal)) {
      setFieldError(newWordInput, "errNewWord", "Use 2–30 letters (hyphens allowed, no numbers).");
      isValid = false;
    } else {
      const duplicate = LexiStorage.getAllWords().some(
        (item) => item.word.toLowerCase() === wordVal.toLowerCase()
      );
      if (duplicate) {
        setFieldError(newWordInput, "errNewWord", `“${wordVal}” is already in the dictionary.`);
        isValid = false;
      }
    }

    if (phoneticVal && (phoneticVal.length < 2 || phoneticVal.length > 40)) {
      setFieldError(newPhoneticInput, "errNewPhonetic", "Phonetic text should be 2–40 characters.");
      isValid = false;
    }

    if (!posVal) {
      setFieldError(newPosSelect, "errNewPos", "Please choose a part of speech.");
      isValid = false;
    }

    if (!categoryVal) {
      setFieldError(newCategorySelect, "errNewCategory", "Please select a category.");
      isValid = false;
    }

    if (!levelVal) {
      setFieldError(newLevelSelect, "errNewLevel", "Please select a difficulty level.");
      isValid = false;
    }

    if (meaningVal.length < 10) {
      setFieldError(newMeaningInput, "errNewMeaning", "Meaning must be at least 10 characters long.");
      isValid = false;
    }

    if (exampleVal.length < 10) {
      setFieldError(newExampleInput, "errNewExample", "Example sentence must be at least 10 characters.");
      isValid = false;
    }

    if (synonymsArr.length === 0 || synonymsArr.some((s) => !/^[a-zA-Z\s-]{2,}$/.test(s))) {
      setFieldError(
        newSynonymsInput,
        "errNewSynonyms",
        "Enter at least one valid synonym (comma-separated, letters only)."
      );
      isValid = false;
    }

    if (antonymsArr.length === 0 || antonymsArr.some((a) => !/^[a-zA-Z\s-]{2,}$/.test(a))) {
      setFieldError(
        newAntonymsInput,
        "errNewAntonyms",
        "Enter at least one valid antonym (comma-separated, letters only)."
      );
      isValid = false;
    }

    return {
      isValid,
      data: {
        id: `custom-${wordVal.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`,
        word: LexiUI.capitalize(wordVal),
        phonetic: phoneticVal,
        pos: posVal,
        category: categoryVal,
        level: levelVal,
        meaning: meaningVal,
        example: exampleVal,
        synonyms: synonymsArr,
        antonyms: antonymsArr
      }
    };
  }

  function toggleAddWordForm(forceOpen) {
    if (!addWordForm || !toggleAddWordBtn) return;
    const willOpen =
      typeof forceOpen === "boolean"
        ? forceOpen
        : addWordForm.classList.contains("is-hidden");
    addWordForm.classList.toggle("is-hidden", !willOpen);
    toggleAddWordBtn.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) newWordInput?.focus();
  }

  toggleAddWordBtn?.addEventListener("click", () => toggleAddWordForm());
  cancelAddWordBtn?.addEventListener("click", () => {
    clearAllFormErrors();
    addWordStatus?.classList.add("is-hidden");
    addWordForm?.reset();
    toggleAddWordForm(false);
  });

  if (addWordForm) {
    addWordForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = validateCustomWordForm();

      if (!result.isValid) {
        if (addWordStatus) {
          addWordStatus.className = "form-status is-error";
          addWordStatus.textContent = "Please fix the highlighted errors before saving.";
        }
        return;
      }

      LexiStorage.addCustomWord(result.data);
      addWordForm.reset();
      clearAllFormErrors();

      if (addWordStatus) {
        addWordStatus.className = "form-status is-success";
        addWordStatus.textContent = `“${result.data.word}” was validated and added to your dictionary!`;
      }

      renderWords();
    });
  }

  // XML Loader & Well-Formedness Demonstration (Point 6)
  function renderXmlResult(xmlText, sourceNote) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, "application/xml");
    const parseError = xmlDoc.querySelector("parsererror");

    if (parseError) {
      if (xmlStatusBox) {
        xmlStatusBox.className = "xml-status is-error";
        xmlStatusBox.textContent = "XML Parse Error: Document is not well-formed.";
      }
      return;
    }

    const rootTag = xmlDoc.documentElement.nodeName;
    const categoryNodes = xmlDoc.querySelectorAll("category");
    const wordNodes = xmlDoc.querySelectorAll("word");

    if (xmlStatusBox) {
      xmlStatusBox.className = "xml-status is-valid";
      xmlStatusBox.textContent =
        `✓ Well-Formed XML Verified — Root <${rootTag}> contains ${categoryNodes.length} categories and ${wordNodes.length} structured <word> entries. (${sourceNote})`;
    }

    if (xmlTableBody && xmlTableWrap) {
      xmlTableBody.innerHTML = Array.from(wordNodes)
        .map((node) => {
          const term = node.querySelector("term")?.textContent || "";
          const pos = node.getAttribute("pos") || "";
          const catName = node.parentElement?.getAttribute("name") || "";
          const syns = Array.from(node.querySelectorAll("synonyms > synonym"))
            .map((el) => el.textContent)
            .join(", ");
          const ants = Array.from(node.querySelectorAll("antonyms > antonym"))
            .map((el) => el.textContent)
            .join(", ");

          return `
            <tr>
              <td><strong>${LexiUI.escapeHtml(term)}</strong></td>
              <td>${LexiUI.escapeHtml(catName)}</td>
              <td>${LexiUI.escapeHtml(pos)}</td>
              <td>${LexiUI.escapeHtml(syns)}</td>
              <td>${LexiUI.escapeHtml(ants)}</td>
            </tr>
          `;
        })
        .join("");
      xmlTableWrap.classList.remove("is-hidden");
    }

    if (xmlRawPreview && xmlRawCode) {
      xmlRawCode.textContent = xmlText;
      xmlRawPreview.classList.remove("is-hidden");
    }
  }

  if (loadXmlBtn) {
    loadXmlBtn.addEventListener("click", async () => {
      try {
        const response = await fetch("data/vocabulary.xml");
        if (!response.ok) throw new Error("Failed to fetch XML");
        const xmlText = await response.text();
        renderXmlResult(xmlText, "Loaded live from data/vocabulary.xml");
      } catch {
        renderXmlResult(
          FALLBACK_XML,
          "Parsed offline XML snapshot because file:// restricts fetch()"
        );
      }
    });
  }

  [searchInput, categorySelect, posSelect, levelSelect, savedOnlyCheckbox].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === "INPUT" && el.type === "search" ? "input" : "change";
    el.addEventListener(evt, renderWords);
  });

  resetBtn?.addEventListener("click", resetFilters);

  if (wordGrid) {
    wordGrid.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-action]");
      if (!btn) return;

      const action = btn.dataset.action;
      if (action === "speak") {
        LexiUI.speakWord(btn.dataset.word);
      } else if (action === "save") {
        LexiStorage.toggleSaved(btn.dataset.id);
        renderWords();
      } else if (action === "master") {
        LexiStorage.toggleMastered(btn.dataset.id);
        renderWords();
      } else if (action === "delete") {
        LexiStorage.removeCustomWord(btn.dataset.id);
        renderWords();
      }
    });
  }

  renderWords();
});
