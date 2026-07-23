/**
 * search.js — Registration Search & Lookup
 *
 * Renders the search UI into #search-container and handles:
 *  - Real-time text search across all registration fields
 *  - Duplicate detection highlighting
 *  - Wristband status lookup
 */

'use strict';

const EventPassIQSearch = (() => {

  const u = () => window.EventPassIQUtils;

  // ─── Render Search Panel ───────────────────────────────────

  function render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="search-box">
        <input
          type="text"
          id="search-input"
          placeholder="Search by name, roll number, hostel or pass type…"
          autocomplete="off"
          aria-label="Search registrations"
        >
        <button id="search-clear-btn" title="Clear search">Clear</button>
      </div>
      <div class="search-meta" id="search-meta">Enter a name or roll number to look up a registration.</div>
      <div id="search-results"></div>
    `;

    const input = document.getElementById('search-input');
    const clearBtn = document.getElementById('search-clear-btn');

    input.addEventListener(
      'input',
      u() ? u().debounce(_onSearch, 220) : _onSearch
    );

    clearBtn.addEventListener('click', () => {
      input.value = '';
      _clearResults();
    });
  }

  // ─── Internal ──────────────────────────────────────────────

  function _onSearch(e) {
    const q = (e.target.value || '').trim();
    if (!q) { _clearResults(); return; }

    const records = _getRecords();
    const results = records.filter(r => {
      const haystack = [r.name, r.rollNumber, r.hostel, r.passType, r.email, r.phone]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q.toLowerCase());
    });

    _renderResults(results, q);
  }

  function _clearResults() {
    const meta = document.getElementById('search-meta');
    const results = document.getElementById('search-results');
    if (meta)    meta.textContent = 'Enter a name or roll number to look up a registration.';
    if (results) results.innerHTML = '';
  }

  function _renderResults(results, query) {
    const meta    = document.getElementById('search-meta');
    const container = document.getElementById('search-results');
    if (!meta || !container) return;

    meta.textContent = `${results.length} result${results.length !== 1 ? 's' : ''} for "${query}"`;

    if (results.length === 0) {
      container.innerHTML = '<div class="empty-state">No matching registrations found.</div>';
      return;
    }

    const rows = results.map(r => {
      const typeChip = _passTypeChip(r.passType);
      const dupBadge = r.isDuplicate
        ? '<span class="chip" style="background:#fbe9e9;color:#d33d3d;">Duplicate</span>'
        : '';
      return `
        <tr>
          <td>${_highlight(r.name || '—', query)}</td>
          <td class="mono" style="font-size:12px;">${_highlight(r.rollNumber || '—', query)}</td>
          <td>${_highlight(r.hostel || '—', query)}</td>
          <td>${typeChip}</td>
          <td class="mono" style="font-size:12px;">${r.wristbandCount || '—'}</td>
          <td>${dupBadge}</td>
        </tr>
      `;
    }).join('');

    container.innerHTML = `
      <table class="result-table" role="table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Roll No.</th>
            <th scope="col">Hostel</th>
            <th scope="col">Pass Type</th>
            <th scope="col">Wristbands</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function _passTypeChip(type) {
    if (!type) return '<span class="chip chip-other">—</span>';
    const t = type.toLowerCase();
    if (t.includes('combo'))  return '<span class="chip chip-combo">Combo</span>';
    if (t.includes('blue'))   return '<span class="chip chip-blue">Blue</span>';
    if (t.includes('green'))  return '<span class="chip chip-green">Neon Green</span>';
    return `<span class="chip chip-other">${type}</span>`;
  }

  function _highlight(text, query) {
    if (!query) return text;
    const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return String(text).replace(re, '<mark style="background:#fef3cd;border-radius:2px;">$1</mark>');
  }

  /** Fetch records from the global app state or processed_data.json */
  function _getRecords() {
    return (window.EventPassIQApp && window.EventPassIQApp.records) || [];
  }

  // ─── Expose ────────────────────────────────────────────────

  return { render };

})();

window.EventPassIQSearch = EventPassIQSearch;
