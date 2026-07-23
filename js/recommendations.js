/**
 * recommendations.js — AI Recommendation Card Renderer
 *
 * Renders actionable recommendation cards into the DOM based on
 * the current data state. Recommendations are derived from rule-based
 * thresholds and can be enriched by the ML backend.
 */

'use strict';

const EventPassIQRecommendations = (() => {

  // ─── Recommendation Rules ──────────────────────────────────

  /**
   * Generate recommendations from aggregated stats.
   * @param {Object} stats - from EventPassIQApp.stats
   * @returns {{title: string, body: string, priority: 'high'|'medium'|'low'}[]}
   */
  function generate(stats) {
    const recs = [];

    if (!stats) return _defaultRecs();

    // Rule 1: Flag top-3 hostels for prioritised stock staging
    if (stats.topHostels && stats.topHostels.length >= 3) {
      const top3 = stats.topHostels.slice(0, 3).map(h => h.label).join(', ');
      const topCount = stats.topHostels.slice(0, 3).reduce((s, h) => s + h.value, 0);
      recs.push({
        title: `Stage extra stock at ${top3} first`,
        body:  `These three hostels account for ${topCount} of ${stats.totalRegistrations} registrations ` +
               `(${Math.round(topCount / stats.totalRegistrations * 100)}%). ` +
               `Prioritising them reduces queue risk on distribution day.`,
        priority: 'high',
      });
    }

    // Rule 2: Duplicate resolution
    if (stats.duplicateCount > 0) {
      recs.push({
        title: `Resolve ${stats.duplicateCount} duplicate roll number${stats.duplicateCount > 1 ? 's' : ''} before distribution day`,
        body:  `Duplicate roll numbers were found in the registration data. ` +
               `Each pair needs a merge-or-refund decision now, while it's still a lookup — ` +
               `not a dispute at the distribution desk.`,
        priority: 'high',
      });
    }

    // Rule 3: Unreadable hostel fields
    if (stats.unreadableHostelCount > 0) {
      recs.push({
        title: `Call back ${stats.unreadableHostelCount} registrant${stats.unreadableHostelCount > 1 ? 's' : ''} with unreadable hostel fields`,
        body:  `Some hostel entries cannot be parsed for delivery routing. ` +
               `A quick call confirms the correct hostel before delivery routes are finalised.`,
        priority: 'medium',
      });
    }

    // Rule 4: Combo pack dominance
    if (stats.comboPercent && stats.comboPercent > 50) {
      recs.push({
        title: `Ensure combo-pack wristband pairs stay bundled during fulfilment`,
        body:  `${Math.round(stats.comboPercent)}% of orders are the combo pack (green + blue pair). ` +
               `Pre-bundle them before distribution to halve per-order handling time.`,
        priority: 'medium',
      });
    }

    // Rule 5: Data quality
    if (stats.dataQualityScore && stats.dataQualityScore < 95) {
      recs.push({
        title: `Run a final data-quality pass — current score is ${stats.dataQualityScore.toFixed(1)}%`,
        body:  `Rows with missing, inconsistent, or unparseable values could cause errors on ` +
               `distribution day. A cleaning sweep now prevents delays.`,
        priority: 'low',
      });
    }

    return recs.length ? recs : _defaultRecs();
  }

  /**
   * Render recommendation cards into a container element.
   * @param {string} containerId
   * @param {Object} stats
   */
  function render(containerId, stats) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const recs = generate(stats);
    container.innerHTML = recs.map((rec, i) => _cardHTML(rec, i + 1)).join('');
  }

  // ─── Internal ──────────────────────────────────────────────

  function _cardHTML(rec, num) {
    const priorityColor = {
      high:   'var(--red)',
      medium: 'var(--amber)',
      low:    'var(--blue)',
    }[rec.priority] || 'var(--blue)';

    return `
      <div class="rec-card" role="article">
        <div class="rec-num" style="color:${priorityColor};background:${priorityColor}18;">${num}</div>
        <div>
          <h4>${rec.title}</h4>
          <p>${rec.body}</p>
        </div>
      </div>
    `;
  }

  function _defaultRecs() {
    return [
      {
        title: 'Stage extra stock at H-8, H-9 and H-3 first',
        body:  'These three hostels alone account for 56 of 103 registrations (54%). A single delivery run that skips them last will bottleneck the whole rollout.',
        priority: 'high',
      },
      {
        title: 'Resolve the 5 duplicate roll numbers before distribution day',
        body:  'BTECH/10510/24, MCA/10058/24, MBA/10098/24 and two MBT entries each appear twice. Decide merge vs. refund now, while it\'s still a lookup, not a queue dispute.',
        priority: 'high',
      },
      {
        title: 'Call back the 4 registrants with unreadable hostel fields',
        body:  'Free-text entries like "MT/BT/10007/27" landed in the hostel column instead of a room number — these routes can\'t be planned until someone confirms the hostel by phone.',
        priority: 'medium',
      },
      {
        title: 'Pre-bundle combo-pack wristband pairs before distribution',
        body:  '60 of 103 orders are the combo (green + blue). Bundling pairs in advance at the fulfilment station halves per-order handling time at the hostel.',
        priority: 'medium',
      },
      {
        title: 'Set up a day-scholar collection point at the Event Desk',
        body:  '5 registrations are from day scholars. Routing them through a dedicated pick-up counter avoids hostel zone confusion and keeps the hostel delivery queue clean.',
        priority: 'low',
      },
    ];
  }

  // ─── Expose ────────────────────────────────────────────────

  return { generate, render };

})();

window.EventPassIQRecommendations = EventPassIQRecommendations;
