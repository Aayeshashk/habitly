/* ==========================================================================
   Habitly
   Data-driven habits saved in localStorage, daily quote, streaks, weekly chart,
   live statistics, filters, light/dark theme and small animations.

   Sections: 1 Constants · 2 State · 3 DOM refs · 4 Helpers (dates, streaks, stats)
             5 Filters · 6 Storage · 7 Theme · 8 Rendering · 9 Habit actions
             10 Add-habit form · 11 Daily quote · 12 Date handling
             13 Navigation · 14 Init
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
const FILTER_KEY = 'habitly_filter';
const THEME_KEY = 'habitly_theme';
const THEME_COLORS = { light: '#FFF0F3', dark: '#0B1220' };
const THEME_FADE_MS = 400;
const FILTERS = ['all', 'done', 'pending'];
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FILTER_EMPTY_MESSAGES = {
  done: { icon: '🌤️', title: 'Nothing completed yet', text: 'Tap Complete on a habit and it will show up here.' },
  pending: { icon: '🎉', title: 'All done for today!', text: 'Every habit is checked off. Nice work.' }
};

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
let activeFilter = 'all';     // 'all' | 'done' | 'pending'
let activeDate = '';          // the local date the UI was last rendered for
let messageTimerId = null;
let themeFadeTimerId = null;
let renderedIds = new Set();      // cards already on screen (so only new ones fade in)
const lastStreaks = new Map();    // habit id -> streak at the previous render (detects changes)
let lastBestStreak = null;
let justCompletedId = null;       // the habit whose button should pop

/* 3. DOM REFERENCES ------------------------------------------------------ */
const habitGrid = document.getElementById('habit-grid');
const emptyState = document.getElementById('empty-state');
const headerDate = document.getElementById('header-date');
const statDone = document.getElementById('stat-done');
const statDoneNote = document.getElementById('stat-done-note');
const statStreak = document.getElementById('stat-streak');
const statStreakNote = document.getElementById('stat-streak-note');
const statWeek = document.getElementById('stat-week');
const statWeekNote = document.getElementById('stat-week-note');
const weeklyChart = document.getElementById('weekly-chart');
const chartEmpty = document.getElementById('chart-empty');
const filtersBar = document.getElementById('habit-filters');
const filterEmpty = document.getElementById('filter-empty');
const progressValue = document.getElementById('progress-value');
const progressTrack = document.getElementById('progress-track');
const progressFill = document.getElementById('progress-fill');
const progressRing = document.getElementById('progress-ring');
const progressCaption = document.getElementById('progress-caption');
const addSection = document.getElementById('add');
const habitForm = document.getElementById('habit-form');
const nameInput = document.getElementById('habit-name-input');
const formMessage = document.getElementById('form-message');
const quoteBody = document.getElementById('quote-body');
const quoteText = document.getElementById('quote-text');
const quoteAuthor = document.getElementById('quote-author');
const themeToggle = document.getElementById('theme-toggle');

/* 4. HELPERS ------------------------------------------------------------- */

