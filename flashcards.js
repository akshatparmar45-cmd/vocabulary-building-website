/* ==========================================================================
   Lexaora — Flashcards Study Mode Script
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const categorySelect = document.getElementById("fcCategorySelect");
  const modeSelect = document.getElementById("fcModeSelect");
  const levelSelect = document.getElementById("fcLevelSelect");
  const shuffleBtn = document.getElementById("fcShuffleBtn");

  const counterEl = document.getElementById("fcCounter");
  const progressFill = document.getElementById("fcProgressFill");
  const masteredBadge = document.getElementById("fcMasteredBadge");

  const flashcard = document.getElementById("flashcard");
  const categoryBadge = document.getElementById("fcCategoryBadge");
  const wordEl = document.getElementById("fcWord");
  const phoneticEl = document.getElementById("fcPhonetic");
  const posEl = document.getElementById("fcPos");
  const backWordEl = document.getElementById("fcBackWord");
  const speakBtn = document.getElementById("fcSpeakBtn");
  const meaningEl = document.getElementById("fcMeaning");
  const exampleEl = document.getElementById("fcExample");
  const synonymsEl = document.getElementById("fcSynonyms");
  const antonymsEl = document.getElementById("fcAntonyms");

  const prevBtn = document.getElementById("fcPrevBtn");
  const flipBtn = document.getElementById("fcFlipBtn");
  const practiceBtn = document.getElementById("fcPracticeBtn");
  const masterBtn = document.getElementById("fcMasterBtn");
  const nextBtn = document.getElementById("fcNextBtn");

  const initialCategory = LexiUI.getQueryParam("category");
  if (initialCategory && categorySelect && VOCAB_CATEGORIES[initialCategory]) {
    categorySelect.value = initialCategory;
  }

  let deck = [];
  let currentIndex = 0;

  function buildDeck() {
    const allWords = LexiStorage.getAllWords();
    const category = categorySelect?.value || "all";
    const mode = modeSelect?.value || "all";
    const level = levelSelect?.value || "all";

    deck = allWords.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (level !== "all" && item.level !== level) return false;
      if (mode === "unmastered" && LexiStorage.isMastered(item.id)) return false;
      if (mode === "saved" && !LexiStorage.isSaved(item.id)) return false;
      return true;
    });

    currentIndex = 0;
    renderCard();
  }

  function updateMasteredBadge() {
    if (!masteredBadge) return;
    const totalMastered = LexiStorage.getState().masteredIds.length;
    masteredBadge.textContent = `${totalMastered} Mastered`;
  }

  function setCardFlipped(flipped) {
    if (!flashcard) return;
    flashcard.classList.toggle("is-flipped", flipped);
  }

  function renderCard() {
    updateMasteredBadge();
    setCardFlipped(false);

    if (deck.length === 0) {
      if (counterEl) counterEl.textContent = "0 cards in this deck";
      if (progressFill) progressFill.style.width = "0%";
      if (categoryBadge) categoryBadge.textContent = "Empty Deck";
      if (wordEl) wordEl.textContent = "No Cards Found";
      if (phoneticEl) phoneticEl.textContent = "";
      if (posEl) posEl.textContent = "Try another filter";
      if (backWordEl) backWordEl.textContent = "Empty Deck";
      if (meaningEl) meaningEl.textContent = "Switch category, level, or deck filter above to load words.";
      if (exampleEl) exampleEl.textContent = "";
      if (synonymsEl) synonymsEl.innerHTML = "";
      if (antonymsEl) antonymsEl.innerHTML = "";
      return;
    }

    if (currentIndex >= deck.length) currentIndex = 0;
    const card = deck[currentIndex];
    const catLabel = VOCAB_CATEGORIES[card.category]?.label || card.category;
    const isMastered = LexiStorage.isMastered(card.id);

    if (counterEl) counterEl.textContent = `Card ${currentIndex + 1} of ${deck.length}`;
    if (progressFill) {
      const pct = Math.round(((currentIndex + 1) / deck.length) * 100);
      progressFill.style.width = `${pct}%`;
    }

    if (categoryBadge) categoryBadge.textContent = catLabel;
    if (wordEl) wordEl.textContent = card.word;
    if (phoneticEl) phoneticEl.textContent = card.phonetic || "";
    if (posEl) posEl.textContent = card.pos;

    if (backWordEl) backWordEl.textContent = card.word;
    if (meaningEl) meaningEl.textContent = card.meaning;
    if (exampleEl) exampleEl.textContent = `“${card.example}”`;

    LexiUI.renderRelationTags(synonymsEl, card.synonyms, "syn", false);
    LexiUI.renderRelationTags(antonymsEl, card.antonyms, "ant", false);

    if (masterBtn) {
      masterBtn.textContent = isMastered ? "✓ Mastered" : "✓ Mark Mastered";
    }
  }

  function goToNext() {
    if (deck.length === 0) return;
    currentIndex = (currentIndex + 1) % deck.length;
    renderCard();
  }

  function goToPrev() {
    if (deck.length === 0) return;
    currentIndex = (currentIndex - 1 + deck.length) % deck.length;
    renderCard();
  }

  if (flashcard) {
    flashcard.addEventListener("click", (event) => {
      if (event.target.closest("button")) return;
      flashcard.classList.toggle("is-flipped");
    });

    flashcard.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        flashcard.classList.toggle("is-flipped");
      }
    });
  }

  if (flipBtn) {
    flipBtn.addEventListener("click", () => {
      flashcard?.classList.toggle("is-flipped");
    });
  }

  if (speakBtn) {
    speakBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (deck[currentIndex]) {
        LexiUI.speakWord(deck[currentIndex].word);
      }
    });
  }

  if (prevBtn) prevBtn.addEventListener("click", goToPrev);
  if (nextBtn) nextBtn.addEventListener("click", goToNext);

  if (masterBtn) {
    masterBtn.addEventListener("click", () => {
      const current = deck[currentIndex];
      if (!current) return;
      LexiStorage.setMastered(current.id, true);
      if (modeSelect?.value === "unmastered") {
        buildDeck();
      } else {
        goToNext();
      }
    });
  }

  if (practiceBtn) {
    practiceBtn.addEventListener("click", () => {
      const current = deck[currentIndex];
      if (!current) return;
      LexiStorage.setMastered(current.id, false);
      goToNext();
    });
  }

  if (shuffleBtn) {
    shuffleBtn.addEventListener("click", () => {
      if (deck.length > 1) {
        deck = LexiUI.shuffleArray(deck);
        currentIndex = 0;
        renderCard();
      }
    });
  }

  [categorySelect, modeSelect, levelSelect].forEach((sel) => {
    sel?.addEventListener("change", buildDeck);
  });

  buildDeck();
});
