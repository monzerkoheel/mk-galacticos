import { t, isRtl } from "../core/i18n.js";
import { isSignedIn, loadUser, signOut } from "../core/session.js";
import { esc, formatMoney, formatNumber, resolveImageUrl } from "../core/utils.js";
import { route, authUrl } from "../core/routes.js";
import {
  fetchUserProfile,
  editUserProfile,
  uploadUserImage,
  deleteUserImage,
  createUserAddress,
  editUserAddress,
  deleteUserAddress,
  fetchCountries,
  fetchCountryGovernorates,
  fetchUserLoyaltyTransactions,
  fetchUserCoupons,
  fetchMyFanRequests,
  changePasswordRequest,
  deleteAccountRequest,
} from "../core/api.js";
import { clearTokens } from "../../../shared/js/token-storage.js";
import { clearUserInfo } from "../../../shared/js/user-storage.js";
import { showToast } from "../components/toast.js";
import { icon } from "../components/icons.js";

const COUPON_SESSION_KEY = "mk_checkout_coupon";
const ORDER_STATUS_LIST = ["pending", "processing", "shipped", "delivered", "cancelled", "notreceived", "refunded"];
const FAN_STATUS_LIST = ["processing", "pending", "approved", "comingsoon", "availableonsite", "rejected", "rejectedbyai"];
const COUPON_TYPE_LIST = ["percentage", "fixedamount", "freeshipping", "freeshippingupgrade"];
const LOYALTY_TYPE_LIST = ["earn", "redeem"];

const SVG = {
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
};

const state = {
  root: null,
  profile: null,
  fanRequests: [],
  countries: [],
  confirmDeleteAddressId: null,
  activeCouponCode: readAppliedCouponCode(),
  savingProfile: false,
  savingPassword: false,
  uploadingAvatar: false,
};

function readAppliedCouponCode() {
  try {
    const raw = sessionStorage.getItem(COUPON_SESSION_KEY);
    return raw ? JSON.parse(raw)?.code || null : null;
  } catch {
    return null;
  }
}

function saveCouponSession(coupon) {
  try {
    if (coupon) {
      sessionStorage.setItem(COUPON_SESSION_KEY, JSON.stringify(coupon));
      state.activeCouponCode = coupon.code;
    } else {
      sessionStorage.removeItem(COUPON_SESSION_KEY);
      state.activeCouponCode = null;
    }
  } catch {}
}

function normEnum(val, list, fallback) {
  if (typeof val === "number" && val >= 0 && val < list.length) return list[val];
  if (typeof val === "string" && val.trim()) return val.trim().toLowerCase();
  return fallback;
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const locale = isRtl() ? "ar-EG" : "en-US";
  try {
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}

function getOrderStatusLabel(key) {
  const map = {
    pending: t("orders.statusPending"),
    processing: t("orders.statusProcessing"),
    shipped: t("orders.statusShipped"),
    delivered: t("orders.statusDelivered"),
    cancelled: t("orders.statusCancelled"),
    notreceived: t("orders.statusNotReceived"),
    refunded: t("orders.statusRefunded"),
  };
  return map[key] || key;
}

function getFanStatusLabel(key) {
  const map = {
    processing: t("account.fanStatusProcessing"),
    pending: t("account.fanStatusPending"),
    approved: t("account.fanStatusApproved"),
    comingsoon: t("account.fanStatusComingSoon"),
    availableonsite: t("account.fanStatusAvailable"),
    rejected: t("account.fanStatusRejected"),
    rejectedbyai: t("account.fanStatusRejected"),
  };
  return map[key] || key;
}

function getCouponBadgeText(coupon) {
  const type = normEnum(coupon.couponType, COUPON_TYPE_LIST, "percentage");
  if (type === "percentage") return `${coupon.discountPercentage ?? 0}% ${t("account.off")}`;
  if (type === "fixedamount") return `${formatMoney(coupon.discountAmount ?? 0)} ${t("account.off")}`;
  if (type === "freeshipping" || type === "freeshippingupgrade") return t("account.freeShippingBadge");
  return coupon.name || "";
}

function formatExpiryLabel(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000);
  if (diffDays <= 0) return t("account.expired");
  if (diffDays <= 30) return t("account.expiresInDays", { n: diffDays });
  return `${t("account.validUntil")} ${formatDate(iso)}`;
}

function renderLoading() {
  state.root.innerHTML = `
    <div class="acc-skeleton"></div>
    <div class="acc-skeleton" style="height:240px;"></div>
    <div class="acc-skeleton" style="height:180px;"></div>
  `;
}

function renderGuest() {
  state.root.innerHTML = `
    <div class="acc-state-box">
      <div class="acc-state-box__icon">${icon("lock")}</div>
      <h2 class="acc-state-box__title">${esc(t("account.guestTitle"))}</h2>
      <p class="acc-state-box__desc">${esc(t("account.guestDesc"))}</p>
      <div class="acc-state-box__actions">
        <a href="${esc(authUrl("login.html"))}" class="btn btn--primary">${esc(t("cart.signInBtn"))}</a>
        <a href="${esc(authUrl("register.html"))}" class="btn btn--ghost">${esc(t("cart.createAccount"))}</a>
      </div>
    </div>
  `;
}

function renderError(msg) {
  state.root.innerHTML = `
    <div class="acc-state-box">
      <div class="acc-state-box__icon">${icon("alertCircle")}</div>
      <h2 class="acc-state-box__title">${esc(t("account.errorTitle"))}</h2>
      <p class="acc-state-box__desc">${esc(msg || t("account.errorDesc"))}</p>
      <div class="acc-state-box__actions">
        <button type="button" class="btn btn--primary" id="btn-acc-retry">${esc(t("account.retry"))}</button>
        <a href="${esc(route("home"))}" class="btn btn--ghost">${esc(t("nav.home"))}</a>
      </div>
    </div>
  `;
  document.getElementById("btn-acc-retry")?.addEventListener("click", () => loadAccountData());
}

function renderCouponTicket(c) {
  const isUsed = Boolean(c.isUsed);
  const isExpired = !isUsed && c.expirationDate && new Date(c.expirationDate).getTime() < Date.now();
  const inactive = isUsed || isExpired;
  const isApplied = !inactive && state.activeCouponCode === c.code;
  const minSpend = c.minimumOrderAmount && Number(c.minimumOrderAmount) > 0
    ? t("account.minSpend", { amount: formatMoney(c.minimumOrderAmount) })
    : t("account.noMinSpend");

  return `
    <div class="acc-coupon-card ${inactive ? "acc-coupon-card--used" : ""}">
      <div class="acc-coupon-left">
        <div class="acc-coupon-ico">${icon("tag")}</div>
        <div>
          <div class="acc-coupon-code-row">
            <span class="acc-coupon-code">${esc(c.code)}</span>
            <span class="acc-coupon-badge">${esc(getCouponBadgeText(c))}</span>
          </div>
          <div class="acc-coupon-sub">${esc(minSpend)}</div>
        </div>
      </div>
      <div class="acc-coupon-right">
        <div class="acc-coupon-expiry">
          ${isUsed
            ? `<strong>${esc(t("account.used"))} ✓</strong><span>${esc(c.usedAt ? `${t("account.usedOn")} ${formatDate(c.usedAt)}` : "")}</span>`
            : `<strong>${esc(formatExpiryLabel(c.expirationDate))}</strong><span>${esc(formatDate(c.expirationDate))}</span>`
          }
        </div>
        ${!inactive ? `
          <button type="button" class="btn btn--sm ${isApplied ? "btn--ghost" : ""}" data-apply-coupon="${esc(c.code)}">
            ${esc(isApplied ? t("account.appliedBtn") : t("account.applyBtn"))}
          </button>
        ` : ""}
      </div>
    </div>
  `;
}

