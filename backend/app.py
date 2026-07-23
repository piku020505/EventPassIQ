"""
backend/app.py — EventPassIQ Flask REST API

Exposes processed registration data, analytics aggregates,
and ML model predictions over HTTP for the frontend dashboard.

Endpoints:
  GET  /api/health          — Health check
  GET  /api/summary         — Aggregated statistics
  GET  /api/registrations   — Paginated registration records
  GET  /api/registrations/<roll_number> — Single record lookup
  GET  /api/duplicates      — All flagged duplicate pairs
  POST /api/refresh         — Re-run data cleaning pipeline
  GET  /api/demand/forecast — ML demand forecast
"""

from flask import Flask, jsonify, request, abort
from flask_cors import CORS
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from analytics import Analytics
from data_cleaning import DataCleaner

# ── App Setup ─────────────────────────────────────────────────

app = Flask(__name__)
CORS(app)  # Allow cross-origin requests from the frontend

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR   = os.path.join(BASE_DIR, 'data')
CONFIG_PATH = os.path.join(DATA_DIR, 'config.json')
CSV_PATH    = os.path.join(DATA_DIR, 'registrations.csv')
JSON_PATH   = os.path.join(DATA_DIR, 'processed_data.json')

# Load config
with open(CONFIG_PATH) as f:
    CONFIG = json.load(f)

# Initialise analytics
analytics = Analytics(JSON_PATH)

# ── Routes ────────────────────────────────────────────────────

@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint."""
    return jsonify({'status': 'ok', 'event': CONFIG['event']['name']})


@app.route('/api/summary', methods=['GET'])
def summary():
    """Return aggregated statistics."""
    return jsonify(analytics.get_summary())


@app.route('/api/registrations', methods=['GET'])
def registrations():
    """
    Return paginated registration records.
    Query params: page (int), per_page (int), hostel (str), pass_type (str)
    """
    page     = int(request.args.get('page', 1))
    per_page = min(int(request.args.get('per_page', 50)), 200)
    hostel   = request.args.get('hostel')
    pass_type = request.args.get('pass_type')

    records = analytics.get_records(hostel=hostel, pass_type=pass_type)
    total   = len(records)
    start   = (page - 1) * per_page
    end     = start + per_page

    return jsonify({
        'total': total,
        'page':  page,
        'per_page': per_page,
        'records':  records[start:end],
    })


@app.route('/api/registrations/<roll_number>', methods=['GET'])
def registration_detail(roll_number):
    """Fetch a single registration by roll number."""
    record = analytics.find_by_roll(roll_number)
    if not record:
        abort(404, description=f'No registration found for roll number: {roll_number}')
    return jsonify(record)


@app.route('/api/duplicates', methods=['GET'])
def duplicates():
    """Return all duplicate roll-number pairs."""
    return jsonify(analytics.get_duplicates())


@app.route('/api/refresh', methods=['POST'])
def refresh():
    """Re-run the data cleaning pipeline and reload analytics."""
    global analytics
    cleaner = DataCleaner(CSV_PATH, JSON_PATH)
    result  = cleaner.run()
    analytics = Analytics(JSON_PATH)
    return jsonify({'status': 'refreshed', 'rows_processed': result.get('rows', 0)})


@app.route('/api/demand/forecast', methods=['GET'])
def demand_forecast():
    """Return ML demand forecast for the remaining collection window."""
    try:
        sys.path.insert(0, os.path.join(BASE_DIR, 'ml'))
        from demand_prediction import DemandPredictor
        predictor = DemandPredictor(os.path.join(BASE_DIR, 'ml', 'models'))
        forecast  = predictor.forecast(analytics.get_daily_trend())
        return jsonify({'forecast': forecast})
    except Exception as e:
        return jsonify({'error': str(e), 'forecast': []}), 500


# ── Error Handlers ────────────────────────────────────────────

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': str(e)}), 404


@app.errorhandler(500)
def server_error(e):
    return jsonify({'error': str(e)}), 500


# ── Entry Point ───────────────────────────────────────────────

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', '0') == '1'
    print(f"[EventPassIQ] Starting API on http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=debug)
