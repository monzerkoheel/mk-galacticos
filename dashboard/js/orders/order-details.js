/**
 * dashboard/js/orders/order-details.js
 * ------------------------------------------------------
 * Dedicated Page Logic for dashboard/pages/order-details.html:
 *   - Comprehensive order inspection with deep linking to products
 *   - Legend Card showcase
 *   - Real-time status update & audit log timeline
 *   - Send invoice & cancel order actions
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { icon, hydrateIcons } from "../icons.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { orderCaps } from "../permissions.js";
import { toast, confirmDialog } from "../ui.js";
import {
  esc,
  formatMoney,
  formatNumber,
  formatDate,
  formatDateTime,
  parseUtc,
  orderStatusView,
  resolveImageUrl,
  thumbHtml,
} from "../format.js";
import {
  getOrderDetails,
  changeOrderState,
  cancelOrder,
  sendOrderInvoice,
  getOrderAuditLogs,
  getAllLegendCards,
  getActiveShippingMethods,
  getAvailablePaymentMethods,
  messageOf,
  pageOf,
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

function showNotice(msg, type = "error") {
  const el = $("pageNotice");
  if (!el) return;
  el.className = `notice notice--${type}`;
  el.textContent = msg;
  el.hidden = false;
}

function hideNotice() {
  const el = $("pageNotice");
  if (el) el.hidden = true;
}

async function start() {
  initLayout();

  const user = getUserInfo();
  const caps = orderCaps(user?.userRole);

  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("id");

  if (!orderId) {
    showNotice("No Order ID specified. Redirecting to orders list…", "error");
    setTimeout(() => {
      window.location.href = "orders.html";
    }, 1500);
    return;
  }

  let orderData = null;
  let shippingMethodsCache = [];
  let paymentMethodsCache = [];

  async function loadAuxiliaryData() {
    try {
      const [shipRes, payRes] = await Promise.all([
        getActiveShippingMethods(),
        getAvailablePaymentMethods(),
      ]);
      if (shipRes.status === 200 && Array.isArray(shipRes.data)) {
        shippingMethodsCache = shipRes.data;
      }
      if (payRes.status === 200 && Array.isArray(payRes.data)) {
        paymentMethodsCache = payRes.data;
      }
    } catch (_) {}
  }

  async function loadDetails() {
    hideNotice();
    $("orderLoading").hidden = false;
    $("orderContent").hidden = true;

    const result = await getOrderDetails(orderId);
    $("orderLoading").hidden = true;

    if (result.status !== 200 || !result.data) {
      showNotice(messageOf(result, "Couldn't load order details. Please verify the order exists."), "error");
      return;
    }

    orderData = result.data;
    renderOrder(orderData);
    $("orderContent").hidden = false;

    // Load audit logs if allowed or show restricted placeholder
    if (caps.auditLogs) {
      loadAuditLogs();
    } else {
      showRestrictedAuditNotice();
    }
  }

  function renderOrder(o) {
    const num = String(o.orderNumber || o.id).startsWith("#") ? o.orderNumber : `#${o.orderNumber || o.id}`;
    $("orderTitle").textContent = `Order ${num}`;

    // Subtitle date
    if (o.createdAt) {
      const dt = parseUtc(o.createdAt);
      const day = formatDate(dt);
      const time = dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
      $("orderSubtitle").textContent = `Placed on ${day} at ${time}`;
    }

    // Status Badge in topbar
    const status = orderStatusView(o.status);
    const badge = $("orderStatusBadge");
    badge.className = `order-badge-status badge ${status.cls}`;
    badge.textContent = status.label;
    badge.hidden = false;

    // Current State in Status Card
    $("currentStatusText").innerHTML = `<span class="badge ${status.cls}">${esc(status.label)}</span>`;

    // Topbar Actions
    $("sendInvoiceBtn").disabled = !caps.invoice;
    $("cancelOrderBtn").disabled = !caps.cancel || ["cancelled", "delivered"].includes(String(o.status).toLowerCase());

    // Status Changer
    if (caps.changeState) {
      $("statusSelect").innerHTML = ORDER_STATUS_OPTIONS.map(
        (opt) => `<option value="${opt.value}" ${opt.value.toLowerCase() === String(o.status).toLowerCase() ? "selected" : ""}>${opt.label}</option>`
      ).join("");
      $("statusControlsWrap").hidden = false;
    } else {
      $("statusControlsWrap").hidden = true;
    }

    // Render Items
    const items = o.items || [];
    $("itemsCount").textContent = items.length;
    $("itemsTableBody").innerHTML = items.length
      ? items.map(renderItemRow).join("")
      : `<tr><td colspan="5"><div class="table-state">No items in this order.</div></td></tr>`;

    // Legend Card Showcase
    renderLegendCard(o);

    // Financial Summary
    $("subtotalVal").textContent = formatMoney(o.subtotal);
    $("shippingVal").textContent = Number(o.shippingCost) > 0 ? formatMoney(o.shippingCost) : "Free Shipping";

    if (o.hasCoupon && (Number(o.couponDiscountAmount) > 0 || o.couponCode)) {
      $("couponRow").hidden = false;
      const discount = Number(o.couponDiscountAmount || o.discountAmount || 0);
      $("couponVal").textContent = `-${formatMoney(discount)} ${o.couponCode ? `(${esc(o.couponCode)})` : ""}`;
    } else {
      $("couponRow").hidden = true;
    }

    if (o.hasLegendCard) {
      $("legendCardRow").hidden = false;
      const cardPrice = Number(o.legendCardPrice || 0);
      $("legendCardVal").textContent = cardPrice > 0 ? `+${formatMoney(cardPrice)}` : "Included (Bonus)";
    } else {
      $("legendCardRow").hidden = true;
    }

    $("totalVal").textContent = formatMoney(o.totalAmount);

    // Customer
    const name = o.customerName || "Customer";
    $("customerName").textContent = name;
    $("customerAvatarWrap").innerHTML = thumbHtml(o.customerImageUrl, name, { large: true });
    $("customerEmail").textContent = o.customerEmail || "—";
    $("customerEmail").href = o.customerEmail ? `mailto:${esc(o.customerEmail)}` : "#";
    $("customerPhone").textContent = o.shipping?.phoneNumber || "—";

    // Shipping & Delivery
    const s = o.shipping || {};
    let shipMethod = s.shippingMethodName;
    if (!shipMethod && shippingMethodsCache.length) {
      const matched = (s.shippingMethodId && shippingMethodsCache.find((m) => m.id === s.shippingMethodId))
        || shippingMethodsCache.find((m) => Number(m.price) === Number(o.shippingCost));
      if (matched) shipMethod = matched.name;
    }
    $("shippingMethodVal").textContent = shipMethod || (Number(o.shippingCost) > 0 ? "Standard Shipping" : "Standard Delivery");
    $("shippingRecipient").textContent = s.recipientName || o.customerName || "—";
    const locParts = [s.area, s.governorate, s.country].filter(Boolean);
    $("shippingLocation").textContent = locParts.length ? locParts.join(", ") : "—";
    $("shippingAddress").textContent = s.detailedAddress || "—";
    $("shippingEstimated").textContent = s.estimatedDeliveryDate ? formatDate(parseUtc(s.estimatedDeliveryDate)) : "Standard Delivery";

    if (s.deliveredAt) {
      $("deliveredRow").hidden = false;
      $("shippingDelivered").textContent = formatDateTime(parseUtc(s.deliveredAt));
    } else {
      $("deliveredRow").hidden = true;
    }

    if (s.notes) {
      $("shippingNotesWrap").hidden = false;
      $("shippingNotesText").textContent = s.notes;
    } else {
      $("shippingNotesWrap").hidden = true;
    }

    // Payment Details
    const p = o.payment || {};
    let payMethod = p.paymentMethodName;
    if (!payMethod && paymentMethodsCache.length) {
      const matched = (p.paymentMethodId && paymentMethodsCache.find((m) => m.id === p.paymentMethodId))
        || (p.transactionId ? paymentMethodsCache.find((m) => m.name.toLowerCase().includes("visa")) : null)
        || paymentMethodsCache.find((m) => m.name.toLowerCase().includes("cash"));
      if (matched) payMethod = matched.name;
    }
    $("paymentMethodVal").textContent = payMethod || (p.transactionId ? "Visa / Mastercard" : "Cash on Delivery");
    const payStatus = String(p.status || "Pending");
    const payStatusCls = payStatus.toLowerCase() === "success" || payStatus.toLowerCase() === "paid" ? "badge--green" : "badge--amber";
    $("paymentStatusVal").innerHTML = `<span class="badge ${payStatusCls}">${esc(payStatus)}</span>`;
    $("paymentAmountVal").textContent = formatMoney(p.amount || o.totalAmount);
    $("paymentDateVal").textContent = p.paidAt ? formatDateTime(parseUtc(p.paidAt)) : "—";

    hydrateIcons();
  }

  function renderItemRow(item) {
    const imgUrl = resolveImageUrl(item.productImageUrl);
    const prodLink = item.productId ? `product-edit.html?id=${encodeURIComponent(item.productId)}` : null;

    const titleHtml = prodLink
      ? `<a href="${prodLink}" class="order-item-name" title="Click to view & edit product in store">
           <span>${esc(item.productName)}</span>
           <span data-icon="external" class="order-item-link-icon"></span>
         </a>`
      : `<span class="order-item-name">${esc(item.productName)}</span>`;

    const thumbHtml = prodLink
      ? `<a href="${prodLink}" title="View product"><img src="${esc(imgUrl || "../assets/images/logo.png")}" alt="${esc(item.productName)}" class="order-item-thumb" /></a>`
      : `<img src="${esc(imgUrl || "../assets/images/logo.png")}" alt="${esc(item.productName)}" class="order-item-thumb" />`;

    const customPrintHtml = item.isCustomPrint
      ? `<div class="custom-print-box">
           <span data-icon="shirt"></span>
           ${item.printNumber !== null && item.printNumber !== undefined ? `<span class="custom-print-number">#${esc(item.printNumber)}</span>` : ""}
           <span class="custom-print-name">${esc(item.printName || "CUSTOM")}</span>
         </div>`
      : "";

    return `
      <tr>
        <td>
          <div class="order-item-info">
            ${thumbHtml}
            <div class="order-item-meta">
              ${titleHtml}
              ${customPrintHtml}
            </div>
          </div>
        </td>
        <td>
          <div class="order-item-tags">
            ${item.gender !== undefined && item.gender !== null ? `<span class="order-tag">${esc(item.gender)}</span>` : ""}
            ${item.size !== undefined && item.size !== null ? `<span class="order-tag">${esc(item.size)}</span>` : ""}
          </div>
        </td>
        <td style="text-align: right; color: var(--text-muted); font-size: 13px;">
          ${esc(formatMoney(item.unitPrice))}
        </td>
        <td style="text-align: center; font-weight: 600;">
          ${esc(item.quantity)}
        </td>
        <td style="text-align: right; font-weight: 700; color: var(--gold);">
          ${esc(formatMoney(item.totalPrice))}
        </td>
      </tr>`;
  }

  async function renderLegendCard(order) {
    if (!order.hasLegendCard) {
      $("legendCardSection").hidden = true;
      return;
    }

    $("legendCardSection").hidden = false;

    // Price badge
    const price = Number(order.legendCardPrice || 0);
    $("legendCardPriceBadge").textContent = price > 0 ? `${formatMoney(price)}` : "Included in Order";

    // Try to obtain the Legend Card details if available
    let cardName = order.legendCardName || order.legendCard?.name || null;
    let cardImg = order.legendCardImageUrl || order.legendCard?.imageUrl || null;

    if (!cardName) {
      try {
        const cardsRes = await getAllLegendCards();
        if (cardsRes.status === 200 && Array.isArray(cardsRes.data)) {
          const cards = cardsRes.data;
          // Match by id or price or fallback to first
          const matched = (order.legendCardId && cards.find((c) => c.id === order.legendCardId))
            || cards.find((c) => Number(c.price) === price)
            || cards[0];

          if (matched) {
            cardName = matched.name;
            cardImg = resolveImageUrl(matched.imageUrl);
          }
        }
      } catch (_) {
        // Fallback silently
      }
    }

    $("legendCardName").textContent = cardName ? `${cardName} — Legend Card` : "MK Galácticos Legend Card";
    const imgEl = $("legendCardImg");
    let retried = false;
    imgEl.onerror = () => {
      if (!retried) {
        retried = true;
        if (imgEl.src.endsWith(".png")) {
          imgEl.src = imgEl.src.replace(/\.png$/, ".jpg");
          return;
        } else if (imgEl.src.endsWith(".jpg")) {
          imgEl.src = imgEl.src.replace(/\.jpg$/, ".png");
          return;
        }
      }
      imgEl.onerror = null;
      imgEl.src = "../assets/images/logo.png";
    };
    if (cardImg) {
      imgEl.src = cardImg;
    }
  }

  function showRestrictedAuditNotice() {
    $("auditLogsSection").hidden = false;
    $("auditTimeline").innerHTML = `
      <div class="audit-restricted-box">
        <div class="audit-restricted-icon">${icon("alert")}</div>
        <div class="audit-restricted-text">
          <div class="audit-restricted-title">Manager Access Required</div>
          <div class="audit-restricted-desc">Order activity history and audit logs are restricted to Managers & Administrators.</div>
        </div>
      </div>`;
    hydrateIcons();
  }

  async function loadAuditLogs() {
    const listEl = $("auditTimeline");
    const res = await getOrderAuditLogs(orderId, { pageIndex: 1, pageSize: 20 });
    if (res.status === 403) {
      showRestrictedAuditNotice();
      return;
    }
    if (res.status !== 200 || !res.data) {
      listEl.innerHTML = `<div class="table-state" style="padding: 12px 0;">No audit records available.</div>`;
      return;
    }

    const { items } = pageOf(res.data);
    if (!items.length) {
      listEl.innerHTML = `<div class="table-state" style="padding: 12px 0;">No recorded changes for this order yet.</div>`;
      return;
    }

    listEl.innerHTML = items
      .map((log) => {
        const time = log.createdAt || log.timestamp;
        const formatted = time ? formatDateTime(parseUtc(time)) : "—";
        const actorName = log.userFullName || log.userName || log.userEmail || "System";
        const roleBadge = log.userRole
          ? ` <span class="order-tag" style="font-size:10px;text-transform:uppercase;color:var(--gold);border-color:rgba(212,175,55,0.3);">${esc(log.userRole)}</span>`
          : "";
        const action = log.action || "Update";

        let details = "";
        try {
          const nv = typeof log.newValues === "string" ? JSON.parse(log.newValues) : log.newValues;
          const ov = typeof log.oldValues === "string" ? JSON.parse(log.oldValues) : log.oldValues;

          if (String(action).toLowerCase() === "create") {
            const initialStatus = nv?.Status || "Pending";
            const initialTotal = nv?.TotalAmount !== undefined ? formatMoney(nv.TotalAmount) : "";
            details = `<div>Order initialized with status: <strong style="color:var(--gold);">${esc(initialStatus)}</strong>${initialTotal ? ` &bull; Total: <strong>${esc(initialTotal)}</strong>` : ""}</div>`;
          } else if (nv || ov) {
            const IGNORED = ["updatedat", "id", "createdat", "userid", "usercouponid"];
            const keys = Object.keys(nv || ov || {}).filter((k) => !IGNORED.includes(k.toLowerCase()));
            if (keys.length) {
              details = keys
                .map((k) => {
                  const oldVal = ov?.[k] !== undefined && ov?.[k] !== null && ov?.[k] !== "" ? ov[k] : "—";
                  const newVal = nv?.[k] !== undefined && nv?.[k] !== null && nv?.[k] !== "" ? nv[k] : "—";
                  return `<div><strong>${esc(humanize(k))}</strong>: <span>${esc(String(oldVal))}</span> &rarr; <span style="color:var(--gold);font-weight:600;">${esc(String(newVal))}</span></div>`;
                })
                .join("");
            }
          }
        } catch (_) {
          details = esc(String(log.newValues || log.description || ""));
        }

        return `
          <div class="timeline-item">
            <div class="timeline-dot">${icon("check")}</div>
            <div class="timeline-content">
              <div class="timeline-action">
                ${esc(action)} &bull; <strong style="color:var(--text);">${esc(actorName)}</strong>${roleBadge}
              </div>
              <div class="timeline-meta">${esc(formatted)}</div>
              ${details ? `<div class="timeline-details">${details}</div>` : ""}
            </div>
          </div>`;
      })
      .join("");

    hydrateIcons();
  }

  // Update Status Event
  $("updateStatusBtn").addEventListener("click", async () => {
    const newStatus = $("statusSelect").value;
    const btn = $("updateStatusBtn");
    btn.disabled = true;
    btn.textContent = "Updating…";

    const res = await changeOrderState(orderId, newStatus);
    btn.disabled = false;
    btn.textContent = "Update";

    if (res.status === 200) {
      toast("Order status successfully updated!", "success");
      loadDetails();
    } else {
      toast(messageOf(res, "Failed to update order status."), "error");
    }
  });

  // Send Invoice Event
  $("sendInvoiceBtn").addEventListener("click", async () => {
    const btn = $("sendInvoiceBtn");
    btn.disabled = true;
    btn.innerHTML = `<span>Sending invoice…</span>`;

    const res = await sendOrderInvoice(orderId);
    btn.disabled = false;
    btn.innerHTML = `${icon("receipt")}<span>Send Invoice</span>`;

    if (res.status === 200) {
      toast("Invoice sent successfully to customer email!", "success");
    } else {
      toast(messageOf(res, "Failed to send invoice."), "error");
    }
  });

  // Cancel Order Event
  $("cancelOrderBtn").addEventListener("click", async () => {
    const num = orderData?.orderNumber || orderId;
    const confirmed = await confirmDialog({
      title: "Cancel Order?",
      message: `Are you sure you want to cancel order #${num}? This action cannot be reversed.`,
      confirmText: "Yes, Cancel Order",
      danger: true,
    });
    if (!confirmed) return;

    const res = await cancelOrder(orderId);
    if (res.status === 200) {
      toast("Order has been cancelled.", "success");
      loadDetails();
    } else {
      toast(messageOf(res, "Failed to cancel order."), "error");
    }
  });

  // Initial load: auxiliary data + order details
  await loadAuxiliaryData();
  loadDetails();
}

if (guardPage("orders")) {
  start();
}
