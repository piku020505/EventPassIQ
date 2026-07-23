# EventPassIQ — Architecture Overview

This document describes the high-level system architecture.

## Component Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                       BROWSER (Client)                          │
│                                                                 │
│  index.html ─── css/ ─── js/                                    │
│                  └── style.css    └── app.js (bootstrap)        │
│                  └── dashboard.css └── charts.js (Chart.js)     │
│                  └── responsive.css └── dashboard.js            │
│                                    └── search.js                │
│                                    └── filters.js               │
│                                    └── recommendations.js       │
│                                    └── utils.js                 │
└─────────────────┬───────────────────────────────────────────────┘
                  │  HTTP (fetch)
                  │  GET /api/summary
                  │  GET /api/registrations
                  │  POST /api/refresh
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    FLASK API (backend/)                         │
│                                                                 │
│  app.py ──── analytics.py ──── data_cleaning.py                 │
│               └── reads processed_data.json                     │
│               └── filters, aggregates, paginates               │
└─────────────────┬───────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA LAYER (data/)                           │
│                                                                 │
│  registrations.csv                                              │
│      └──(DataCleaner)──► processed_data.json                   │
│  config.json                                                    │
└─────────────────┬───────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ML LAYER (ml/)                               │
│                                                                 │
│  demand_prediction.py ──── models/demand_model.pkl              │
│  duplicate_detection.py                                         │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

1. **Ingestion**: Raw CSV exported from Google Forms / Razorpay is placed in `data/registrations.csv`
2. **Cleaning**: `DataCleaner.run()` normalises hostels, pass types, flags duplicates → `processed_data.json`
3. **API**: Flask reads `processed_data.json` and exposes REST endpoints
4. **Frontend**: `app.js` fetches from the API (or falls back to static JSON) and renders charts/tables
5. **ML**: Demand predictor trains on daily trend data; duplicate detector flags near-matches
