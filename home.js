/* ==========================================================================
   Lexaora — Home Page Script (with Search Form Validation)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.getElementById("homeSearchForm");
  const searchInput = document.getElementById("homeSearchInput");
  const searchError = document.getElementById("homeSearchError");

  const wotdWordEl = document.getElementById("wotdWord");
  const wotdPhoneticEl = document.getElementById("wotdPhonetic");
  const wotdPosEl = document.getElementById("wotdPos");
  const wotdMeaningEl = document.getElementById("wotdMeaning");
  const wotdExampleEl = document.getElementById("wotdExample");
  const wotdSynonymsEl = document.getElementById("wotdSynonyms");
  const wotdAntonymsEl = document.getElementById("wotdAntonyms");
  const wotdBookmarkBtn = document.getElementById("wotdBookmarkBtn");
  const wotdSpeakBtn = document.getElementById("wotdSpeakBtn");

  const statTotalWords = document.getElementById("statTotalWords");
  const statSavedCount = document.getElementById("statSavedCount");
  const statMasteredCount = document.getElementById("statMasteredCount");
  const statQuizAccuracy = document.getElementById("statQuizAccuracy");

  // Search form validation (Point 5)
  function clearSearchError() {
    if (searchInput) searchInput.classList.remove("is-invalid");
    if (searchError) searchError.textContent = "";
  }

  if (searchForm && searchInput) {
    searchInput.addEventListener("input", clearSearchError);

    searchForm.addEventListener("submit", (event) => {
      const value = searchInput.value.trim();
      if (!value) {
        event.preventDefault();
        searchInput.classList.add("is-invalid");
        if (searchError) {
          searchError.textContent = "Please enter a word, meaning, or synonym to search.";
        }
        searchInput.focus();
        return;
      }

      if (!/^[a-zA-Z\s-]{2,}$/.test(value)) {
        event.preventDefault();
        searchInput.classList.add("is-invalid");
        if (searchError) {
          searchError.textContent = "Please enter at least 2 alphabetic characters (letters, spaces, or hyphens only).";
        }
        searchInput.focus();
      }
    });
  }

  // Pick a consistent Word of the Day for today's date
  const now = new Date();
  const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
  const wotd = VOCAB_WORDS[daySeed % VOCAB_WORDS.length];

  function updateStats() {
    const state = LexiStorage.getState();
    if (statTotalWords) statTotalWords.textContent = String(LexiStorage.getAllWords().length);
    if (statSavedCount) statSavedCount.textContent = String(state.savedIds.length);
    if (statMasteredCount) statMasteredCount.textContent = String(state.masteredIds.length);

    if (statQuizAccuracy) {
      if (state.quizHistory.length === 0) {
        statQuizAccuracy.textContent = "—";
      } else {
        const best = Math.max(...state.quizHistory.map((item) => item.accuracy));
        statQuizAccuracy.textContent = `${best}%`;
      }
    }
  }

  function updateBookmarkButton() {
    if (!wotdBookmarkBtn) return;
    const saved = LexiStorage.isSaved(wotd.id);
    wotdBookmarkBtn.setAttribute("aria-pressed", String(saved));
    wotdBookmarkBtn.textContent = saved ? "★ Saved" : "☆ Save";
  }

  if (wotdWordEl) wotdWordEl.textContent = wotd.word;
  if (wotdPhoneticEl) wotdPhoneticEl.textContent = wotd.phonetic;
  if (wotdPosEl) wotdPosEl.textContent = wotd.pos;
  if (wotdMeaningEl) wotdMeaningEl.textContent = wotd.meaning;
  if (wotdExampleEl) wotdExampleEl.textContent = `“${wotd.example}”`;

  LexiUI.renderRelationTags(wotdSynonymsEl, wotd.synonyms, "syn", true);
  LexiUI.renderRelationTags(wotdAntonymsEl, wotd.antonyms, "ant", true);

  if (wotdSpeakBtn) {
    wotdSpeakBtn.addEventListener("click", () => LexiUI.speakWord(wotd.word));
  }

  if (wotdBookmarkBtn) {
    wotdBookmarkBtn.addEventListener("click", () => {
      LexiStorage.toggleSaved(wotd.id);
      updateBookmarkButton();
      updateStats();
    });
  }

  updateBookmarkButton();
  updateStats();
});
