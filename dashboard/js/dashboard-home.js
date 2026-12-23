/**
 * dashboard/js/dashboard-home.js
 * ------------------------------------------------------
 * Page logic for dashboard/index.html.
 *   GET /api/Dashboard              -> KPIs, revenue breakdown, 3 lists (depends on the date range)
 *   GET /api/Dashboard/sales-overview -> the chart (has its own range dropdown)
 * ------------------------------------------------------
 */

import { ensureGuardPage, SITE_HOME } from "./guard.js";
import { initLayout } from "./layout.js";
import { icon } from "./icons.js";
import { getDashboard, getSalesOverview } from "./dashboard-api.js";
import { createAreaChart, renderDonut, PALETTE } from "./charts.js";
import { createDateRange } from "./components/date-range.js";
import { extractErrorMessage } from "../../shared/js/api-core.js";
import { getUserInfo } from "../../shared/js/user-storage.js";
import { canSeeRevenue, REVENUE_MASK } from "./permissions.js";
import {
  esc,
  formatMoney,
  formatNumber,
  formatCompactNumber,
  formatDate,
  parseCalendarDay,
  parseUtc,
  thumbHtml,
  orderStatusView,
  fanStatusView,
  humanize,
} from "./format.js";

/* ---------- small DOM helpers ---------- */
const $ = (id) => document.getElementById(id);
const pageUrl = (slug) => new URL(`pages/${slug}.html`, new URL("../", import.meta.url)).href;

