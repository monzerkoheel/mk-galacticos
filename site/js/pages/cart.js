/**
 * site/js/pages/cart.js
 * ------------------------------------------------------
 * Shopping Bag Controller.
 * Connects directly to the real backend Cart & Coupon endpoints:
 *   GET    /api/UserInformation/user-cart
 *   PUT    /api/Products/cart-item/{id}/quantity
 *   DELETE /api/Products/cart-item/{id}
 *   GET    /api/UserInformation/user-coupons
 * ------------------------------------------------------
 */

import { fetchCart, updateCartItemQuantity, removeCartItem, fetchUserCoupons } from "../core/api.js";
import { t, isRtl } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, formatMoney, resolveImageUrl, formatNumber } from "../core/utils.js";
import { route, productUrl, authUrl } from "../core/routes.js";
import { showToast } from "../components/toast.js";

const COUPON_SESSION_KEY = "mk_checkout_coupon";
const PRODUCT_SIZES = ["S", "M", "L", "XL", "XXL"];

const state = {
  items: [],
  availableCoupons: [],
  appliedCoupon: null,
  busyItemIds: new Set(),
};

export async function initCartPage() {
  restoreSavedCoupon();
  await loadCartPage();
}

function restoreSavedCoupon() {
  try {
    const raw = sessionStorage.getItem(COUPON_SESSION_KEY);
    if (raw) state.appliedCoupon = JSON.parse(raw);
  } catch {
    state.appliedCoupon = null;
  }
}

function saveCouponSession(coupon) {
  try {
    if (coupon) sessionStorage.setItem(COUPON_SESSION_KEY, JSON.stringify(coupon));
    else sessionStorage.removeItem(COUPON_SESSION_KEY);
  } catch {}
}

async function loadCartPage() {
  const container = document.getElementById("cart-content-container");
  if (!container) return;

  if (!isSignedIn()) {
    updateItemsBadge(0);
    renderGuestState(container);
    return;
  }

  container.innerHTML = `<div class="cart-state-box"><div class="spinner"></div></div>`;

  const [cartRes, couponsRes] = await Promise.all([
    fetchCart(),
    fetchUserCoupons({ isUsed: false, pageSize: 20 }).catch(() => null),
  ]);

  if (cartRes.status === 401) {
    renderGuestState(container);
    return;
  }

  if (!cartRes.ok) {
    renderErrorState(container, cartRes.data?.message || t("cart.loadError"));
    return;
  }

  state.items = Array.isArray(cartRes.data) ? cartRes.data : [];

  const now = Date.now();
  const rawCoupons = Array.isArray(couponsRes?.data?.data) ? couponsRes.data.data : [];
  state.availableCoupons = rawCoupons.filter(
    (c) => !c.isUsed && (!c.expirationDate || new Date(c.expirationDate).getTime() > now)
  );

  // Sync saved coupon with live user coupons if possible
  if (state.appliedCoupon && state.availableCoupons.length > 0) {
    const freshMatch = state.availableCoupons.find(
      (c) => String(c.code || "").toLowerCase() === String(state.appliedCoupon.code || "").toLowerCase()
    );
    if (freshMatch) {
      state.appliedCoupon = freshMatch;
      saveCouponSession(freshMatch);
    } else {
      state.appliedCoupon = null;
      saveCouponSession(null);
    }
  }

  renderCart();
}

function renderGuestState(container) {
  container.innerHTML = `
    <div class="cart-state-box">
      <div class="cart-state-box__icon">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
      </div>
      <h2>${esc(t("cart.guestTitle"))}</h2>
      <p>${esc(t("cart.guestDesc"))}</p>
      <div class="cart-state-box__actions">
        <a href="${esc(authUrl("login.html"))}" class="btn">${esc(t("cart.signInBtn"))}</a>
        <a href="${esc(authUrl("signup.html"))}" class="btn btn--ghost">${esc(t("cart.createAccount"))}</a>
      </div>
    </div>
  `;
}

function renderErrorState(container, msg) {
  container.innerHTML = `
    <div class="cart-state-box">
      <h2>${esc(t("common.loadError"))}</h2>
      <p>${esc(msg)}</p>
      <div class="cart-state-box__actions">
        <button type="button" class="btn" id="cart-retry-btn">${esc(t("cart.retryBtn"))}</button>
      </div>
    </div>
  `;
  container.querySelector("#cart-retry-btn")?.addEventListener("click", loadCartPage);
}

function updateItemsBadge(totalQty) {
  const badge = document.getElementById("cart-items-count-badge");
  if (!badge) return;
  if (totalQty > 0) {
    badge.textContent = t("cart.itemsLabel", { n: formatNumber(totalQty) });
    badge.hidden = false;
  } else {
    badge.hidden = true;
  }
}

