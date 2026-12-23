/**
 * site/js/pages/checkout.js
 * ------------------------------------------------------
 * Multi-Step Checkout Controller connected to REAL backend endpoints:
 *   GET  /api/UserInformation/user-cart
 *   GET  /api/UserInformation/user-addresses
 *   POST /api/UserInformation/create-address
 *   GET  /api/UserInformation/countries
 *   GET  /api/UserInformation/country-governorates/{countryId}
 *   GET  /api/UserInformation/user-coupons
 *   GET  /api/ShippingMethod/all-active
 *   GET  /api/PaymentMethods
 *   GET  /api/LegendCard/all-active
 *   POST /api/Order/checkout
 * ------------------------------------------------------
 */

import {
  fetchCart,
  fetchUserAddresses,
  createUserAddress,
  fetchCountries,
  fetchCountryGovernorates,
  fetchUserCoupons,
  fetchShippingMethods,
  getAvailablePaymentMethods,
  fetchLegendCards,
  checkoutOrder,
} from "../core/api.js";
import { t, isRtl } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, formatMoney, formatNumber, resolveImageUrl } from "../core/utils.js";
import { route, authUrl } from "../core/routes.js";
import { showToast } from "../components/toast.js";
import { icon } from "../components/icons.js";

const COUPON_SESSION_KEY = "mk_checkout_coupon";
const LEGEND_CARD_SESSION_KEY = "mk_preselected_legend_card_id";
const PRODUCT_SIZES = ["S", "M", "L", "XL", "XXL"];

const state = {
  currentStep: 1,
  items: [],
  addresses: [],
  selectedAddressId: null,
  shippingMethods: [],
  selectedShippingMethodId: null,
  paymentMethods: [],
  selectedPaymentMethodId: null,
  legendCards: [],
  selectedLegendCardId: null,
  availableCoupons: [],
  appliedCoupon: null,
  countries: [],
  notes: "",
  isSubmitting: false,
};

