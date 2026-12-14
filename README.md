# SkillSwap — Peer Skill Exchange & Time-Credit Platform

A responsive, zero-backend single-page web application for peer-to-peer skill exchange using time credits, built with clean HTML, CSS, and vanilla JavaScript.

**Student Roll No:** `2601010047`

## Features
- **LocalStorage Persistence & Demo Switcher:** Seamlessly switch among 5 demo members (*Aarav Sharma*, *Diya Patel*, *Rohan Verma*, *Ananya Nair*, *Kabir Singh*) or reset demo data anytime.
- **Skill Marketplace:** 14 pre-seeded offers across 5 categories and 3 levels with simultaneous search, category/level filters, cost/rating sorting, and *Your Offer* / *Fully Booked* states.
- **Credit Wallet & Ledger:** Strict ledger-sum accounting, transaction audit log (`Initial`, `Booking`, `Refund`, `Earning`), escrow tracking, and **CSV Export**.
- **Session Booking Validation:** Enforces self-booking block, credit balance check, slot availability/past check, 3-session active booking limit, and time-overlap prevention.
- **My Sessions (Learner View):** Time-based cancellation refunds (`>= 2h` = 100%, `< 2h` = 50% rounded down) and one-time locked 1–5 star ratings for completed sessions.
- **Mentor Desk:** Validated offer creation with dynamic future slots, chronological incoming bookings, and time-checked session completion payouts.
- **UI Polish:** Responsive layout, Dark Mode toggle, and toast notifications.

## Run Locally
```bash
python3 -m http.server 8765
```
Open `http://localhost:8765` in your browser.

## Run Unit Tests
```bash
node tests/store.test.js
```

## Deploy to Vercel
Deploy this repository directly as a static site on Vercel (no build command required, output directory `.`).