/** Today's date as YYYY-MM-DD in the user's LOCAL time zone (never UTC). */
function getTodayDate() {
  return getDateString(0);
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

/* 4b. DATES, STREAKS AND STATISTICS ---------------------------------------- */

/** A Date `daysAgo` days before today. Calendar arithmetic at noon, so DST-safe. */
function getLocalDate(daysAgo = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return date;
}

/** YYYY-MM-DD for `daysAgo` days ago in the user's LOCAL time zone (never UTC). */
function getDateString(daysAgo = 0) {
  const date = getLocalDate(daysAgo);
  const text = date.toLocaleDateString('en-CA');
  if (DATE_PATTERN.test(text)) return text;

  // Safety net for engines that ignore the en-CA format.
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Consecutive completed days ending today, or ending yesterday when today is
 * not completed yet. A missed day resets it. Duplicates and invalid entries
 * are ignored, and anything that is not an array counts as 0.
 */
function calculateStreak(completedDates) {
  if (!Array.isArray(completedDates)) return 0;

  const done = new Set(completedDates.filter((d) => typeof d === 'string' && DATE_PATTERN.test(d)));
  let offset = done.has(getDateString(0)) ? 0 : 1;
  let streak = 0;
  while (done.has(getDateString(offset))) {
    streak += 1;
    offset += 1;
  }
  return streak;
}

/** Last seven days (oldest first): completed count and percentage per day. */
function getWeeklyData(habitList = habits) {
  const total = habitList.length;
  const days = [];
  for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
    const date = getDateString(daysAgo);
    const done = habitList.filter((habit) => habit.completedDates.includes(date)).length;
    days.push({
      date,
      label: WEEKDAY_LABELS[getLocalDate(daysAgo).getDay()],
      done,
      total,
      percent: total === 0 ? 0 : Math.round((done / total) * 100),
      isToday: daysAgo === 0
    });
  }
  return days;
}

/** Check-ins in the last 7 days / (habits x 7), as a whole-number percentage. */
function calculateWeeklyCompletion(habitList = habits, weekly = getWeeklyData(habitList)) {
  if (habitList.length === 0) return 0;
  const checkIns = weekly.reduce((sum, day) => sum + day.done, 0);
  return Math.round((checkIns / (habitList.length * 7)) * 100);
}

function getBestStreak(habitList = habits) {
  return habitList.reduce((best, habit) => Math.max(best, calculateStreak(habit.completedDates)), 0);
}

function getDoneToday(habitList = habits) {
  return habitList.filter(isCompletedToday).length;
}

/* 5. FILTERS ------------------------------------------------------------- */

function loadFilter() {
  try {
    const stored = localStorage.getItem(FILTER_KEY);
    return FILTERS.includes(stored) ? stored : 'all';
  } catch (error) {
    return 'all';
  }
}

function saveFilter() {
  try {
    localStorage.setItem(FILTER_KEY, activeFilter);
  } catch (error) {
    console.warn('Habitly: could not save the filter.', error);
  }
}

/** The habits that match the active filter. */
function applyHabitFilter(habitList = habits) {
  if (activeFilter === 'done') return habitList.filter(isCompletedToday);
  if (activeFilter === 'pending') return habitList.filter((habit) => !isCompletedToday(habit));
  return habitList;
}

/** Update the three filter buttons: active state and live counts. */
function renderFilters() {
  const done = getDoneToday(habits);
  const counts = { all: habits.length, done, pending: habits.length - done };

  filtersBar.querySelectorAll('[data-filter]').forEach((button) => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
    button.querySelector('.filter-count').textContent = String(counts[button.dataset.filter]);
  });
}

function setFilter(filter) {
  if (!FILTERS.includes(filter) || filter === activeFilter) return;
  activeFilter = filter;
  saveFilter();
  renderedIds = new Set();   // let the newly filtered cards fade in
  renderAll();
}

function handleFilterClick(event) {
  const button = event.target.closest('[data-filter]');
  if (button && filtersBar.contains(button)) setFilter(button.dataset.filter);
}

/* 6. STORAGE ------------------------------------------------------------- */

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

/* 7. THEME --------------------------------------------------------------- */
/* The inline script in index.html sets data-theme before first paint. This code
   keeps the toggle in sync, saves the choice and follows the system until then. */

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function getSavedTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch (error) {
    return null;
  }
}

function getSystemTheme() {
  return prefersDark.matches ? 'dark' : 'light';
}

function applyTheme(theme, { fade = false } = {}) {
  const root = document.documentElement;
  if (fade && !prefersReducedMotion.matches) {
    root.classList.add('theme-fading');
    window.clearTimeout(themeFadeTimerId);
    themeFadeTimerId = window.setTimeout(() => root.classList.remove('theme-fading'), THEME_FADE_MS);
  }
  root.setAttribute('data-theme', theme);

  const next = theme === 'dark' ? 'light' : 'dark';
  themeToggle.setAttribute('aria-label', `Switch to ${next} theme`);
  themeToggle.title = `Switch to ${next} theme`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
}

function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next, { fade: true });
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (error) {
    console.warn('Habitly: could not save the theme.', error);
  }
}

function initTheme() {
  applyTheme(getSavedTheme() || getSystemTheme());
  themeToggle.addEventListener('click', toggleTheme);
  // Until the visitor picks a theme themselves, keep following the system setting.
  prefersDark.addEventListener('change', () => {
    if (!getSavedTheme()) applyTheme(getSystemTheme(), { fade: true });
  });
}

