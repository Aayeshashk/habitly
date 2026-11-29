/* ==========================================================================
   Habitly - Week 2
   Data-driven habits, dynamic rendering, localStorage and a daily quote.

   Sections: 1 Constants · 2 State · 3 DOM refs · 4 Helpers · 5 Storage
             6 Rendering · 7 Habit actions · 8 Add-habit form · 9 Quote
             10 Date handling · 10b Navigation · 11 Init
   ========================================================================== */
'use strict';

/* 1. CONSTANTS ----------------------------------------------------------- */
const STORAGE_KEY = 'habitly_habits';
const QUOTE_API_URL = 'https://dummyjson.com/quotes/random';
const QUOTE_TIMEOUT_MS = 6000;
const MAX_NAME_LENGTH = 40;
const DEFAULT_EMOJI = '🎯';
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DATE_CHECK_INTERVAL_MS = 30000;

const DEFAULT_HABITS = [
  { id: 'default-morning-workout', name: 'Morning Workout',    emoji: '🏃', completedDates: [] },
  { id: 'default-read-20-pages',   name: 'Read 20 Pages',      emoji: '📚', completedDates: [] },
  { id: 'default-drink-water',     name: 'Drink 2L Water',     emoji: '💧', completedDates: [] },
  { id: 'default-meditation',      name: 'Meditation',         emoji: '🧘', completedDates: [] },
  { id: 'default-learn-new',       name: 'Learn Something New', emoji: '💡', completedDates: [] }
];

