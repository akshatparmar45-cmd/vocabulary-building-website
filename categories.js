/* ==========================================================================
   Lexaora — Categories Page Script
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const filterPills = document.querySelectorAll(".filter-pill[data-level]");
  const categoryCards = document.querySelectorAll("#categoriesGrid .category-card");
  const allWords = LexiStorage.getAllWords();

  // Sync live word counts & sample words
  categoryCards.forEach((card) => {
    const categoryKey = card.dataset.category;
    const wordsInCategory = allWords.filter((item) => item.category === categoryKey);

    const countEl = card.querySelector(".word-count");
    if (countEl) {
      countEl.textContent = `${wordsInCategory.length} Words`;
    }

    const sampleWrap = card.querySelector(".sample-words");
    if (sampleWrap && wordsInCategory.length > 0) {
      sampleWrap.innerHTML = wordsInCategory
        .slice(0, 4)
        .map((item) => `<span class="sample-pill">${LexiUI.escapeHtml(item.word.toLowerCase())}</span>`)
        .join("");
    }
  });

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const selectedLevel = pill.dataset.level;

      filterPills.forEach((btn) => btn.classList.remove("is-active"));
      pill.classList.add("is-active");

      categoryCards.forEach((card) => {
        const matches = selectedLevel === "all" || card.dataset.level === selectedLevel;
        card.classList.toggle("is-hidden", !matches);
      });
    });
  });
});
