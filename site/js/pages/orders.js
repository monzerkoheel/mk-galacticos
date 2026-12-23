import { t, isRtl } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, formatMoney, resolveImageUrl } from "../core/utils.js";
import { route, productUrl, authUrl } from "../core/routes.js";
import {
  fetchOrderById,
  fetchUserOrders,
  cancelOrder,
  requestOrderInvoice,
} from "../core/api.js";
import { showToast } from "../components/toast.js";
import { icon } from "../components/icons.js";

const ORDER_STATUS_LIST = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "notreceived",
  "refunded",
];

const PAYMENT_STATUS_LIST = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

const GENDER_LIST = ["men", "women"];
const SIZE_LIST = ["S", "M", "L", "XL", "XXL"];

const CANCEL_WINDOW_HOURS = 8;
const ORDERS_VIEW_KEY = "mk_orders_view";

const LIST_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>';

function readSavedViewMode() {
  try {
    return localStorage.getItem(ORDERS_VIEW_KEY) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

const state = {
  root: null,
  orderId: null,
  order: null,
  orders: [],
  viewMode: readSavedViewMode(),
  confirmCancel: false,
  isCancelling: false,
  isSendingInvoice: false,
};

function normEnum(val, list, fallback = "") {
  if (typeof val === "number" && val >= 0 && val < list.length) {
    return list[val];
  }
  if (typeof val === "string" && val.trim()) {
    return val.trim().toLowerCase();
  }
  return fallback;
}

function normOrderStatus(status) {
  return normEnum(status, ORDER_STATUS_LIST, "pending");
}

function normPaymentStatus(status) {
  return normEnum(status, PAYMENT_STATUS_LIST, "pending");
}

function formatGender(val) {
  const key = normEnum(val, GENDER_LIST, "");
  if (key === "men") return t("catalog.genderMen") || "Men";
  if (key === "women") return t("catalog.genderWomen") || "Women";
  return val != null ? String(val) : "";
}

function formatSize(val) {
  if (typeof val === "number" && val >= 0 && val < SIZE_LIST.length) {
    return SIZE_LIST[val];
  }
  return val != null ? String(val).toUpperCase() : "";
}

function formatDateTime(iso, withTime = true) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const locale = isRtl() ? "ar-EG" : "en-US";
  const opts = withTime
    ? { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
    : { year: "numeric", month: "short", day: "numeric" };
  try {
    return new Intl.DateTimeFormat(locale, opts).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}

function getOrderStatusLabel(statusKey) {
  const map = {
    pending: t("orders.statusPending"),
    processing: t("orders.statusProcessing"),
    shipped: t("orders.statusShipped"),
    delivered: t("orders.statusDelivered"),
    cancelled: t("orders.statusCancelled"),
    notreceived: t("orders.statusNotReceived"),
    refunded: t("orders.statusRefunded"),
  };
  return map[statusKey] || statusKey;
}

function getPaymentStatusLabel(statusKey) {
  const map = {
    pending: t("orders.payPending"),
    paid: t("orders.payPaid"),
    failed: t("orders.payFailed"),
    cancelled: t("orders.payCancelled"),
    refunded: t("orders.payRefunded"),
  };
  return map[statusKey] || statusKey;
}

function canCancelOrder(order) {
  const st = normOrderStatus(order?.status);
  if (st !== "pending" && st !== "processing") return false;
  if (!order?.createdAt) return false;
  const createdMs = new Date(order.createdAt).getTime();
  if (Number.isNaN(createdMs)) return false;
  const hoursElapsed = (Date.now() - createdMs) / 36e5;
  return hoursElapsed < CANCEL_WINDOW_HOURS;
}

function renderLoading() {
  state.root.innerHTML = `
    <div class="ord-skeleton"></div>
    <div class="ord-skeleton" style="height:140px;"></div>
    <div class="ord-skeleton" style="height:260px;"></div>
  `;
}

function renderStateCard({ iconName = "bag", title, desc, actionsHtml }) {
  state.root.innerHTML = `
    <div class="ord-state-box">
      <div class="ord-state-box__icon">${icon(iconName)}</div>
      <h2 class="ord-state-box__title">${esc(title)}</h2>
      <p class="ord-state-box__desc">${esc(desc)}</p>
      <div class="ord-state-box__actions">${actionsHtml}</div>
    </div>
  `;
}

function renderGuest() {
  renderStateCard({
    iconName: "lock",
    title: t("orders.guestTitle"),
    desc: t("orders.guestDesc"),
    actionsHtml: `
      <a href="${esc(authUrl("login.html"))}" class="btn btn--primary">${esc(t("cart.signInBtn"))}</a>
      <a href="${esc(authUrl("register.html"))}" class="btn btn--ghost">${esc(t("cart.createAccount"))}</a>
    `,
  });
}

function renderError(message) {
  renderStateCard({
    iconName: "alertCircle",
    title: t("orders.notFoundTitle"),
    desc: message || t("orders.notFoundDesc"),
    actionsHtml: `
      <a href="${esc(route("orders"))}" class="btn btn--primary">${esc(t("orders.viewMyOrders"))}</a>
      <a href="${esc(route("products"))}" class="btn btn--ghost">${esc(t("orders.continueShopping"))}</a>
    `,
  });
}

function renderOrdersList() {
  const items = state.orders;
  if (!items.length) {
    renderStateCard({
      iconName: "bag",
      title: t("orders.emptyTitle"),
      desc: t("orders.emptyDesc"),
      actionsHtml: `<a href="${esc(route("products"))}" class="btn btn--primary">${esc(t("orders.startShopping"))}</a>`,
    });
    return;
  }

  const isGrid = state.viewMode === "grid";

  state.root.innerHTML = `
    <div class="orders-list-header">
      <header class="orders-page-header" style="margin-bottom:0;">
        <span class="orders-page-header__eyebrow">${esc(t("orders.listEyebrow"))}</span>
        <h1 class="orders-page-header__title">${esc(t("orders.listTitle"))}</h1>
      </header>
      <div class="orders-view-toggle" role="group" aria-label="Orders layout">
        <button type="button" class="orders-view-btn ${!isGrid ? "is-active" : ""}" data-orders-view="list">
          ${LIST_ICON}
          <span>${esc(t("orders.viewList"))}</span>
        </button>
        <button type="button" class="orders-view-btn ${isGrid ? "is-active" : ""}" data-orders-view="grid">
          ${icon("grid")}
          <span>${esc(t("orders.viewGrid"))}</span>
        </button>
      </div>
    </div>
    <div class="orders-list ${isGrid ? "orders-list--grid" : ""}">
      ${items.map((ord) => {
        const st = normOrderStatus(ord.status);
        const ordUrl = `${route("orders")}?id=${encodeURIComponent(ord.id)}`;
        const countLabel = `${ord.itemsCount ?? 0} ${t("orders.itemsUnit")}`;
        return `
          <a href="${esc(ordUrl)}" class="order-row-card">
            <div>
              <div class="order-row-card__top">
                <h2 class="order-row-card__num">${esc(ord.orderNumber || `#${ord.id}`)}</h2>
                <span class="ord-badge ord-badge--${esc(st)}">${esc(getOrderStatusLabel(st))}</span>
              </div>
              <div class="order-row-card__meta">
                <span>${esc(formatDateTime(ord.createdAt, true))}</span>
                <span>•</span>
                <span>${esc(countLabel)}</span>
              </div>
            </div>
            <div class="order-row-card__right">
              <span class="order-row-card__total">${esc(formatMoney(ord.totalAmount))}</span>
              <span class="order-row-card__cta">
                ${esc(t("orders.viewDetails"))} ${icon("arrowRight")}
              </span>
            </div>
          </a>
        `;
      }).join("")}
    </div>
  `;

  state.root.querySelectorAll("[data-orders-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.ordersView === "grid" ? "grid" : "list";
      if (next === state.viewMode) return;
      state.viewMode = next;
      try { localStorage.setItem(ORDERS_VIEW_KEY, next); } catch {}
      renderOrdersList();
    });
  });
}