const FALLBACK_QUOTES = [
  { text: 'A journey of a thousand miles begins with a single step.', author: 'Lao Tzu' },
  { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { text: 'Motivation is what gets you started. Habit is what keeps you going.', author: 'Jim Ryun' },
  { text: "You'll never change your life until you change something you do daily.", author: 'John C. Maxwell' },
  { text: 'Small steps every day add up to big changes.', author: 'Habitly' }
];

/* 2. STATE --------------------------------------------------------------- */
let habits = [];
let activeDate = '';          // the local date the UI was last rendered for
let messageTimerId = null;

/* 3. DOM REFERENCES ------------------------------------------------------ */
const habitGrid = document.getElementById('habit-grid');
const emptyState = document.getElementById('empty-state');
const headerDate = document.getElementById('header-date');
const statDone = document.getElementById('stat-done');
const statDoneNote = document.getElementById('stat-done-note');
const progressValue = document.getElementById('progress-value');
const progressTrack = document.getElementById('progress-track');
const progressFill = document.getElementById('progress-fill');
const progressRing = document.getElementById('progress-ring');
const progressCaption = document.getElementById('progress-caption');
const statPercent = document.getElementById('stat-percent');
const statPercentNote = document.getElementById('stat-percent-note');
const statTotal = document.getElementById('stat-total');
const addSection = document.getElementById('add');
const habitForm = document.getElementById('habit-form');
const nameInput = document.getElementById('habit-name-input');
const formMessage = document.getElementById('form-message');
const quoteBody = document.getElementById('quote-body');
const quoteText = document.getElementById('quote-text');
const quoteAuthor = document.getElementById('quote-author');

/* 4. HELPERS ------------------------------------------------------------- */

/** Today's date as YYYY-MM-DD in the user's LOCAL time zone (never UTC). */
function getTodayDate() {
  const today = new Date().toLocaleDateString('en-CA');
  if (DATE_PATTERN.test(today)) return today;

  // Safety net for engines that ignore the en-CA format.
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Escape text so user input can never be interpreted as HTML. */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Trim and collapse repeated spaces in a habit name. */
function normalizeName(value) {
  return String(value).trim().replace(/\s+/g, ' ');
}

/** Generate an id that is not already used. */
function generateId(usedIds) {
  let id;
  do {
    id = `habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  } while (usedIds.has(id));
  return id;
}

function cloneDefaultHabits() {
  return DEFAULT_HABITS.map((habit) => ({ ...habit, completedDates: [...habit.completedDates] }));
}

function isCompletedToday(habit) {
  return habit.completedDates.includes(getTodayDate());
}

/* 5. STORAGE ------------------------------------------------------------- */

/** Validate one stored habit; returns a clean habit object or null. */
function sanitizeHabit(raw, usedIds) {
  if (!raw || typeof raw !== 'object') return null;

  const name = typeof raw.name === 'string' ? normalizeName(raw.name) : '';
  if (!name) return null;

  const id = typeof raw.id === 'string' && raw.id && !usedIds.has(raw.id) ? raw.id : generateId(usedIds);
  const emoji = typeof raw.emoji === 'string' && raw.emoji.trim() ? raw.emoji.trim() : DEFAULT_EMOJI;
  const dates = Array.isArray(raw.completedDates)
    ? [...new Set(raw.completedDates.filter((d) => typeof d === 'string' && DATE_PATTERN.test(d)))]
    : [];

  return { id, name, emoji, completedDates: dates };
}

/**
 * Load habits from localStorage.
 * - Nothing saved (first visit) -> the five default habits.
 * - Valid saved data (even an empty list) -> used as-is, never overwritten by defaults.
 * - Missing, unreadable or corrupted data -> defaults, without erasing anything.
 */
function loadHabits() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return cloneDefaultHabits();

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return cloneDefaultHabits();

    const usedIds = new Set();
    const cleaned = [];
    parsed.forEach((raw) => {
      const habit = sanitizeHabit(raw, usedIds);
      if (habit) {
        usedIds.add(habit.id);
        cleaned.push(habit);
      }
    });

    // A non-empty list where every entry was invalid is corrupted data.
    if (parsed.length > 0 && cleaned.length === 0) return cloneDefaultHabits();
    return cleaned;
  } catch (error) {
    console.warn('Habitly: could not read saved habits, using defaults.', error);
    return cloneDefaultHabits();
  }
}

/** Save habits to localStorage. Returns true on success. */
function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    return true;
  } catch (error) {
    console.warn('Habitly: could not save habits.', error);
    return false;
  }
}

/* 6. RENDERING ----------------------------------------------------------- */

/** Build the HTML for a single habit card. */
function createHabitCard(habit) {
  const done = isCompletedToday(habit);
  const count = habit.completedDates.length;
  const name = escapeHtml(habit.name);
  const id = escapeHtml(habit.id);
  const plural = count === 1 ? '' : 's';

  let description = 'Ready when you are.';
  if (done) description = `Done for today. ${count} check-in${plural} so far.`;
  else if (count > 0) description = `${count} check-in${plural} so far.`;

  return `
    <article class="habit-card${done ? ' is-completed' : ''}" data-id="${id}">
      <span class="habit-icon" aria-hidden="true">${escapeHtml(habit.emoji)}</span>
      <div class="habit-info">
        <h3 class="habit-name">${name}</h3>
        <span class="status-badge${done ? ' status-badge-done' : ''}">${done ? '✓ Done today' : 'Not done yet'}</span>
        <p class="habit-desc">${description}</p>
      </div>
      <button class="btn-delete" type="button" data-action="delete" data-id="${id}" aria-label="Delete habit: ${name}" title="Delete habit">🗑️</button>
      <button class="btn-complete${done ? ' is-done' : ''}" type="button" data-action="toggle" data-id="${id}" aria-pressed="${done}" aria-label="Complete: ${name}">${done ? '✓ Completed' : 'Complete'}</button>
    </article>`;
}

/** Render all habit cards, or the empty state when there are none. */
function renderHabits() {
  const hasHabits = habits.length > 0;
  habitGrid.hidden = !hasHabits;
  emptyState.hidden = hasHabits;
  habitGrid.innerHTML = habits.map(createHabitCard).join('');
}

/** Refresh Done Today, the daily progress percentage and the progress bar. */
function updateSummary() {
  const total = habits.length;
  const done = habits.filter(isCompletedToday).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const remaining = total - done;

  statDone.textContent = `${done}/${total}`;
  if (total === 0) statDoneNote.textContent = 'Add a habit to get started';
  else if (remaining === 0) statDoneNote.textContent = 'All done. Great work! 🎉';
  else statDoneNote.textContent = `${remaining} habit${remaining === 1 ? '' : 's'} left to go`;

  statPercent.textContent = `${percent}%`;
  statPercentNote.textContent = total === 0 ? 'No habits yet' : `${done} of ${total} habits`;
  statTotal.textContent = String(habits.reduce((sum, habit) => sum + habit.completedDates.length, 0));
  progressCaption.textContent = total === 0 ? 'Add a habit to begin' : `${done} of ${total} habits done`;
  progressRing.style.setProperty('--p', String(percent));
  progressValue.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;
  progressTrack.setAttribute('aria-valuenow', String(percent));
  progressTrack.setAttribute('aria-label', `Daily progress: ${done} of ${total} habits done`);
}

function renderAll() {
  renderHabits();
  updateSummary();
}

/** Save, then re-render, whenever habit data changes. */
function commitChanges() {
  saveHabits();
  renderAll();
}

/* 7. HABIT ACTIONS ------------------------------------------------------- */

function toggleHabitToday(habitId) {
  const habit = habits.find((item) => item.id === habitId);
  if (!habit) return;

  const today = getTodayDate();
  if (habit.completedDates.includes(today)) {
    habit.completedDates = habit.completedDates.filter((date) => date !== today);
  } else {
    habit.completedDates.push(today);   // guarded above, so no duplicate dates
  }

  commitChanges();
  // Re-rendering replaces the button, so hand keyboard focus back to it.
  const button = habitGrid.querySelector(`[data-action="toggle"][data-id="${CSS.escape(habitId)}"]`);
  if (button) button.focus();
}

function deleteHabit(habitId) {
  const habit = habits.find((item) => item.id === habitId);
  if (!habit) return;

  const confirmed = window.confirm(`Delete "${habit.name}"? This cannot be undone.`);
  if (!confirmed) return;

  habits = habits.filter((item) => item.id !== habitId);
  commitChanges();
}

/** One listener for every card button (event delegation). */
function handleGridClick(event) {
  const button = event.target.closest('[data-action]');
  if (!button || !habitGrid.contains(button)) return;

  const { action, id } = button.dataset;
  if (action === 'toggle') toggleHabitToday(id);
  if (action === 'delete') deleteHabit(id);
}

/* 8. ADD-HABIT FORM ------------------------------------------------------ */

function showFormMessage(text, type) {
  window.clearTimeout(messageTimerId);
  formMessage.textContent = text;
  formMessage.className = `form-message is-${type}`;

  if (type === 'success') {
    messageTimerId = window.setTimeout(clearFormMessage, 4000);
  }
}

function clearFormMessage() {
  window.clearTimeout(messageTimerId);
  formMessage.textContent = '';
  formMessage.className = 'form-message';
  nameInput.removeAttribute('aria-invalid');
}

/** Returns an error message, or '' when the name is acceptable. */
function validateHabitName(name) {
  if (!name) return 'Please type a habit name first.';
  if (name.length > MAX_NAME_LENGTH) return `Keep it under ${MAX_NAME_LENGTH} characters, please.`;

  const existing = habits.find((habit) => habit.name.toLowerCase() === name.toLowerCase());
  if (existing) return `You already have a habit called "${existing.name}".`;
  return '';
}

function getSelectedEmoji() {
  const selected = habitForm.querySelector('input[name="habitEmoji"]:checked');
  return selected ? selected.value : DEFAULT_EMOJI;
}

/** Submit handler: runs on the Add button and on the Enter key. */
function handleAddHabit(event) {
  event.preventDefault();

  const name = normalizeName(nameInput.value);
  const error = validateHabitName(name);
  if (error) {
    nameInput.setAttribute('aria-invalid', 'true');
    showFormMessage(error, 'error');
    nameInput.focus();
    return;
  }

  const usedIds = new Set(habits.map((habit) => habit.id));
  habits.push({ id: generateId(usedIds), name, emoji: getSelectedEmoji(), completedDates: [] });
  commitChanges();

  nameInput.value = '';
  nameInput.removeAttribute('aria-invalid');
  showFormMessage(`Added "${name}" to your habits. 🎉`, 'success');
  nameInput.focus();
}

/* 9. DAILY QUOTE --------------------------------------------------------- */

/** Fetch a random quote; throws on network errors, bad status or bad data. */
async function fetchQuote() {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), QUOTE_TIMEOUT_MS);

  try {
    const response = await fetch(QUOTE_API_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`Quote API responded with ${response.status}`);

    const data = await response.json();
    const text = data && typeof data.quote === 'string' ? data.quote.trim() : '';
    const author = data && typeof data.author === 'string' ? data.author.trim() : '';
    if (!text) throw new Error('Quote API returned an unexpected response');

    return { text, author: author || 'Unknown' };
  } finally {
    window.clearTimeout(timerId);
  }
}

function pickFallbackQuote() {
  return FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
}

function renderQuote(quote) {
  quoteText.textContent = `"${quote.text}"`;   // textContent: never parsed as HTML
  quoteAuthor.textContent = `- ${quote.author}`;
  quoteBody.setAttribute('aria-busy', 'false');
}

/** Show Loading..., then the API quote or, if anything fails, a fallback quote. */
async function loadDailyQuote() {
  quoteText.textContent = 'Loading...';
  quoteAuthor.textContent = '';
  quoteBody.setAttribute('aria-busy', 'true');

  let quote;
  try {
    quote = await fetchQuote();
  } catch (error) {
    console.warn('Habitly: quote API unavailable, using a fallback quote.', error);
    quote = pickFallbackQuote();
  }
  renderQuote(quote);
}

/* 10. DATE HANDLING ------------------------------------------------------ */

function renderHeaderDate() {
  const now = new Date();
  const long = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const short = now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  headerDate.innerHTML = `<span class="date-long">${long}</span><span class="date-short">${short}</span>`;
  headerDate.setAttribute('dateTime', getTodayDate());
}

/** If the page stayed open past midnight, move the dashboard to the new day. */
function refreshIfDateChanged() {
  const today = getTodayDate();
  if (today === activeDate) return;

  activeDate = today;
  renderHeaderDate();
  renderAll();
}

/* 10b. NAVIGATION ---------------------------------------------------- */

function setActiveNav(sectionId) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const isActive = link.dataset.nav === sectionId;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

let navLockUntil = 0;   // briefly ignore the scroll observer after a nav tap

/** "Add" scrolls to the form and moves keyboard focus into the name field. */
function initNavigation() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.addEventListener('click', () => {
      navLockUntil = Date.now() + 1000;
      setActiveNav(link.dataset.nav);
    });
  });
  document.querySelectorAll('[data-nav="add"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      addSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      nameInput.focus({ preventScroll: true });
    });
  });

  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    if (Date.now() < navLockUntil) return;
    entries.forEach((entry) => { if (entry.isIntersecting) setActiveNav(entry.target.id); });
  }, { rootMargin: '-20% 0px -60% 0px' });
  ['home', 'progress', 'habits', 'add'].forEach((id) => observer.observe(document.getElementById(id)));
}

/* 11. INIT --------------------------------------------------------------- */

function init() {
  habits = loadHabits();
  activeDate = getTodayDate();

  renderHeaderDate();
  renderAll();

  habitGrid.addEventListener('click', handleGridClick);
  habitForm.addEventListener('submit', handleAddHabit);
  nameInput.addEventListener('input', () => {
    if (formMessage.classList.contains('is-error')) clearFormMessage();
  });

  window.setInterval(refreshIfDateChanged, DATE_CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshIfDateChanged();
  });
  window.addEventListener('focus', refreshIfDateChanged);

  initNavigation();
  loadDailyQuote();   // not awaited: a slow or failed API never blocks the app
}

init();