export async function initCheckoutPage() {
  restoreSavedCoupon();
  bindModalEvents();
  await loadCheckoutData();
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

async function loadCheckoutData() {
  const root = document.getElementById("checkout-root");
  if (!root) return;

  if (!isSignedIn()) {
    renderGuestState(root);
    return;
  }

  root.innerHTML = `<div class="co-state-box"><div class="spinner"></div></div>`;

  const [cartRes, addrRes, shipRes, payRes, cardRes, couponsRes, countriesRes] = await Promise.all([
    fetchCart(),
    fetchUserAddresses(),
    fetchShippingMethods(),
    getAvailablePaymentMethods(),
    fetchLegendCards().catch(() => null),
    fetchUserCoupons({ isUsed: false, pageSize: 20 }).catch(() => null),
    fetchCountries().catch(() => null),
  ]);

  if (cartRes.status === 401) {
    renderGuestState(root);
    return;
  }

  if (!cartRes.ok) {
    renderErrorState(root, cartRes.data?.message || t("checkout.loadError"));
    return;
  }

  state.items = Array.isArray(cartRes.data) ? cartRes.data : [];
  if (state.items.length === 0) {
    renderEmptyCartState(root);
    return;
  }

  state.addresses = Array.isArray(addrRes?.data) ? addrRes.data : [];
  state.selectedAddressId = state.addresses[0]?.id ?? null;

  state.shippingMethods = Array.isArray(shipRes?.data)
    ? shipRes.data.filter((m) => String(m.status || "").toLowerCase() !== "inactive")
    : [];
  state.selectedShippingMethodId = state.shippingMethods[0]?.id ?? null;

  state.paymentMethods = Array.isArray(payRes?.data) ? payRes.data : [];
  const firstAvailablePay = state.paymentMethods.find((p) => isPaymentAvailable(p));
  state.selectedPaymentMethodId = firstAvailablePay?.id ?? null;

  state.legendCards = Array.isArray(cardRes?.data) ? cardRes.data : [];
  try {
    const qCardId = new URLSearchParams(window.location.search).get("legendCardId");
    const savedCardId = qCardId || sessionStorage.getItem(LEGEND_CARD_SESSION_KEY);
    if (savedCardId) {
      const matchedCard = state.legendCards.find((c) => String(c.id) === String(savedCardId));
      if (matchedCard) state.selectedLegendCardId = matchedCard.id;
    }
  } catch {}
  state.countries = Array.isArray(countriesRes?.data) ? countriesRes.data : [];

  const now = Date.now();
  const rawCoupons = Array.isArray(couponsRes?.data?.data) ? couponsRes.data.data : [];
  state.availableCoupons = rawCoupons.filter(
    (c) => !c.isUsed && (!c.expirationDate || new Date(c.expirationDate).getTime() > now)
  );

  if (state.appliedCoupon && state.availableCoupons.length > 0) {
    const match = state.availableCoupons.find(
      (c) => String(c.code || "").toLowerCase() === String(state.appliedCoupon.code || "").toLowerCase()
    );
    state.appliedCoupon = match || null;
    saveCouponSession(state.appliedCoupon);
  }

  await populateCountriesDropdown();
  renderCheckoutLayout();
}

function isPaymentAvailable(method) {
  const s = String(method?.status ?? "").toLowerCase();
  return s === "available" || method?.status === 0;
}

function isCashMethod(method) {
  const name = String(method?.name || "").toLowerCase();
  return name.includes("cash") || name.includes("الدفع عند الاستلام") || name.includes("contra entrega");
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
  if (!isCustom && !isPlayers) return t("cart.printNone");

  const label = isCustom ? t("cart.customPrint") : t("cart.playerPrint");
  const rawName = item.customPrintName ?? item.playerPrintName ?? item.printName ?? item.productPrintName;
  const rawNum = item.customPrintNumber ?? item.playerPrintNumber ?? item.printNumber ?? item.productPrintNumber;
  const name = rawName ? String(rawName).trim() : "";
  const num = rawNum !== null && rawNum !== undefined && rawNum !== "" ? `#${rawNum}` : "";
  const extra = [name, num].filter(Boolean).join(" ");
  return extra ? `${label}: ${extra}` : label;
}

function calculateTotals() {
  const subtotal = state.items.reduce((sum, it) => sum + getUnitPrice(it) * (Number(it.quantity) || 1), 0);
  const shipMethod = state.shippingMethods.find((m) => m.id === state.selectedShippingMethodId) || null;
  const shippingCost = Number(shipMethod?.price) || 0;
  const legendCard = state.legendCards.find((c) => c.id === state.selectedLegendCardId) || null;
  const legendCardCost = Number(legendCard?.price) || 0;

  let baseTotal = subtotal + shippingCost + legendCardCost;
  let couponDiscount = 0;
  let couponBadge = "";

  const coupon = state.appliedCoupon;
  if (coupon) {
    const minOk = !coupon.minimumOrderAmount || baseTotal >= Number(coupon.minimumOrderAmount);
    if (minOk) {
      const cType = String(coupon.couponType || "").toLowerCase();
      if (cType === "freeshipping" || coupon.couponType === 2) {
        couponDiscount = shippingCost;
        couponBadge = `-${formatMoney(couponDiscount)}`;
      } else if (cType === "freeshippingupgrade" || coupon.couponType === 3) {
        couponBadge = t("cart.couponShippingUpgrade");
      } else if ((cType === "fixedamount" || coupon.couponType === 1) && coupon.discountAmount) {
        couponDiscount = Math.min(Number(coupon.discountAmount), Math.max(0, baseTotal - 0.01));
        couponBadge = `-${formatMoney(couponDiscount)}`;
      } else if ((cType === "percentage" || coupon.couponType === 0) && coupon.discountPercentage) {
        let disc = (baseTotal * Number(coupon.discountPercentage)) / 100;
        if (coupon.maximumDiscountAmount && disc > Number(coupon.maximumDiscountAmount)) {
          disc = Number(coupon.maximumDiscountAmount);
        }
        couponDiscount = disc;
        couponBadge = `-${formatMoney(couponDiscount)}`;
      }
    }
  }

  const grandTotal = Math.max(0, baseTotal - couponDiscount);
  return { subtotal, shippingCost, legendCardCost, couponDiscount, couponBadge, grandTotal, shipMethod, legendCard };
}

function renderCheckoutLayout() {
  const root = document.getElementById("checkout-root");
  if (!root) return;

  const steps = [
    { num: 1, label: t("checkout.step1") },
    { num: 2, label: t("checkout.step2") },
    { num: 3, label: t("checkout.step3") },
    { num: 4, label: t("checkout.step4") },
  ];

  root.innerHTML = `
    <div class="checkout-steps-bar" role="tablist">
      ${steps
        .map((st, idx) => {
          const isActive = st.num === state.currentStep;
          const isCompleted = st.num < state.currentStep;
          return `
            <button type="button"
              class="step-indicator ${isActive ? "active" : ""} ${isCompleted ? "completed is-clickable" : ""}"
              data-jump-step="${st.num}"
              ${isCompleted ? "" : "disabled"}>
              <span class="step-num">${isCompleted ? "✓" : formatNumber(st.num)}</span>
              <span>${esc(st.label)}</span>
            </button>
            ${idx < steps.length - 1 ? '<div class="step-sep"></div>' : ""}
          `;
        })
        .join("")}
    </div>

    <div class="checkout-layout">
      <div id="checkout-step-container"></div>
      <aside id="checkout-summary-container"></aside>
    </div>
  `;

  root.querySelectorAll("[data-jump-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetStep = Number(btn.dataset.jumpStep);
      if (targetStep < state.currentStep) {
        state.currentStep = targetStep;
        renderCheckoutLayout();
      }
    });
  });

  renderCurrentStep();
  renderMiniOrderSummary();
}