function renderTracker(order, statusKey) {
  const isTerminalIssue =
    statusKey === "cancelled" || statusKey === "notreceived" || statusKey === "refunded";

  const etaHtml = order.shipping?.deliveredAt
    ? `${esc(t("orders.deliveredOn"))}: <strong>${esc(formatDateTime(order.shipping.deliveredAt, false))}</strong>`
    : order.shipping?.estimatedDeliveryDate && !isTerminalIssue
      ? `${esc(t("orders.estimatedDelivery"))}: <strong>${esc(formatDateTime(order.shipping.estimatedDeliveryDate, false))}</strong>`
      : "";

  if (isTerminalIssue) {
    return `
      <section class="order-tracker-card">
        <div class="order-tracker-head">
          <h2 class="order-tracker-title">${esc(t("orders.trackingTitle"))}</h2>
          ${etaHtml ? `<span class="order-tracker-eta">${etaHtml}</span>` : ""}
        </div>
        <div class="order-terminal-banner">
          ${icon("alertCircle")}
          <span>${esc(getOrderStatusLabel(statusKey))} — ${esc(t("orders.updatedAt"))} ${esc(formatDateTime(order.updatedAt, true))}</span>
        </div>
      </section>
    `;
  }

  const steps = [
    { key: "pending", label: t("orders.stepPlaced"), ico: "check" },
    { key: "processing", label: t("orders.stepProcessing"), ico: "package" },
    { key: "shipped", label: t("orders.stepShipped"), ico: "truck" },
    { key: "delivered", label: t("orders.stepDelivered"), ico: "shield" },
  ];
  const activeIdx = Math.max(0, steps.findIndex((s) => s.key === statusKey));

  return `
    <section class="order-tracker-card">
      <div class="order-tracker-head">
        <h2 class="order-tracker-title">${esc(t("orders.trackingTitle"))}</h2>
        ${etaHtml ? `<span class="order-tracker-eta">${etaHtml}</span>` : ""}
      </div>
      <div class="order-timeline">
        ${steps.map((step, idx) => {
          const isCompleted = idx < activeIdx || (statusKey === "delivered" && idx === activeIdx);
          const isActive = idx === activeIdx && statusKey !== "delivered";
          const cls = isCompleted ? "is-completed" : isActive ? "is-active" : "";
          return `
            <div class="timeline-step ${cls}">
              <div class="timeline-dot">${icon(isCompleted ? "check" : step.ico)}</div>
              <span class="timeline-label">${esc(step.label)}</span>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

function renderOrderItem(item) {
  const imgSrc = resolveImageUrl(item.productImageUrl) || "../../assets/images/logo.png";
  const href = item.productId ? productUrl(item.productId) : null;
  const titleHtml = href
    ? `<a href="${esc(href)}" class="order-item-name">${esc(item.productName)}</a>`
    : `<span class="order-item-name">${esc(item.productName)}</span>`;

  const size = formatSize(item.size);
  const gender = formatGender(item.gender);

  let printText = t("cart.printNone") || "Print: None";
  if (item.isCustomPrint || item.printName || (item.printNumber !== null && item.printNumber !== undefined)) {
    const label = item.isCustomPrint ? (t("cart.customPrint") || "Custom Print") : (t("cart.playerPrint") || "Player Print");
    const details = [
      item.printName ? item.printName : "",
      item.printNumber !== null && item.printNumber !== undefined ? `#${item.printNumber}` : "",
    ].filter(Boolean).join(" ");
    printText = details ? `${label}: ${details}` : label;
  }

  return `
    <div class="order-item-row">
      ${href ? `<a href="${esc(href)}">` : ""}
        <img src="${esc(imgSrc)}" alt="${esc(item.productName)}" class="order-item-img" />
      ${href ? `</a>` : ""}
      <div class="order-item-info">
        ${titleHtml}
        <div class="order-item-meta">
          ${size ? `<span class="order-meta-chip">${esc(t("cart.sizeLabel") || "Size:")} ${esc(size)}</span>` : ""}
          ${gender ? `<span class="order-meta-chip">${esc(gender)}</span>` : ""}
          <span class="order-meta-chip">${esc(t("orders.qty"))}: ${esc(item.quantity)}</span>
        </div>
        <div class="order-item-print-row">
          <span class="order-meta-print">${esc(printText)}</span>
        </div>
      </div>
      <div class="order-item-pricing">
        <div class="order-item-total">${esc(formatMoney(item.totalPrice))}</div>
        <div class="order-item-unit">${esc(formatMoney(item.unitPrice))} × ${esc(item.quantity)}</div>
      </div>
    </div>
  `;
}

function renderOrderDetails() {
  const order = state.order;
  const statusKey = normOrderStatus(order.status);
  const payKey = normPaymentStatus(order.payment?.status);
  const items = Array.isArray(order.items) ? order.items : [];
  const canCancel = canCancelOrder(order);
  const showCancelWindowHint = (statusKey === "pending" || statusKey === "processing") && !canCancel;

  const shippingCostText = Number(order.shippingCost) > 0
    ? formatMoney(order.shippingCost)
    : t("orders.free");

  const ship = order.shipping || {};
  const locationParts = [ship.area, ship.governorate, ship.country].filter(Boolean).join(", ");

  state.root.innerHTML = `
    <div class="orders-topbar">
      <a href="${esc(route("orders"))}" class="orders-back-link">
        ${icon("arrowRight", "ord-arrow-back")}
        <span>${esc(t("orders.backToOrders"))}</span>
      </a>
    </div>

    <header class="orders-page-header">
      <span class="orders-page-header__eyebrow">${esc(t("orders.eyebrow"))}</span>
      <h1 class="orders-page-header__title">${esc(t("orders.pageTitle"))}</h1>
    </header>

    <section class="order-header-card">
      <div class="order-header-top">
        <div>
          <div class="order-num-group">
            <h2 class="order-num">${esc(order.orderNumber || `#${order.id}`)}</h2>
            <span class="ord-badge ord-badge--${esc(statusKey)}">${esc(getOrderStatusLabel(statusKey))}</span>
          </div>
          <div class="order-date-row">
            <span>${esc(t("orders.placedOn"))}: ${esc(formatDateTime(order.createdAt, true))}</span>
          </div>
        </div>
        <div class="order-actions">
          <button type="button" id="btnSendInvoice" class="btn-ord-secondary" ${state.isSendingInvoice ? "disabled" : ""}>
            ${icon("mail")}
            <span>${esc(state.isSendingInvoice ? t("orders.sendingInvoice") : t("orders.emailInvoice"))}</span>
          </button>
          ${canCancel ? `
            <button type="button" id="btnCancelPrompt" class="btn-ord-danger" ${state.isCancelling ? "disabled" : ""}>
              ${icon("x")}
              <span>${esc(t("orders.cancelOrder"))}</span>
            </button>
          ` : ""}
        </div>
      </div>

      ${state.confirmCancel && canCancel ? `
        <div class="order-cancel-confirm">
          <span class="order-cancel-confirm__text">${esc(t("orders.cancelConfirmText"))}</span>
          <div class="order-cancel-confirm__btns">
            <button type="button" id="btnCancelAbort" class="btn-ord-secondary" ${state.isCancelling ? "disabled" : ""}>${esc(t("orders.keepOrder"))}</button>
            <button type="button" id="btnCancelExecute" class="btn-ord-danger-solid" ${state.isCancelling ? "disabled" : ""}>
              ${esc(state.isCancelling ? t("orders.cancelling") : t("orders.confirmCancelBtn"))}
            </button>
          </div>
        </div>
      ` : ""}

      ${showCancelWindowHint ? `<div class="order-cancel-note">${esc(t("orders.cancelExpiredHint"))}</div>` : ""}
    </section>

    ${renderTracker(order, statusKey)}

    <div class="order-grid-layout">
      <section class="ord-card">
        <h3 class="ord-card__title">
          <span>${esc(t("orders.itemsTitle"))}</span>
          <span class="ord-card__count">${items.length} ${esc(t("orders.itemsUnit"))}</span>
        </h3>
        <div>
          ${items.map(renderOrderItem).join("")}
        </div>
      </section>

      <div>
        <section class="ord-card">
          <h3 class="ord-card__title">${esc(t("orders.summaryTitle"))}</h3>
          <div class="ord-kv-list">
            <div class="ord-kv-row">
              <span class="ord-kv-row__label">${esc(t("orders.subtotal"))}</span>
              <span class="ord-kv-row__val">${esc(formatMoney(order.subtotal))}</span>
            </div>
            ${order.hasLegendCard && Number(order.legendCardPrice) > 0 ? `
              <div class="ord-kv-row">
                <span class="ord-kv-row__label">${esc(t("orders.legendCard"))}</span>
                <span class="ord-kv-row__val">+ ${esc(formatMoney(order.legendCardPrice))}</span>
              </div>
            ` : ""}
            <div class="ord-kv-row">
              <span class="ord-kv-row__label">${esc(t("orders.shippingCost"))}</span>
              <span class="ord-kv-row__val">${esc(shippingCostText)}</span>
            </div>
            ${Number(order.discountAmount) > 0 ? `
              <div class="ord-kv-row ord-kv-row--discount">
                <span class="ord-kv-row__label">${esc(t("orders.discount"))}</span>
                <span class="ord-kv-row__val">- ${esc(formatMoney(order.discountAmount))}</span>
              </div>
            ` : ""}
            ${order.hasCoupon && Number(order.couponDiscountAmount) > 0 ? `
              <div class="ord-kv-row ord-kv-row--discount">
                <span class="ord-kv-row__label">${esc(t("orders.coupon"))}${order.couponCode ? ` (${esc(order.couponCode)})` : ""}</span>
                <span class="ord-kv-row__val">- ${esc(formatMoney(order.couponDiscountAmount))}</span>
              </div>
            ` : ""}
            <div class="ord-kv-row ord-kv-row--total">
              <span class="ord-kv-row__label">${esc(t("orders.total"))}</span>
              <span class="ord-kv-row__val">${esc(formatMoney(order.totalAmount))}</span>
            </div>
          </div>
        </section>

        <section class="ord-card">
          <h3 class="ord-card__title">${esc(t("orders.shippingTitle"))}</h3>
          <div class="ord-addr-block">
            <div class="ord-addr-name">${esc(ship.recipientName || order.customerName || "—")}</div>
            ${ship.detailedAddress ? `<div>${esc(ship.detailedAddress)}</div>` : ""}
            ${locationParts ? `<div>${esc(locationParts)}</div>` : ""}
            ${ship.phoneNumber ? `<div>${esc(t("orders.phone"))}: ${esc(ship.phoneNumber)}</div>` : ""}
            ${ship.notes ? `<div class="ord-addr-note">${esc(t("orders.notes"))}: ${esc(ship.notes)}</div>` : ""}
          </div>
        </section>

        <section class="ord-card">
          <h3 class="ord-card__title">
            <span>${esc(t("orders.paymentTitle"))}</span>
            <span class="ord-badge ord-badge--${esc(payKey)}">${esc(getPaymentStatusLabel(payKey))}</span>
          </h3>
          <div class="ord-kv-list">
            <div class="ord-kv-row">
              <span class="ord-kv-row__label">${esc(t("orders.paymentAmount"))}</span>
              <span class="ord-kv-row__val">${esc(formatMoney(order.payment?.amount ?? order.totalAmount))}</span>
            </div>
            ${order.payment?.paidAt ? `
              <div class="ord-kv-row">
                <span class="ord-kv-row__label">${esc(t("orders.paidAt"))}</span>
                <span class="ord-kv-row__val">${esc(formatDateTime(order.payment.paidAt, true))}</span>
              </div>
            ` : ""}
          </div>
        </section>
      </div>
    </div>
  `;

  bindDetailsEvents();
}

function bindDetailsEvents() {
  document.getElementById("btnSendInvoice")?.addEventListener("click", handleSendInvoice);
  document.getElementById("btnCancelPrompt")?.addEventListener("click", () => {
    state.confirmCancel = true;
    renderOrderDetails();
  });
  document.getElementById("btnCancelAbort")?.addEventListener("click", () => {
    state.confirmCancel = false;
    renderOrderDetails();
  });
  document.getElementById("btnCancelExecute")?.addEventListener("click", handleCancelOrder);
}

async function handleSendInvoice() {
  if (state.isSendingInvoice || !state.orderId) return;
  state.isSendingInvoice = true;
  renderOrderDetails();

  const res = await requestOrderInvoice(state.orderId);
  state.isSendingInvoice = false;

  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  if (res.ok) {
    showToast(res.data?.message || t("orders.invoiceSent"), "success");
  } else {
    showToast(res.data?.message || res.data?.Message || t("orders.invoiceError"), "error");
  }
  renderOrderDetails();
}

async function handleCancelOrder() {
  if (state.isCancelling || !state.orderId) return;
  state.isCancelling = true;
  renderOrderDetails();

  const res = await cancelOrder(state.orderId);
  state.isCancelling = false;

  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  if (res.ok) {
    state.confirmCancel = false;
    showToast(res.data?.message || t("orders.cancelSuccess"), "success");
    await loadOrderDetails(state.orderId);
  } else {
    showToast(res.data?.message || res.data?.Message || t("orders.cancelError"), "error");
    renderOrderDetails();
  }
}

async function loadOrderDetails(orderId) {
  renderLoading();
  const res = await fetchOrderById(orderId);
  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }
  if (!res.ok || !res.data) {
    renderError(res.data?.message || res.data?.Message || t("orders.notFoundDesc"));
    return;
  }
  state.order = res.data;
  renderOrderDetails();
}

async function loadOrdersList() {
  renderLoading();
  const res = await fetchUserOrders({ page: 1, pageSize: 30 });
  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }
  if (!res.ok) {
    renderError(res.data?.message || res.data?.Message || t("orders.notFoundDesc"));
    return;
  }
  const list = Array.isArray(res.data?.items)
    ? res.data.items
    : Array.isArray(res.data?.data)
      ? res.data.data
      : Array.isArray(res.data)
        ? res.data
        : [];
  state.orders = list;
  renderOrdersList();
}

export async function initOrdersPage() {
  state.root = document.getElementById("order-main-container");
  if (!state.root) return;

  if (!isSignedIn()) {
    renderGuest();
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const rawId = params.get("id");
  const parsedId = rawId ? Number(rawId) : null;

  if (rawId && (!Number.isInteger(parsedId) || parsedId <= 0)) {
    renderError(t("orders.notFoundDesc"));
    return;
  }

  state.orderId = parsedId;
  if (parsedId) {
    await loadOrderDetails(parsedId);
  } else {
    await loadOrdersList();
  }
}