function renderAccount() {
  const p = state.profile;
  if (!p) return;

  const loyalty = p.userLoyaltyData || {};
  const balance = Number(loyalty.balance ?? 0);
  const lifetime = Number(loyalty.lifetimeEarnedPoints ?? 0);
  const pointsToNext = Number(loyalty.pointsToNextTier ?? 0);
  const hasNextTier = Boolean(loyalty.nextTier);
  const targetPoints = lifetime + pointsToNext;
  const progressPct = hasNextTier && targetPoints > 0
    ? Math.max(4, Math.min(100, Math.round((lifetime / targetPoints) * 100)))
    : 100;

  const r = 44;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (progressPct / 100) * circ;

  const imgUrl = resolveImageUrl(p.profileImageUrl);
  const initials = (p.fullName || "MK").trim().charAt(0).toUpperCase();
  const addresses = Array.isArray(p.addresses) ? p.addresses : [];
  const orders = Array.isArray(p.orders) ? p.orders.slice(0, 4) : [];
  const coupons = Array.isArray(p.userCoupons) ? p.userCoupons : [];
  const recentTx = Array.isArray(loyalty.recentTransactions) ? loyalty.recentTransactions.slice(0, 4) : [];

  state.root.innerHTML = `
    <header class="acc-page-header">
      <div class="acc-page-title-row">
        ${icon("user")}
        <h1 class="acc-page-title">${esc(t("account.pageTitle"))}</h1>
      </div>
      <p class="acc-page-subtitle">${esc(t("account.pageSubtitle"))}</p>
    </header>

    <!-- Profile Hero Banner -->
    <section class="acc-hero-card">
      <div class="acc-avatar-box">
        <div class="acc-avatar-ring">
          ${imgUrl
            ? `<img src="${esc(imgUrl)}" alt="${esc(p.fullName)}" class="acc-avatar-img" />`
            : `<span class="acc-avatar-initials">${esc(initials)}</span>`
          }
        </div>
        ${imgUrl ? `
          <button type="button" id="btn-remove-avatar" class="acc-avatar-remove-btn" title="${esc(t("account.removePhoto"))}">
            ${icon("x")}
          </button>
        ` : ""}
        <button type="button" id="btn-trigger-avatar" class="acc-avatar-upload-btn" title="${esc(t("account.changePhoto"))}">
          ${SVG.camera}
        </button>
        <input type="file" id="acc-avatar-input" accept="image/*" hidden />
      </div>

      <div class="acc-hero-identity">
        <div class="acc-hero-name-row">
          <h2 class="acc-hero-name">${esc(p.fullName)}</h2>
          ${loyalty.currentTier ? `
            <span class="acc-tier-pill">
              ${esc(loyalty.currentTier)} ${icon("star")}
            </span>
          ` : ""}
        </div>
        <div class="acc-hero-contact">
          <span>${esc(p.email)}</span>
          ${p.phoneNumber ? `<span>${esc(p.phoneNumber)}</span>` : ""}
        </div>
        <div class="acc-hero-since">
          ${icon("calendar")}
          <span>${esc(t("account.memberSince"))}: ${esc(formatDate(p.createdAt))}</span>
        </div>
      </div>

      <div class="acc-hero-right">
        <button type="button" id="btn-hero-edit" class="acc-edit-profile-btn">
          ${icon("pencil")}
          <span>${esc(t("account.editProfile"))}</span>
        </button>
        <div class="acc-kpi-strip">
          <a href="${esc(route("orders"))}" class="acc-kpi-box">
            <div class="acc-kpi-top">${icon("package")} <span>${esc(formatNumber(p.ordersCount ?? 0))}</span></div>
            <span class="acc-kpi-label">${esc(t("account.kpiOrders"))}</span>
          </a>
          <a href="${esc(route("wishlist"))}" class="acc-kpi-box">
            <div class="acc-kpi-top">${icon("heart")} <span>${esc(formatNumber(p.wishlistItemsCount ?? 0))}</span></div>
            <span class="acc-kpi-label">${esc(t("account.kpiWishlist"))}</span>
          </a>
          <a href="#card-fan-requests" class="acc-kpi-box">
            <div class="acc-kpi-top">${icon("flame")} <span>${esc(formatNumber(p.fanRequestsCount ?? 0))}</span></div>
            <span class="acc-kpi-label">${esc(t("account.kpiFanRequests"))}</span>
          </a>
          <a href="#card-loyalty" class="acc-kpi-box">
            <div class="acc-kpi-top">${icon("sparkles")} <span>${esc(formatNumber(balance))}</span></div>
            <span class="acc-kpi-label">${esc(t("account.kpiLoyalty"))}</span>
          </a>
        </div>
      </div>
    </section>

    <!-- Row 1: 1. Personal Information & 2. Addresses -->
    <div class="acc-grid-row acc-grid-row--personal-addr">
      <section class="acc-card" id="card-personal">
        <div class="acc-card__head">
          <div class="acc-card__title-wrap">
            <span class="acc-step-num">1</span>
            <h2 class="acc-card__title">${esc(t("account.personalTitle"))}</h2>
          </div>
        </div>
        <form id="acc-personal-form">
          <div class="acc-form-group">
            <label class="acc-form-label" for="info-fullname">${esc(t("account.fullName"))}</label>
            <div class="acc-input-wrap">
              <input type="text" id="info-fullname" class="acc-input" value="${esc(p.fullName || "")}" required />
              <button type="button" class="acc-input-icon-btn" id="btn-focus-name" title="${esc(t("account.editBtn"))}">
                ${icon("pencil")}
              </button>
            </div>
          </div>
          <div class="acc-form-group">
            <label class="acc-form-label" for="info-email">${esc(t("account.email"))}</label>
            <div class="acc-input-wrap">
              <input type="email" id="info-email" class="acc-input" value="${esc(p.email || "")}" readonly />
            </div>
          </div>
          <div class="acc-form-group">
            <label class="acc-form-label" for="info-phone">${esc(t("account.phone"))}</label>
            <div class="acc-input-wrap">
              <input type="tel" id="info-phone" class="acc-input" value="${esc(p.phoneNumber || "")}" />
            </div>
          </div>
          <div class="acc-form-footer-end">
            <button type="submit" class="btn btn--primary" ${state.savingProfile ? "disabled" : ""}>
              ${esc(state.savingProfile ? t("account.saving") : t("account.saveChanges"))}
            </button>
          </div>
        </form>
      </section>

      <section class="acc-card" id="card-addresses">
        <div class="acc-card__head">
          <div class="acc-card__title-wrap">
            <span class="acc-step-num">2</span>
            <h2 class="acc-card__title">${esc(t("account.addressesTitle"))}</h2>
          </div>
          <button type="button" id="btn-add-address" class="btn-acc-outline-gold">
            ${icon("plus")}
            <span>${esc(t("account.addAddress"))}</span>
          </button>
        </div>

        ${addresses.length ? `
          <div class="acc-addresses-grid">
            ${addresses.map((addr) => {
              const isConfirming = state.confirmDeleteAddressId === addr.id;
              return `
                <article class="acc-address-card">
                  <div>
                    <div class="acc-address-card__head">
                      <div class="acc-address-card__title">
                        ${SVG.home}
                        <span>${esc(addr.addressName || t("account.addressLabelDefault"))}</span>
                      </div>
                    </div>
                    <div class="acc-address-kv">
                      <span class="acc-address-kv__k">${esc(t("account.governorate"))}</span>
                      <span class="acc-address-kv__v">${esc(addr.governorate || "—")}</span>
                      <span class="acc-address-kv__k">${esc(t("account.area"))}</span>
                      <span class="acc-address-kv__v">${esc(addr.area || "—")}</span>
                      <span class="acc-address-kv__k">${esc(t("account.country"))}</span>
                      <span class="acc-address-kv__v">${esc(addr.country || "—")}</span>
                      <span class="acc-address-kv__k">${esc(t("account.details"))}</span>
                      <span class="acc-address-kv__v">${esc(addr.detailedAddress || "—")}</span>
                      <span class="acc-address-kv__k">${esc(t("account.phone"))}</span>
                      <span class="acc-address-kv__v">${esc(addr.phoneNumber || "—")}</span>
                    </div>
                  </div>
                  <div class="acc-address-card__actions">
                    ${isConfirming ? `
                      <button type="button" class="acc-addr-action acc-addr-action--del" data-confirm-del-addr="${addr.id}">
                        ${esc(t("account.confirmDelete"))}
                      </button>
                      <button type="button" class="acc-addr-action acc-addr-action--edit" data-cancel-del-addr="${addr.id}">
                        ${esc(t("account.cancel"))}
                      </button>
                    ` : `
                      <button type="button" class="acc-addr-action acc-addr-action--edit" data-edit-addr="${addr.id}">
                        ${icon("pencil")} <span>${esc(t("account.editBtn"))}</span>
                      </button>
                      <button type="button" class="acc-addr-action acc-addr-action--del" data-del-addr="${addr.id}">
                        ${SVG.trash} <span>${esc(t("account.deleteBtn"))}</span>
                      </button>
                    `}
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        ` : `<div class="acc-empty-mini">${esc(t("account.noAddresses"))}</div>`}
      </section>
    </div>

    <!-- Row 2: 3. My Orders -->
    <section class="acc-card acc-card--full" id="card-orders">
      <div class="acc-card__head">
        <div class="acc-card__title-wrap">
          <span class="acc-step-num">3</span>
          <h2 class="acc-card__title">${esc(t("account.ordersTitle"))}</h2>
        </div>
        <a href="${esc(route("orders"))}" class="acc-link-arrow">
          <span>${esc(t("account.viewAllOrders"))}</span>
          ${icon("arrowRight")}
        </a>
      </div>

      ${orders.length ? `
        <div class="acc-orders-grid">
          ${orders.map((ord) => {
            const st = normEnum(ord.status, ORDER_STATUS_LIST, "pending");
            const ordUrl = `${route("orders")}?id=${encodeURIComponent(ord.id)}`;
            return `
              <a href="${esc(ordUrl)}" class="acc-order-tile">
                <div class="acc-order-tile__thumb">${icon("package")}</div>
                <div class="acc-order-tile__body">
                  <div class="acc-order-tile__top">
                    <span class="acc-order-tile__num">${esc(ord.orderNumber || `#${ord.id}`)}</span>
                    <span class="acc-order-tile__arrow">${icon("arrowRight")}</span>
                  </div>
                  <div class="acc-order-tile__count">${esc(ord.itemsCount ?? 0)} ${esc(t("orders.itemsUnit"))}</div>
                  <span class="acc-pill acc-pill--${esc(st)}">${esc(getOrderStatusLabel(st))}</span>
                  <div class="acc-order-tile__date">${esc(formatDate(ord.createdAt))}</div>
                  <div class="acc-order-tile__total">${esc(formatMoney(ord.totalAmount))}</div>
                </div>
              </a>
            `;
          }).join("")}
        </div>
      ` : `<div class="acc-empty-mini">${esc(t("account.noOrders"))}</div>`}
    </section>

    <!-- Row 3: 4. Security & 5. Loyalty -->
    <div class="acc-grid-row acc-grid-row--sec-loyalty">
      <section class="acc-card" id="card-security">
        <div class="acc-card__head">
          <div class="acc-card__title-wrap">
            <span class="acc-step-num">4</span>
            <h2 class="acc-card__title">${esc(t("account.securityTitle"))}</h2>
          </div>
        </div>
        <p class="acc-card__sub">${esc(t("account.securitySub"))}</p>

        <form id="acc-password-form">
          <div class="acc-form-group">
            <label class="acc-form-label" for="sec-current-pw">${esc(t("account.currentPassword"))}</label>
            <div class="acc-input-wrap">
              <input type="password" id="sec-current-pw" class="acc-input" placeholder="${esc(t("account.currentPasswordPh"))}" required />
              <button type="button" class="acc-input-icon-btn" data-toggle-pw="sec-current-pw" aria-label="Toggle password">
                ${SVG.eye}
              </button>
            </div>
          </div>
          <div class="acc-form-group">
            <label class="acc-form-label" for="sec-new-pw">${esc(t("account.newPassword"))}</label>
            <div class="acc-input-wrap">
              <input type="password" id="sec-new-pw" class="acc-input" placeholder="${esc(t("account.newPasswordPh"))}" required />
              <button type="button" class="acc-input-icon-btn" data-toggle-pw="sec-new-pw" aria-label="Toggle password">
                ${SVG.eye}
              </button>
            </div>
          </div>
          <div class="acc-form-group">
            <label class="acc-form-label" for="sec-confirm-pw">${esc(t("account.confirmPassword"))}</label>
            <div class="acc-input-wrap">
              <input type="password" id="sec-confirm-pw" class="acc-input" placeholder="${esc(t("account.confirmPasswordPh"))}" required />
              <button type="button" class="acc-input-icon-btn" data-toggle-pw="sec-confirm-pw" aria-label="Toggle password">
                ${SVG.eye}
              </button>
            </div>
          </div>
          <div class="acc-form-footer-end">
            <button type="submit" class="btn-acc-outline-gold" ${state.savingPassword ? "disabled" : ""}>
              ${icon("lock")}
              <span>${esc(state.savingPassword ? t("account.updatingPw") : t("account.updatePassword"))}</span>
            </button>
          </div>
        </form>
      </section>

      <section class="acc-card" id="card-loyalty">
        <div class="acc-card__head">
          <div class="acc-card__title-wrap">
            <span class="acc-step-num">5</span>
            <h2 class="acc-card__title">${esc(t("account.loyaltyTitle"))}</h2>
          </div>
        </div>

        <div class="acc-loyalty-top">
          <div class="acc-ring-wrap">
            <svg class="acc-ring-svg" viewBox="0 0 100 100">
              <circle class="acc-ring-track" cx="50" cy="50" r="${r}"></circle>
              <circle class="acc-ring-fill" cx="50" cy="50" r="${r}"
                stroke-dasharray="${circ}"
                stroke-dashoffset="${dashOffset}"></circle>
            </svg>
            <div class="acc-ring-center">
              <span class="acc-ring-val">${esc(formatNumber(balance))}</span>
              <span class="acc-ring-lbl">${esc(t("account.pointsWord"))}</span>
            </div>
          </div>

          <div class="acc-tier-box">
            <div class="acc-tier-caption">${esc(t("account.currentLevel"))}</div>
            <div class="acc-tier-title">
              <span>${esc(loyalty.currentTier || "—")}</span>
              ${icon("star")}
            </div>
            <div class="acc-progress-row">
              <div class="acc-progress-bar">
                <div style="width:${progressPct}%;"></div>
              </div>
              <span class="acc-progress-ratio">
                ${hasNextTier
                  ? `${esc(formatNumber(lifetime))} / ${esc(formatNumber(targetPoints))}`
                  : `${esc(formatNumber(lifetime))} ${esc(t("account.pointsWord"))}`}
              </span>
            </div>
            <div class="acc-next-tier-hint">
              ${hasNextTier
                ? esc(t("account.pointsToNextTier", { points: formatNumber(pointsToNext), tier: loyalty.nextTier }))
                : esc(t("account.topTierReached"))}
            </div>
          </div>
        </div>

        <div class="acc-activity-head">${esc(t("account.recentActivity"))}</div>
        ${recentTx.length ? `
          <div class="acc-activity-list">
            ${recentTx.map((tx) => {
              const type = normEnum(tx.type, LOYALTY_TYPE_LIST, "earn");
              const isEarn = type === "earn";
              const sign = isEarn ? "+" : "-";
              return `
                <div class="acc-activity-row">
                  <span class="acc-pts-delta ${isEarn ? "acc-pts-delta--earn" : "acc-pts-delta--redeem"}">
                    ${sign}${esc(formatNumber(Math.abs(tx.points ?? 0)))}
                  </span>
                  <span class="acc-activity-desc" title="${esc(tx.description)}">${esc(tx.description || "—")}</span>
                  <span class="acc-activity-date">${esc(formatDate(tx.createdAt))}</span>
                </div>
              `;
            }).join("")}
          </div>
        ` : `<div class="acc-empty-mini" style="margin-bottom:14px;">${esc(t("account.noLoyaltyTx"))}</div>`}

        <div class="acc-form-footer-end" style="margin-top:auto;">
          <a href="${esc(route("loyalty"))}" class="acc-link-arrow">
            <span>${esc(t("account.viewAllLoyalty"))}</span>
            ${icon("arrowRight")}
          </a>
        </div>
      </section>
    </div>

    <!-- Row 4: 6. Coupons & 7. My Fan Requests -->
    <div class="acc-grid-row acc-grid-row--coupons-fans">
      <section class="acc-card" id="card-coupons">
        <div class="acc-card__head">
          <div class="acc-card__title-wrap">
            <span class="acc-step-num">6</span>
            <h2 class="acc-card__title">${esc(t("account.couponsTitle"))}</h2>
          </div>
          <a href="${esc(route("coupons"))}?tab=my" class="acc-link-arrow">
            <span>${esc(t("account.viewAllCoupons"))}</span>
            ${icon("arrowRight")}
          </a>
        </div>

        ${coupons.length ? `
          <div class="acc-coupons-list">
            ${coupons.slice(0, 4).map(renderCouponTicket).join("")}
          </div>
        ` : `<div class="acc-empty-mini">${esc(t("account.noCoupons"))}</div>`}
      </section>

      <section class="acc-card" id="card-fan-requests">
        <div class="acc-card__head">
          <div class="acc-card__title-wrap">
            <span class="acc-step-num">7</span>
            <h2 class="acc-card__title">${esc(t("account.fanRequestsTitle"))}</h2>
          </div>
          <a href="${esc(route("fanRequests"))}?scope=mine" class="acc-link-arrow">
            <span>${esc(t("account.viewAllRequests"))}</span>
            ${icon("arrowRight")}
          </a>
        </div>

        ${state.fanRequests.length ? `
          <table class="acc-fan-table">
            <thead>
              <tr>
                <th>${esc(t("account.colRequest"))}</th>
                <th>${esc(t("account.colLikes"))}</th>
                <th>${esc(t("account.colStatus"))}</th>
              </tr>
            </thead>
            <tbody>
              ${state.fanRequests.slice(0, 5).map((fr) => {
                const st = normEnum(fr.status, FAN_STATUS_LIST, "pending");
                const thumb = resolveImageUrl(fr.imageUrl) || "../../assets/images/logo.png";
                return `
                  <tr>
                    <td>
                      <div class="acc-fan-req-cell">
                        <img src="${esc(thumb)}" alt="${esc(fr.name)}" class="acc-fan-thumb" />
                        <div>
                          <div class="acc-fan-name">${esc(fr.name)}</div>
                          <div class="acc-fan-desc">${esc(fr.description || "")}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span class="acc-fan-likes">${esc(formatNumber(fr.likesCount ?? 0))} ${icon("heart")}</span>
                    </td>
                    <td>
                      <span class="acc-pill acc-pill--${esc(st)}">${esc(getFanStatusLabel(st))}</span>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        ` : `<div class="acc-empty-mini">${esc(t("account.noFanRequests"))}</div>`}
      </section>
    </div>

    <!-- Row 5: Danger Zone -->
    <section class="acc-danger-card">
      <div class="acc-danger-left">
        ${icon("alertCircle")}
        <div>
          <h2 class="acc-danger-title">${esc(t("account.dangerTitle"))}</h2>
          <p class="acc-danger-desc">${esc(t("account.dangerDesc"))}</p>
        </div>
      </div>
      <div class="acc-danger-actions">
        <button type="button" id="btn-acc-logout" class="btn-acc-danger-outline">
          ${icon("logout")}
          <span>${esc(t("account.logoutBtn"))}</span>
        </button>
        <button type="button" id="btn-acc-delete" class="btn-acc-danger-solid">
          ${SVG.trash}
          <span>${esc(t("account.deleteAccountBtn"))}</span>
        </button>
      </div>
    </section>

    <div id="acc-modal-host"></div>
  `;

  bindEvents();
}

function bindEvents() {
  // Hero edit scroll
  document.getElementById("btn-hero-edit")?.addEventListener("click", () => {
    const input = document.getElementById("info-fullname");
    document.getElementById("card-personal")?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => input?.focus(), 250);
  });

  document.getElementById("btn-focus-name")?.addEventListener("click", () => {
    document.getElementById("info-fullname")?.focus();
  });

  // Avatar upload & delete
  const fileInput = document.getElementById("acc-avatar-input");
  document.getElementById("btn-trigger-avatar")?.addEventListener("click", () => fileInput?.click());
  fileInput?.addEventListener("change", handleAvatarUpload);
  document.getElementById("btn-remove-avatar")?.addEventListener("click", handleAvatarDelete);

  // Personal info submit
  document.getElementById("acc-personal-form")?.addEventListener("submit", handleSavePersonalInfo);

  // Password toggles & submit
  state.root.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.togglePw);
      if (!target) return;
      const show = target.type === "password";
      target.type = show ? "text" : "password";
      btn.innerHTML = show ? SVG.eyeOff : SVG.eye;
    });
  });
  document.getElementById("acc-password-form")?.addEventListener("submit", handleChangePassword);

  // Addresses CRUD
  document.getElementById("btn-add-address")?.addEventListener("click", () => openAddressModal(null));
  state.root.querySelectorAll("[data-edit-addr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.editAddr);
      const addr = (state.profile?.addresses || []).find((a) => a.id === id);
      if (addr) openAddressModal(addr);
    });
  });
  state.root.querySelectorAll("[data-del-addr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.confirmDeleteAddressId = Number(btn.dataset.delAddr);
      renderAccount();
    });
  });
  state.root.querySelectorAll("[data-cancel-del-addr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.confirmDeleteAddressId = null;
      renderAccount();
    });
  });
  state.root.querySelectorAll("[data-confirm-del-addr]").forEach((btn) => {
    btn.addEventListener("click", () => handleDeleteAddress(Number(btn.dataset.confirmDelAddr)));
  });

  // Coupons
  bindCouponButtons(state.root);
  document.getElementById("btn-view-coupons-all")?.addEventListener("click", () => openCouponsModal(1));

  // Loyalty modal
  document.getElementById("btn-view-loyalty-all")?.addEventListener("click", () => openLoyaltyModal(1));

  // Danger zone
  document.getElementById("btn-acc-logout")?.addEventListener("click", () => signOut());
  document.getElementById("btn-acc-delete")?.addEventListener("click", openDeleteAccountModal);
}