function renderCurrentStep() {
  const container = document.getElementById("checkout-step-container");
  if (!container) return;

  if (state.currentStep === 1) renderStep1Address(container);
  else if (state.currentStep === 2) renderStep2Shipping(container);
  else if (state.currentStep === 3) renderStep3Payment(container);
  else renderStep4Review(container);
}

function renderStep1Address(container) {
  const nextArrow = isRtl() ? "←" : "→";
  const addressesHtml =
    state.addresses.length > 0
      ? `<div class="address-cards-grid">
          ${state.addresses
            .map((addr) => {
              const selected = state.selectedAddressId === addr.id;
              return `
                <div class="address-select-card ${selected ? "selected" : ""}" data-addr-id="${addr.id}">
                  <div class="address-select-card__top">
                    <span class="address-label-pill">${esc(addr.addressName || t("checkout.defaultLabel"))}</span>
                    <input type="radio" name="checkout_addr" ${selected ? "checked" : ""} aria-label="${esc(addr.addressName || addr.recipientName)}" />
                  </div>
                  <div class="address-card-name">${esc(addr.recipientName || "")}</div>
                  <div class="address-card-text">
                    ${esc([addr.detailedAddress, addr.area, addr.governorate, addr.country].filter(Boolean).join(", "))}
                  </div>
                  <div class="address-card-phone">${esc(addr.phoneNumber || "")}</div>
                </div>
              `;
            })
            .join("")}
        </div>`
      : `<div class="address-empty-box">
          <p>${esc(t("checkout.noSavedAddresses"))}</p>
          <button type="button" class="btn btn--sm" id="btn-open-address-modal-empty">+ ${esc(t("checkout.addNewAddress"))}</button>
        </div>`;

  container.innerHTML = `
    <div class="checkout-step-card">
      <div class="checkout-step-card__head">
        <h2 class="checkout-step-card__title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          <span>${esc(t("checkout.step1Title"))}</span>
        </h2>
        <button type="button" class="btn-add-address" id="btn-open-address-modal">
          + ${esc(t("checkout.addNewAddress"))}
        </button>
      </div>

      ${addressesHtml}

      <div class="co-field">
        <label for="checkout-notes-input">${esc(t("checkout.notesLabel"))}</label>
        <textarea id="checkout-notes-input" class="co-input co-textarea" placeholder="${esc(t("checkout.notesPlaceholder"))}">${esc(state.notes)}</textarea>
      </div>

      <div class="checkout-step-actions checkout-step-actions--end">
        <button type="button" class="btn" id="btn-goto-step-2">
          ${esc(t("checkout.continueShipping"))} ${nextArrow}
        </button>
      </div>
    </div>
  `;

  container.querySelectorAll(".address-select-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedAddressId = Number(card.dataset.addrId);
      renderStep1Address(container);
    });
  });

  container.querySelector("#btn-open-address-modal")?.addEventListener("click", openAddressModal);
  container.querySelector("#btn-open-address-modal-empty")?.addEventListener("click", openAddressModal);

  container.querySelector("#btn-goto-step-2")?.addEventListener("click", () => {
    state.notes = container.querySelector("#checkout-notes-input")?.value.trim() || "";
    if (!state.selectedAddressId) {
      showToast(t("checkout.selectAddressWarn"), "warning");
      return;
    }
    state.currentStep = 2;
    renderCheckoutLayout();
  });
}