function getUnitPrice(item) {
  const price = Number(item.productPrice) || 0;
  const sale = Number(item.productSalePrice) || 0;
  return sale > 0 && sale < price ? sale : price;
}

function formatSize(size) {
  if (typeof size === "number") return PRODUCT_SIZES[size] || "M";
  return String(size || "M").toUpperCase();
}

function formatGender(gender) {
  if (gender === 1 || String(gender).toLowerCase() === "women") return t("cart.women");
  return t("cart.men");
}

function formatPrintTag(item) {
  const pt = item.printType;
  const isCustom = pt === "Custom" || pt === 2;
  const isPlayers = pt === "Players" || pt === 1;
  if (!isCustom && !isPlayers) {
    return t("cart.printNone");
  }

  const label = isCustom ? t("cart.customPrint") : t("cart.playerPrint");
  const rawName = item.customPrintName ?? item.playerPrintName ?? item.printName ?? item.productPrintName;
  const rawNum = item.customPrintNumber ?? item.playerPrintNumber ?? item.printNumber ?? item.productPrintNumber;
  const name = rawName ? String(rawName).trim() : "";
  const num = rawNum !== null && rawNum !== undefined && rawNum !== "" ? `#${rawNum}` : "";
  const extra = [name, num].filter(Boolean).join(" ");
  return extra ? `${label}: ${extra}` : label;
}

function computeCouponDiscount(coupon, subtotal) {
  if (!coupon || subtotal <= 0) return { amount: 0, label: "" };
  if (coupon.minimumOrderAmount && subtotal < Number(coupon.minimumOrderAmount)) {
    return { amount: 0, label: "" };
  }

  const type = String(coupon.couponType || "").toLowerCase();
  if (type === "freeshipping" || coupon.couponType === 2) {
    return { amount: 0, label: t("cart.couponFreeShipping") };
  }
  if (type === "freeshippingupgrade" || coupon.couponType === 3) {
    return { amount: 0, label: t("cart.couponShippingUpgrade") };
  }
  if (type === "fixedamount" || coupon.couponType === 0 || (coupon.discountAmount && !coupon.discountPercentage)) {
    const disc = Math.min(subtotal, Number(coupon.discountAmount) || 0);
    return { amount: disc, label: `-${formatMoney(disc)}` };
  }
  if (type === "percentage" || coupon.couponType === 1 || coupon.discountPercentage) {
    let disc = subtotal * ((Number(coupon.discountPercentage) || 0) / 100);
    if (coupon.maximumDiscountAmount) {
      disc = Math.min(disc, Number(coupon.maximumDiscountAmount));
    }
    return { amount: disc, label: `-${formatMoney(disc)}` };
  }
  return { amount: 0, label: "" };
}

