/**
 * utils.js — Shared utility functions for EventPassIQ
 *
 * Provides formatting helpers, date utilities, DOM helpers,
 * and debounce/throttle primitives used across all modules.
 */

'use strict';

// ─── Formatting ────────────────────────────────────────────

/**
 * Format a number as Indian Rupees (₹).
 * @param {number} amount
 * @param {boolean} [compact=false] - Use compact notation for large values
 * @returns {string}
 */
function formatRupees(amount, compact = false) {
  if (compact && amount >= 1000) {
    return '₹' + (amount / 1000).toFixed(1) + 'k';
  }
  return '₹' + amount.toLocaleString('en-IN');
}

/**
 * Format a number with thousand separators.
 * @param {number} n
 * @returns {string}
 */
function formatNumber(n) {
  return n.toLocaleString('en-IN');
}

/**
 * Format a decimal as a percentage string.
 * @param {number} value - e.g. 0.956
 * @param {number} [decimals=1]
 * @returns {string} e.g. "95.6%"
 */
function formatPercent(value, decimals = 1) {
  return (value * 100).toFixed(decimals) + '%';
}

/**
 * Pluralise a word based on count.
 * @param {number} count
 * @param {string} singular
 * @param {string} [plural]
 * @returns {string}
 */
function pluralise(count, singular, plural) {
  plural = plural || singular + 's';
  return count === 1 ? singular : plural;
}

// ─── Date Utilities ────────────────────────────────────────

/**
 * Parse a DD/MM/YYYY or MM/DD/YYYY date string.
 * @param {string} str
 * @returns {Date|null}
 */
function parseDate(str) {
  if (!str) return null;
  const parts = str.split('/');
  if (parts.length !== 3) return null;
  // Assume DD/MM/YYYY format
  return new Date(+parts[2], +parts[1] - 1, +parts[0]);
}

/**
 * Format a Date as "DD MMM YYYY".
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Return today's date as "DD MMM YYYY HH:MM".
 * @returns {string}
 */
function nowLabel() {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${formatDate(d)} · ${h}:${m}`;
}

// ─── DOM Helpers ───────────────────────────────────────────

/**
 * Shorthand querySelector.
 * @param {string} selector
 * @param {Element} [context=document]
 * @returns {Element|null}
 */
function qs(selector, context = document) {
  return context.querySelector(selector);
}

/**
 * Shorthand querySelectorAll (returns Array).
 * @param {string} selector
 * @param {Element} [context=document]
 * @returns {Element[]}
 */
function qsa(selector, context = document) {
  return Array.from(context.querySelectorAll(selector));
}

/**
 * Set text content of an element by ID.
 * @param {string} id
 * @param {string} text
 */
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

/**
 * Set inner HTML of an element by ID.
 * @param {string} id
 * @param {string} html
 */
function setHTML(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

// ─── Performance Helpers ───────────────────────────────────

/**
 * Debounce a function call.
 * @param {Function} fn
 * @param {number} wait - milliseconds
 * @returns {Function}
 */
function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

/**
 * Throttle a function call.
 * @param {Function} fn
 * @param {number} limit - milliseconds
 * @returns {Function}
 */
function throttle(fn, limit) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      fn.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// ─── Data Helpers ──────────────────────────────────────────

/**
 * Group an array of objects by a key.
 * @param {Object[]} arr
 * @param {string} key
 * @returns {Object}
 */
function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const group = item[key] || 'Unknown';
    if (!acc[group]) acc[group] = [];
    acc[group].push(item);
    return acc;
  }, {});
}

/**
 * Sum a numeric property across an array.
 * @param {Object[]} arr
 * @param {string} key
 * @returns {number}
 */
function sumBy(arr, key) {
  return arr.reduce((s, item) => s + (Number(item[key]) || 0), 0);
}

/**
 * Sort an array of objects by a numeric key, descending.
 * @param {Object[]} arr
 * @param {string} key
 * @returns {Object[]}
 */
function sortDesc(arr, key) {
  return [...arr].sort((a, b) => (Number(b[key]) || 0) - (Number(a[key]) || 0));
}

// ─── Exports ───────────────────────────────────────────────

window.EventPassIQUtils = {
  formatRupees,
  formatNumber,
  formatPercent,
  pluralise,
  parseDate,
  formatDate,
  nowLabel,
  qs,
  qsa,
  setText,
  setHTML,
  debounce,
  throttle,
  groupBy,
  sumBy,
  sortDesc,
};