function renderStep2Shipping(container) {
  const prevArrow = isRtl() ? "→" : "←";
  const nextArrow = isRtl() ? "←" : "→";

  const shippingHtml = state.shippingMethods.length
    ? state.shippingMethods
        .map((m) => {
          const isSel = state.selectedShippingMethodId === m.id;
          const days = Number(m.estimatedDeliveryDays) || 0;
          const etaText = days > 0 ? t("checkout.estimatedDays", { n: formatNumber(days) }) : t("checkout.standardDelivery");
          return `
            <div class="shipping-option-card ${isSel ? "selected" : ""}" data-ship-id="${m.id}">
              <div class="shipping-option-left">
                <input type="radio" name="shipping_method" ${isSel ? "checked" : ""} aria-label="${esc(m.name)}" />
                <div class="shipping-option-info">
                  <h4>${esc(m.name)}</h4>
                  <p>${esc(etaText)}</p>
                </div>
              </div>
              <div class="shipping-option-price">${esc(formatMoney(m.price || 0))}</div>
            </div>
          `;
        })
        .join("")
    : `<div class="address-empty-box"><p>${esc(t("checkout.noShippingMethods"))}</p></div>`;

  const legendSection = state.legendCards.length
    ? `
      <div class="checkout-section-sub">
        <span>${esc(t("checkout.legendCardTitle"))}</span>
        <span class="checkout-section-sub__right">
          <a href="${esc(route("legendCards"))}" class="co-legend-explore-link">${esc(t("checkout.exploreLegendCards"))}</a>
          <span class="checkout-section-hint">${esc(t("checkout.optional"))}</span>
        </span>
      </div>
      <div class="legend-cards-grid">
        <div class="legend-card-option ${state.selectedLegendCardId === null ? "selected" : ""}" data-card-id="">
          <div class="legend-card-option__none">${icon("x")}</div>
          <div class="legend-card-option__name">${esc(t("checkout.noLegendCard"))}</div>
          <div class="legend-card-option__price">${esc(formatMoney(0))}</div>
        </div>
        ${state.legendCards
          .map((card) => {
            const isSel = state.selectedLegendCardId === card.id;
            const img = resolveImageUrl(card.imageUrl);
            return `
              <div class="legend-card-option ${isSel ? "selected" : ""}" data-card-id="${card.id}">
                ${img ? `<img class="legend-card-option__img" src="${esc(img)}" alt="${esc(card.name)}" loading="lazy" />` : `<div class="legend-card-option__none">${icon("star")}</div>`}
                <div class="legend-card-option__name">${esc(card.name)}</div>
                <div class="legend-card-option__price">+${esc(formatMoney(card.price || 0))}</div>
              </div>
            `;
          })
          .join("")}
      </div>`
    : "";

  container.innerHTML = `
    <div class="checkout-step-card">
      <div class="checkout-step-card__head">
        <h2 class="checkout-step-card__title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="1" y="3" width="15" height="13"></rect>
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
            <circle cx="5.5" cy="18.5" r="2.5"></circle>
            <circle cx="18.5" cy="18.5" r="2.5"></circle>
          </svg>
          <span>${esc(t("checkout.step2Title"))}</span>
        </h2>
      </div>

      <div class="shipping-options-list">${shippingHtml}</div>

      ${legendSection}

      <div class="checkout-step-actions">
        <button type="button" class="btn btn--ghost" id="btn-back-step-1">
          ${prevArrow} ${esc(t("checkout.backAddress"))}
        </button>
        <button type="button" class="btn" id="btn-goto-step-3">
          ${esc(t("checkout.continuePayment"))} ${nextArrow}
        </button>
      </div>
    </div>
  `;

  container.querySelectorAll(".shipping-option-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedShippingMethodId = Number(card.dataset.shipId);
      renderStep2Shipping(container);
      renderMiniOrderSummary();
    });
  });

  container.querySelectorAll(".legend-card-option").forEach((card) => {
    card.addEventListener("click", () => {
      const rawId = card.dataset.cardId;
      state.selectedLegendCardId = rawId ? Number(rawId) : null;
      renderStep2Shipping(container);
      renderMiniOrderSummary();
    });
  });

  container.querySelector("#btn-back-step-1")?.addEventListener("click", () => {
    state.currentStep = 1;
    renderCheckoutLayout();
  });

  container.querySelector("#btn-goto-step-3")?.addEventListener("click", () => {
    if (!state.selectedShippingMethodId) {
      showToast(t("checkout.selectShippingWarn"), "warning");
      return;
    }
    state.currentStep = 3;
    renderCheckoutLayout();
  });
}

function renderStep3Payment(container) {
  const prevArrow = isRtl() ? "→" : "←";
  const nextArrow = isRtl() ? "←" : "→";

  const paymentsHtml = state.paymentMethods.length
    ? state.paymentMethods
        .map((p) => {
          const available = isPaymentAvailable(p);
          const isSel = available && state.selectedPaymentMethodId === p.id;
          const img = resolveImageUrl(p.iconImageUrl);
          return `
            <div class="payment-option-card ${isSel ? "selected" : ""} ${available ? "" : "is-disabled"}"
                 data-pay-id="${p.id}" data-available="${available ? "1" : "0"}">
              <div class="payment-icon-wrap">
                ${img ? `<img src="${esc(img)}" alt="${esc(p.name)}" />` : icon("cash")}
              </div>
              <div class="payment-option-info">
                <div class="payment-option-name">${esc(p.name)}</div>
                ${
                  available
                    ? `<div class="payment-option-sub">${esc(t("checkout.paymentInstant"))}</div>`
                    : `<span class="payment-soon-pill">${esc(t("checkout.comingSoon"))}</span>`
                }
              </div>
              <input type="radio" name="payment_method" ${isSel ? "checked" : ""} ${available ? "" : "disabled"} aria-label="${esc(p.name)}" />
            </div>
          `;
        })
        .join("")
    : `<div class="address-empty-box"><p>${esc(t("checkout.noPaymentMethods"))}</p></div>`;

  container.innerHTML = `
    <div class="checkout-step-card">
      <div class="checkout-step-card__head">
        <h2 class="checkout-step-card__title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
            <line x1="1" y1="10" x2="23" y2="10"></line>
          </svg>
          <span>${esc(t("checkout.step3Title"))}</span>
        </h2>
      </div>

      <div class="payment-options-grid">${paymentsHtml}</div>

      <div class="checkout-step-actions">
        <button type="button" class="btn btn--ghost" id="btn-back-step-2">
          ${prevArrow} ${esc(t("checkout.backShipping"))}
        </button>
        <button type="button" class="btn" id="btn-goto-step-4">
          ${esc(t("checkout.reviewOrderBtn"))} ${nextArrow}
        </button>
      </div>
    </div>
  `;

  container.querySelectorAll(".payment-option-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (card.dataset.available !== "1") return;
      state.selectedPaymentMethodId = Number(card.dataset.payId);
      renderStep3Payment(container);
    });
  });

  container.querySelector("#btn-back-step-2")?.addEventListener("click", () => {
    state.currentStep = 2;
    renderCheckoutLayout();
  });

  container.querySelector("#btn-goto-step-4")?.addEventListener("click", () => {
    if (!state.selectedPaymentMethodId) {
      showToast(t("checkout.selectPaymentWarn"), "warning");
      return;
    }
    state.currentStep = 4;
    renderCheckoutLayout();
  });
}