function renderCart() {
  const container = document.getElementById("cart-content-container");
  if (!container) return;

  const totalQty = state.items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
  updateItemsBadge(totalQty);

  if (state.items.length === 0) {
    container.innerHTML = `
      <div class="cart-state-box">
        <div class="cart-state-box__icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
        </div>
        <h2>${esc(t("cart.emptyTitle"))}</h2>
        <p>${esc(t("cart.emptyDesc"))}</p>
        <div class="cart-state-box__actions">
          <a href="${esc(route("products"))}" class="btn">${esc(t("cart.exploreBtn"))}</a>
        </div>
      </div>
    `;
    return;
  }

  const subtotal = state.items.reduce((sum, item) => sum + getUnitPrice(item) * (Number(item.quantity) || 1), 0);
  const couponPreview = computeCouponDiscount(state.appliedCoupon, subtotal);
  const estimatedTotal = Math.max(0, subtotal - couponPreview.amount);
  const arrowBack = isRtl() ? "&rarr;" : "&larr;";

  const availableCouponsHtml =
    state.availableCoupons.length > 0
      ? `<div class="coupon-pills">
           <span class="coupon-pills__label">${esc(t("cart.availableCoupons"))}</span>
           <div class="coupon-pills__list">
             ${state.availableCoupons
               .map(
                 (c) => `
                 <button type="button" class="coupon-pill" data-pick-coupon="${esc(c.code)}" title="${esc(c.description || c.name || "")}">
                   ${esc(c.code)} ${c.discountPercentage ? `(${c.discountPercentage}%)` : c.discountAmount ? `(-${formatMoney(c.discountAmount)})` : ""}
                 </button>`
               )
               .join("")}
           </div>
         </div>`
      : "";

  container.innerHTML = `
    <div class="cart-layout">
      <!-- Items Column -->
      <div class="cart-main">
        <div class="cart-items-card">
          ${state.items.map((item) => renderCartRow(item)).join("")}
        </div>

        <div class="cart-actions-row">
          <a href="${esc(route("products"))}">${arrowBack} ${esc(t("cart.continueShopping"))}</a>
          <button type="button" id="btn-clear-cart" class="cart-clear-btn">
            ${esc(t("cart.clearBag"))}
          </button>
        </div>
      </div>

      <!-- Order Summary Column -->
      <aside class="order-summary-card">
        <h2 class="order-summary-title">${esc(t("cart.summaryTitle"))}</h2>

        <div class="coupon-box">
          <input
            type="text"
            id="coupon-code-input"
            class="coupon-input"
            placeholder="${esc(t("cart.promoPlaceholder"))}"
            value="${esc(state.appliedCoupon?.code || "")}"
          />
          ${
            state.appliedCoupon
              ? `<button type="button" id="btn-remove-coupon" class="btn btn--ghost btn--sm">${esc(t("cart.removeCoupon"))}</button>`
              : `<button type="button" id="btn-apply-coupon" class="btn btn--sm">${esc(t("cart.apply"))}</button>`
          }
        </div>

        ${availableCouponsHtml}

        <div class="summary-rows">
          <div class="summary-row">
            <span>${esc(t("cart.subtotal"))}</span>
            <span>${esc(formatMoney(subtotal))}</span>
          </div>

          ${
            state.appliedCoupon
              ? `<div class="summary-row summary-row--discount">
                   <span>${esc(t("cart.discount"))} (${esc(state.appliedCoupon.code)})</span>
                   <span>${esc(couponPreview.label || formatMoney(0))}</span>
                 </div>`
              : ""
          }

          <div class="summary-row">
            <span>${esc(t("cart.shipping"))}</span>
            <span>${esc(t("cart.shippingAtCheckout"))}</span>
          </div>

          <div class="summary-row summary-row--total">
            <span>${esc(t("cart.totalEstimate"))}</span>
            <span>${esc(formatMoney(estimatedTotal))}</span>
          </div>
        </div>

        <a href="${esc(route("checkout"))}" class="btn cart-checkout-btn">
          ${esc(t("cart.checkoutBtn"))}
        </a>

        <div class="summary-trust-badges">
          <div class="trust-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <span>${esc(t("cart.trustAuthentic"))}</span>
          </div>
          <div class="trust-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="1" y="3" width="15" height="13"></rect>
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
              <circle cx="5.5" cy="18.5" r="2.5"></circle>
              <circle cx="18.5" cy="18.5" r="2.5"></circle>
            </svg>
            <span>${esc(t("cart.trustShipping"))}</span>
          </div>
          <div class="trust-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <span>${esc(t("cart.trustSecure"))}</span>
          </div>
        </div>
      </aside>
    </div>
  `;

  attachEvents(subtotal);
}

function renderCartRow(item) {
  const unitPrice = getUnitPrice(item);
  const fullPrice = Number(item.productPrice) || 0;
  const onSale = unitPrice < fullPrice;
  const qty = Number(item.quantity) || 1;
  const lineTotal = unitPrice * qty;
  const busy = state.busyItemIds.has(item.id);
  const imgUrl = resolveImageUrl(item.productMainImageUrl);
  const printTag = formatPrintTag(item);
  const href = productUrl(item.productId);

  return `
    <div class="cart-row" data-item-id="${item.id}">
      <a href="${esc(href)}" class="cart-row__media">
        ${imgUrl ? `<img class="cart-row__img" src="${esc(imgUrl)}" alt="${esc(item.productName)}" loading="lazy" />` : ""}
      </a>

      <div class="cart-row__details">
        <a href="${esc(href)}" class="cart-row__title">${esc(item.productName)}</a>
        <div class="cart-row__meta">
          <span class="cart-row__tag">${esc(t("cart.size"))}: ${esc(formatSize(item.size))}</span>
          <span class="cart-row__tag">${esc(formatGender(item.gender))}</span>
        </div>
        ${printTag ? `<div class="cart-row__meta"><span class="cart-row__tag cart-row__tag--custom">${esc(printTag)}</span></div>` : ""}
        <div class="cart-row__price-unit">
          <span>${esc(formatMoney(unitPrice))}</span>
          ${onSale ? `<span class="cart-row__price-old">${esc(formatMoney(fullPrice))}</span>` : ""}
        </div>
      </div>

      <div class="cart-stepper">
        <button type="button" class="btn-qty-minus" data-id="${item.id}" ${busy ? "disabled" : ""} aria-label="Decrease quantity">-</button>
        <span>${formatNumber(qty)}</span>
        <button type="button" class="btn-qty-plus" data-id="${item.id}" ${busy ? "disabled" : ""} aria-label="Increase quantity">+</button>
      </div>

      <div class="cart-row__subtotal">${esc(formatMoney(lineTotal))}</div>

      <button type="button" class="cart-row__remove-btn" data-id="${item.id}" ${busy ? "disabled" : ""} title="${esc(t("cart.remove"))}" aria-label="${esc(t("cart.remove"))}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </button>
    </div>
  `;
}

