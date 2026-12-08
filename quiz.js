/* ==========================================================================
   Lexaora — Vocabulary Quiz Script
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const setupForm = document.getElementById("quizSetupForm");
  const categorySelect = document.getElementById("quizCategory");
  const typeSelect = document.getElementById("quizType");
  const countSelect = document.getElementById("quizCount");

  const activePanel = document.getElementById("quizActivePanel");
  const typeBadge = document.getElementById("quizTypeBadge");
  const progressText = document.getElementById("quizProgressText");
  const scoreText = document.getElementById("quizScoreText");
  const progressFill = document.getElementById("quizProgressFill");
  const promptHeading = document.getElementById("quizPromptHeading");
  const optionsContainer = document.getElementById("quizOptions");
  const feedbackBox = document.getElementById("quizFeedback");
  const nextBtn = document.getElementById("quizNextBtn");

  const resultsPanel = document.getElementById("quizResultsPanel");
  const finalPercent = document.getElementById("quizFinalPercent");
  const resultsHeading = document.getElementById("quizResultsHeading");
  const resultsSummary = document.getElementById("quizResultsSummary");
  const reviewList = document.getElementById("quizReviewList");
  const retryBtn = document.getElementById("quizRetryBtn");

  const initialCategory = LexiUI.getQueryParam("category");
  if (initialCategory && categorySelect && VOCAB_CATEGORIES[initialCategory]) {
    categorySelect.value = initialCategory;
  }

  const MODE_LABELS = {
    mixed: "Mixed Quiz",
    meaning: "Meaning Match",
    synonym: "Synonym Match",
    antonym: "Antonym Match"
  };

  let questions = [];
  let currentQuestionIndex = 0;
  let score = 0;
  let answeredCurrent = false;
  let reviewItems = [];
  let activeCategory = "all";
  let activeMode = "mixed";

  function buildQuestion(targetWord, questionKind, allWords) {
    const otherWords = LexiUI.shuffleArray(
      allWords.filter((w) => w.id !== targetWord.id)
    );

    if (questionKind === "meaning") {
      const distractors = otherWords.slice(0, 3).map((w) => w.meaning);
      const choices = LexiUI.shuffleArray([targetWord.meaning, ...distractors]);
      return {
        word: targetWord,
        kind: "meaning",
        badge: "Meaning Match",
        prompt: `What is the meaning of “${targetWord.word}”?`,
        correctAnswer: targetWord.meaning,
        choices,
        explanation: `${targetWord.word} (${targetWord.pos}): ${targetWord.meaning}`
      };
    }

    if (questionKind === "synonym") {
      const correctRaw = targetWord.synonyms[0];
      const correct = LexiUI.capitalize(correctRaw);
      const excluded = new Set(
        [targetWord.word, ...targetWord.synonyms, ...targetWord.antonyms].map((s) =>
          s.toLowerCase()
        )
      );

      const distractors = [];
      for (const candidate of otherWords) {
        const option = candidate.synonyms[0] || candidate.word;
        if (!excluded.has(option.toLowerCase()) && !distractors.includes(LexiUI.capitalize(option))) {
          distractors.push(LexiUI.capitalize(option));
        }
        if (distractors.length === 3) break;
      }

      return {
        word: targetWord,
        kind: "synonym",
        badge: "Synonym Match",
        prompt: `Which word is a synonym of “${targetWord.word}”?`,
        correctAnswer: correct,
        choices: LexiUI.shuffleArray([correct, ...distractors]),
        explanation: `“${correct}” is a synonym of ${targetWord.word} (${targetWord.meaning})`
      };
    }

    const correctRaw = targetWord.antonyms[0];
    const correct = LexiUI.capitalize(correctRaw);
    const excluded = new Set(
      [targetWord.word, ...targetWord.synonyms, ...targetWord.antonyms].map((s) =>
        s.toLowerCase()
      )
    );

    const distractors = [];
    for (const candidate of otherWords) {
      const option = candidate.antonyms[0] || candidate.word;
      if (!excluded.has(option.toLowerCase()) && !distractors.includes(LexiUI.capitalize(option))) {
        distractors.push(LexiUI.capitalize(option));
      }
      if (distractors.length === 3) break;
    }

    return {
      word: targetWord,
      kind: "antonym",
      badge: "Antonym Match",
      prompt: `Which word is an antonym (opposite) of “${targetWord.word}”?`,
      correctAnswer: correct,
      choices: LexiUI.shuffleArray([correct, ...distractors]),
      explanation: `“${correct}” is the opposite of ${targetWord.word} (${targetWord.meaning})`
    };
  }

  function startQuiz() {
    const allWords = LexiStorage.getAllWords();
    activeCategory = categorySelect?.value || "all";
    activeMode = typeSelect?.value || "mixed";
    const requestedCount = Number(countSelect?.value || 10);

    const pool = allWords.filter((item) =>
      activeCategory === "all" ? true : item.category === activeCategory
    );
    const selectedWords = LexiUI.shuffleArray(pool).slice(0, Math.min(requestedCount, pool.length));
    const mixedKinds = ["meaning", "synonym", "antonym"];

    questions = selectedWords.map((word, index) => {
      const kind = activeMode === "mixed" ? mixedKinds[index % mixedKinds.length] : activeMode;
      return buildQuestion(word, kind, allWords);
    });

    currentQuestionIndex = 0;
    score = 0;
    reviewItems = [];

    resultsPanel?.classList.add("is-hidden");
    activePanel?.classList.remove("is-hidden");
    renderQuestion();
  }

  function renderQuestion() {
    const q = questions[currentQuestionIndex];
    if (!q) return;

    answeredCurrent = false;
    if (typeBadge) typeBadge.textContent = q.badge;
    if (progressText) {
      progressText.textContent = `Question ${currentQuestionIndex + 1} of ${questions.length}`;
    }
    if (scoreText) scoreText.textContent = `Score: ${score}`;
    if (progressFill) {
      const pct = Math.round(((currentQuestionIndex + 1) / questions.length) * 100);
      progressFill.style.width = `${pct}%`;
    }
    if (promptHeading) promptHeading.textContent = q.prompt;

    if (feedbackBox) {
      feedbackBox.className = "quiz-feedback";
      feedbackBox.textContent = "Select an option above to check your answer and read the explanation.";
    }

    if (nextBtn) {
      nextBtn.disabled = true;
      nextBtn.textContent =
        currentQuestionIndex === questions.length - 1 ? "Finish Quiz →" : "Next Question →";
    }

    if (!optionsContainer) return;
    const letters = ["A", "B", "C", "D"];
    optionsContainer.innerHTML = q.choices
      .map(
        (choice, idx) => `
          <button type="button" class="quiz-option" data-choice="${LexiUI.escapeHtml(choice)}">
            <span class="option-letter">${letters[idx]}</span>
            <span>${LexiUI.escapeHtml(choice)}</span>
          </button>
        `
      )
      .join("");
  }

  function handleOptionClick(selectedButton) {
    if (answeredCurrent) return;
    answeredCurrent = true;

    const q = questions[currentQuestionIndex];
    const chosen = selectedButton.dataset.choice;
    const isCorrect = chosen === q.correctAnswer;

    if (isCorrect) {
      score += 1;
      if (scoreText) scoreText.textContent = `Score: ${score}`;
    }

    const allOptionBtns = optionsContainer.querySelectorAll(".quiz-option");
    allOptionBtns.forEach((btn) => {
      btn.disabled = true;
      if (btn.dataset.choice === q.correctAnswer) {
        btn.classList.add("is-correct");
      } else if (btn === selectedButton && !isCorrect) {
        btn.classList.add("is-wrong");
      }
    });

    if (feedbackBox) {
      feedbackBox.className = `quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}`;
      feedbackBox.textContent = isCorrect
        ? `Correct! ${q.explanation}`
        : `Not quite. The correct answer is “${q.correctAnswer}”. ${q.explanation}`;
    }

    reviewItems.push({
      prompt: q.prompt,
      chosen,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation
    });

    if (nextBtn) nextBtn.disabled = false;
  }

  function showResults() {
    const total = questions.length;
    const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;

    const categoryLabel =
      activeCategory === "all"
        ? "All Categories"
        : VOCAB_CATEGORIES[activeCategory]?.label || activeCategory;
    const modeLabel = MODE_LABELS[activeMode] || activeMode;

    LexiStorage.recordQuizResult({
      date: new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      }),
      category: activeCategory,
      categoryLabel,
      mode: activeMode,
      modeLabel,
      score,
      total,
      accuracy
    });

    activePanel?.classList.add("is-hidden");
    resultsPanel?.classList.remove("is-hidden");

    if (finalPercent) finalPercent.textContent = `${accuracy}%`;
    if (resultsHeading) {
      resultsHeading.textContent =
        accuracy >= 80 ? "Great Job!" : accuracy >= 50 ? "Good Effort!" : "Keep Practicing!";
    }
    if (resultsSummary) {
      resultsSummary.textContent = `You answered ${score} out of ${total} questions correctly in ${categoryLabel} (${modeLabel}).`;
    }

    if (reviewList) {
      reviewList.innerHTML = reviewItems
        .map(
          (item, index) => `
            <div class="review-item">
              <p style="margin-bottom: 0.3rem; color: var(--text); font-weight: 600;">
                ${index + 1}. ${LexiUI.escapeHtml(item.prompt)}
              </p>
              <p style="margin-bottom: 0.25rem; font-size: 0.9rem; color: ${
                item.isCorrect ? "var(--syn-text)" : "var(--ant-text)"
              };">
                Your answer: ${LexiUI.escapeHtml(item.chosen)} ${
                  item.isCorrect ? "✓" : `• Correct: ${LexiUI.escapeHtml(item.correctAnswer)}`
                }
              </p>
              <p style="margin-bottom: 0; font-size: 0.86rem;">
                ${LexiUI.escapeHtml(item.explanation)}
              </p>
            </div>
          `
        )
        .join("");
    }
  }

  if (setupForm) {
    setupForm.addEventListener("submit", (event) => {
      event.preventDefault();
      startQuiz();
    });
  }

  if (optionsContainer) {
    optionsContainer.addEventListener("click", (event) => {
      const btn = event.target.closest(".quiz-option");
      if (btn) handleOptionClick(btn);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (!answeredCurrent) return;
      if (currentQuestionIndex < questions.length - 1) {
        currentQuestionIndex += 1;
        renderQuestion();
      } else {
        showResults();
      }
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener("click", startQuiz);
  }

  startQuiz();
});