/* 8. RENDERING ----------------------------------------------------------- */

/** Build the HTML for a single habit card. */
function createHabitCard(habit, index) {
  const done = isCompletedToday(habit);
  const streak = calculateStreak(habit.completedDates);
  const isEntering = !renderedIds.has(habit.id);
  const streakChanged = lastStreaks.has(habit.id) && lastStreaks.get(habit.id) !== streak;
  const isPopping = done && justCompletedId === habit.id;
  const name = escapeHtml(habit.name);
  const id = escapeHtml(habit.id);

  let streakHtml = `<span class="streak${streakChanged ? ' is-bumping' : ''}">No streak yet</span>`;
  if (streak > 0) {
    const hint = done ? '' : ' title="Complete today to keep it going"';
    streakHtml = `<span class="streak is-active${streakChanged ? ' is-bumping' : ''}"${hint}>🔥 ${streak} day streak</span>`;
  }

  return `
    <article class="habit-card${done ? ' is-completed' : ''}${isEntering ? ' is-entering' : ''}" data-id="${id}" style="--i:${index}">
      <span class="habit-icon" aria-hidden="true">${escapeHtml(habit.emoji)}</span>
      <div class="habit-info">
        <h3 class="habit-name">${name}</h3>
        <div class="habit-meta">
          <span class="status-badge${done ? ' status-badge-done' : ''}">${done ? '✓ Done today' : 'Not done yet'}</span>
          ${streakHtml}
        </div>
      </div>
      <button class="btn-delete" type="button" data-action="delete" data-id="${id}" aria-label="Delete habit: ${name}" title="Delete habit">🗑️</button>
      <button class="btn-complete${done ? ' is-done' : ''}${isPopping ? ' is-popping' : ''}" type="button" data-action="toggle" data-id="${id}" aria-pressed="${done}" aria-label="Complete: ${name}">${done ? '✓ Completed' : 'Complete'}</button>
    </article>`;
}

/** Render the habit cards for the active filter, or the right empty state. */
function renderHabits() {
  const hasHabits = habits.length > 0;
  const visible = applyHabitFilter();

  filtersBar.hidden = !hasHabits;
  emptyState.hidden = hasHabits;
  habitGrid.hidden = visible.length === 0;
  filterEmpty.hidden = !hasHabits || visible.length > 0;

  if (!filterEmpty.hidden) {
    const message = FILTER_EMPTY_MESSAGES[activeFilter];
    document.getElementById('filter-empty-icon').textContent = message.icon;
    document.getElementById('filter-empty-title').textContent = message.title;
    document.getElementById('filter-empty-text').textContent = message.text;
  }
  habitGrid.innerHTML = visible.map(createHabitCard).join('');

  renderedIds = new Set(visible.map((habit) => habit.id));
  habits.forEach((habit) => lastStreaks.set(habit.id, calculateStreak(habit.completedDates)));
  justCompletedId = null;
}

/** Done Today, daily progress percentage and the progress ring/bar. */
function updateSummary() {
  const total = habits.length;
  const done = getDoneToday(habits);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const remaining = total - done;

  statDone.textContent = `${done}/${total}`;
  if (total === 0) statDoneNote.textContent = 'Add a habit to get started';
  else if (remaining === 0) statDoneNote.textContent = 'All done. Great work! 🎉';
  else statDoneNote.textContent = `${remaining} habit${remaining === 1 ? '' : 's'} left to go`;

  progressCaption.textContent = total === 0 ? 'Add a habit to begin' : `${done} of ${total} habits done`;
  progressRing.style.setProperty('--p', String(percent));
  progressValue.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;
  progressTrack.setAttribute('aria-valuenow', String(percent));
  progressTrack.setAttribute('aria-label', `Daily progress: ${done} of ${total} habits done`);
}

/** Replay the bump animation on an element (a no-op with reduced motion, via CSS). */
function bump(element) {
  element.classList.remove('is-bumping');
  void element.offsetWidth;   // restart the animation
  element.classList.add('is-bumping');
}