function renderStep4Review(container) {
  const prevArrow = isRtl() ? "→" : "←";
  const addr = state.addresses.find((a) => a.id === state.selectedAddressId);
  const ship = state.shippingMethods.find((m) => m.id === state.selectedShippingMethodId);
  const pay = state.paymentMethods.find((p) => p.id === state.selectedPaymentMethodId);
  const card = state.legendCards.find((c) => c.id === state.selectedLegendCardId);

  container.innerHTML = `
    <div class="checkout-step-card">
      <div class="checkout-step-card__head">
        <h2 class="checkout-step-card__title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
          </svg>
          <span>${esc(t("checkout.step4Title"))}</span>
        </h2>
      </div>

      <div class="review-summary-grid">
        <div class="review-box">
          <div class="review-box__label">${esc(t("checkout.reviewAddressLabel"))}</div>
          <div class="review-box__title">${esc(addr?.recipientName || "")}</div>
          <div class="review-box__text">
            ${esc([addr?.detailedAddress, addr?.area, addr?.governorate, addr?.country].filter(Boolean).join(", "))}
          </div>
          <div class="address-card-phone" style="margin-top:6px;">${esc(addr?.phoneNumber || "")}</div>
          ${state.notes ? `<div class="review-box__text" style="margin-top:6px;">${esc(t("checkout.notesTag"))}: ${esc(state.notes)}</div>` : ""}
        </div>

        <div class="review-box">
          <div class="review-box__label">${esc(t("checkout.reviewShippingPaymentLabel"))}</div>
          <div class="review-box__title">${esc(ship?.name || "")} (${esc(formatMoney(ship?.price || 0))})</div>
          <div class="review-box__text">${esc(pay?.name || "")}</div>
          ${card ? `<div class="review-box__text" style="margin-top:6px;">+ ${esc(card.name)} (${esc(formatMoney(card.price || 0))})</div>` : ""}
          ${state.appliedCoupon ? `<div class="review-box__text" style="margin-top:6px;">${esc(t("cart.discount"))}: ${esc(state.appliedCoupon.code)}</div>` : ""}
        </div>
      </div>

      <div class="checkout-step-actions">
        <button type="button" class="btn btn--ghost" id="btn-back-step-3" ${state.isSubmitting ? "disabled" : ""}>
          ${prevArrow} ${esc(t("checkout.backPayment"))}
        </button>
        <button type="button" class="btn" id="btn-place-order" ${state.isSubmitting ? "disabled" : ""}>
          ${esc(state.isSubmitting ? t("checkout.placingOrder") : t("checkout.placeOrderBtn"))}
        </button>
      </div>
    </div>
  `;

  container.querySelector("#btn-back-step-3")?.addEventListener("click", () => {
    state.currentStep = 3;
    renderCheckoutLayout();
  });

  container.querySelector("#btn-place-order")?.addEventListener("click", handlePlaceOrder);
}

