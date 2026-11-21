# 🌱 Habitly

A clean, modern, fully responsive habit-tracking dashboard built with **pure HTML5 and CSS3**. Habitly shows daily progress, summary statistics and a set of habit cards in a polished SaaS-style interface.

**Live site:** https://aayeshashk.github.io/habitly/
**Repository:** https://github.com/Aayeshashk/habitly

## Features

- Sticky header with logo, visual-only navigation (Dashboard, My Habits) and the current date
- Personalised welcome section with a daily progress indicator
- Three summary cards: Done Today (3/5), Best Streak (12 days), This Week (78%)
- Five habit cards, each with an icon, streak badge, supporting text and a Complete button
- Smooth CSS hover and focus transitions
- Fully responsive layout with no horizontal scrolling
- Accessible: semantic HTML, visible focus styles, ARIA labels and `prefers-reduced-motion` support

> The Complete buttons and navigation are visual only. The project intentionally contains no JavaScript.

## Technologies Used

- HTML5 (semantic elements: `header`, `main`, `section`, `article`, `footer`)
- CSS3 (custom properties, Flexbox, CSS Grid, media queries)
- Inter font via Google Fonts, with system font fallbacks
- Hosted on GitHub Pages

## Project Structure

```
habitly/
├── index.html
├── style.css
└── README.md
```

## Responsive Breakpoints

| Viewport | Layout |
| --- | --- |
| 1280px and up (desktop) | 3 summary cards in a row, habit cards auto-fit into multiple columns |
| 768px (tablet) | Compact padding, header wraps cleanly, summary and habit cards auto-fit into 2-3 columns |
| 360px (mobile) | Single-column stats and habit cards, full-width navigation row |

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

## Acknowledgement

Built as Week 1 of the **CodGen Frontend Development Internship** (codgen.in).
