# EventPassIQ — Wristband Operations & Registration Intelligence Dashboard

[![PASS, with a green wristband as the A](images/cover-2027.jpg)](https://piku020505.github.io/EventPassIQ/)

**Live:** [piku020505.github.io/EventPassIQ](https://piku020505.github.io/EventPassIQ/) shows which hostel doors to visit first. The full dashboard is at [/dashboard.html](https://piku020505.github.io/EventPassIQ/dashboard.html).

> **EventPassIQ** replaces scattered spreadsheets with a live, real-time operations view — designed for college-scale festival registration tracking, wristband fulfilment, duplicate detection, and ML demand forecasting.

---

## 📸 Dashboard Walkthrough & Visual Tour

### 1. Operations Header & Live Status
![Hero & Live Status](docs/screenshots/hero.png)

The header provides instant visibility into live fulfillment metrics:
* **Real-time wristband tracking:** Tracks units issued (**156 wristbands**) across orders.
* **Revenue counter:** Live tracking of processed revenue (**₹8,770**).
* **Fulfilment window:** Monitors registration collection window (Feb 14 – Mar 23).

---

### 2. Today's Executive Operations Summary
![Executive Summary](docs/screenshots/summary.png)

A high-level briefing panel summarizing key operational takeaways:
* **Hostel concentration:** Highlights top hostels (**H-8, H-9, H-3**) accounting for 54% of total demand.
* **Data flags:** Automatically flags **5 duplicate roll numbers** and **4 unreadable hostel fields** for manual review.
* **SKU Breakdown:** Identifies that **60% of orders** are combo packs (2 wristbands each).

---

### 3. Executive Overview KPI Grid
![KPI Overview](docs/screenshots/kpis.png)

Eight key performance metrics calculated directly from the registration ledger:
* **Total Registrations:** `103` (Feb 14 – Mar 23)
* **Processed Revenue:** `₹8,770` (Avg order value: `₹85`)
* **Wristband Units:** `156` (120 Neon Green + 36 Blue)
* **Flagged Rows:** `5` (Duplicate roll numbers)
* **Average Units/Order:** `1.51`
* **Top Hostel:** `H-8` (`₹2,220` revenue, 25% share)
* **Duplicate Rate:** `9.7%`
* **Data-Quality Score:** `91.3%` clean records

---

### 4. Purchase Channel Analytics
![Purchase Channel Analytics](docs/screenshots/charts.png)

Visual breakdown of pass types and order compositions:
* **Band Type Mix:** Interactive Doughnut chart showing **Combo (59.4%)**, **Blue only (28.7%)**, **Neon Green only (6.9%)**, and **Unparsed (6.9%)**.
* **Order Composition Progress Bars:** Visual indicators displaying order volume per wristband tier.

---

### 5. Hostel Distribution & Demand Heatmap
![Fulfilment by Hostel](docs/screenshots/hostel.png)

![Hostel Pass-Type Demand Heatmap](docs/screenshots/heatmap.png)

* **Hostel Demand Chart:** Ranks demand by hostel block to optimize volunteer distribution routes (**H-8: 25**, **H-9: 16**, **H-3: 15**).
* **Pass-Type Demand Heatmap Matrix:** Detailed matrix mapping each hostel block against pass tiers (Combo vs. Blue vs. Neon Green) so volunteers carry exact stock.

---

### 6. Registration Trend Line
![Registration Trend](docs/screenshots/trend.png)

Timeline line chart recording daily sign-up velocity throughout the 6-week collection window:
* Highlights peak sign-up days (**Launch day Feb 14: 10 sign-ups**, **Mar 15: 11 sign-ups**).

---

### 7. Operational Insights & AI Recommendations
![Operational Insights & Recommendations](docs/screenshots/insights_recs.png)

Automated decision engine delivering operational directives:
1. **Stock Staging:** Stage extra stock at H-8, H-9, and H-3 first.
2. **Duplicate Resolution:** Resolve 5 duplicate roll-number submissions prior to distribution.
3. **Data Cleanup:** Call back 4 registrants with illegible hostel fields.
4. **Pre-Bundling:** Pre-pack combo pairs (green + blue) at stations to double distribution speed.

---

### 8. Customer Lookup & Registration Search
![Registration Search & Lookup](docs/screenshots/search.png)

Interactive, real-time search table enabling event managers to:
* Look up attendees by **Name**, **Roll Number**, **Hostel**, or **Pass Type**.
* Instant highlight of matching text.
* Automatic red badge flagging for **Duplicate** submissions.

---

## 📁 Project Structure

```
EventPassIQ/
│
├── index.html                  # Project page
├── dashboard.html              # Refactored modular dashboard entry point
├── README.md                   # Complete documentation with visual walkthrough
├── requirements.txt            # Python dependencies (Flask, pandas, scikit-learn)
│
├── css/
│   ├── style.css               # Global tokens, typography, reset, buttons
│   ├── dashboard.css           # Component styles (cards, charts, panels, tables)
│   └── responsive.css          # Media queries (tablet, mobile, print)
│
├── js/
│   ├── app.js                  # Main application bootstrap & initialization
│   ├── charts.js               # Chart.js factory functions
│   ├── dashboard.js            # KPI, summary & insight renderers
│   ├── search.js               # Real-time search & lookup logic
│   ├── filters.js              # State manager for hostel/date/pass filters
│   ├── recommendations.js      # Rule-based recommendation engine
│   └── utils.js                # Formatting, DOM & performance helpers
│
├── data/
│   ├── registrations.csv       # Raw registration export (CSV)
│   ├── processed_data.json     # Cleaned, aggregated JSON dataset
│   └── config.json             # Event configuration & settings
│
├── backend/
│   ├── app.py                  # Flask REST API server
│   ├── analytics.py            # Aggregation & querying engine
│   ├── data_cleaning.py        # Ingestion, normalization & dedup pipeline
│   └── requirements.txt        # Backend dependencies
│
├── ml/
│   ├── demand_prediction.py    # Time-series demand forecaster (Ridge regression)
│   ├── duplicate_detection.py  # Fuzzy Levenshtein + exact roll dedup
│   └── models/                 # Serialized model artifacts (.pkl / .gitkeep)
│
├── docs/
│   ├── architecture.md         # System architecture & data flow diagrams
│   └── screenshots/            # Actual rendered dashboard PNG screenshots
│
└── assets/
    ├── images/                 # Banner graphics & dashboard preview
    ├── icons/                  # SVG icons
    └── logos/                  # Brand assets
```

---

## 🚀 Quick Start Guide

### 1. Static Web Dashboard
Run a local static HTTP server in the root directory:

```bash
# Using Python
python -m http.server 8080

# Or Node.js
npx serve .
```
Navigate to `http://localhost:8080/dashboard.html`.

### 2. Backend Flask REST API
Install dependencies and run the API server:

```bash
cd backend
pip install -r requirements.txt
python app.py
```
API endpoints available at `http://localhost:5000`:
* `GET /api/health` — API status
* `GET /api/summary` — Aggregated dashboard numbers
* `GET /api/registrations` — Paginated records
* `GET /api/duplicates` — Flagged duplicate pairs
* `POST /api/refresh` — Trigger data cleaning pipeline

### 3. ML Models & Data Pipeline
Run the data cleaner and duplicate detector:

```bash
# Clean raw registrations.csv -> processed_data.json
python backend/data_cleaning.py

# Train demand forecasting model
python ml/demand_prediction.py --train

# Run fuzzy duplicate detection
python ml/duplicate_detection.py --input data/processed_data.json
```

---

## 🛠 Tech Stack

* **Frontend:** HTML5, Vanilla CSS3 (CSS Variables, Flexbox/Grid), Vanilla JavaScript (ES6+ Modules), [Chart.js v4](https://www.chartjs.org/)
* **Backend:** Python 3, Flask, Flask-CORS, Pandas, NumPy
* **Machine Learning:** scikit-learn (Polynomial Ridge Regression, Fuzzy Levenshtein distance matching)
* **Design System:** Apple-inspired minimal UI, HSL color tokens, Google Fonts (*Manrope*, *Inter*, *IBM Plex Mono*)

---

## 📄 License
MIT License. Built for large-scale event operations and wristband fulfillment intelligence.