function renderMiniOrderSummary() {
  const summaryEl = document.getElementById("checkout-summary-container");
  if (!summaryEl) return;

  const totals = calculateTotals();
  const couponsListHtml =
    state.availableCoupons.length > 0 && !state.appliedCoupon
      ? `<div class="co-coupon-pills">
          ${state.availableCoupons
            .slice(0, 4)
            .map(
              (c) =>
                `<button type="button" class="co-coupon-pill" data-pick-coupon="${esc(c.code)}">${esc(c.code)}</button>`
            )
            .join("")}
        </div>`
      : "";

  summaryEl.innerHTML = `
    <div class="order-summary-card">
      <h3 class="order-summary-title">${esc(t("cart.summaryTitle"))}</h3>

      <div class="checkout-mini-items">
        ${state.items
          .map((item) => {
            const img = resolveImageUrl(item.productMainImageUrl);
            const qty = Number(item.quantity) || 1;
            const unit = getUnitPrice(item);
            const printLabel = formatPrintTag(item);
            return `
              <div class="checkout-mini-item">
                ${img ? `<img class="checkout-mini-img" src="${esc(img)}" alt="${esc(item.productName)}" loading="lazy" />` : `<div class="checkout-mini-img"></div>`}
                <div class="checkout-mini-meta">
                  <div class="checkout-mini-name">${esc(item.productName)}</div>
                  <div class="checkout-mini-sub">${esc(formatSize(item.size))} • ${esc(formatGender(item.gender))} • ${esc(t("checkout.qty"))}: ${formatNumber(qty)}</div>
                  ${printLabel ? `<span class="checkout-mini-print">${esc(printLabel)}</span>` : ""}
                </div>
                <div class="checkout-mini-price">${esc(formatMoney(unit * qty))}</div>
              </div>
            `;
          })
          .join("")}
      </div>

      <div class="co-coupon-box">
        <input type="text" id="co-coupon-input" class="co-coupon-input"
          placeholder="${esc(t("cart.promoPlaceholder"))}"
          value="${esc(state.appliedCoupon?.code || "")}" />
        ${
          state.appliedCoupon
            ? `<button type="button" id="co-remove-coupon" class="btn btn--ghost btn--sm">${esc(t("cart.removeCoupon"))}</button>`
            : `<button type="button" id="co-apply-coupon" class="btn btn--sm">${esc(t("cart.apply"))}</button>`
        }
      </div>
      ${couponsListHtml}

      <div class="summary-rows">
        <div class="summary-row">
          <span>${esc(t("cart.subtotal"))}</span>
          <span>${esc(formatMoney(totals.subtotal))}</span>
        </div>
        <div class="summary-row">
          <span>${esc(t("cart.shipping"))}</span>
          <span>${totals.shipMethod ? esc(formatMoney(totals.shippingCost)) : esc(t("cart.shippingAtCheckout"))}</span>
        </div>
        ${
          totals.legendCard
            ? `<div class="summary-row">
                 <span>${esc(totals.legendCard.name)}</span>
                 <span>${esc(formatMoney(totals.legendCardCost))}</span>
               </div>`
            : ""
        }
        ${
          state.appliedCoupon
            ? `<div class="summary-row summary-row--discount">
                 <span>${esc(t("cart.discount"))} (${esc(state.appliedCoupon.code)})</span>
                 <span>${esc(totals.couponBadge || formatMoney(0))}</span>
               </div>`
            : ""
        }
        <div class="summary-row summary-row--total">
          <span>${esc(t("checkout.totalLabel"))}</span>
          <span>${esc(formatMoney(totals.grandTotal))}</span>
        </div>
      </div>
    </div>
  `;

  summaryEl.querySelector("#co-apply-coupon")?.addEventListener("click", () => {
    applyCoupon(summaryEl.querySelector("#co-coupon-input")?.value.trim());
  });

  summaryEl.querySelector("#co-coupon-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyCoupon(e.target.value.trim());
    }
  });

  summaryEl.querySelector("#co-remove-coupon")?.addEventListener("click", () => {
    state.appliedCoupon = null;
    saveCouponSession(null);
    showToast(t("cart.couponRemoved"), "info");
    renderMiniOrderSummary();
    if (state.currentStep === 4) renderCurrentStep();
  });

  summaryEl.querySelectorAll("[data-pick-coupon]").forEach((btn) => {
    btn.addEventListener("click", () => applyCoupon(btn.dataset.pickCoupon));
  });
}

function applyCoupon(rawCode) {
  if (!rawCode) {
    showToast(t("cart.promoPlaceholder"), "warning");
    return;
  }
  const match = state.availableCoupons.find(
    (c) => String(c.code || "").toLowerCase() === rawCode.toLowerCase()
  );
  if (!match) {
    showToast(t("cart.couponNotFound"), "error");
    return;
  }
  const totals = calculateTotals();
  const baseOrder = totals.subtotal + totals.shippingCost + totals.legendCardCost;
  if (match.minimumOrderAmount && baseOrder < Number(match.minimumOrderAmount)) {
    showToast(t("cart.couponMinOrder", { amount: formatMoney(match.minimumOrderAmount) }), "warning");
    return;
  }

  state.appliedCoupon = match;
  saveCouponSession(match);
  showToast(t("cart.couponApplied", { code: match.code }), "success");
  renderMiniOrderSummary();
  if (state.currentStep === 4) renderCurrentStep();
}

