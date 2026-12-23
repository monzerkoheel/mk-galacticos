/**
 * dashboard/js/charts.js
 * ------------------------------------------------------
 * Small hand-written SVG charts (no chart library needed).
 *  - createAreaChart(host)  -> { update(points, options) }  (responsive, hover tooltip)
 *  - renderDonut(host, items, totalLabel)
 * ------------------------------------------------------
 */

import { formatCompactMoney, formatMoney, formatNumber, esc } from "./format.js";

export const PALETTE = ["#e8b83a", "#b9bec6", "#8b9099", "#62666e", "#43464c", "#2d2f33"];

const SVG_NS = "http://www.w3.org/2000/svg";

/* ---------- helpers ---------- */

function niceStep(raw) {
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  const s = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return s * pow;
}

/** Smooth line through the points that never overshoots (monotone cubic). */
function smoothPath(p) {
  const n = p.length;
  if (n === 0) return "";
  if (n === 1) return `M ${p[0][0]} ${p[0][1]}`;

  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = p[i + 1][0] - p[i][0];
    m[i] = (p[i + 1][1] - p[i][1]) / dx[i];
  }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  t[n - 1] = m[n - 2];

  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
    } else {
      const a = t[i] / m[i];
      const b = t[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const tau = 3 / Math.sqrt(s);
        t[i] = tau * a * m[i];
        t[i + 1] = tau * b * m[i];
      }
    }
  }

  let d = `M ${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C ${p[i][0] + h} ${p[i][1] + t[i] * h}, ${p[i + 1][0] - h} ${p[i + 1][1] - t[i + 1] * h}, ${p[i + 1][0]} ${p[i + 1][1]}`;
  }
  return d;
}

/* ---------- Area chart ---------- */

/**
 * @param {HTMLElement} host
 * @returns {{ update(points: {date: Date, revenue: number, orders: number}[],
 *             options: {xLabel(point): string, tooltipTitle(point): string}): void,
 *             showMessage(text: string): void }}
 */
