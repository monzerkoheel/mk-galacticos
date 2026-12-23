import { t, isRtl } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, formatMoney, formatNumber } from "../core/utils.js";
import { route, authUrl } from "../core/routes.js";
import {
  fetchUserProfile,
  fetchActiveCoupons,
  fetchUserCoupons,
  redeemCouponById,
} from "../core/api.js";
import { showToast } from "../components/toast.js";
import { icon } from "../components/icons.js";

const COUPON_SESSION_KEY = "mk_checkout_coupon";
const COUPON_TYPE_LIST = ["percentage", "fixedamount", "freeshipping", "freeshippingupgrade"];
const MY_PAGE_SIZE = 12;

const state = {
  root: null,
  tab: "redeem",
  balance: 0,
  tier: "",
  activeCoupons: [],
  redeemTypeFilter: "",
  confirmRedeemId: null,
  redeemingId: null,

  myCoupons: [],
  myTotalCount: 0,
  myPage: 1,
  myStatusFilter: "all", // all | available | used | expired
  myTypeFilter: "",
  mySortBy: "AssignedAt",
  loadingMy: false,
  appliedCode: readAppliedCode(),
};

function readAppliedCode() {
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
      state.appliedCode = coupon.code;
    } else {
      sessionStorage.removeItem(COUPON_SESSION_KEY);
      state.appliedCode = null;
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

function getCouponDiscountLabel(c) {
  const type = normEnum(c.couponType, COUPON_TYPE_LIST, "percentage");
  if (type === "percentage") return `${c.discountPercentage ?? 0}% ${t("account.off")}`;
  if (type === "fixedamount") return `${formatMoney(c.discountAmount ?? 0)} ${t("account.off")}`;
  if (type === "freeshipping") return t("account.freeShippingBadge");
  if (type === "freeshippingupgrade") return t("rewards.freeUpgradeBadge");
  return c.name || "";
}

function renderLoading() {
  state.root.innerHTML = `
    <div class="rw-skeleton"></div>
    <div class="rw-skeleton" style="height:300px;"></div>
  `;
}

function renderGuest() {
  state.root.innerHTML = `
    <div class="rw-state-box">
      <div class="rw-state-box__icon">${icon("lock")}</div>
      <h2 class="rw-state-box__title">${esc(t("rewards.guestTitle"))}</h2>
      <p class="rw-state-box__desc">${esc(t("rewards.guestDesc"))}</p>
      <div class="rw-state-box__actions">
        <a href="${esc(authUrl("login.html"))}" class="btn btn--primary">${esc(t("cart.signInBtn"))}</a>
        <a href="${esc(authUrl("register.html"))}" class="btn btn--ghost">${esc(t("cart.createAccount"))}</a>
      </div>
    </div>
  `;
}

function renderRedeemTab() {
  const filtered = state.activeCoupons.filter((c) => {
    if (!state.redeemTypeFilter) return true;
    return normEnum(c.couponType, COUPON_TYPE_LIST, "") === state.redeemTypeFilter.toLowerCase();
  });

  const typeFilters = [
    { key: "", label: t("rewards.filterAll") },
    { key: "percentage", label: t("rewards.typePercentage") },
    { key: "fixedamount", label: t("rewards.typeFixed") },
    { key: "freeshipping", label: t("rewards.typeFreeShipping") },
    { key: "freeshippingupgrade", label: t("rewards.typeUpgrade") },
  ];

  const cardsHtml = filtered.length
    ? `
      <div class="rw-coupons-grid">
        ${filtered.map((c) => {
          const reqPts = c.requiredPoints != null ? Number(c.requiredPoints) : null;
          const notEnough = reqPts !== null && reqPts > state.balance;
          const isConfirm = state.confirmRedeemId === c.id;
          const isBusy = state.redeemingId === c.id;
          const minSpend = c.minimumOrderAmount && Number(c.minimumOrderAmount) > 0
            ? t("account.minSpend", { amount: formatMoney(c.minimumOrderAmount) })
            : t("account.noMinSpend");
          const maxCap = c.maximumDiscountAmount && Number(c.maximumDiscountAmount) > 0
            ? t("rewards.maxDiscount", { amount: formatMoney(c.maximumDiscountAmount) })
            : "";

          return `
            <article class="rw-coupon-catalog-card">
              <div>
                <div class="rw-coupon-top">
                  <span class="rw-coupon-type-pill">${icon("tag")} ${esc(getCouponDiscountLabel(c))}</span>
                  ${reqPts !== null ? `
                    <span class="rw-coupon-pts-pill">${esc(formatNumber(reqPts))} ${esc(t("account.pointsWord"))}</span>
                  ` : ""}
                </div>
                <h2 class="rw-coupon-name" style="margin-top:12px;">${esc(c.name || getCouponDiscountLabel(c))}</h2>
                ${c.description ? `<p class="rw-coupon-desc">${esc(c.description)}</p>` : ""}
              </div>

              <div>
                <div class="rw-coupon-meta" style="margin-bottom:12px;">
                  <span>${esc(minSpend)}</span>
                  ${maxCap ? `<span>• ${esc(maxCap)}</span>` : ""}
                </div>

                <div class="rw-coupon-foot">
                  ${notEnough ? `
                    <span style="font-size:0.8rem;color:#f87171;font-weight:700;">
                      ${esc(t("rewards.needMorePoints", { n: formatNumber(reqPts - state.balance) }))}
                    </span>
                    <button type="button" class="btn btn--ghost btn--sm" disabled>
                      ${esc(t("rewards.redeemBtn"))}
                    </button>
                  ` : isConfirm ? `
                    <button type="button" class="btn btn--ghost btn--sm" data-cancel-redeem>
                      ${esc(t("account.cancel"))}
                    </button>
                    <button type="button" class="btn btn--primary btn--sm" data-confirm-redeem="${c.id}" ${isBusy ? "disabled" : ""}>
                      ${esc(isBusy ? t("rewards.redeeming") : t("rewards.confirmRedeemBtn"))}
                    </button>
                  ` : `
                    <span style="font-size:0.78rem;color:var(--muted);">${esc(t("rewards.instantReward"))}</span>
                    <button type="button" class="btn btn--primary btn--sm" data-start-redeem="${c.id}" ${isBusy ? "disabled" : ""}>
                      ${esc(t("rewards.redeemBtn"))}
                    </button>
                  `}
                </div>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `
    : `<div class="acc-empty-mini">${esc(t("rewards.noActiveCoupons"))}</div>`;

  return `
    <div class="rw-filter-bar" role="group" aria-label="Coupon type filter">
      ${typeFilters.map((f) => `
        <button type="button" class="rw-filter-pill ${state.redeemTypeFilter === f.key ? "is-active" : ""}" data-redeem-type="${esc(f.key)}">
          ${esc(f.label)}
        </button>
      `).join("")}
    </div>
    ${cardsHtml}
  `;
}

function renderMyCouponsTab() {
  const totalPages = Math.max(1, Math.ceil(state.myTotalCount / MY_PAGE_SIZE));

  const statusTabs = [
    { key: "all", label: t("rewards.filterAll") },
    { key: "available", label: t("rewards.statusAvailable") },
    { key: "used", label: t("account.used") },
    { key: "expired", label: t("account.expired") },
  ];

  const listHtml = state.loadingMy
    ? `<div class="rw-skeleton" style="height:240px;"></div>`
    : state.myCoupons.length
      ? `
        <div class="rw-coupons-grid">
          ${state.myCoupons.map((c) => {
            const isUsed = Boolean(c.isUsed);
            const isExpired = !isUsed && c.expirationDate && new Date(c.expirationDate).getTime() < Date.now();
            const inactive = isUsed || isExpired;
            const isApplied = !inactive && state.appliedCode === c.code;
            const minSpend = c.minimumOrderAmount && Number(c.minimumOrderAmount) > 0
              ? t("account.minSpend", { amount: formatMoney(c.minimumOrderAmount) })
              : t("account.noMinSpend");

            return `
              <article class="rw-coupon-catalog-card ${inactive ? "rw-coupon-catalog-card--used" : ""}">
                <div>
                  <div class="rw-coupon-top">
                    <span class="rw-coupon-type-pill">${icon("tag")} ${esc(getCouponDiscountLabel(c))}</span>
                    <span class="rw-coupon-pts-pill">${esc(c.code)}</span>
                  </div>
                  <h2 class="rw-coupon-name" style="margin-top:12px;">${esc(c.name || getCouponDiscountLabel(c))}</h2>
                  ${c.description ? `<p class="rw-coupon-desc">${esc(c.description)}</p>` : ""}
                </div>

                <div>
                  <div class="rw-coupon-meta" style="margin-bottom:12px;">
                    <span>${esc(minSpend)}</span>
                    <span>• ${esc(isUsed ? `${t("account.usedOn")} ${formatDate(c.usedAt)}` : `${t("account.validUntil")} ${formatDate(c.expirationDate)}`)}</span>
                  </div>

                  <div class="rw-coupon-foot">
                    ${inactive ? `
                      <span style="font-size:0.8rem;font-weight:700;color:var(--muted);">
                        ${esc(isUsed ? `${t("account.used")} ✓` : t("account.expired"))}
                      </span>
                    ` : `
                      <span style="font-size:0.8rem;color:#22c55e;font-weight:700;">${esc(t("rewards.readyToUse"))}</span>
                      <button type="button" class="btn btn--sm ${isApplied ? "btn--ghost" : ""}" data-apply-my-coupon="${esc(c.code)}">
                        ${esc(isApplied ? t("account.appliedBtn") : t("account.applyBtn"))}
                      </button>
                    `}
                  </div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
        ${totalPages > 1 ? `
          <div class="rw-pagination">
            <button type="button" class="btn btn--ghost btn--sm" id="btn-mycpn-prev" ${state.myPage <= 1 ? "disabled" : ""}>‹</button>
            <span>${state.myPage} / ${totalPages}</span>
            <button type="button" class="btn btn--ghost btn--sm" id="btn-mycpn-next" ${state.myPage >= totalPages ? "disabled" : ""}>›</button>
          </div>
        ` : ""}
      `
      : `<div class="acc-empty-mini">${esc(t("account.noCoupons"))}</div>`;

  return `
    <div class="rw-coupons-toolbar">
      <div class="rw-filter-bar" style="margin-bottom:0;" role="group" aria-label="My coupons status filter">
        ${statusTabs.map((s) => `
          <button type="button" class="rw-filter-pill ${state.myStatusFilter === s.key ? "is-active" : ""}" data-my-status="${s.key}">
            ${esc(s.label)}
          </button>
        `).join("")}
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <select id="sel-my-type" class="rw-select">
          <option value="">${esc(t("rewards.allTypes"))}</option>
          <option value="Percentage" ${state.myTypeFilter === "Percentage" ? "selected" : ""}>${esc(t("rewards.typePercentage"))}</option>
          <option value="FixedAmount" ${state.myTypeFilter === "FixedAmount" ? "selected" : ""}>${esc(t("rewards.typeFixed"))}</option>
          <option value="FreeShipping" ${state.myTypeFilter === "FreeShipping" ? "selected" : ""}>${esc(t("rewards.typeFreeShipping"))}</option>
          <option value="FreeShippingUpgrade" ${state.myTypeFilter === "FreeShippingUpgrade" ? "selected" : ""}>${esc(t("rewards.typeUpgrade"))}</option>
        </select>
        <select id="sel-my-sort" class="rw-select">
          <option value="AssignedAt" ${state.mySortBy === "AssignedAt" ? "selected" : ""}>${esc(t("rewards.sortAssigned"))}</option>
          <option value="ExpirationDate" ${state.mySortBy === "ExpirationDate" ? "selected" : ""}>${esc(t("rewards.sortExpiring"))}</option>
        </select>
      </div>
    </div>

    ${listHtml}
  `;
}

function renderPage() {
  state.root.innerHTML = `
    <div class="rw-topbar">
      <a href="${esc(route("account"))}" class="rw-back-link">
        ${icon("arrowRight")}
        <span>${esc(t("rewards.backToAccount"))}</span>
      </a>
      <a href="${esc(route("loyalty"))}" class="rw-back-link">
        <span>${esc(t("rewards.viewLoyaltyLink"))}</span>
      </a>
    </div>

    <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:22px;">
      <header class="rw-header" style="margin-bottom:0;">
        <span class="rw-header__eyebrow">${esc(t("rewards.couponsEyebrow"))}</span>
        <h1 class="rw-header__title">${esc(t("rewards.couponsPageTitle"))}</h1>
      </header>
      <div class="rw-stat-pill">
        <span class="rw-stat-pill__val">${esc(formatNumber(state.balance))} ${esc(t("account.pointsWord"))}</span>
        <span class="rw-stat-pill__lbl">${esc(state.tier || t("rewards.availablePoints"))}</span>
      </div>
    </div>

    <div class="rw-tabs" role="tablist">
      <button type="button" class="rw-tab-btn ${state.tab === "redeem" ? "is-active" : ""}" data-tab="redeem">
        ${esc(t("rewards.tabRedeem"))}
      </button>
      <button type="button" class="rw-tab-btn ${state.tab === "my" ? "is-active" : ""}" data-tab="my">
        ${esc(t("rewards.tabMyCoupons"))}
      </button>
    </div>

    ${state.tab === "redeem" ? renderRedeemTab() : renderMyCouponsTab()}
  `;

  bindEvents();
}

function bindEvents() {
  state.root.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const next = btn.dataset.tab === "my" ? "my" : "redeem";
      if (next === state.tab) return;
      state.tab = next;
      state.confirmRedeemId = null;
      if (next === "my") await loadMyCoupons();
      else renderPage();
    });
  });

  state.root.querySelectorAll("[data-redeem-type]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.redeemTypeFilter = btn.dataset.redeemType || "";
      renderPage();
    });
  });

  state.root.querySelectorAll("[data-start-redeem]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.confirmRedeemId = Number(btn.dataset.startRedeem);
      renderPage();
    });
  });

  state.root.querySelectorAll("[data-cancel-redeem]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.confirmRedeemId = null;
      renderPage();
    });
  });

  state.root.querySelectorAll("[data-confirm-redeem]").forEach((btn) => {
    btn.addEventListener("click", () => handleRedeem(Number(btn.dataset.confirmRedeem)));
  });

  state.root.querySelectorAll("[data-my-status]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.myStatusFilter = btn.dataset.myStatus || "all";
      state.myPage = 1;
      await loadMyCoupons();
    });
  });

  document.getElementById("sel-my-type")?.addEventListener("change", async (e) => {
    state.myTypeFilter = e.target.value || "";
    state.myPage = 1;
    await loadMyCoupons();
  });

  document.getElementById("sel-my-sort")?.addEventListener("change", async (e) => {
    state.mySortBy = e.target.value || "AssignedAt";
    state.myPage = 1;
    await loadMyCoupons();
  });

  document.getElementById("btn-mycpn-prev")?.addEventListener("click", async () => {
    if (state.myPage <= 1) return;
    state.myPage -= 1;
    await loadMyCoupons();
  });

  document.getElementById("btn-mycpn-next")?.addEventListener("click", async () => {
    const maxP = Math.max(1, Math.ceil(state.myTotalCount / MY_PAGE_SIZE));
    if (state.myPage >= maxP) return;
    state.myPage += 1;
    await loadMyCoupons();
  });

  state.root.querySelectorAll("[data-apply-my-coupon]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const code = btn.dataset.applyMyCoupon;
      const found = state.myCoupons.find((c) => c.code === code);
      if (!found) return;
      saveCouponSession(found);
      showToast(t("account.couponAppliedToast", { code: found.code }), "success");
      renderPage();
    });
  });
}