function bindCouponButtons(scope) {
  scope.querySelectorAll("[data-apply-coupon]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const code = btn.dataset.applyCoupon;
      const coupons = state.profile?.userCoupons || [];
      const found = coupons.find((c) => c.code === code);
      if (!found) return;
      saveCouponSession(found);
      showToast(t("account.couponAppliedToast", { code: found.code }), "success");
      renderAccount();
    });
  });
}

async function handleAvatarUpload(e) {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file || state.uploadingAvatar) return;

  if (!file.type || !file.type.startsWith("image/")) {
    showToast(t("account.invalidImageType"), "warning");
    return;
  }

  openAvatarCropperModal(file);
}

function openAvatarCropperModal(file) {
  const host = document.getElementById("acc-modal-host");
  if (!host) return;

  const objUrl = URL.createObjectURL(file);
  const cleanupUrl = () => {
    try { URL.revokeObjectURL(objUrl); } catch {}
  };

  host.innerHTML = `
    <div class="acc-modal-backdrop" id="acc-modal-backdrop">
      <div class="acc-modal" role="dialog" aria-modal="true" style="max-width:460px;">
        <div class="acc-modal__head">
          <h3 class="acc-modal__title">${esc(t("account.cropTitle"))}</h3>
          <button type="button" class="acc-modal__close" id="btn-close-modal">${icon("x")}</button>
        </div>

        <div class="acc-crop-stage-wrap">
          <div class="acc-crop-stage" id="acc-crop-stage">
            <img id="acc-crop-img" src="${esc(objUrl)}" alt="Crop preview" />
            <div class="acc-crop-circle-mask"></div>
          </div>
          <p class="acc-crop-hint">${esc(t("account.cropHint"))}</p>
        </div>

        <div class="acc-crop-controls">
          <div class="acc-crop-preview-box" title="${esc(t("account.cropPreviewLabel"))}">
            <div class="acc-crop-mini-circle" id="acc-crop-mini-wrap">
              <img id="acc-crop-mini-img" src="${esc(objUrl)}" alt="Avatar preview" />
            </div>
            <span>${esc(t("account.cropPreviewLabel"))}</span>
          </div>

          <div class="acc-crop-zoom-box">
            <span class="acc-crop-zoom-label">${esc(t("account.cropZoomLabel"))}</span>
            <div class="acc-crop-zoom-row">
              <button type="button" class="acc-crop-step-btn" id="btn-crop-zoom-out" aria-label="Zoom out">−</button>
              <input type="range" id="acc-crop-zoom" class="acc-crop-zoom-slider" min="1" max="3" step="0.01" value="1" />
              <button type="button" class="acc-crop-step-btn" id="btn-crop-zoom-in" aria-label="Zoom in">+</button>
            </div>
          </div>
        </div>

        <div class="acc-modal__actions">
          <button type="button" class="btn btn--ghost" id="btn-cancel-modal">${esc(t("account.cancel"))}</button>
          <button type="button" class="btn btn--primary" id="btn-crop-save">${esc(t("account.cropSaveBtn"))}</button>
        </div>
      </div>
    </div>
  `;

  const stageEl = document.getElementById("acc-crop-stage");
  const imgEl = document.getElementById("acc-crop-img");
  const miniWrapEl = document.getElementById("acc-crop-mini-wrap");
  const miniImgEl = document.getElementById("acc-crop-mini-img");
  const zoomInput = document.getElementById("acc-crop-zoom");
  const saveBtn = document.getElementById("btn-crop-save");

  const crop = {
    nw: 1,
    nh: 1,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    baseOffsetX: 0,
    baseOffsetY: 0,
  };

  function getBoxSize() {
    return stageEl?.clientWidth || 300;
  }

  function updateTransform() {
    const box = getBoxSize();
    const baseScale = Math.max(box / crop.nw, box / crop.nh);
    const dispW = crop.nw * baseScale * crop.zoom;
    const dispH = crop.nh * baseScale * crop.zoom;
    const maxX = Math.max(0, (dispW - box) / 2);
    const maxY = Math.max(0, (dispH - box) / 2);

    crop.offsetX = Math.max(-maxX, Math.min(maxX, crop.offsetX));
    crop.offsetY = Math.max(-maxY, Math.min(maxY, crop.offsetY));

    const left = box / 2 - dispW / 2 + crop.offsetX;
    const top = box / 2 - dispH / 2 + crop.offsetY;

    if (imgEl) {
      imgEl.style.width = `${dispW}px`;
      imgEl.style.height = `${dispH}px`;
      imgEl.style.left = `${left}px`;
      imgEl.style.top = `${top}px`;
    }

    if (miniImgEl && miniWrapEl) {
      const miniBox = miniWrapEl.clientWidth || 56;
      const ratio = miniBox / box;
      miniImgEl.style.width = `${dispW * ratio}px`;
      miniImgEl.style.height = `${dispH * ratio}px`;
      miniImgEl.style.left = `${left * ratio}px`;
      miniImgEl.style.top = `${top * ratio}px`;
    }
  }

  imgEl.onload = () => {
    crop.nw = imgEl.naturalWidth || 1;
    crop.nh = imgEl.naturalHeight || 1;
    updateTransform();
  };
  if (imgEl.complete && imgEl.naturalWidth) {
    crop.nw = imgEl.naturalWidth;
    crop.nh = imgEl.naturalHeight;
    updateTransform();
  }

  stageEl?.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    crop.dragging = true;
    crop.startX = ev.clientX;
    crop.startY = ev.clientY;
    crop.baseOffsetX = crop.offsetX;
    crop.baseOffsetY = crop.offsetY;
    stageEl.setPointerCapture(ev.pointerId);
  });

  stageEl?.addEventListener("pointermove", (ev) => {
    if (!crop.dragging) return;
    crop.offsetX = crop.baseOffsetX + (ev.clientX - crop.startX);
    crop.offsetY = crop.baseOffsetY + (ev.clientY - crop.startY);
    updateTransform();
  });

  const endDrag = () => { crop.dragging = false; };
  stageEl?.addEventListener("pointerup", endDrag);
  stageEl?.addEventListener("pointercancel", endDrag);

  stageEl?.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const delta = ev.deltaY < 0 ? 0.1 : -0.1;
    crop.zoom = Math.max(1, Math.min(3, +(crop.zoom + delta).toFixed(2)));
    if (zoomInput) zoomInput.value = String(crop.zoom);
    updateTransform();
  }, { passive: false });

  zoomInput?.addEventListener("input", () => {
    crop.zoom = Number(zoomInput.value) || 1;
    updateTransform();
  });

  document.getElementById("btn-crop-zoom-out")?.addEventListener("click", () => {
    crop.zoom = Math.max(1, +(crop.zoom - 0.15).toFixed(2));
    if (zoomInput) zoomInput.value = String(crop.zoom);
    updateTransform();
  });

  document.getElementById("btn-crop-zoom-in")?.addEventListener("click", () => {
    crop.zoom = Math.min(3, +(crop.zoom + 0.15).toFixed(2));
    if (zoomInput) zoomInput.value = String(crop.zoom);
    updateTransform();
  });

  const closeAndClean = () => {
    cleanupUrl();
    closeModal();
  };

  document.getElementById("btn-close-modal")?.addEventListener("click", closeAndClean);
  document.getElementById("btn-cancel-modal")?.addEventListener("click", closeAndClean);
  document.getElementById("acc-modal-backdrop")?.addEventListener("click", (ev) => {
    if (ev.target.id === "acc-modal-backdrop") closeAndClean();
  });

  saveBtn?.addEventListener("click", async () => {
    if (state.uploadingAvatar) return;
    state.uploadingAvatar = true;
    saveBtn.disabled = true;
    saveBtn.textContent = t("account.cropUploadingBtn");

    try {
      const box = getBoxSize();
      const baseScale = Math.max(box / crop.nw, box / crop.nh);
      const totalScale = baseScale * crop.zoom;
      const dispW = crop.nw * totalScale;
      const dispH = crop.nh * totalScale;
      const left = box / 2 - dispW / 2 + crop.offsetX;
      const top = box / 2 - dispH / 2 + crop.offsetY;

      const srcX = (0 - left) / totalScale;
      const srcY = (0 - top) / totalScale;
      const srcW = box / totalScale;
      const srcH = box / totalScale;

      const outSize = 512;
      const canvas = document.createElement("canvas");
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(imgEl, srcX, srcY, srcW, srcH, 0, 0, outSize, outSize);

      const isPng = file.type === "image/png";
      const mime = isPng ? "image/png" : "image/jpeg";
      const ext = isPng ? "png" : "jpg";
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.92));

      const fd = new FormData();
      fd.append("UserImage", blob || file, `avatar.${ext}`);

      const res = await uploadUserImage(fd);
      state.uploadingAvatar = false;

      if (res.status === 401) {
        closeAndClean();
        return renderGuest();
      }
      if (res.ok && res.data) {
        state.profile = { ...state.profile, ...res.data };
        await loadUser({ fresh: true });
        closeAndClean();
        showToast(t("account.photoUpdated"), "success");
        renderAccount();
      } else {
        saveBtn.disabled = false;
        saveBtn.textContent = t("account.cropSaveBtn");
        showToast(res.data?.message || res.data?.Message || t("account.photoError"), "error");
      }
    } catch {
      state.uploadingAvatar = false;
      saveBtn.disabled = false;
      saveBtn.textContent = t("account.cropSaveBtn");
      showToast(t("account.photoError"), "error");
    }
  });
}