export function createAreaChart(host) {
  let points = [];
  let options = { xLabel: () => "", tooltipTitle: () => "" };

  function draw() {
    host.innerHTML = "";
    if (!points.length) return;

    const width = Math.max(host.clientWidth, 280);
    const height = 250;
    const m = { top: 14, right: 16, bottom: 32, left: 54 };
    const innerW = width - m.left - m.right;
    const innerH = height - m.top - m.bottom;

    const maxRevenue = Math.max(...points.map((p) => p.revenue), 0);
    const step = maxRevenue > 0 ? niceStep(maxRevenue / 4) : 25;
    const yMax = step * 4;

    const x = (i) => m.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const y = (v) => m.top + innerH - (v / yMax) * innerH;
    const coords = points.map((p, i) => [x(i), y(p.revenue)]);

    const line = smoothPath(coords);
    const baseY = m.top + innerH;
    const area = `${line} L ${coords[coords.length - 1][0]} ${baseY} L ${coords[0][0]} ${baseY} Z`;

    // y grid + labels
    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const v = step * i;
      const yy = y(v);
      grid += `<line class="chart__grid" x1="${m.left}" x2="${width - m.right}" y1="${yy}" y2="${yy}"/>`;
      grid += `<text class="chart__axis-text" x="${m.left - 10}" y="${yy + 4}" text-anchor="end">${esc(formatCompactMoney(v))}</text>`;
    }

    // x labels (at most ~7)
    const every = Math.ceil(points.length / 7);
    let xLabels = "";
    points.forEach((p, i) => {
      if (i % every !== 0) return;
      xLabels += `<text class="chart__axis-text" x="${x(i)}" y="${height - 8}" text-anchor="middle">${esc(options.xLabel(p))}</text>`;
    });

    host.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" height="${height}" role="img" aria-label="Sales over time">
        <defs>
          <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e8b83a" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#e8b83a" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${grid}
        ${points.length > 1 ? `<path d="${area}" fill="url(#salesFill)"/>` : ""}
        <path class="chart__line" d="${line}"/>
        ${xLabels}
        <line class="chart__cursor" x1="0" x2="0" y1="${m.top}" y2="${baseY}" visibility="hidden"/>
        <circle class="chart__dot" r="5" cx="0" cy="0" visibility="hidden"/>
        <rect x="${m.left}" y="${m.top}" width="${innerW}" height="${innerH}" fill="transparent"/>
      </svg>
      <div class="chart__tooltip" hidden></div>`;

    const svg = host.querySelector("svg");
    const cursor = svg.querySelector(".chart__cursor");
    const dot = svg.querySelector(".chart__dot");
    const tip = host.querySelector(".chart__tooltip");
    const hit = svg.querySelector("rect");

    const show = (clientX) => {
      const box = svg.getBoundingClientRect();
      const px = ((clientX - box.left) / box.width) * width;
      const ratio = (px - m.left) / innerW;
      const i = Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1))));
      const [cx, cy] = coords[i];
      const p = points[i];

      cursor.setAttribute("x1", cx);
      cursor.setAttribute("x2", cx);
      dot.setAttribute("cx", cx);
      dot.setAttribute("cy", cy);
      cursor.removeAttribute("visibility");
      dot.removeAttribute("visibility");

      tip.hidden = false;
      tip.innerHTML = `<small>${esc(options.tooltipTitle(p))}</small><strong>${esc(formatMoney(p.revenue))}</strong><span>${esc(formatNumber(p.orders))} orders</span>`;
      const scale = box.width / width;
      tip.style.left = `${cx * scale}px`;
      tip.style.top = `${cy * scale}px`;
    };
    const hide = () => {
      cursor.setAttribute("visibility", "hidden");
      dot.setAttribute("visibility", "hidden");
      tip.hidden = true;
    };

    hit.addEventListener("pointermove", (e) => show(e.clientX));
    hit.addEventListener("pointerdown", (e) => show(e.clientX));
    hit.addEventListener("pointerleave", hide);
  }

  // redraw when the card changes width (window resize, sidebar toggle...)
  let lastWidth = 0;
  new ResizeObserver(() => {
    if (host.clientWidth !== lastWidth) {
      lastWidth = host.clientWidth;
      requestAnimationFrame(draw);
    }
  }).observe(host);

  return {
    update(nextPoints, nextOptions) {
      points = nextPoints;
      options = nextOptions;
      draw();
    },
    showMessage(text) {
      points = [];
      host.innerHTML = `<div class="empty">${esc(text)}</div>`;
    },
  };
}

/* ---------- Donut ---------- */

/**
 * @param {HTMLElement} host
 * @param {{name: string, amount: number}[]} items
 * @param {string} centerText  already-formatted text shown in the middle (e.g. "$128,430.50" or "????")
 */
export function renderDonut(host, items, centerText) {
  const size = 200;
  const r = 76;
  const stroke = 26;
  const c = 2 * Math.PI * r;
  const sum = items.reduce((s, i) => s + Math.max(0, i.amount), 0);

  let segments = "";
  if (sum > 0) {
    let offset = 0;
    items.forEach((item, idx) => {
      const len = (Math.max(0, item.amount) / sum) * c;
      const gap = items.length > 1 ? Math.min(3, len) : 0;
      segments += `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${PALETTE[idx % PALETTE.length]}"
        stroke-width="${stroke}" stroke-dasharray="${Math.max(len - gap, 0)} ${c}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 100 100)"/>`;
      offset += len;
    });
  }

  host.innerHTML = `
    <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Revenue by category">
      <circle cx="100" cy="100" r="${r}" fill="none" stroke="#202024" stroke-width="${stroke}"/>
      ${segments}
      <text class="donut__label" x="100" y="94" text-anchor="middle">Total</text>
      <text class="donut__value" x="100" y="115" text-anchor="middle">${esc(centerText)}</text>
    </svg>`;
}
