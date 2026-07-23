/**
 * dashboard.js — KPI, Exec Summary, Insights, and Chart rendering
 *
 * Reads processed data and renders all primary dashboard sections:
 *  - Executive summary panel
 *  - KPI cards
 *  - Distribution charts
 *  - Trend chart
 *  - Insight cards
 */

'use strict';

const EventPassIQDashboard = (() => {

  const u = () => window.EventPassIQUtils;

  // ─── Exec Summary ──────────────────────────────────────────

  function renderExecSummary(containerId, summary) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const s = summary || _defaultSummary();
    el.innerHTML = `
      <div class="exec-panel">
        <span class="src-badge src-live">${s.badge}</span>
        <h2>${s.title}</h2>
        <p style="color:rgba(255,255,255,.75);font-size:14.5px;max-width:640px;line-height:1.6;">${s.description}</p>
        <div class="exec-list">
          ${s.highlights.map(h => `
            <div class="exec-item">
              <div class="n">${h.value}</div>
              <div class="t">${h.label}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // ─── KPI Grid ──────────────────────────────────────────────

  /**
   * Render KPI cards into a grid container.
   * @param {string} containerId
   * @param {{label: string, value: string, sub: string, color: string}[]} kpis
   */
  function renderKPIs(containerId, kpis) {
    const el = document.getElementById(containerId);
    if (!el) return;

    el.innerHTML = (kpis || _defaultKPIs()).map(k => `
      <div class="kpi-card">
        <div class="label">
          <span class="swatch" style="background:${k.color || 'var(--blue)'}"></span>
          ${k.label}
        </div>
        <div class="value mono">${k.value}</div>
        <div class="sub">${k.sub}</div>
      </div>
    `).join('');
  }

  // ─── Insight Cards ─────────────────────────────────────────

  /**
   * Render insight cards into the insight grid.
   * @param {string} containerId
   * @param {{flag: string, flagClass: string, big: string, label: string, text: string}[]} insights
   */
  function renderInsights(containerId, insights) {
    const el = document.getElementById(containerId);
    if (!el) return;

    el.innerHTML = (insights || _defaultInsights()).map(i => `
      <div class="insight-card">
        <span class="pill-flag ${i.flagClass}">${i.flag}</span>
        <div class="big mono">${i.big}</div>
        <div class="lbl">${i.label}</div>
        <div class="txt">${i.text}</div>
      </div>
    `).join('');
  }

  // ─── Timestamp ─────────────────────────────────────────────

  function updateTimestamp(id) {
    const el = document.getElementById(id);
    if (el) el.textContent = 'Updated ' + (u() ? u().nowLabel() : new Date().toLocaleString());
  }

  // ─── Defaults (static data matching original dashboard) ────

  function _defaultSummary() {
    return {
      badge: 'Live data · 103 form responses',
      title: "Today's operations summary",
      description: `Registration collection is complete for Bitotsav '25 — 103 submissions between Feb 14 and Mar 23,
        generating 156 wristbands (60 combo orders count as 2 units each) and ₹8,770 in processed revenue.
        Demand is heavily concentrated in three hostels, and five roll-number duplicates still need a
        merge-or-refund decision before distribution day.`,
      highlights: [
        { value: 'H-8, H-9, H-3', label: 'account for 56 of 103 registrations — plan volunteer routing here first' },
        { value: '5', label: 'duplicate roll-number submissions flagged for manual review' },
        { value: '60%', label: 'of orders are the combo pack (green + blue), the dominant SKU' },
        { value: '4', label: 'registrations have an unreadable hostel field and need a follow-up call' },
      ],
    };
  }

  function _defaultKPIs() {
    return [
      { label: 'Total registrations',         value: '103',     sub: 'Feb 14 – Mar 23, 2025',                color: 'var(--blue)'  },
      { label: 'Revenue processed',            value: '₹8,770',  sub: '₹85 average order value',              color: 'var(--green)' },
      { label: 'Wristband units',              value: '156',     sub: '120 neon green · 156 total',           color: 'var(--ink)'   },
      { label: 'Flagged for review',           value: '5',       sub: 'Duplicate roll-number submissions',    color: 'var(--amber)' },
      { label: 'Avg. wristbands / order',      value: '1.51',    sub: '2.0 for combo, 1.0 for single',       color: 'var(--blue)'  },
      { label: 'Top hostel by revenue',        value: 'H-8',     sub: '₹2,220 collected · 25% of total',     color: 'var(--green)' },
      { label: 'Duplicate rate',               value: '9.7%',    sub: '10 of 103 rows share a roll number',  color: 'var(--amber)' },
      { label: 'Data-quality score',           value: '91.3%',   sub: '94 of 103 rows are clean',            color: 'var(--ink)'   },
    ];
  }

  function _defaultInsights() {
    return [
      {
        flagClass: 'flag-green', flag: 'Occupancy',
        big: '95%', label: 'Hosteler share of demand',
        text: '98 of 103 registrants require in-hostel delivery routing; 5 are day scholars routed to Event Desk collection.',
      },
      {
        flagClass: 'flag-blue', flag: 'Demand peak',
        big: 'H-8', label: 'Highest-demand hostel',
        text: '25 orders originate from Hostel 8, followed by H-9 (16) and H-3 (15) — worth staging extra stock there first.',
      },
      {
        flagClass: 'flag-amber', flag: 'Data quality',
        big: '9', label: 'Records needing cleanup',
        text: '5 duplicate roll numbers plus 4 illegible hostel entries — EventPassIQ flags these automatically for manual review.',
      },
    ];
  }

  // ─── Expose ────────────────────────────────────────────────

  return { renderExecSummary, renderKPIs, renderInsights, updateTimestamp };

})();

window.EventPassIQDashboard = EventPassIQDashboard;