async function handleAvatarDelete() {
  const res = await deleteUserImage();
  if (res.status === 401) return renderGuest();
  if (res.ok) {
    state.profile = { ...state.profile, ...(res.data || {}), profileImageUrl: null };
    await loadUser({ fresh: true });
    showToast(t("account.photoRemoved"), "info");
    renderAccount();
  } else {
    showToast(res.data?.message || t("account.photoError"), "error");
  }
}

async function handleSavePersonalInfo(e) {
  e.preventDefault();
  if (state.savingProfile) return;
  const fullName = document.getElementById("info-fullname")?.value.trim();
  const phoneNumber = document.getElementById("info-phone")?.value.trim();

  if (!fullName) {
    showToast(t("account.nameRequired"), "warning");
    return;
  }

  state.savingProfile = true;
  renderAccount();
  const res = await editUserProfile({ fullName, phoneNumber });
  state.savingProfile = false;

  if (res.status === 401) return renderGuest();
  if (res.ok && res.data) {
    state.profile = { ...state.profile, ...res.data };
    await loadUser({ fresh: true });
    showToast(t("account.profileUpdated"), "success");
  } else {
    showToast(res.data?.message || res.data?.Message || t("account.profileError"), "error");
  }
  renderAccount();
}

async function handleChangePassword(e) {
  e.preventDefault();
  if (state.savingPassword) return;
  const currentPassword = document.getElementById("sec-current-pw")?.value || "";
  const newPassword = document.getElementById("sec-new-pw")?.value || "";
  const confirmPassword = document.getElementById("sec-confirm-pw")?.value || "";

  if (newPassword !== confirmPassword) {
    showToast(t("account.passwordMismatch"), "warning");
    return;
  }

  state.savingPassword = true;
  renderAccount();
  const res = await changePasswordRequest({ currentPassword, newPassword });
  state.savingPassword = false;

  if (res.status === 401) return renderGuest();
  if (res.ok && res.data?.isSuccess !== false) {
    showToast(res.data?.message || t("account.passwordUpdated"), "success");
    renderAccount();
  } else {
    showToast(res.data?.message || res.data?.Message || t("account.passwordError"), "error");
    renderAccount();
  }
}