/** Best Streak and This Week, both calculated from the stored dates. */
function renderStatistics(weekly = getWeeklyData(habits)) {
  const total = habits.length;
  const best = getBestStreak(habits);
  const checkIns = weekly.reduce((sum, day) => sum + day.done, 0);

  statStreak.innerHTML = `${best}<small> ${best === 1 ? 'day' : 'days'}</small>`;
  if (lastBestStreak !== null && best !== lastBestStreak) bump(statStreak);
  lastBestStreak = best;
  if (best > 0) statStreakNote.textContent = 'Longest active streak';
  else statStreakNote.textContent = total === 0 ? 'Add a habit to begin' : 'Complete a habit to start one';

  statWeek.textContent = `${calculateWeeklyCompletion(habits, weekly)}%`;
  statWeekNote.textContent = total === 0 ? 'Last 7 days' : `${checkIns} of ${total * 7} check-ins`;
}

/** Seven CSS bars, updated in place so heights animate. Today is highlighted. */
function renderWeeklyChart(weekly = getWeeklyData(habits)) {
  if (weeklyChart.children.length !== weekly.length) {
    weeklyChart.innerHTML = weekly.map((day, index) => `
      <li class="chart-day">
        <span class="chart-value"></span>
        <span class="chart-track" aria-hidden="true"><span class="chart-bar is-growing" style="--i:${index}"></span></span>
        <span class="chart-label"></span>
        <span class="visually-hidden"></span>
      </li>`).join('');
  }

  weekly.forEach((day, index) => {
    const item = weeklyChart.children[index];
    item.classList.toggle('is-today', day.isToday);
    item.dataset.date = day.date;
    item.title = `${day.label} ${day.date}: ${day.done} of ${day.total} habits (${day.percent}%)`;
    item.querySelector('.chart-value').textContent = `${day.percent}%`;
    item.querySelector('.chart-bar').style.setProperty('--h', `${day.percent}%`);
    item.querySelector('.chart-label').textContent = day.label;
    item.querySelector('.visually-hidden').textContent =
      `${day.label}${day.isToday ? ' (today)' : ''}: ${day.percent}% (${day.done} of ${day.total} habits)`;
  });
  chartEmpty.hidden = habits.length > 0;
}

function renderAll() {
  const weekly = getWeeklyData(habits);   // calculated once, shared by stats and chart
  renderFilters();
  renderHabits();
  updateSummary();
  renderStatistics(weekly);
  renderWeeklyChart(weekly);
}

/** Save, then re-render, whenever habit data changes. */
function commitChanges() {
  saveHabits();
  renderAll();
}

/* 9. HABIT ACTIONS ------------------------------------------------------- */

function toggleHabitToday(habitId) {
  const habit = habits.find((item) => item.id === habitId);
  if (!habit) return;

  const today = getTodayDate();
  if (habit.completedDates.includes(today)) {
    habit.completedDates = habit.completedDates.filter((date) => date !== today);
  } else {
    habit.completedDates.push(today);   // guarded above, so no duplicate dates
    justCompletedId = habit.id;
  }

  commitChanges();
  // Re-rendering replaces the button, so hand keyboard focus back to it.
  const button = habitGrid.querySelector(`[data-action="toggle"][data-id="${CSS.escape(habitId)}"]`);
  if (button) button.focus();
  else filtersBar.querySelector('.is-active')?.focus();   // card left the filtered list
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

/* 10. ADD-HABIT FORM ------------------------------------------------------ */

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
  const hidden = activeFilter === 'done';   // a new habit starts as pending
  showFormMessage(`Added "${name}" to your habits.${hidden ? ' Find it under Pending.' : ''} 🎉`, 'success');
  nameInput.focus();
}

/* 11. DAILY QUOTE --------------------------------------------------------- */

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

/* 12. DATE HANDLING ------------------------------------------------------ */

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

/* 13. NAVIGATION ----------------------------------------------------- */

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
  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.addEventListener('click', () => {
      navLockUntil = Date.now() + 1000;
      setActiveNav(link.dataset.nav);
    });
  });
  document.querySelectorAll('[data-nav="add"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      addSection.scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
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

/* 14. INIT --------------------------------------------------------------- */

function init() {
  initTheme();
  habits = loadHabits();
  activeFilter = loadFilter();
  activeDate = getTodayDate();

  renderHeaderDate();
  renderAll();

  habitGrid.addEventListener('click', handleGridClick);
  filtersBar.addEventListener('click', handleFilterClick);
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
