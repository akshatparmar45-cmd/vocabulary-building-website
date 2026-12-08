/* ==========================================================================
   Lexaora — LocalStorage Persistence, Theme (Day/Dark) & Shared UI Helpers
   ========================================================================== */

const STORAGE_KEY = "lexaora_progress_v1";
const LEGACY_STORAGE_KEY = "lexicraft_progress_v1";
const THEME_KEY = "lexaora_theme";

const LexiStorage = {
  getState() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          localStorage.setItem(STORAGE_KEY, legacyRaw);
          raw = legacyRaw;
        }
      }
      if (!raw) {
        return { savedIds: [], masteredIds: [], quizHistory: [], customWords: [] };
      }
      const parsed = JSON.parse(raw);
      return {
        savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
        masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
        quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
        customWords: Array.isArray(parsed.customWords) ? parsed.customWords : []
      };
    } catch {
      return { savedIds: [], masteredIds: [], quizHistory: [], customWords: [] };
    }
  },

  saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private browsing errors gracefully
    }
  },

  getAllWords() {
    const { customWords } = this.getState();
    return [...customWords, ...VOCAB_WORDS];
  },

  addCustomWord(wordObj) {
    const state = this.getState();
    state.customWords = [{ ...wordObj, isCustom: true }, ...state.customWords];
    this.saveState(state);
    return state.customWords[0];
  },

  removeCustomWord(wordId) {
    const state = this.getState();
    state.customWords = state.customWords.filter((w) => w.id !== wordId);
    state.savedIds = state.savedIds.filter((id) => id !== wordId);
    state.masteredIds = state.masteredIds.filter((id) => id !== wordId);
    this.saveState(state);
  },

  isSaved(wordId) {
    return this.getState().savedIds.includes(wordId);
  },

  toggleSaved(wordId) {
    const state = this.getState();
    const exists = state.savedIds.includes(wordId);
    state.savedIds = exists
      ? state.savedIds.filter((id) => id !== wordId)
      : [...state.savedIds, wordId];
    this.saveState(state);
    return !exists;
  },

  isMastered(wordId) {
    return this.getState().masteredIds.includes(wordId);
  },

  setMastered(wordId, mastered) {
    const state = this.getState();
    const filtered = state.masteredIds.filter((id) => id !== wordId);
    state.masteredIds = mastered ? [...filtered, wordId] : filtered;
    this.saveState(state);
    return mastered;
  },

  toggleMastered(wordId) {
    return this.setMastered(wordId, !this.isMastered(wordId));
  },

  recordQuizResult(entry) {
    const state = this.getState();
    state.quizHistory = [entry, ...state.quizHistory].slice(0, 20);
    this.saveState(state);
  },

  clearAll() {
    this.saveState({ savedIds: [], masteredIds: [], quizHistory: [], customWords: [] });
  }
};

const LexiTheme = {
  getCurrent() {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "day";
    } catch {
      return "day";
    }
  },

  apply(mode) {
    const isDark = mode === "dark";
    if (isDark) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }

    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "day");
    } catch {
      // Ignore storage errors gracefully
    }

    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", isDark ? "Switch to day mode" : "Switch to dark mode");
      btn.textContent = isDark ? "☀️ Day" : "🌙 Dark";
    }
  },

  init() {
    this.apply(this.getCurrent());
    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const nextMode = this.getCurrent() === "dark" ? "day" : "dark";
        this.apply(nextMode);
      });
    }
  }
};

const LexiUI = {
  initMobileNav() {
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("primaryNav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  },

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = String(text);
    return div.innerHTML;
  },

  speakWord(wordText) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(wordText);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  },

  getQueryParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  },

  shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  },

  renderRelationTags(container, words, type, asLinks = true) {
    if (!container) return;
    const tagClass = type === "syn" ? "tag tag-syn" : "tag tag-ant";
    container.innerHTML = words
      .map((item) => {
        const safe = this.escapeHtml(item);
        if (asLinks) {
          return `<li><a href="dictionary.html?q=${encodeURIComponent(item)}" class="${tagClass}">${safe}</a></li>`;
        }
        return `<li><span class="${tagClass}">${safe}</span></li>`;
      })
      .join("");
  },

  capitalize(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
  }
};

document.addEventListener("DOMContentLoaded", () => {
  LexiTheme.init();
  LexiUI.initMobileNav();
});
