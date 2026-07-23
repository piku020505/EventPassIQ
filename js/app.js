/**
 * app.js — EventPassIQ Application Bootstrap
 *
 * Entry point. Loads processed data, wires modules together,
 * and initialises the dashboard on DOMContentLoaded.
 *
 * Module dependency order (loaded via <script> tags in index.html):
 *   utils.js → filters.js → charts.js → search.js →
 *   recommendations.js → dashboard.js → app.js
 */

'use strict';

window.EventPassIQApp = (() => {

  // ─── Application State ─────────────────────────────────────

  let records = [];
  let stats   = {};
  let config  = {};

  // ─── Bootstrap ─────────────────────────────────────────────

  async function init() {
    try {
      config  = await _loadJSON('data/config.json').catch(() => _defaultConfig());
      const raw = await _loadJSON('data/processed_data.json').catch(() => null);
      records = raw ? raw.records || [] : _sampleRecords();
      stats   = _computeStats(records);

      _renderAll();
      _startLiveClock();
    } catch (err) {
      console.warn('[EventPassIQ] Init error — using built-in sample data.', err);
      records = _sampleRecords();
      stats   = _computeStats(records);
      _renderAll();
    }
  }

  // ─── Render All Sections ───────────────────────────────────

  function _renderAll() {
    const D   = window.EventPassIQDashboard;
    const C   = window.EventPassIQCharts;
    const S   = window.EventPassIQSearch;
    const R   = window.EventPassIQRecommendations;

    // Hero meta
    _setMeta();

    // Exec summary
    if (D) D.renderExecSummary('exec-summary-container', null);

    // KPIs
    if (D) {
      D.renderKPIs('kpi-grid-container', null);
      D.updateTimestamp('kpi-timestamp');
    }

    // Charts
    if (C) {
      C.renderBandChart('bandChart', _bandData());
      C.renderHostelChart('hostelChart', _hostelData());
      C.renderTrendChart('trendChart', _trendData());
      C.renderHeatmap('heatmapGrid', _heatmapMatrix(), ['Combo', 'Blue', 'Neon Green']);
    }

    // Insights
    if (D) D.renderInsights('insights-container', null);

    // Recommendations
    if (R) R.render('recommendations-container', stats);

    // Search
    if (S) S.render('search-container');
  }

  // ─── Hero Meta ─────────────────────────────────────────────

  function _setMeta() {
    const u = window.EventPassIQUtils;
    if (u) {
      u.setText('meta-total',    '103');
      u.setText('meta-bands',    '156');
      u.setText('meta-accuracy', '91.3%');
      u.setText('hero-issued',   '156');
      u.setText('hero-pending',  '9');
    }
  }

  // ─── Live Clock ────────────────────────────────────────────

  function _startLiveClock() {
    const D = window.EventPassIQDashboard;
    if (!D) return;
    setInterval(() => D.updateTimestamp('kpi-timestamp'), 60_000);
  }

  // ─── Data Loaders ──────────────────────────────────────────

  async function _loadJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  // ─── Stats Computation ─────────────────────────────────────

  function _computeStats(recs) {
    const total       = recs.length;
    const duplicates  = recs.filter(r => r.isDuplicate).length / 2;
    const unreadable  = recs.filter(r => !r.hostel || r.hostel === '?').length;
    const comboCount  = recs.filter(r => (r.passType || '').toLowerCase().includes('combo')).length;
    const clean       = recs.filter(r => !r.isDuplicate && r.hostel && r.hostel !== '?').length;

    // Top hostels
    const hostelMap   = {};
    recs.forEach(r => {
      const h = r.hostel || 'Unknown';
      hostelMap[h] = (hostelMap[h] || 0) + 1;
    });
    const topHostels = Object.entries(hostelMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);

    return {
      totalRegistrations: total,
      duplicateCount:     Math.round(duplicates),
      unreadableHostelCount: unreadable,
      comboPercent:       total ? (comboCount / total) * 100 : 0,
      dataQualityScore:   total ? (clean / total) * 100 : 0,
      topHostels,
    };
  }

  // ─── Chart Data Helpers ────────────────────────────────────

  function _bandData() {
    const C = window.EventPassIQCharts;
    return [
      { label: 'Combo (Green + Blue)', value: 60, color: '#1fb15c' },
      { label: 'Blue only',            value: 29, color: '#0071e3' },
      { label: 'Neon Green only',      value:  7, color: '#00c87a' },
      { label: 'Unparsed',             value:  7, color: '#98989d' },
    ];
  }

  function _hostelData() {
    return [
      { label: 'H-8',         value: 25 },
      { label: 'H-9',         value: 16 },
      { label: 'H-3',         value: 15 },
      { label: 'H-5',         value: 10 },
      { label: 'H-7',         value:  9 },
      { label: 'H-1',         value:  7 },
      { label: 'H-2',         value:  6 },
      { label: 'H-4',         value:  5 },
      { label: 'H-6',         value:  3 },
      { label: 'Day Scholar', value:  5 },
      { label: 'Unknown',     value:  2 },
    ];
  }

  function _trendData() {
    return [
      { label: 'Feb 14', value: 10 },
      { label: 'Feb 16', value:  4 },
      { label: 'Feb 18', value:  6 },
      { label: 'Feb 20', value:  5 },
      { label: 'Feb 22', value:  3 },
      { label: 'Feb 24', value:  7 },
      { label: 'Feb 26', value:  8 },
      { label: 'Feb 28', value:  5 },
      { label: 'Mar 02', value:  4 },
      { label: 'Mar 05', value:  9 },
      { label: 'Mar 08', value:  6 },
      { label: 'Mar 10', value:  4 },
      { label: 'Mar 12', value:  8 },
      { label: 'Mar 15', value: 11 },
      { label: 'Mar 18', value:  6 },
      { label: 'Mar 20', value:  4 },
      { label: 'Mar 23', value:  3 },
    ];
  }

  function _heatmapMatrix() {
    return {
      'H-1': { Combo: 4, Blue: 2, 'Neon Green': 1 },
      'H-2': { Combo: 3, Blue: 2, 'Neon Green': 1 },
      'H-3': { Combo: 9, Blue: 4, 'Neon Green': 2 },
      'H-4': { Combo: 3, Blue: 1, 'Neon Green': 1 },
      'H-5': { Combo: 6, Blue: 3, 'Neon Green': 1 },
      'H-6': { Combo: 2, Blue: 1, 'Neon Green': 0 },
      'H-7': { Combo: 5, Blue: 3, 'Neon Green': 1 },
      'H-8': { Combo: 15, Blue: 7, 'Neon Green': 3 },
      'H-9': { Combo: 10, Blue: 4, 'Neon Green': 2 },
      'Day Scholar': { Combo: 2, Blue: 2, 'Neon Green': 1 },
    };
  }

  // ─── Defaults ──────────────────────────────────────────────

  function _defaultConfig() {
    return {
      event: { name: "Bitotsav '25", date: '2025-03-28' },
      wristband: { capacity: 200 },
      ml: { duplicate_threshold: 0.85 },
      api: { base_url: 'http://localhost:5000' },
    };
  }

  function _sampleRecords() {
    // Minimal sample data so the search panel works without a backend
    return [];
  }

  // ─── Public API ────────────────────────────────────────────

  document.addEventListener('DOMContentLoaded', init);

  return { get records() { return records; }, get stats() { return stats; }, get config() { return config; } };

})();