async function handleRedeem(couponId) {
  if (state.redeemingId) return;
  state.redeemingId = couponId;
  renderPage();

  const res = await redeemCouponById(couponId);
  state.redeemingId = null;
  state.confirmRedeemId = null;

  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  if (res.ok && res.data?.isSuccess !== false) {
    showToast(res.data?.message || t("rewards.redeemSuccess"), "success");
    const profRes = await fetchUserProfile();
    if (profRes.ok && profRes.data?.userLoyaltyData) {
      state.balance = Number(profRes.data.userLoyaltyData.balance ?? 0);
    }
    state.tab = "my";
    state.myPage = 1;
    await loadMyCoupons();
  } else {
    showToast(res.data?.message || res.data?.Message || t("rewards.redeemError"), "error");
    renderPage();
  }
}

async function loadMyCoupons() {
  state.loadingMy = true;
  renderPage();

  const params = {
    pageIndex: state.myPage,
    pageSize: MY_PAGE_SIZE,
    sortBy: state.mySortBy,
    sortDescending: state.mySortBy === "AssignedAt",
  };
  if (state.myTypeFilter) params.couponType = state.myTypeFilter;
  if (state.myStatusFilter === "available") {
    params.isUsed = false;
    params.isExpired = false;
  } else if (state.myStatusFilter === "used") {
    params.isUsed = true;
  } else if (state.myStatusFilter === "expired") {
    params.isUsed = false;
    params.isExpired = true;
  }

  const res = await fetchUserCoupons(params);
  state.loadingMy = false;

  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  const data = res.data || {};
  state.myCoupons = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.data)
      ? data.data
      : [];
  state.myTotalCount = data.totalCount ?? state.myCoupons.length;
  renderPage();
}

export async function initCouponsPage() {
  state.root = document.getElementById("coupons-root");
  if (!state.root) return;

  if (!isSignedIn()) {
    renderGuest();
    return;
  }

  const params = new URLSearchParams(window.location.search);
  state.tab = params.get("tab") === "my" ? "my" : "redeem";

  renderLoading();

  const [profRes, activeRes] = await Promise.all([
    fetchUserProfile(),
    fetchActiveCoupons(),
  ]);

  if (profRes.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  const l = profRes.data?.userLoyaltyData || {};
  state.balance = Number(l.balance ?? 0);
  state.tier = l.currentTier || "";
  state.activeCoupons = activeRes.ok && Array.isArray(activeRes.data) ? activeRes.data : [];

  if (state.tab === "my") {
    await loadMyCoupons();
  } else {
    renderPage();
  }
}
