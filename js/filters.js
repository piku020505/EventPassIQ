/**
 * filters.js — Filter & Sort State Management
 *
 * Manages active filter state (hostel, pass type, date range)
 * and exposes helpers to apply filters to the registration dataset.
 */

'use strict';

const EventPassIQFilters = (() => {

  // ─── Internal State ────────────────────────────────────────

  let _state = {
    hostel: 'all',
    passType: 'all',    // 'combo' | 'blue' | 'green' | 'all'
    dateFrom: null,
    dateTo: null,
    search: '',
    showDuplicatesOnly: false,
  };

  /** Listeners to notify when state changes */
  const _listeners = [];

  // ─── Public API ────────────────────────────────────────────

  /**
   * Get a copy of the current filter state.
   * @returns {Object}
   */
  function getState() {
    return { ..._state };
  }

  /**
   * Set one or more filter values and notify listeners.
   * @param {Partial<typeof _state>} patch
   */
  function set(patch) {
    _state = { ..._state, ...patch };
    _notify();
  }

  /**
   * Reset all filters to defaults.
   */
  function reset() {
    _state = {
      hostel: 'all',
      passType: 'all',
      dateFrom: null,
      dateTo: null,
      search: '',
      showDuplicatesOnly: false,
    };
    _notify();
  }

  /**
   * Register a callback to be called whenever filters change.
   * @param {Function} fn
   */
  function onChange(fn) {
    _listeners.push(fn);
  }

  /**
   * Apply the current filter state to an array of registration records.
   * @param {Object[]} records
   * @returns {Object[]}
   */
  function apply(records) {
    const { hostel, passType, dateFrom, dateTo, search, showDuplicatesOnly } = _state;
    const u = window.EventPassIQUtils;

    return records.filter(r => {
      // Hostel filter
      if (hostel !== 'all' && r.hostel !== hostel) return false;

      // Pass type filter
      if (passType !== 'all') {
        const type = (r.passType || '').toLowerCase();
        if (passType === 'combo'  && !type.includes('combo'))  return false;
        if (passType === 'blue'   && !type.includes('blue'))   return false;
        if (passType === 'green'  && !type.includes('green'))  return false;
      }

      // Date range filter
      if (dateFrom || dateTo) {
        const d = u ? u.parseDate(r.timestamp) : new Date(r.timestamp);
        if (d) {
          if (dateFrom && d < dateFrom) return false;
          if (dateTo   && d > dateTo)   return false;
        }
      }

      // Text search
      if (search) {
        const q = search.toLowerCase();
        const haystack = [r.name, r.rollNumber, r.hostel, r.passType, r.email]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      // Duplicates-only
      if (showDuplicatesOnly && !r.isDuplicate) return false;

      return true;
    });
  }

  // ─── Internal Helpers ──────────────────────────────────────

  function _notify() {
    _listeners.forEach(fn => fn(_state));
  }

  // ─── Expose ────────────────────────────────────────────────

  return { getState, set, reset, onChange, apply };

})();

window.EventPassIQFilters = EventPassIQFilters;