async function handlePlaceOrder() {
  if (state.isSubmitting) return;
  const addr = state.addresses.find((a) => a.id === state.selectedAddressId);
  const pay = state.paymentMethods.find((p) => p.id === state.selectedPaymentMethodId);

  if (!addr || !state.selectedShippingMethodId || !pay) {
    showToast(t("checkout.missingDetailsWarn"), "warning");
    return;
  }

  state.isSubmitting = true;
  renderCurrentStep();

  const payload = {
    hasCoupon: Boolean(state.appliedCoupon),
    couponCode: state.appliedCoupon ? state.appliedCoupon.code : null,
    hasLegendCard: Boolean(state.selectedLegendCardId),
    legendCardId: state.selectedLegendCardId ?? null,
    shippingMethodId: state.selectedShippingMethodId,
    recipientName: addr.recipientName || null,
    country: addr.country,
    governorate: addr.governorate,
    area: addr.area,
    detailedAddress: addr.detailedAddress,
    phoneNumber: addr.phoneNumber,
    notes: state.notes || null,
    paymentMethodId: pay.id,
  };

  const res = await checkoutOrder(payload);
  state.isSubmitting = false;

  if (!res.ok || !res.data || res.data.isSuccess === false) {
    const errMsg = res.data?.message || res.data?.Message || t("checkout.placeOrderError");
    showToast(errMsg, "error");
    renderCurrentStep();
    return;
  }

  const preClearTotals = calculateTotals();
  const orderSnapshot = {
    total: preClearTotals.grandTotal,
    ship: preClearTotals.shipMethod,
    addr,
    pay,
  };

  saveCouponSession(null);
  state.appliedCoupon = null;
  try { sessionStorage.removeItem(LEGEND_CARD_SESSION_KEY); } catch {}
  window.dispatchEvent(new CustomEvent("mk_cart_updated"));
  showToast(t("checkout.orderSuccessToast"), "success");

  renderOrderSuccess(res.data, orderSnapshot);
}

function renderOrderSuccess(data, snapshot = null) {
  const root = document.getElementById("checkout-root");
  if (!root) return;
  document.querySelector(".checkout-page-header")?.classList.add("is-hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });

  const orderId = data.orderId || "";
  const orderNumber = data.orderNumber || `#${orderId}`;
  const orderDetailsHref = orderId ? `${route("orders")}?id=${encodeURIComponent(orderId)}` : route("orders");
  const destination = [snapshot?.addr?.area, snapshot?.addr?.governorate].filter(Boolean).join(", ");
  const shippingText = snapshot?.ship?.name || "—";
  const paymentText = snapshot?.pay?.name || "—";
  const totalText = snapshot?.total != null ? formatMoney(snapshot.total) : "—";

  root.innerHTML = `
    <div class="co-success-card">
      <div class="co-success-crest">
        <div class="co-success-halo">
          <div class="co-success-badge">${icon("check")}</div>
        </div>
      </div>

      <span class="co-success-eyebrow">${esc(t("checkout.confirmedEyebrow"))}</span>
      <h2 class="co-success-title">${esc(t("checkout.orderSuccessTitle"))}</h2>
      <p class="co-success-desc">${esc(t("checkout.orderSuccessDesc"))}</p>

      <button type="button" class="co-success-order-pill" id="co-copy-order-btn" title="${esc(orderNumber)}">
        <span class="co-success-order-pill__label">${esc(t("checkout.orderNumberLabel"))}</span>
        <strong class="co-success-order-pill__num">${esc(orderNumber)}</strong>
      </button>

      ${snapshot ? `
        <div class="co-success-meta">
          <div class="co-success-meta__cell">
            <span class="co-success-meta__label">${esc(t("checkout.successMetaTotal"))}</span>
            <strong class="co-success-meta__val co-success-meta__val--gold">${esc(totalText)}</strong>
          </div>
          <div class="co-success-meta__cell">
            <span class="co-success-meta__label">${esc(t("checkout.successMetaShipping"))}</span>
            <strong class="co-success-meta__val">${esc(shippingText)}</strong>
          </div>
          <div class="co-success-meta__cell">
            <span class="co-success-meta__label">${esc(t("checkout.successMetaAddress"))}</span>
            <strong class="co-success-meta__val">${esc(destination || "—")}</strong>
          </div>
          <div class="co-success-meta__cell">
            <span class="co-success-meta__label">${esc(t("checkout.successMetaPayment"))}</span>
            <strong class="co-success-meta__val">${esc(paymentText)}</strong>
          </div>
        </div>
      ` : ""}

      <div class="co-success-actions">
        <a href="${esc(orderDetailsHref)}" class="btn btn--lg">
          ${icon("truck")}
          <span>${esc(t("checkout.trackOrderBtn"))}</span>
        </a>
        <a href="${esc(route("products"))}" class="btn btn--ghost btn--lg">
          ${icon("bag")}
          <span>${esc(t("cart.continueShopping"))}</span>
        </a>
      </div>
    </div>
  `;

  document.getElementById("co-copy-order-btn")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(String(orderNumber));
      showToast(t("checkout.copiedOrderNumber"), "success");
    } catch {
      /* ignore clipboard denial */
    }
  });
}

/* ---------- Address Modal & Countries / Governorates ---------- */
async function populateCountriesDropdown() {
  const countrySelect = document.getElementById("addr-country");
  if (!countrySelect) return;

  if (state.countries.length > 0) {
    countrySelect.innerHTML = state.countries
      .map((c) => `<option value="${esc(c.name)}" data-country-id="${c.id}">${esc(c.name)}</option>`)
      .join("");
  }

  const firstId = state.countries[0]?.id;
  if (firstId) {
    await loadGovernoratesForCountry(firstId);
  }
}