function attachEvents(subtotal) {
  document.querySelectorAll(".btn-qty-plus").forEach((btn) => {
    btn.addEventListener("click", () => handleQuantityChange(Number(btn.dataset.id), 1));
  });

  document.querySelectorAll(".btn-qty-minus").forEach((btn) => {
    btn.addEventListener("click", () => handleQuantityChange(Number(btn.dataset.id), -1));
  });

  document.querySelectorAll(".cart-row__remove-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleRemoveItem(Number(btn.dataset.id)));
  });

  document.getElementById("btn-clear-cart")?.addEventListener("click", handleClearCart);

  document.getElementById("btn-apply-coupon")?.addEventListener("click", () => {
    const code = document.getElementById("coupon-code-input")?.value.trim() || "";
    applyCouponCode(code, subtotal);
  });

  document.getElementById("btn-remove-coupon")?.addEventListener("click", () => {
    state.appliedCoupon = null;
    saveCouponSession(null);
    showToast(t("cart.couponRemoved"), "info");
    renderCart();
  });

  document.querySelectorAll("[data-pick-coupon]").forEach((pill) => {
    pill.addEventListener("click", () => applyCouponCode(pill.dataset.pickCoupon, subtotal));
  });
}

async function handleQuantityChange(itemId, delta) {
  const item = state.items.find((i) => i.id === itemId);
  if (!item || state.busyItemIds.has(itemId)) return;

  const newQty = (Number(item.quantity) || 1) + delta;
  if (newQty < 1) {
    return handleRemoveItem(itemId);
  }

  state.busyItemIds.add(itemId);
  renderCart();

  const res = await updateCartItemQuantity(itemId, newQty);
  state.busyItemIds.delete(itemId);

  if (!res.ok) {
    showToast(res.data?.message || t("cart.updateFailed"), "error");
    renderCart();
    return;
  }

  item.quantity = newQty;
  window.dispatchEvent(new CustomEvent("mk_cart_updated"));
  renderCart();
}

async function handleRemoveItem(itemId) {
  if (state.busyItemIds.has(itemId)) return;
  state.busyItemIds.add(itemId);
  renderCart();

  const res = await removeCartItem(itemId);
  state.busyItemIds.delete(itemId);

  if (!res.ok) {
    showToast(res.data?.message || t("cart.updateFailed"), "error");
    renderCart();
    return;
  }

  state.items = state.items.filter((i) => i.id !== itemId);
  showToast(t("cart.removedSuccess"), "info");
  window.dispatchEvent(new CustomEvent("mk_cart_updated"));
  renderCart();
}

async function handleClearCart() {
  const clearBtn = document.getElementById("btn-clear-cart");
  if (!clearBtn || state.items.length === 0) return;

  clearBtn.disabled = true;
  clearBtn.textContent = t("cart.clearing");

  const ids = state.items.map((i) => i.id);
  const results = await Promise.all(ids.map((id) => removeCartItem(id)));

  const remaining = [];
  state.items.forEach((item, idx) => {
    if (!results[idx]?.ok) remaining.push(item);
  });

  state.items = remaining;
  window.dispatchEvent(new CustomEvent("mk_cart_updated"));

  if (remaining.length === 0) {
    showToast(t("cart.clearedSuccess"), "info");
  } else {
    showToast(t("cart.updateFailed"), "error");
  }
  renderCart();
}

function applyCouponCode(rawCode, subtotal) {
  const code = String(rawCode || "").trim();
  if (!code) return;

  const found = state.availableCoupons.find((c) => String(c.code || "").toLowerCase() === code.toLowerCase());
  if (!found) {
    showToast(t("cart.couponNotFound"), "warning");
    return;
  }

  if (found.minimumOrderAmount && subtotal < Number(found.minimumOrderAmount)) {
    showToast(t("cart.couponMinOrder", { amount: formatMoney(found.minimumOrderAmount) }), "warning");
    return;
  }

  state.appliedCoupon = found;
  saveCouponSession(found);
  showToast(t("cart.couponApplied", { code: found.code }), "success");
  renderCart();
}