async function handleDeleteAddress(addressId) {
  const res = await deleteUserAddress(addressId);
  state.confirmDeleteAddressId = null;
  if (res.status === 401) return renderGuest();
  if (res.ok && res.data?.isSuccess !== false) {
    showToast(res.data?.message || t("account.addressDeleted"), "success");
    await loadAccountData();
  } else {
    showToast(res.data?.message || t("account.addressDeleteError"), "error");
    renderAccount();
  }
}

function closeModal() {
  const host = document.getElementById("acc-modal-host");
  if (host) host.innerHTML = "";
}

async function openAddressModal(existing = null) {
  const host = document.getElementById("acc-modal-host");
  if (!host) return;
  const isEdit = Boolean(existing);

  if (!state.countries.length) {
    const cRes = await fetchCountries();
    if (cRes.ok && Array.isArray(cRes.data)) state.countries = cRes.data;
  }

  host.innerHTML = `
    <div class="acc-modal-backdrop" id="acc-modal-backdrop">
      <div class="acc-modal" role="dialog" aria-modal="true">
        <div class="acc-modal__head">
          <h3 class="acc-modal__title">${esc(isEdit ? t("account.editAddressTitle") : t("account.addAddressTitle"))}</h3>
          <button type="button" class="acc-modal__close" id="btn-close-modal">${icon("x")}</button>
        </div>
        <form id="acc-address-form">
          <div class="acc-modal-grid-2">
            <div class="acc-form-group">
              <label class="acc-form-label" for="addr-name">${esc(t("checkout.addressNameLabel"))}</label>
              <input id="addr-name" class="acc-input" required value="${esc(existing?.addressName || "")}" placeholder="${esc(t("checkout.addressNamePlaceholder"))}" />
            </div>
            <div class="acc-form-group">
              <label class="acc-form-label" for="addr-recipient">${esc(t("checkout.recipientLabel"))}</label>
              <input id="addr-recipient" class="acc-input" required value="${esc(existing?.recipientName || state.profile?.fullName || "")}" />
            </div>
          </div>
          <div class="acc-modal-grid-2">
            <div class="acc-form-group">
              <label class="acc-form-label" for="addr-country">${esc(t("checkout.countryLabel"))}</label>
              <select id="addr-country" class="acc-input" required></select>
            </div>
            <div class="acc-form-group">
              <label class="acc-form-label" for="addr-gov">${esc(t("checkout.governorateLabel"))}</label>
              <select id="addr-gov" class="acc-input" required></select>
            </div>
          </div>
          <div class="acc-modal-grid-2">
            <div class="acc-form-group">
              <label class="acc-form-label" for="addr-area">${esc(t("checkout.areaLabel"))}</label>
              <input id="addr-area" class="acc-input" required value="${esc(existing?.area || "")}" />
            </div>
            <div class="acc-form-group">
              <label class="acc-form-label" for="addr-phone">${esc(t("checkout.phoneLabel"))}</label>
              <input id="addr-phone" type="tel" class="acc-input" required value="${esc(existing?.phoneNumber || state.profile?.phoneNumber || "")}" />
            </div>
          </div>
          <div class="acc-form-group">
            <label class="acc-form-label" for="addr-details">${esc(t("checkout.detailedAddressLabel"))}</label>
            <input id="addr-details" class="acc-input" required value="${esc(existing?.detailedAddress || "")}" />
          </div>
          <div class="acc-form-group">
            <label class="acc-form-label" for="addr-notes">${esc(t("checkout.orderNotesOptional"))}</label>
            <input id="addr-notes" class="acc-input" value="${esc(existing?.notes || "")}" />
          </div>
          <div class="acc-modal__actions">
            <button type="button" class="btn btn--ghost" id="btn-cancel-modal">${esc(t("account.cancel"))}</button>
            <button type="submit" class="btn btn--primary" id="btn-save-addr">${esc(t("checkout.saveAddressBtn"))}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById("btn-close-modal")?.addEventListener("click", closeModal);
  document.getElementById("btn-cancel-modal")?.addEventListener("click", closeModal);
  document.getElementById("acc-modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "acc-modal-backdrop") closeModal();
  });

  const countrySel = document.getElementById("addr-country");
  const govSel = document.getElementById("addr-gov");

  async function fillGovs(countryId, selectedGovName = "") {
    if (!countryId || !govSel) return;
    const gRes = await fetchCountryGovernorates(countryId);
    const govs = gRes.ok && Array.isArray(gRes.data) ? gRes.data : [];
    govSel.innerHTML = govs.map((g) => `<option value="${esc(g.name)}">${esc(g.name)}</option>`).join("");
    if (selectedGovName) govSel.value = selectedGovName;
  }

  if (countrySel && state.countries.length) {
    countrySel.innerHTML = state.countries
      .map((c) => `<option value="${esc(c.name)}" data-id="${c.id}">${esc(c.name)}</option>`)
      .join("");
    if (existing?.country) countrySel.value = existing.country;
    const selectedOpt = countrySel.selectedOptions[0] || countrySel.options[0];
    await fillGovs(selectedOpt?.dataset.id, existing?.governorate || "");

    countrySel.addEventListener("change", async () => {
      const opt = countrySel.selectedOptions[0];
      await fillGovs(opt?.dataset.id);
    });
  }

  document.getElementById("acc-address-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("btn-save-addr");
    if (saveBtn) saveBtn.disabled = true;

    const payload = {
      ...(isEdit ? { id: existing.id } : {}),
      addressName: document.getElementById("addr-name")?.value.trim(),
      recipientName: document.getElementById("addr-recipient")?.value.trim(),
      country: countrySel?.value,
      governorate: govSel?.value,
      area: document.getElementById("addr-area")?.value.trim(),
      detailedAddress: document.getElementById("addr-details")?.value.trim(),
      phoneNumber: document.getElementById("addr-phone")?.value.trim(),
      notes: document.getElementById("addr-notes")?.value.trim() || null,
    };

    const res = isEdit ? await editUserAddress(payload) : await createUserAddress(payload);
    if (saveBtn) saveBtn.disabled = false;

    if (res.status === 401) {
      closeModal();
      return renderGuest();
    }
    if (res.ok && res.data?.isSuccess !== false) {
      closeModal();
      showToast(t("checkout.addressSaved"), "success");
      await loadAccountData();
    } else {
      showToast(res.data?.message || t("checkout.addressSaveError"), "error");
    }
  });
}

async function openLoyaltyModal(page = 1) {
  const host = document.getElementById("acc-modal-host");
  if (!host) return;
  const res = await fetchUserLoyaltyTransactions({ page, pageSize: 8 });
  if (res.status === 401) return renderGuest();
  const data = res.data || {};
  const items = Array.isArray(data.items) ? data.items : Array.isArray(data.data) ? data.data : [];
  const totalCount = data.totalCount ?? items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / 8));

  host.innerHTML = `
    <div class="acc-modal-backdrop" id="acc-modal-backdrop">
      <div class="acc-modal" role="dialog" aria-modal="true">
        <div class="acc-modal__head">
          <h3 class="acc-modal__title">${esc(t("account.loyaltyHistoryModalTitle"))}</h3>
          <button type="button" class="acc-modal__close" id="btn-close-modal">${icon("x")}</button>
        </div>
        ${items.length ? `
          <div class="acc-activity-list">
            ${items.map((tx) => {
              const type = normEnum(tx.type, LOYALTY_TYPE_LIST, "earn");
              const isEarn = type === "earn";
              return `
                <div class="acc-activity-row" style="padding:8px 0;border-bottom:1px solid var(--line);">
                  <span class="acc-pts-delta ${isEarn ? "acc-pts-delta--earn" : "acc-pts-delta--redeem"}">
                    ${isEarn ? "+" : "-"}${esc(formatNumber(Math.abs(tx.points ?? 0)))}
                  </span>
                  <span class="acc-activity-desc" style="white-space:normal;">${esc(tx.description || "—")}</span>
                  <span class="acc-activity-date">${esc(formatDate(tx.createdAt))}</span>
                </div>
              `;
            }).join("")}
          </div>
          <div class="acc-pagination">
            <button type="button" class="btn btn--ghost btn--sm" id="btn-loy-prev" ${page <= 1 ? "disabled" : ""}>‹</button>
            <span>${page} / ${totalPages}</span>
            <button type="button" class="btn btn--ghost btn--sm" id="btn-loy-next" ${page >= totalPages ? "disabled" : ""}>›</button>
          </div>
        ` : `<div class="acc-empty-mini">${esc(t("account.noLoyaltyTx"))}</div>`}
      </div>
    </div>
  `;

  document.getElementById("btn-close-modal")?.addEventListener("click", closeModal);
  document.getElementById("acc-modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "acc-modal-backdrop") closeModal();
  });
  document.getElementById("btn-loy-prev")?.addEventListener("click", () => openLoyaltyModal(page - 1));
  document.getElementById("btn-loy-next")?.addEventListener("click", () => openLoyaltyModal(page + 1));
}

async function openCouponsModal(page = 1) {
  const host = document.getElementById("acc-modal-host");
  if (!host) return;
  const res = await fetchUserCoupons({ pageIndex: page, pageSize: 6 });
  if (res.status === 401) return renderGuest();
  const data = res.data || {};
  const items = Array.isArray(data.items) ? data.items : Array.isArray(data.data) ? data.data : [];
  const totalCount = data.totalCount ?? items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / 6));

  host.innerHTML = `
    <div class="acc-modal-backdrop" id="acc-modal-backdrop">
      <div class="acc-modal" role="dialog" aria-modal="true" style="max-width:620px;">
        <div class="acc-modal__head">
          <h3 class="acc-modal__title">${esc(t("account.couponsTitle"))}</h3>
          <button type="button" class="acc-modal__close" id="btn-close-modal">${icon("x")}</button>
        </div>
        ${items.length ? `
          <div class="acc-coupons-list">${items.map(renderCouponTicket).join("")}</div>
          <div class="acc-pagination">
            <button type="button" class="btn btn--ghost btn--sm" id="btn-cpn-prev" ${page <= 1 ? "disabled" : ""}>‹</button>
            <span>${page} / ${totalPages}</span>
            <button type="button" class="btn btn--ghost btn--sm" id="btn-cpn-next" ${page >= totalPages ? "disabled" : ""}>›</button>
          </div>
        ` : `<div class="acc-empty-mini">${esc(t("account.noCoupons"))}</div>`}
      </div>
    </div>
  `;

  document.getElementById("btn-close-modal")?.addEventListener("click", closeModal);
  document.getElementById("acc-modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "acc-modal-backdrop") closeModal();
  });
  document.getElementById("btn-cpn-prev")?.addEventListener("click", () => openCouponsModal(page - 1));
  document.getElementById("btn-cpn-next")?.addEventListener("click", () => openCouponsModal(page + 1));
  bindCouponButtons(host);
}

function openDeleteAccountModal() {
  const host = document.getElementById("acc-modal-host");
  if (!host) return;
  host.innerHTML = `
    <div class="acc-modal-backdrop" id="acc-modal-backdrop">
      <div class="acc-modal" role="dialog" aria-modal="true" style="border-color:rgba(239,68,68,0.45);">
        <div class="acc-modal__head">
          <h3 class="acc-modal__title" style="color:#f87171;">${esc(t("account.deleteAccountBtn"))}</h3>
          <button type="button" class="acc-modal__close" id="btn-close-modal">${icon("x")}</button>
        </div>
        <p style="margin:0 0 12px;color:var(--muted);font-size:0.9rem;line-height:1.55;">
          ${esc(t("account.deleteAccountConfirmDesc"))}
        </p>
        <div class="acc-del-policy-box">
          <ul class="acc-del-policy-list">
            <li>${esc(t("account.deletePolicy1"))}</li>
            <li>${esc(t("account.deletePolicy2"))}</li>
            <li>${esc(t("account.deletePolicy3"))}</li>
          </ul>
        </div>
        <form id="acc-delete-account-form" novalidate>
          <label class="acc-del-ack" for="del-acc-ack">
            <input type="checkbox" id="del-acc-ack" />
            <span>${esc(t("account.deletePolicyAck"))}</span>
          </label>
          <div class="acc-form-group">
            <label class="acc-form-label" for="del-acc-pw">${esc(t("account.currentPassword"))}</label>
            <div class="acc-input-wrap">
              <input type="password" id="del-acc-pw" class="acc-input" required autocomplete="current-password" placeholder="${esc(t("account.currentPasswordPh"))}" />
              <button type="button" class="acc-input-icon-btn" id="btn-toggle-del-pw" aria-label="Toggle password">
                ${SVG.eye}
              </button>
            </div>
          </div>
          <div class="acc-del-error" id="del-acc-error" hidden></div>
          <div class="acc-modal__actions">
            <button type="button" class="btn btn--ghost" id="btn-cancel-modal">${esc(t("account.cancel"))}</button>
            <button type="submit" class="btn-acc-danger-solid" id="btn-confirm-del-acc" disabled>${esc(t("account.confirmDeleteAccountBtn"))}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const ackInput = document.getElementById("del-acc-ack");
  const pwInput = document.getElementById("del-acc-pw");
  const toggleBtn = document.getElementById("btn-toggle-del-pw");
  const submitBtn = document.getElementById("btn-confirm-del-acc");
  const errorBox = document.getElementById("del-acc-error");
  let isSubmitting = false;

  const setError = (msg) => {
    if (!errorBox) return;
    if (msg) {
      errorBox.textContent = msg;
      errorBox.hidden = false;
    } else {
      errorBox.textContent = "";
      errorBox.hidden = true;
    }
  };

  const syncSubmitState = () => {
    if (!submitBtn) return;
    const ready = Boolean(ackInput?.checked) && Boolean((pwInput?.value || "").trim().length > 0);
    submitBtn.disabled = isSubmitting || !ready;
  };

  toggleBtn?.addEventListener("click", () => {
    if (!pwInput) return;
    const show = pwInput.type === "password";
    pwInput.type = show ? "text" : "password";
    toggleBtn.innerHTML = show ? SVG.eyeOff : SVG.eye;
  });

  ackInput?.addEventListener("change", () => {
    setError("");
    syncSubmitState();
  });

  pwInput?.addEventListener("input", () => {
    setError("");
    syncSubmitState();
  });

  const safeClose = () => {
    if (!isSubmitting) closeModal();
  };

  document.getElementById("btn-close-modal")?.addEventListener("click", safeClose);
  document.getElementById("btn-cancel-modal")?.addEventListener("click", safeClose);
  document.getElementById("acc-modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "acc-modal-backdrop") safeClose();
  });

  document.getElementById("acc-delete-account-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!ackInput?.checked) {
      setError(t("account.deleteAckRequired"));
      syncSubmitState();
      return;
    }

    const currentPassword = pwInput?.value || "";
    if (!currentPassword.trim()) {
      setError(t("account.deletePasswordRequired"));
      syncSubmitState();
      return;
    }

    setError("");
    isSubmitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = t("account.deletingAccountBtn");
    }

    const res = await deleteAccountRequest({ currentPassword });

    if (res.ok && res.data?.isSuccess !== false) {
      clearTokens();
      clearUserInfo();
      try {
        sessionStorage.removeItem("mk_site_user");
        sessionStorage.removeItem(COUPON_SESSION_KEY);
        localStorage.removeItem("mk_wishlist_ids");
      } catch {}
      closeModal();
      showToast(res.data?.message || t("account.accountDeleted"), "info");
      setTimeout(() => {
        window.location.href = route("home");
      }, 1200);
    } else {
      isSubmitting = false;
      if (submitBtn) submitBtn.textContent = t("account.confirmDeleteAccountBtn");
      syncSubmitState();
      const errMsg =
        res.data?.message ||
        res.data?.Message ||
        res.data?.errors?.[0] ||
        res.data?.Errors?.[0] ||
        t("account.deleteAccountError");
      setError(errMsg);
      showToast(errMsg, "error");
    }
  });
}

async function loadAccountData() {
  renderLoading();
  const [profRes, fanRes] = await Promise.all([
    fetchUserProfile(),
    fetchMyFanRequests({ page: 1, pageSize: 5 }),
  ]);

  if (profRes.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  if (!profRes.ok || !profRes.data) {
    renderError(profRes.data?.message || profRes.data?.Message);
    return;
  }

  state.profile = profRes.data;
  const fanData = fanRes.data;
  state.fanRequests = fanRes.ok
    ? (Array.isArray(fanData?.items) ? fanData.items : Array.isArray(fanData?.data) ? fanData.data : Array.isArray(fanData) ? fanData : [])
    : [];

  renderAccount();
}

export async function initAccountPage() {
  state.root = document.getElementById("account-root");
  if (!state.root) return;

  if (!isSignedIn()) {
    renderGuest();
    return;
  }

  await loadAccountData();
}