function start() {
  initLayout();

  // Roles outside Owner / Manager / Admin don't see revenue figures (see permissions.js)
  const revenueAllowed = canSeeRevenue(getUserInfo()?.userRole);
  document.body.classList.toggle("no-revenue", !revenueAllowed);

  const page = $("page");
  const pageError = $("pageError");
  const salesChart = createAreaChart($("salesChart"));
  const dateRange = createDateRange($("dateRange"), {
    onChange: (period) => {
      selectedPeriod = period;
      loadDashboard();
    },
  });

  let selectedPeriod = null; // null = let the server pick its default

  const firstName = (getUserInfo()?.userName || "").split(" ")[0] || "there";
  $("welcomeText").textContent = `Welcome back, ${firstName}! Here's what's happening with your store today.`;

  /* ---------- KPI rendering ---------- */
  function deltaHtml(percent) {
    if (percent === null || percent === undefined) {
      return `<span class="delta delta--flat">—</span> vs previous period`;
    }
    const abs = Math.abs(percent).toFixed(1);
    if (percent > 0) return `<span class="delta delta--up">${icon("arrowUp")}${abs}%</span> vs previous period`;
    if (percent < 0) return `<span class="delta delta--down">${icon("arrowDown")}${abs}%</span> vs previous period`;
    return `<span class="delta delta--flat">${abs}%</span> vs previous period`;
  }

  function setKpi(key, value, deltaMarkup) {
    const card = document.querySelector(`[data-kpi="${key}"]`);
    card.querySelector(".kpi__value").textContent = value;
    card.querySelector(".kpi__delta").innerHTML = deltaMarkup;
  }

  function renderKpis(k) {
    if (revenueAllowed) {
      setKpi("totalRevenue", formatMoney(k.totalRevenue.value), deltaHtml(k.totalRevenue.changePercent));
    } else {
      setKpi("totalRevenue", REVENUE_MASK, ""); // card stays, number (and its trend) stay hidden
    }
    setKpi("totalOrders", formatNumber(k.totalOrders.value), deltaHtml(k.totalOrders.changePercent));
    setKpi("totalCustomers", formatNumber(k.totalCustomers.value), deltaHtml(k.totalCustomers.changePercent));
    setKpi("totalProducts", formatNumber(k.totalProducts.value), deltaHtml(k.totalProducts.changePercent));
    setKpi("fanRequests", formatNumber(k.fanRequests.value), deltaHtml(k.fanRequests.changePercent));
    setKpi("pendingOrders", formatNumber(k.pendingOrders.value), deltaHtml(k.pendingOrders.changePercent));

    const newCoupons = k.activeCoupons.newInPeriod;
    setKpi(
      "activeCoupons",
      formatNumber(k.activeCoupons.value),
      newCoupons > 0
        ? `<span class="delta delta--up">${icon("arrowUp")}${formatNumber(newCoupons)} new</span> this period`
        : `<span class="delta delta--flat">No new</span> this period`
    );

    setKpi(
      "lowStock",
      formatNumber(k.lowStockProducts),
      k.lowStockProducts > 0
        ? `<span class="delta delta--down">Needs restocking</span>`
        : `<span class="delta delta--up">All stocked</span>`
    );
  }

  /* ---------- Revenue by category ---------- */
  function renderBreakdown(rb) {
    renderDonut($("revenueDonut"), rb.items, revenueAllowed ? formatMoney(rb.totalRevenue) : REVENUE_MASK);

    $("revenueLegend").innerHTML = rb.items.length
      ? rb.items
          .map(
            (item, i) => `
        <li class="legend__item">
          <span class="legend__dot" style="background:${PALETTE[i % PALETTE.length]}"></span>
          <span class="legend__name">${esc(item.name)}</span>
          <span class="legend__pct">${Number(item.percentage).toFixed(0)}%</span>
          <span class="legend__amount">${esc(revenueAllowed ? formatMoney(item.amount) : REVENUE_MASK)}</span>
        </li>`
          )
          .join("")
      : `<li class="empty">No revenue in this period.</li>`;

    $("revenueNote").textContent =
      rb.totalDiscounts > 0
        ? `Discounts given: ${revenueAllowed ? formatMoney(rb.totalDiscounts) : REVENUE_MASK} (already deducted from revenue)`
        : "No discounts given in this period.";
  }

  /* ---------- Lists ---------- */
  function renderOrders(orders) {
    $("ordersBody").innerHTML = orders.length
      ? orders
          .map((o) => {
            const status = orderStatusView(o.status);
            const number = String(o.orderNumber).startsWith("#") ? o.orderNumber : `#${o.orderNumber}`;
            const href = `${pageUrl("order-details")}?id=${encodeURIComponent(o.id)}`;
            return `
        <tr class="clickable-row" data-href="${esc(href)}" title="Open order ${esc(number)}">
          <td class="mono" style="color:var(--gold);font-weight:700;">${esc(number)}</td>
          <td><div class="person">${thumbHtml(o.customerImageUrl, o.customerName)}<span>${esc(o.customerName)}</span></div></td>
          <td>${esc(formatDate(parseUtc(o.createdAt)))}</td>
          <td><span class="badge ${status.cls}">${esc(status.label)}</span></td>
          <td class="num">${esc(formatMoney(o.totalAmount))}</td>
        </tr>`;
          })
          .join("")
      : `<tr><td colspan="5"><div class="empty">No orders yet.</div></td></tr>`;
  }

  function renderFanRequests(list) {
    $("fanList").innerHTML = list.length
      ? list
          .map((f) => {
            const status = fanStatusView(f.status);
            return `
        <li class="row-item">
          ${thumbHtml(f.imageUrl, f.name, { square: true })}
          <div class="row-item__main">
            <span class="row-item__title">${esc(f.name)}</span>
            <span class="row-item__meta">${esc(formatCompactNumber(f.likesCount))} likes • By ${esc(f.userName)}</span>
          </div>
          <span class="badge ${status.cls}">${esc(status.label)}</span>
        </li>`;
          })
          .join("")
      : `<li class="empty">No fan requests yet.</li>`;
  }

  function renderLowStock(list) {
    $("stockList").innerHTML = list.length
      ? list
          .map((p) => {
            const prodId = p.productId || p.id;
            const href = prodId ? `${pageUrl("product-edit")}?id=${encodeURIComponent(prodId)}` : "#";
            return `
        <li>
          <a class="row-item row-item--clickable" href="${esc(href)}" title="Edit ${esc(p.productName)}">
            ${thumbHtml(p.imageUrl, p.productName, { square: true })}
            <div class="row-item__main">
              <span class="row-item__title">${esc(p.productName)}</span>
              <span class="row-item__meta">Size ${esc(humanize(p.size))} · ${esc(humanize(p.gender))}</span>
            </div>
            <span class="stock-left">${esc(formatNumber(p.quantity))} left</span>
          </a>
        </li>`;
          })
          .join("")
      : `<li class="empty">Nothing is running low. 🎉</li>`;
  }

  /* ---------- Loading the summary ---------- */
  async function loadDashboard() {
    pageError.hidden = true;
    page.classList.add("is-loading");

    const { status, data } = await getDashboard(selectedPeriod || {});
    page.classList.remove("is-loading");

    if (status === 403) {
      window.location.replace(SITE_HOME); // signed in, but not allowed here
      return;
    }
    if (status !== 200 || !data) {
      $("pageErrorText").textContent = extractErrorMessage(data, "Couldn't load the dashboard. Please try again.");
      pageError.hidden = false;
      return;
    }

    dateRange.setPeriod(parseCalendarDay(data.period.from), parseCalendarDay(data.period.to));
    renderKpis(data.kpis);
    renderBreakdown(data.revenueBreakdown);
    renderOrders(data.recentOrders);
    renderFanRequests(data.latestFanRequests);
    renderLowStock(data.lowStockProducts);
  }

  /* ---------- Sales overview chart ---------- */
  const X_LABEL = {
    Last7Days: (p) => p.date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    Last30Days: (p) => p.date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    Last12Months: (p) => p.date.toLocaleDateString("en-US", { month: "short" }),
  };
  const TIP_TITLE = {
    Last7Days: (p) => formatDate(p.date),
    Last30Days: (p) => formatDate(p.date),
    Last12Months: (p) => p.date.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
  };

  async function loadSales() {
    const range = $("salesRange").value;
    $("salesChart").style.opacity = "0.5";

    const { status, data } = await getSalesOverview(range);
    $("salesChart").style.opacity = "1";

    if (status !== 200 || !data) {
      salesChart.showMessage(extractErrorMessage(data, "Couldn't load the sales chart."));
      return;
    }

    const points = data.points.map((p) => ({ ...p, date: parseCalendarDay(p.date) }));
    if (!points.length) {
      salesChart.showMessage("No sales data for this range.");
      return;
    }
    salesChart.update(points, { xLabel: X_LABEL[range], tooltipTitle: TIP_TITLE[range] });
  }

  /* ---------- wire up ---------- */
  $("ordersBody").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-href]");
    if (tr && tr.dataset.href) {
      window.location.href = tr.dataset.href;
    }
  });

  $("salesRange").addEventListener("change", loadSales);
  $("retryBtn").addEventListener("click", () => {
    loadDashboard();
    loadSales();
  });

  loadDashboard();
  loadSales();
}

/* ---------- go ---------- (kept at the very end so every const above exists first) */
ensureGuardPage("dashboard").then((allowed) => {
  if (allowed) start();
});
