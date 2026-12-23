/**
 * dashboard/js/orders/orders-list.js
 * ------------------------------------------------------
 * Page logic for dashboard/pages/orders.html:
 *   - Lists all orders with server-side pagination & filtering
 *   - Status change dropdown with instant API update
 *   - Order Details Drawer (Items, Custom Prints, Shipping address, Payment, Summary)
 *   - Send Invoice action
 *   - Cancel Order confirmation
 *   - Supports opening directly via query string (?id=123)
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { icon, hydrateIcons } from "../icons.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { orderCaps } from "../permissions.js";
import { toast, confirmDialog, debounce } from "../ui.js";
import {
  esc,
  formatMoney,
  formatNumber,
  formatDate,
  formatDateTime,
  parseUtc,
  thumbHtml,
  orderStatusView,
  humanize,
  resolveImageUrl,
} from "../format.js";
import {
  getOrders,
  getOrderDetails,
  changeOrderState,
  cancelOrder,
  sendOrderInvoice,
  pageOf,
  messageOf,
} from "./orders-api.js";

const $ = (id) => document.getElementById(id);

const ORDER_STATUS_OPTIONS = [
  { value: "Pending", label: "Pending" },
  { value: "Processing", label: "Processing" },
  { value: "Shipped", label: "Shipped" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "NotReceived", label: "Not Received" },
  { value: "ReFunded", label: "Refunded" },
];

import { ENUMS, PAGE_SIZES } from "../products/products-config.js";

function start() {
  initLayout();

  const user = getUserInfo();
  const caps = orderCaps(user?.userRole);

  const state = {
    page: 1,
    pageSize: PAGE_SIZES[0],
    filters: {
      search: "",
      status: "",
      sortByPrice: null,
      sortByPriceDes: null,
    },
    activeOrderId: null,
    activeOrderDetails: null,
  };

  $("pageSize").innerHTML = PAGE_SIZES.map((n) => `<option value="${n}">${n} per page</option>`).join("");

  /* ---------- Rows Rendering ---------- */
  function rowHtml(o) {
    const status = orderStatusView(o.status);
    const num = String(o.orderNumber || o.id).startsWith("#") ? o.orderNumber : `#${o.orderNumber || o.id}`;
    
    let dateDay = "—";
    let dateTime = "";
    if (o.createdAt) {
      const dt = parseUtc(o.createdAt);
      dateDay = formatDate(dt); // e.g. "May 15, 2025"
      dateTime = dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }); // e.g. "10:30 AM"
    }

    const customer = o.customerName || "Customer";
    const email = o.customerEmail || "";

    return `
      <tr>
        <td>
          <div class="order-num-cell">
            <a href="order-details.html?id=${encodeURIComponent(o.id)}" class="order-num-badge" title="View order details">${esc(num)}</a>
          </div>
        </td>
        <td>
          <div class="customer-cell">
            ${thumbHtml(o.customerImageUrl, customer)}
            <div>
              <span class="customer-name">${esc(customer)}</span>
              ${email ? `<span class="customer-email">${esc(email)}</span>` : ""}
            </div>
          </div>
        </td>
        <td>
          <div class="order-date-cell">
            <span class="order-date-day">${esc(dateDay)}</span>
            ${dateTime ? `<span class="order-date-time">${esc(dateTime)}</span>` : ""}
          </div>
        </td>
        <td>
          <span class="items-count-pill">${icon("bag")} ${esc(formatNumber(o.itemsCount || 1))}</span>
        </td>
        <td>
          <span class="badge ${status.cls}">${esc(status.label)}</span>
        </td>
        <td class="order-cell-total">
          ${esc(formatMoney(o.totalAmount))}
        </td>
        <td>
          <div class="row-actions">
            <a href="order-details.html?id=${encodeURIComponent(o.id)}" class="btn btn--sm btn--gold-outline" title="View Order Details">
              ${icon("eye")}<span>Details</span>
            </a>
          </div>
        </td>
      </tr>`;
  }

  function renderPager(total, shownFrom, shownTo) {
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    $("pagerInfo").textContent = total ? `Showing ${shownFrom} to ${shownTo} of ${formatNumber(total)} orders` : "No orders";

    const numbers = new Set([1, pages, state.page - 1, state.page, state.page + 1]);
    const list = [...numbers].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

    let html = `<button type="button" class="pager__btn" data-go="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""} aria-label="Previous page">${icon("chevronLeft")}</button>`;
    list.forEach((n, i) => {
      if (i > 0 && n - list[i - 1] > 1) html += `<span class="pager__gap">…</span>`;
      html += `<button type="button" class="pager__btn ${n === state.page ? "is-active" : ""}" data-go="${n}">${n}</button>`;
    });
    html += `<button type="button" class="pager__btn" data-go="${state.page + 1}" ${state.page >= pages ? "disabled" : ""} aria-label="Next page">${icon("chevronRight")}</button>`;
    $("pagerNav").innerHTML = html;
  }

  /* ---------- Load Orders ---------- */
  async function loadOrders() {
    $("pageError").hidden = true;
    $("ordersBody").innerHTML = `<tr><td colspan="7"><div class="table-state">Loading orders…</div></td></tr>`;

    const result = await getOrders({
      status: state.filters.status,
      search: state.filters.search,
      sortByPrice: state.filters.sortByPrice,
      sortByPriceDes: state.filters.sortByPriceDes,
      pageIndex: state.page,
      pageSize: state.pageSize,
    });

    if (result.status !== 200 || !result.data) {
      $("ordersBody").innerHTML = "";
      $("pagerInfo").textContent = "";
      $("pagerNav").innerHTML = "";
      $("pageErrorText").textContent = messageOf(result, "Couldn't load orders. Please try again.");
      $("pageError").hidden = false;
      return;
    }

    const { items, total } = pageOf(result.data);

    $("ordersBody").innerHTML = items.length
      ? items.map(rowHtml).join("")
      : `<tr><td colspan="7"><div class="table-state">No orders found matching your criteria.</div></td></tr>`;

    const from = items.length ? (state.page - 1) * state.pageSize + 1 : 0;
    renderPager(total, from, from + items.length - 1);
  }

  async function loadKpiStats() {
    try {
      const res = await getOrders({ pageSize: 1000 });
      if (res.status === 200 && res.data) {
        const { items, total } = pageOf(res.data);
        $("kpiTotal").textContent = formatNumber(total);
        const pending = items.filter((o) => String(o.status).toLowerCase() === "pending").length;
        const active = items.filter((o) => ["processing", "shipped"].includes(String(o.status).toLowerCase())).length;
        const delivered = items.filter((o) => String(o.status).toLowerCase() === "delivered").length;

        $("kpiPending").textContent = formatNumber(pending);
        $("kpiActive").textContent = formatNumber(active);
        $("kpiDelivered").textContent = formatNumber(delivered);
      }
    } catch (_) {
      /* ignore background kpi load error */
    }
  }

  /* ---------- Order Details Drawer ---------- */
  async function openOrderDetails(orderId) {
    state.activeOrderId = orderId;
    const backdrop = $("orderDrawerBackdrop");
    const drawerBody = $("drawerBody");
    const title = $("drawerOrderTitle");
    const subtitle = $("drawerOrderSubtitle");

    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    drawerBody.innerHTML = `<div class="table-state">Loading order details…</div>`;

    const res = await getOrderDetails(orderId);
    if (res.status !== 200 || !res.data) {
      drawerBody.innerHTML = `<div class="table-state is-red">Failed to load order #${orderId}.</div>`;
      return;
    }

    const o = res.data;
    state.activeOrderDetails = o;

    const num = String(o.orderNumber).startsWith("#") ? o.orderNumber : `#${o.orderNumber}`;
    title.textContent = `Order ${num}`;
    subtitle.textContent = `Placed on ${formatDateTime(parseUtc(o.createdAt))}`;

    const currentStatus = String(o.status);
    const canChange = caps.changeState && currentStatus !== "Cancelled";
    const canCancel = caps.cancel && currentStatus !== "Cancelled" && currentStatus !== "Delivered";

    $("drawerCancelOrderBtn").style.display = canCancel ? "inline-flex" : "none";

    drawerBody.innerHTML = `
      <!-- Status Control Card -->
      <div class="drawer-card">
        <div class="order-status-bar">
          <div>
            <label style="display:block; font-size:11px; text-transform:uppercase; color:var(--text-dim); margin-bottom:4px;">Current Status</label>
            <span class="badge ${orderStatusView(o.status).cls}" style="font-size:13px; padding:4px 12px;">${esc(orderStatusView(o.status).label)}</span>
          </div>
          ${
            canChange
              ? `
            <div class="status-select-wrap">
              <label for="statusSelect">Change To:</label>
              <select id="statusSelect">
                ${ORDER_STATUS_OPTIONS.map((opt) => `<option value="${opt.value}" ${opt.value.toLowerCase() === currentStatus.toLowerCase() ? "selected" : ""}>${opt.label}</option>`).join("")}
              </select>
              <button type="button" class="btn btn--sm btn--gold" id="updateStatusBtn">Update</button>
            </div>`
              : ""
          }
        </div>
      </div>

      <!-- Customer & Shipping -->
      <div class="drawer-card">
        <h3 class="drawer-card__title">${icon("truck")} Shipping & Delivery Details</h3>
        <div class="info-grid">
          <div class="info-group">
            <label>Customer Name</label>
            <span>${esc(o.customerName)}</span>
          </div>
          <div class="info-group">
            <label>Contact Email</label>
            <span>${esc(o.customerEmail)}</span>
          </div>
          <div class="info-group">
            <label>Phone Number</label>
            <span>${esc(o.shipping?.phoneNumber || "—")}</span>
          </div>
          <div class="info-group">
            <label>Recipient</label>
            <span>${esc(o.shipping?.recipientName || o.customerName)}</span>
          </div>
          <div class="info-group" style="grid-column: 1 / -1;">
            <label>Full Delivery Address</label>
            <span>${esc([o.shipping?.detailedAddress, o.shipping?.area, o.shipping?.governorate, o.shipping?.country].filter(Boolean).join(", ")) || "—"}</span>
          </div>
          ${
            o.shipping?.notes
              ? `
          <div class="info-group" style="grid-column: 1 / -1;">
            <label>Delivery Notes</label>
            <span style="font-style: italic; color: var(--gold);">${esc(o.shipping.notes)}</span>
          </div>`
              : ""
          }
        </div>
      </div>

      <!-- Order Items -->
      <div class="drawer-card">
        <h3 class="drawer-card__title">${icon("bag")} Order Items (${(o.items || []).length})</h3>
        <div class="drawer-items-list">
          ${(o.items || [])
            .map((item) => {
              const img = resolveImageUrl(item.productImageUrl);
              return `
              <div class="drawer-item">
                <img class="drawer-item__thumb" src="${esc(img || "../assets/images/logo.png")}" alt="${esc(item.productName)}" />
                <div class="drawer-item__info">
                  <div class="drawer-item__name">${esc(item.productName)}</div>
                  <div class="drawer-item__specs">
                    Size: <strong>${esc(humanize(item.size))}</strong> · Gender: <strong>${esc(humanize(item.gender))}</strong>
                  </div>
                  ${
                    item.isCustomPrint
                      ? `<div class="drawer-item__custom-print">${icon("shirt")} Custom Print: ${esc(item.printName || "")} #${esc(item.printNumber || "")}</div>`
                      : ""
                  }
                </div>
                <div class="drawer-item__price">
                  <div class="drawer-item__total">${esc(formatMoney(item.totalPrice))}</div>
                  <div class="drawer-item__qty">${item.quantity} × ${esc(formatMoney(item.unitPrice))}</div>
                </div>
              </div>`;
            })
            .join("")}
        </div>
      </div>

      <!-- Financial & Payment Summary -->
      <div class="drawer-card">
        <h3 class="drawer-card__title">${icon("dollar")} Payment & Pricing Breakdown</h3>
        <table class="summary-table">
          <tr>
            <td>Subtotal</td>
            <td>${esc(formatMoney(o.subtotal))}</td>
          </tr>
          <tr>
            <td>Shipping Fee</td>
            <td>${esc(formatMoney(o.shippingCost))}</td>
          </tr>
          ${
            o.hasCoupon && o.couponDiscountAmount
              ? `
          <tr>
            <td>Coupon Discount (${esc(o.couponCode || "Coupon")})</td>
            <td class="discount-text">-${esc(formatMoney(o.couponDiscountAmount))}</td>
          </tr>`
              : ""
          }
          ${
            o.hasLegendCard && o.legendCardPrice
              ? `
          <tr>
            <td>Legend Card Upgrade</td>
            <td>+${esc(formatMoney(o.legendCardPrice))}</td>
          </tr>`
              : ""
          }
          <tr class="total-row">
            <td>Total Paid</td>
            <td>${esc(formatMoney(o.totalAmount))}</td>
          </tr>
        </table>

        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 12px; color: var(--text-muted);">Payment Status</span>
          <span class="badge ${String(o.payment?.status).toLowerCase() === "paid" ? "badge--green" : "badge--orange"}">
            ${esc(humanize(o.payment?.status || "Pending"))}
          </span>
        </div>
      </div>`;

    // Hook up Status update button
    const updateBtn = $("updateStatusBtn");
    if (updateBtn) {
      updateBtn.addEventListener("click", async () => {
        const newStatus = $("statusSelect").value;
        updateBtn.disabled = true;
        updateBtn.textContent = "Updating…";

        const updateRes = await changeOrderState(orderId, newStatus);
        if (updateRes.status === 200) {
          toast("Order status updated successfully!", "success");
          openOrderDetails(orderId);
          loadOrders();
          loadKpiStats();
        } else {
          toast(messageOf(updateRes, "Failed to update order status."), "error");
          updateBtn.disabled = false;
          updateBtn.textContent = "Update";
        }
      });
    }
  }

  function closeOrderDetails() {
    $("orderDrawerBackdrop").classList.remove("is-open");
    $("orderDrawerBackdrop").setAttribute("aria-hidden", "true");
    state.activeOrderId = null;
    state.activeOrderDetails = null;
  }

  /* ---------- Event Listeners ---------- */
  $("closeDrawerBtn").addEventListener("click", closeOrderDetails);
  $("orderDrawerBackdrop").addEventListener("click", (e) => {
    if (e.target === $("orderDrawerBackdrop")) closeOrderDetails();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("orderDrawerBackdrop").classList.contains("is-open")) {
      closeOrderDetails();
    }
  });

  // Table clicks (View details)
  $("ordersBody").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-view-id]");
    if (btn) {
      openOrderDetails(btn.dataset.viewId);
    }
  });

  // Pager clicks
  $("pagerNav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.go);
    loadOrders();
  });

  $("pageSize").addEventListener("change", (e) => {
    state.pageSize = Number(e.target.value);
    state.page = 1;
    loadOrders();
  });

  // Filters
  $("fSearch").addEventListener(
    "input",
    debounce((e) => {
      state.filters.search = e.target.value.trim();
      state.page = 1;
      loadOrders();
    }, 350)
  );

  $("fStatus").addEventListener("change", (e) => {
    state.filters.status = e.target.value;
    state.page = 1;
    loadOrders();
  });

  $("fSort").addEventListener("change", (e) => {
    const val = e.target.value;
    state.filters.sortByPrice = val === "priceAsc" ? true : null;
    state.filters.sortByPriceDes = val === "priceDesc" ? true : null;
    state.page = 1;
    loadOrders();
  });

  $("clearFilters").addEventListener("click", () => {
    $("fSearch").value = "";
    $("fStatus").value = "";
    $("fSort").value = "newest";
    state.filters = { search: "", status: "", sortByPrice: null, sortByPriceDes: null };
    state.page = 1;
    loadOrders();
  });

  $("refreshBtn").addEventListener("click", () => {
    loadOrders();
    loadKpiStats();
    toast("Orders list refreshed", "success");
  });

  // Drawer Footer Actions
  $("drawerCancelOrderBtn").addEventListener("click", async () => {
    if (!state.activeOrderId) return;
    const confirmed = await confirmDialog({
      title: "Cancel Order?",
      message: `Are you sure you want to cancel order #${state.activeOrderDetails?.orderNumber || state.activeOrderId}? This action cannot be undone.`,
      confirmText: "Yes, Cancel Order",
      danger: true,
    });
    if (!confirmed) return;

    const res = await cancelOrder(state.activeOrderId);
    if (res.status === 200) {
      toast("Order has been cancelled.", "success");
      openOrderDetails(state.activeOrderId);
      loadOrders();
      loadKpiStats();
    } else {
      toast(messageOf(res, "Failed to cancel order."), "error");
    }
  });

  $("drawerInvoiceBtn").addEventListener("click", async () => {
    if (!state.activeOrderId) return;
    const btn = $("drawerInvoiceBtn");
    btn.disabled = true;
    btn.innerHTML = `<span>Sending invoice…</span>`;

    const res = await sendOrderInvoice(state.activeOrderId);
    btn.disabled = false;
    btn.innerHTML = `${icon("receipt")}<span>Send Invoice</span>`;

    if (res.status === 200) {
      toast("Invoice sent successfully to customer email!", "success");
    } else {
      toast(messageOf(res, "Failed to send invoice."), "error");
    }
  });

  // Check URL params for direct opening (e.g. from Dashboard Home Recent Orders)
  const params = new URLSearchParams(window.location.search);
  const directId = params.get("id");
  if (directId) {
    window.location.replace(`order-details.html?id=${encodeURIComponent(directId)}`);
    return;
  }

  loadKpiStats();
  loadOrders();
}

if (guardPage("orders")) {
  start();
}