async function loadGovernoratesForCountry(countryId) {
  const govSelect = document.getElementById("addr-gov");
  const govText = document.getElementById("addr-gov-text");
  if (!govSelect || !govText) return;

  const res = await fetchCountryGovernorates(countryId).catch(() => null);
  const govs = Array.isArray(res?.data) ? res.data : [];

  if (govs.length > 0) {
    govSelect.hidden = false;
    govSelect.required = true;
    govText.hidden = true;
    govText.required = false;
    govSelect.innerHTML = govs
      .map((g) => `<option value="${esc(g.name)}">${esc(g.name)}</option>`)
      .join("");
  } else {
    govSelect.hidden = true;
    govSelect.required = false;
    govText.hidden = false;
    govText.required = true;
  }
}

function openAddressModal() {
  const modal = document.getElementById("checkout-address-modal");
  if (modal) modal.hidden = false;
}

function closeAddressModal() {
  const modal = document.getElementById("checkout-address-modal");
  if (modal) modal.hidden = true;
}

function bindModalEvents() {
  const modal = document.getElementById("checkout-address-modal");
  const closeBtn = document.getElementById("close-address-modal-btn");
  const form = document.getElementById("checkout-address-form");
  const countrySelect = document.getElementById("addr-country");

  closeBtn?.addEventListener("click", closeAddressModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeAddressModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeAddressModal();
  });

  countrySelect?.addEventListener("change", () => {
    const opt = countrySelect.selectedOptions[0];
    const cid = opt?.dataset?.countryId;
    if (cid) loadGovernoratesForCountry(Number(cid));
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("save-address-btn");
    const govSelect = document.getElementById("addr-gov");
    const govText = document.getElementById("addr-gov-text");
    const governorate = govSelect && !govSelect.hidden ? govSelect.value.trim() : govText?.value.trim() || "";

    const payload = {
      addressName: document.getElementById("addr-label")?.value.trim() || "Home",
      recipientName: document.getElementById("addr-recipient")?.value.trim() || "",
      phoneNumber: document.getElementById("addr-phone")?.value.trim() || "",
      country: countrySelect?.value.trim() || "Egypt",
      governorate,
      area: document.getElementById("addr-area")?.value.trim() || "",
      detailedAddress: document.getElementById("addr-details")?.value.trim() || "",
      notes: document.getElementById("addr-notes")?.value.trim() || null,
    };

    if (!payload.addressName || !payload.recipientName || !payload.phoneNumber || !payload.country || !payload.governorate || !payload.area || !payload.detailedAddress) {
      showToast(t("checkout.fillAddressWarn"), "warning");
      return;
    }

    if (saveBtn) saveBtn.disabled = true;
    const res = await createUserAddress(payload);
    if (saveBtn) saveBtn.disabled = false;

    if (!res.ok || res.data?.isSuccess === false) {
      showToast(res.data?.message || t("checkout.saveAddrFailed"), "error");
      return;
    }

    const addrRes = await fetchUserAddresses();
    if (Array.isArray(addrRes?.data) && addrRes.data.length > 0) {
      state.addresses = addrRes.data;
      const latest = state.addresses[state.addresses.length - 1];
      state.selectedAddressId = latest?.id ?? state.addresses[0].id;
    }

    closeAddressModal();
    form.reset();
    showToast(t("checkout.addressSaved"), "success");
    renderCurrentStep();
  });
}

/* ---------- Guest / Empty / Error States ---------- */
function renderGuestState(root) {
  root.innerHTML = `
    <div class="co-state-box">
      <div class="co-state-box__icon">${icon("lock")}</div>
      <h2>${esc(t("checkout.guestTitle"))}</h2>
      <p>${esc(t("checkout.guestDesc"))}</p>
      <div class="co-state-box__actions">
        <a href="${esc(authUrl("login.html"))}" class="btn">${esc(t("cart.signInBtn"))}</a>
        <a href="${esc(authUrl("signup.html"))}" class="btn btn--ghost">${esc(t("cart.createAccount"))}</a>
      </div>
    </div>
  `;
}

function renderEmptyCartState(root) {
  root.innerHTML = `
    <div class="co-state-box">
      <div class="co-state-box__icon">${icon("cart")}</div>
      <h2>${esc(t("cart.emptyTitle"))}</h2>
      <p>${esc(t("cart.emptyDesc"))}</p>
      <div class="co-state-box__actions">
        <a href="${esc(route("products"))}" class="btn">${esc(t("cart.exploreBtn"))}</a>
        <a href="${esc(route("cart"))}" class="btn btn--ghost">${esc(t("checkout.backToBag"))}</a>
      </div>
    </div>
  `;
}

function renderErrorState(root, msg) {
  root.innerHTML = `
    <div class="co-state-box">
      <h2>${esc(t("common.loadError"))}</h2>
      <p>${esc(msg)}</p>
      <div class="co-state-box__actions">
        <button type="button" class="btn" id="co-retry-btn">${esc(t("cart.retryBtn"))}</button>
      </div>
    </div>
  `;
  root.querySelector("#co-retry-btn")?.addEventListener("click", loadCheckoutData);
}
