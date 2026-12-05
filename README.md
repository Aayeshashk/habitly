# 🌱 Habitly

A clean, modern, fully responsive habit-tracking dashboard built with **HTML5, CSS3 and vanilla JavaScript**. Add habits, check them off each day and watch your daily progress update live. Everything is saved in your browser.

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

> **Note on history:** habits do not store a creation date, so the weekly chart and This Week use today's list of habits for every day in the window. Adding a habit lowers past percentages because it counts as not done on earlier days.

## Technologies Used

- HTML5 (semantic elements: `header`, `main`, `section`, `article`, `footer`)
- CSS3 (custom properties, Flexbox, CSS Grid, media queries)
- Vanilla JavaScript (ES6+, no frameworks, chart libraries or build tools)
- Inter font via Google Fonts, with system font fallbacks
- Hosted on GitHub Pages

## Project Structure

```
habitly/
├── index.html
├── style.css
├── script.js
└── README.md
```

## How the JavaScript Is Organised

| Area | Key functions |
| --- | --- |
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

| Token | Value |
| --- | --- |
| Background | `#FFF0F3` |
| Light pink | `#F9D9E4` |
| Primary pink | `#EC719B` (fills and decoration) |
| Deep pink | `#CF3F78` (buttons and pink text, 4.5:1 on white) |
| Cards | `#FFFFFF` |
| Main text | `#493442` |
| Secondary text | `#7A6070` |

## Running Locally

No build step is needed. Open `index.html` in a browser.

## Acknowledgement

Built as part of the **CodGen Frontend Development Internship** (codgen.in).
