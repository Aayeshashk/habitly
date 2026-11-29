# 🌱 Habitly

A clean, modern, fully responsive habit-tracking dashboard built with **HTML5, CSS3 and vanilla JavaScript**. Add habits, check them off each day and watch your daily progress update live. Everything is saved in your browser.

**Live site:** https://aayeshashk.github.io/habitly/
**Repository:** https://github.com/Aayeshashk/habitly

## Features

**Week 1 - Static dashboard**
- Sticky header with logo, navigation and the current date
- Welcome section with a daily progress indicator
- Summary cards and responsive habit grid (1 / 2 / 3 columns)
- Smooth CSS hover and focus transitions, accessible semantic markup

**Week 2 - Interactive app**
- Habit cards generated dynamically from a JavaScript array (`id`, `name`, `emoji`, `completedDates`)
- Add a habit: name input, emoji picker, Enter-to-add, friendly inline validation (empty and duplicate names), success feedback
- Complete / un-complete today's habit with a clear completed state
- Delete a habit with a confirmation prompt
- Live **Done Today** count, daily progress percentage and progress bar
- Friendly empty state when no habits exist
- Persistence with `localStorage` (key: `habitly_habits`), safe against missing or corrupted data
- Daily quote from [DummyJSON](https://dummyjson.com/quotes/random) using `fetch` and `async/await`, with a Loading... state and built-in fallback quotes if the API fails
- Dynamic header date based on the user's local time zone, which also rolls over at midnight if the page stays open
- User input is HTML-escaped before rendering

> **Note:** The *Best Streak* and *This Week* cards are still the Week 1 static placeholders. Streak and weekly calculations are planned for a later week.

## Technologies Used

- HTML5 (semantic elements: `header`, `main`, `section`, `article`, `footer`)
- CSS3 (custom properties, Flexbox, CSS Grid, media queries)
- Vanilla JavaScript (ES6+, no frameworks or build tools)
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
| Data and storage | `loadHabits()`, `saveHabits()`, `sanitizeHabit()` |
| Rendering | `renderHabits()`, `createHabitCard(habit)`, `updateSummary()` |
| Actions | `toggleHabitToday(id)`, `deleteHabit(id)`, `handleAddHabit(event)` |
| Quote | `fetchQuote()`, `loadDailyQuote()`, `pickFallbackQuote()` |
| Dates | `getTodayDate()` (local `YYYY-MM-DD` via `toLocaleDateString('en-CA')`) |

Card buttons use a single delegated click listener; there are no inline event handlers.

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
| Navy | `#0B1F3A` |
| Teal | `#14B8A6` |
| Background | `#F8FAFC` |
| Cards | `#FFFFFF` |
| Card radius | `12px` |
| Spacing | 8px scale |

## Running Locally

No build step is needed. Open `index.html` in a browser.

## Acknowledgement

Built as part of the **CodGen Frontend Development Internship** (codgen.in).
