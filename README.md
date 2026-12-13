# 🌱 Habitly

A clean, modern, fully responsive habit-tracking dashboard built with **HTML5, CSS3 and vanilla JavaScript**. Add habits, check them off each day and watch your daily progress update live. Everything is saved in your browser, and the whole app switches between a soft pink light theme and a deep-navy and teal dark theme.

![Habitly in the pink light theme](screenshots/habitly-light.png)
![Habitly in the dark theme](screenshots/habitly-dark.png)

**Live site:** https://aayeshashk.github.io/habitly/
**Repository:** https://github.com/Aayeshashk/habitly

## Features

**Week 1 - Static dashboard**
- Semantic, responsive layout with accessible markup and CSS custom properties

**Week 2 - Interactive app**
- Habit cards generated from a JavaScript array (`id`, `name`, `emoji`, `completedDates`)
- Add habits with an emoji picker and Enter-to-add, with friendly validation (empty and duplicate names)
- Complete / un-complete today's habit, and delete with a confirmation prompt
- Live Done Today count and daily progress ring and bar
- Persistence with `localStorage` (key `habitly_habits`), safe against corrupted data
- Daily quote from [DummyJSON](https://dummyjson.com/quotes/random) with a Loading... state and fallback quotes
- Dynamic local date in the header, with midnight rollover

**Pink redesign**
- Pastel wellness theme, desktop sidebar and fixed mobile bottom navigation (the Add item focuses the form)

**Week 3 - Streaks, insights and filters**
- **Streak counter:** every habit card shows a flame streak (for example `🔥 7 day streak`), or "No streak yet" at zero. Counting starts from today if it is completed, otherwise from yesterday, and a missed day resets it. Duplicate and invalid dates are ignored.
- **Weekly progress chart:** seven plain-CSS bars for the last seven days, each showing the percentage of habits completed that day. Today is highlighted in the pink accent, and each bar has a value label, a tooltip and screen-reader text. No chart library is used.
- **Live statistics:** Done Today, Best Streak (highest current streak) and This Week (check-ins in the last 7 days divided by habits x 7). All values are calculated from stored dates, never hard-coded, and return 0 when there are no habits.
- **Filters:** All, Done today and Pending, with live counts and a clear active state. The selected filter is kept when adding, completing, un-completing or deleting a habit, and is remembered after a refresh (`habitly_filter`). Empty filter results show a helpful message.

**Week 4 - Polish and launch**
- **Dark mode:** a toggle in the header. The first visit follows `prefers-color-scheme`; after that the choice is saved (`habitly_theme`) and restored. All colours are CSS variables, with dark values under `[data-theme='dark']` (deep navy background, lighter navy cards, soft-white text, teal `#14B8A6` accent). The pink light theme is unchanged.
- **No flash, smooth fade:** a tiny inline script sets the theme before the first paint, and colours fade between themes when you toggle.
- **Animations:** habit cards fade in, the Complete button pops, chart bars grow up from zero and streak numbers bump when they change.
- **Reduced motion:** with `prefers-reduced-motion: reduce` all animations and the theme fade are switched off.
- **Mobile polish:** checked at 360px with no horizontal scrolling, every button at least 44px tall and the bottom navigation kept.
- **Accessibility:** aria-labels on icon buttons and emoji choices, a skip link, visible focus outlines, full keyboard use and 4.5:1 text contrast in both themes.
- **Clean code:** every hard-coded colour moved into variables, unused CSS and outdated comments removed, files organised in numbered sections.

> **Note on history:** habits do not store a creation date, so the weekly chart and This Week use today's list of habits for every day in the window. Adding a habit lowers past percentages because it counts as not done on earlier days.

## Technologies Used

- HTML5 (semantic elements: `header`, `main`, `section`, `article`, `footer`)
- CSS3 (custom properties and `[data-theme]` theming, Flexbox, CSS Grid, keyframe animations, media queries including `prefers-color-scheme` and `prefers-reduced-motion`)
- Vanilla JavaScript (ES6+, no frameworks, chart libraries or build tools)
- Inter font via Google Fonts, with system font fallbacks
- Hosted on GitHub Pages

## Project Structure

```
habitly/
├── index.html
├── style.css
├── script.js
├── README.md
└── screenshots/
```

## How the JavaScript Is Organised

| Area | Key functions |
| --- | --- |
| Theme | `initTheme()`, `applyTheme()`, `toggleTheme()`, `getSavedTheme()`, `getSystemTheme()` |
| Dates | `getDateString(daysAgo)`, `getTodayDate()` (local `YYYY-MM-DD` via `toLocaleDateString('en-CA')`, never UTC) |
| Streaks and stats | `calculateStreak()`, `getWeeklyData()`, `calculateWeeklyCompletion()`, `getBestStreak()`, `getDoneToday()` |
| Filters | `applyHabitFilter()`, `renderFilters()`, `setFilter()` |
| Data and storage | `loadHabits()`, `saveHabits()`, `sanitizeHabit()` |
| Rendering | `renderAll()`, `renderHabits()`, `createHabitCard()`, `updateSummary()`, `renderStatistics()`, `renderWeeklyChart()` |
| Actions | `toggleHabitToday()`, `deleteHabit()`, `handleAddHabit()` |
| Quote | `fetchQuote()`, `loadDailyQuote()`, `pickFallbackQuote()` |

Card buttons use one delegated click listener, and the filter buttons use another. There are no inline event handlers. The weekly data is calculated once per render and shared by the statistics and the chart.

## Responsive Breakpoints

| Viewport | Layout |
| --- | --- |
| 1280px and up (desktop) | 3 summary cards in a row, habit cards in 3 columns, form on one row |
| 768px (tablet) | Compact padding, 3 summary cards, 2 habit columns |
| 360px (mobile) | Single-column stats and habits, stacked form, full-width navigation row |

Habit cards use `grid-template-columns: repeat(auto-fit, minmax(280px, 1fr))`. Media queries at 900px, 768px and 600px refine spacing and type sizes.

## Design System

Colours live in two token blocks at the top of `style.css`: `:root` (light) and `[data-theme='dark']`.

| Token | Light | Dark |
| --- | --- | --- |
| `--bg` | `#FFF0F3` | `#0B1220` |
| `--card` | `#FFFFFF` | `#14213A` |
| `--text` | `#493442` | `#E6EDF7` |
| `--muted` | `#7A6070` | `#A3B1C6` |
| `--accent` | `#EC719B` | `#14B8A6` |
| `--accent-strong` | `#CF3F78` | `#14B8A6` |

## Running Locally

No build step or dependencies are needed.

```bash
git clone https://github.com/Aayeshashk/habitly.git
cd habitly
# open index.html in a browser, or serve the folder:
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Acknowledgement

Built as part of the **CodGen Frontend Development Internship** (codgen.in).
