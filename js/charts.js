/**
 * charts.js — Chart.js rendering helpers for EventPassIQ
 *
 * Provides factory functions for all chart types used in the dashboard:
 *  - Doughnut (band-type mix)
 *  - Bar (hostel distribution)
 *  - Line (registration trend)
 *  - Heatmap (hostel × pass-type grid, rendered as HTML table)
 */

'use strict';

const EventPassIQCharts = (() => {

  // ─── Common Defaults ───────────────────────────────────────

  Chart.defaults.font.family = "'Inter', -apple-system, sans-serif";
  Chart.defaults.color = '#98989d';

  const COLORS = {
    blue:   '#0071e3',
    green:  '#1fb15c',
    amber:  '#c8770a',
    red:    '#d33d3d',
    ink:    '#1d1d1f',
    faint:  '#98989d',
    combo:  ['#1fb15c', '#0071e3'],
  };

  // ─── Band-type Doughnut ────────────────────────────────────

  /**
   * Render a doughnut chart showing band-type mix.
   * @param {string} canvasId
   * @param {{label: string, value: number, color: string}[]} data
   */
  function renderBandChart(canvasId, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    return new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map(d => d.label),
        datasets: [{
          data: data.map(d => d.value),
          backgroundColor: data.map(d => d.color),
          borderWidth: 3,
          borderColor: '#ffffff',
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'right',
            labels: { boxWidth: 12, padding: 16, font: { size: 12, weight: '600' } },
          },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.label}: ${ctx.parsed} orders`,
            },
          },
        },
      },
    });
  }

  // ─── Hostel Bar Chart ──────────────────────────────────────

  /**
   * Render a horizontal bar chart for hostel distribution.
   * @param {string} canvasId
   * @param {{label: string, value: number}[]} data - sorted desc
   */
  function renderHostelChart(canvasId, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.label),
        datasets: [{
          label: 'Registrations',
          data: data.map(d => d.value),
          backgroundColor: data.map((_, i) =>
            i < 3 ? COLORS.blue : `rgba(0,113,227,${0.35 - i * 0.02})`
          ),
          borderRadius: 6,
          borderSkipped: false,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.parsed.x} registrations`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: 'rgba(0,0,0,.05)' },
            ticks: { font: { size: 11 } },
          },
          y: {
            grid: { display: false },
            ticks: { font: { size: 12, weight: '600' } },
          },
        },
      },
    });
  }

  // ─── Trend Line Chart ──────────────────────────────────────

  /**
   * Render a line chart for registration trend over time.
   * @param {string} canvasId
   * @param {{label: string, value: number}[]} data - chronological
   */
  function renderTrendChart(canvasId, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    return new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map(d => d.label),
        datasets: [{
          label: 'Registrations',
          data: data.map(d => d.value),
          borderColor: COLORS.blue,
          backgroundColor: 'rgba(0,113,227,0.08)',
          borderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: COLORS.blue,
          tension: 0.35,
          fill: true,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.parsed.y} sign-ups`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 11 }, maxTicksLimit: 12 },
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(0,0,0,.05)' },
            ticks: { precision: 0, font: { size: 11 } },
          },
        },
      },
    });
  }

  // ─── Heatmap (HTML table) ─────────────────────────────────

  /**
   * Render a hostel × pass-type heatmap as an HTML table.
   * @param {string} containerId
   * @param {Object} matrix - { hostel: { passType: count } }
   * @param {string[]} passTypes
   */
  function renderHeatmap(containerId, matrix, passTypes) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const hostels = Object.keys(matrix).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10) || 999;
      const numB = parseInt(b.replace(/\D/g, ''), 10) || 999;
      return numA - numB;
    });

    // Compute max for colour scaling
    const allValues = hostels.flatMap(h => passTypes.map(p => matrix[h][p] || 0));
    const max = Math.max(...allValues, 1);

    let html = '<table class="heatmap-table"><thead><tr><th>Hostel</th>';
    passTypes.forEach(p => { html += `<th>${p}</th>`; });
    html += '<th>Total</th></tr></thead><tbody>';

    hostels.forEach(h => {
      const total = passTypes.reduce((s, p) => s + (matrix[h][p] || 0), 0);
      html += `<tr><td style="font-weight:700;text-align:left;">${h}</td>`;
      passTypes.forEach(p => {
        const v = matrix[h][p] || 0;
        const opacity = v === 0 ? 0.05 : 0.15 + (v / max) * 0.75;
        const bg = `rgba(0,113,227,${opacity.toFixed(2)})`;
        html += `<td class="hm-cell" style="background:${bg};">${v || '—'}</td>`;
      });
      html += `<td style="font-weight:700;">${total}</td></tr>`;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
  }

  // ─── Expose ────────────────────────────────────────────────

  return { renderBandChart, renderHostelChart, renderTrendChart, renderHeatmap, COLORS };

})();

window.EventPassIQCharts = EventPassIQCharts;
