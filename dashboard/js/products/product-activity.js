/**
 * dashboard/js/products/product-activity.js
 * ------------------------------------------------------
 * The "Activity" tab of the product editor:
 *   Orders      GET /api/Products/{id}/orders       (Owner/Manager/Admin)
 *   Ratings     GET /api/Products/{id}/ratings      (+ Customer Support)
 *   Audit log   GET /api/Products/{id}/audit-logs   (Owner/Manager/Admin)
 * Each list loads 10 at a time ("Load more").
 * ------------------------------------------------------
 */

import { esc, formatMoney, formatDateTime, parseUtc, thumbHtml, orderStatusView, humanize } from "../format.js";
import { getProductOrders, getProductRatings, getProductAuditLogs, pageOf, messageOf } from "./products-api.js";

const PAGE_SIZE = 10;

/* ---------- renderers for one item ---------- */
const when = (v) => (v ? formatDateTime(parseUtc(v)) : "");

function orderItem(o) {
  const status = orderStatusView(o.status);
  const number = String(o.orderNumber).startsWith("#") ? o.orderNumber : `#${o.orderNumber}`;
  const orderTargetId = o.orderId || o.id;
  const numHtml = orderTargetId
    ? `<a href="../pages/order-details.html?id=${encodeURIComponent(orderTargetId)}" style="color:var(--gold);text-decoration:none;font-weight:700;">${esc(number)}</a>`
    : esc(number);
  return `
    <li class="activity-item">
      ${thumbHtml(o.userImageUrl, o.userFullName)}
      <div class="activity-item__main">
        <span class="activity-item__title">${numHtml} · ${esc(o.userFullName)}</span>
        <span class="activity-item__meta">${esc(o.shippingMethod || "")} · ${esc(when(o.lastUpdateDate))}</span>
      </div>
      <span class="badge ${status.cls}">${esc(status.label)}</span>
      <strong>${esc(formatMoney(o.totalAmount))}</strong>
    </li>`;
}

function ratingItem(r) {
  const stars = "★".repeat(Math.max(0, Math.min(5, Number(r.rating) || 0))) + "☆".repeat(5 - Math.max(0, Math.min(5, Number(r.rating) || 0)));
  return `
    <li class="activity-item">
      ${thumbHtml(r.userImageUrl, r.userFullName)}
      <div class="activity-item__main">
        <span class="activity-item__title">${esc(r.userFullName)} <span class="stars">${stars}</span></span>
        <span class="activity-item__meta">${esc(r.comment || "No comment")} · ${esc(when(r.updatedAt))}</span>
      </div>
    </li>`;
}

/** I don't have AuditLogDto, so every field is shown generically (title = the date-like field). */
function auditItem(log) {
  const dateKey = ["createdAt", "date", "timestamp", "changedAt", "occurredAt", "updatedAt"].find((k) => log[k]);
  const skip = new Set([dateKey, "id"]);
  const parts = Object.entries(log)
    .filter(([k, v]) => !skip.has(k) && v !== null && v !== "" && typeof v !== "object")
    .map(([k, v]) => `${humanize(k)}: ${v}`);
  const nested = Object.entries(log)
    .filter(([k, v]) => !skip.has(k) && v && typeof v === "object")
    .map(([k, v]) => `${humanize(k)}: ${JSON.stringify(v)}`);
  return `
    <li class="activity-item">
      <div class="activity-item__main">
        <span class="activity-item__title">${esc(dateKey ? when(log[dateKey]) : "Change")}</span>
        <span class="activity-item__meta">${esc([...parts, ...nested].join(" · "))}</span>
      </div>
    </li>`;
}

/* ---------- the tab ---------- */
export function mountActivity(host, { productId, caps }) {
  const sections = [
    caps.viewOrders && { key: "orders", label: "Orders", load: getProductOrders, render: orderItem, empty: "No orders for this product yet." },
    caps.viewRatings && { key: "ratings", label: "Ratings", load: getProductRatings, render: ratingItem, empty: "No ratings yet." },
    caps.viewAudit && { key: "audit", label: "Audit log", load: getProductAuditLogs, render: auditItem, empty: "No changes recorded yet." },
  ].filter(Boolean);

  if (!sections.length) {
    host.innerHTML = `<div class="empty-box">You don't have access to this product's activity.</div>`;
    return;
  }

  const state = Object.fromEntries(sections.map((s) => [s.key, { page: 0, items: [], total: 0, done: false, loading: false, error: "" }]));
  let current = sections[0];

  host.innerHTML = `
    <div class="subtabs">${sections.map((s) => `<button type="button" class="lang-tab" data-sub="${s.key}">${esc(s.label)}</button>`).join("")}</div>
    <ul class="row-list" data-list></ul>
    <div data-more style="margin-top:12px"></div>`;

  const list = host.querySelector("[data-list]");
  const more = host.querySelector("[data-more]");

  function draw() {
    host.querySelectorAll("[data-sub]").forEach((b) => b.classList.toggle("is-active", b.dataset.sub === current.key));
    const st = state[current.key];

    list.innerHTML = st.items.length ? st.items.map(current.render).join("") : st.loading ? "" : st.error ? "" : `<li class="empty">${esc(current.empty)}</li>`;
    more.innerHTML = st.error
      ? `<div class="notice notice--error">${esc(st.error)}<button type="button" class="btn btn--sm" data-retry>Retry</button></div>`
      : st.loading
        ? `<span class="hint">Loading…</span>`
        : !st.done
          ? `<button type="button" class="btn btn--sm" data-more-btn>Load more</button>`
          : "";
  }

  async function load() {
    const st = state[current.key];
    if (st.loading || st.done) return;
    st.loading = true;
    st.error = "";
    draw();

    const section = current;
    const result = await section.load(productId, st.page + 1, PAGE_SIZE);
    st.loading = false;

    if (result.status !== 200) {
      st.error = messageOf(result, "Couldn't load this list.");
    } else {
      const { items, total } = pageOf(result.data);
      st.page += 1;
      st.items.push(...items);
      st.total = total;
      st.done = items.length < PAGE_SIZE || st.items.length >= total;
    }
    if (current === section) draw();
  }

  host.addEventListener("click", (e) => {
    const sub = e.target.closest("[data-sub]");
    if (sub) {
      current = sections.find((s) => s.key === sub.dataset.sub);
      draw();
      if (!state[current.key].items.length && !state[current.key].done) load();
      return;
    }
    if (e.target.closest("[data-more-btn]") || e.target.closest("[data-retry]")) load();
  });

  draw();
  load();
}
