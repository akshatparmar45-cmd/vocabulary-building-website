/* ==========================================================================
   Lexaora — Learning Progress Page Script
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const savedCountEl = document.getElementById("progSavedCount");
  const masteredCountEl = document.getElementById("progMasteredCount");
  const quizzesCountEl = document.getElementById("progQuizzesCount");
  const averageScoreEl = document.getElementById("progAverageScore");

  const masteryListEl = document.getElementById("categoryMasteryList");
  const savedWordsListEl = document.getElementById("savedWordsList");
  const quizHistoryBodyEl = document.getElementById("quizHistoryBody");
  const clearProgressBtn = document.getElementById("clearProgressBtn");

  function renderProgress() {
    const state = LexiStorage.getState();
    const allWords = LexiStorage.getAllWords();

    if (savedCountEl) savedCountEl.textContent = String(state.savedIds.length);
    if (masteredCountEl) masteredCountEl.textContent = String(state.masteredIds.length);
    if (quizzesCountEl) quizzesCountEl.textContent = String(state.quizHistory.length);

    if (averageScoreEl) {
      if (state.quizHistory.length === 0) {
        averageScoreEl.textContent = "—";
      } else {
        const sum = state.quizHistory.reduce((acc, item) => acc + item.accuracy, 0);
        const avg = Math.round(sum / state.quizHistory.length);
        averageScoreEl.textContent = `${avg}%`;
      }
    }

    // Category mastery bars
    if (masteryListEl) {
      masteryListEl.innerHTML = Object.entries(VOCAB_CATEGORIES)
        .map(([catKey, meta]) => {
          const catWords = allWords.filter((w) => w.category === catKey);
          const masteredInCat = catWords.filter((w) => state.masteredIds.includes(w.id)).length;
          const pct = catWords.length > 0 ? Math.round((masteredInCat / catWords.length) * 100) : 0;

          return `
            <div>
              <div class="mastery-item-head">
                <span>${LexiUI.escapeHtml(meta.label)}</span>
                <span>${masteredInCat} / ${catWords.length}</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    // Saved words list
    if (savedWordsListEl) {
      const savedWords = allWords.filter((w) => state.savedIds.includes(w.id));
      if (savedWords.length === 0) {
        savedWordsListEl.innerHTML = `
          <li class="saved-word-row">
            <div>
              <strong>No saved words yet</strong>
              <p style="margin: 0; font-size: 0.86rem;">
                Click “☆ Save” on any word in the Dictionary to bookmark it here.
              </p>
            </div>
            <a href="dictionary.html" class="btn btn-outline btn-sm">Browse</a>
          </li>
        `;
      } else {
        savedWordsListEl.innerHTML = savedWords
          .map(
            (word) => `
              <li class="saved-word-row">
                <div>
                  <strong>${LexiUI.escapeHtml(word.word)}</strong>
                  <span class="pos-tag" style="margin-left: 0.35rem;">${LexiUI.escapeHtml(word.pos)}</span>
                  <p style="margin: 0.2rem 0 0; font-size: 0.86rem;">
                    ${LexiUI.escapeHtml(word.meaning)}
                  </p>
                </div>
                <div class="word-actions">
                  <button
                    type="button"
                    class="icon-btn"
                    data-action="speak"
                    data-word="${LexiUI.escapeHtml(word.word)}"
                    aria-label="Listen to ${LexiUI.escapeHtml(word.word)}"
                  >
                    🔊
                  </button>
                  <a href="dictionary.html?q=${encodeURIComponent(word.word)}" class="btn btn-outline btn-sm">View</a>
                  <button
                    type="button"
                    class="btn btn-danger-outline btn-sm"
                    data-action="remove"
                    data-id="${LexiUI.escapeHtml(word.id)}"
                  >
                    Remove
                  </button>
                </div>
              </li>
            `
          )
          .join("");
      }
    }

    // Quiz history table
    if (quizHistoryBodyEl) {
      if (state.quizHistory.length === 0) {
        quizHistoryBodyEl.innerHTML = `
          <tr>
            <td colspan="5">No quizzes completed yet. <a href="quiz.html">Take your first quiz →</a></td>
          </tr>
        `;
      } else {
        quizHistoryBodyEl.innerHTML = state.quizHistory
          .map(
            (entry) => `
              <tr>
                <td>${LexiUI.escapeHtml(entry.date)}</td>
                <td>${LexiUI.escapeHtml(entry.categoryLabel)}</td>
                <td>${LexiUI.escapeHtml(entry.modeLabel)}</td>
                <td>${entry.score} / ${entry.total}</td>
                <td><strong>${entry.accuracy}%</strong></td>
              </tr>
            `
          )
          .join("");
      }
    }
  }

  if (savedWordsListEl) {
    savedWordsListEl.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-action]");
      if (!btn) return;
      if (btn.dataset.action === "speak") {
        LexiUI.speakWord(btn.dataset.word);
      } else if (btn.dataset.action === "remove") {
        LexiStorage.toggleSaved(btn.dataset.id);
        renderProgress();
      }
    });
  }

  if (clearProgressBtn) {
    clearProgressBtn.addEventListener("click", () => {
      const confirmed = window.confirm(
        "Reset all saved words, custom words, mastered words, and quiz history?"
      );
      if (confirmed) {
        LexiStorage.clearAll();
        renderProgress();
      }
    });
  }

  renderProgress();
});
