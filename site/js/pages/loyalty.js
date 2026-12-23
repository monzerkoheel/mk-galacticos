import { t, isRtl } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, formatNumber } from "../core/utils.js";
import { route, authUrl } from "../core/routes.js";
import {
  fetchUserProfile,
  fetchUserLoyaltyTransactions,
  fetchActiveCoupons,
} from "../core/api.js";
import { icon } from "../components/icons.js";

const LOYALTY_TYPE_LIST = ["earn", "redeem"];
const COUPON_TYPE_LIST = ["percentage", "fixedamount", "freeshipping", "freeshippingupgrade"];
const PAGE_SIZE = 10;

const state = {
  root: null,
  loyalty: null,
  transactions: [],
  totalCount: 0,
  page: 1,
  filterType: "",
  activeCoupons: [],
  loadingTx: false,
};

function normEnum(val, list, fallback) {
  if (typeof val === "number" && val >= 0 && val < list.length) return list[val];
  if (typeof val === "string" && val.trim()) return val.trim().toLowerCase();
  return fallback;
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const locale = isRtl() ? "ar-EG" : "en-US";
  try {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}

function formatCouponTypeShort(coupon) {
  const type = normEnum(coupon.couponType, COUPON_TYPE_LIST, "percentage");
  if (type === "percentage") return `${coupon.discountPercentage ?? 0}% ${t("account.off")}`;
  if (type === "fixedamount") return `${coupon.discountAmount ?? 0} ${t("account.off")}`;
  if (type === "freeshipping") return t("account.freeShippingBadge");
  if (type === "freeshippingupgrade") return t("rewards.freeUpgradeBadge");
  return coupon.name || "";
}

function renderLoading() {
  state.root.innerHTML = `
    <div class="rw-skeleton"></div>
    <div class="rw-skeleton" style="height:320px;"></div>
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

function renderPage() {
  const l = state.loyalty || {};
  const balance = Number(l.balance ?? 0);
  const lifetime = Number(l.lifetimeEarnedPoints ?? 0);
  const pointsToNext = Number(l.pointsToNextTier ?? 0);
  const hasNextTier = Boolean(l.nextTier);
  const targetPoints = lifetime + pointsToNext;
  const progressPct = hasNextTier && targetPoints > 0
    ? Math.max(4, Math.min(100, Math.round((lifetime / targetPoints) * 100)))
    : 100;

  const r = 45;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (progressPct / 100) * circ;
  const totalPages = Math.max(1, Math.ceil(state.totalCount / PAGE_SIZE));

  const txHtml = state.loadingTx
    ? `<div class="rw-skeleton" style="height:220px;"></div>`
    : state.transactions.length
      ? `
        <div class="rw-tx-list">
          ${state.transactions.map((tx) => {
            const type = normEnum(tx.type, LOYALTY_TYPE_LIST, "earn");
            const isEarn = type === "earn";
            return `
              <div class="rw-tx-row">
                <span class="rw-tx-badge ${isEarn ? "rw-tx-badge--earn" : "rw-tx-badge--redeem"}">
                  ${isEarn ? "+" : "-"}${esc(formatNumber(Math.abs(tx.points ?? 0)))}
                </span>
                <div>
                  <div class="rw-tx-desc">${esc(tx.description || "—")}</div>
                  <div class="rw-tx-type-sub">${esc(isEarn ? t("rewards.filterEarned") : t("rewards.filterRedeemed"))}</div>
                </div>
                <span class="rw-tx-date">${esc(formatDateTime(tx.createdAt))}</span>
              </div>
            `;
          }).join("")}
        </div>
        ${totalPages > 1 ? `
          <div class="rw-pagination">
            <button type="button" class="btn btn--ghost btn--sm" id="btn-tx-prev" ${state.page <= 1 ? "disabled" : ""}>‹</button>
            <span>${state.page} / ${totalPages}</span>
            <button type="button" class="btn btn--ghost btn--sm" id="btn-tx-next" ${state.page >= totalPages ? "disabled" : ""}>›</button>
          </div>
        ` : ""}
      `
      : `<div class="acc-empty-mini">${esc(t("rewards.noTxForFilter"))}</div>`;

  const previewCoupons = state.activeCoupons.slice(0, 3);

  state.root.innerHTML = `
    <div class="rw-topbar">
      <a href="${esc(route("account"))}" class="rw-back-link">
        ${icon("arrowRight")}
        <span>${esc(t("rewards.backToAccount"))}</span>
      </a>
    </div>

    <header class="rw-header">
      <span class="rw-header__eyebrow">${esc(t("rewards.loyaltyEyebrow"))}</span>
      <h1 class="rw-header__title">${esc(t("rewards.loyaltyPageTitle"))}</h1>
    </header>

    <section class="rw-hero">
      <div class="rw-ring-wrap">
        <svg class="rw-ring-svg" viewBox="0 0 100 100">
          <circle class="rw-ring-track" cx="50" cy="50" r="${r}"></circle>
          <circle class="rw-ring-fill" cx="50" cy="50" r="${r}"
            stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"></circle>
        </svg>
        <div class="rw-ring-center">
          <span class="rw-ring-val">${esc(formatNumber(balance))}</span>
          <span class="rw-ring-lbl">${esc(t("account.pointsWord"))}</span>
        </div>
      </div>

      <div>
        <div class="rw-hero-tier__kicker">${esc(t("account.currentLevel"))}</div>
        <div class="rw-hero-tier__title">
          <span>${esc(l.currentTier || "—")}</span>
          ${icon("star")}
        </div>
        <div class="rw-progress-row">
          <div class="rw-progress-bar"><div style="width:${progressPct}%;"></div></div>
          <span class="rw-progress-ratio">
            ${hasNextTier
              ? `${esc(formatNumber(lifetime))} / ${esc(formatNumber(targetPoints))}`
              : `${esc(formatNumber(lifetime))} ${esc(t("account.pointsWord"))}`}
          </span>
        </div>
        <div class="rw-hero-hint">
          ${hasNextTier
            ? esc(t("account.pointsToNextTier", { points: formatNumber(pointsToNext), tier: l.nextTier }))
            : esc(t("account.topTierReached"))}
        </div>
      </div>

      <div class="rw-hero-stats">
        <div class="rw-stat-pill">
          <span class="rw-stat-pill__val">${esc(formatNumber(balance))}</span>
          <span class="rw-stat-pill__lbl">${esc(t("rewards.availablePoints"))}</span>
        </div>
        <div class="rw-stat-pill">
          <span class="rw-stat-pill__val">${esc(formatNumber(lifetime))}</span>
          <span class="rw-stat-pill__lbl">${esc(t("rewards.lifetimePoints"))}</span>
        </div>
      </div>
    </section>

    <div class="rw-loyalty-grid">
      <section class="rw-card">
        <div class="rw-card__head">
          <h2 class="rw-card__title">${esc(t("rewards.txHistoryTitle"))}</h2>
          <span class="rw-card__count">${esc(formatNumber(state.totalCount))} ${esc(t("rewards.txCountUnit"))}</span>
        </div>

        <div class="rw-filter-bar" role="group" aria-label="Transaction type filter">
          <button type="button" class="rw-filter-pill ${state.filterType === "" ? "is-active" : ""}" data-tx-type="">
            ${esc(t("rewards.filterAll"))}
          </button>
          <button type="button" class="rw-filter-pill ${state.filterType === "Earn" ? "is-active" : ""}" data-tx-type="Earn">
            ${esc(t("rewards.filterEarned"))}
          </button>
          <button type="button" class="rw-filter-pill ${state.filterType === "Redeem" ? "is-active" : ""}" data-tx-type="Redeem">
            ${esc(t("rewards.filterRedeemed"))}
          </button>
        </div>

        ${txHtml}
      </section>

      <aside class="rw-redeem-aside">
        <div class="rw-redeem-aside__icon">${icon("tag")}</div>
        <h2 class="rw-redeem-aside__title">${esc(t("rewards.asideTitle"))}</h2>
        <p class="rw-redeem-aside__desc">${esc(t("rewards.asideDesc"))}</p>

        <div class="rw-redeem-balance-box">
          <span>${esc(t("rewards.availablePoints"))}</span>
          <strong>${esc(formatNumber(balance))} ${esc(t("account.pointsWord"))}</strong>
        </div>

        ${previewCoupons.length ? `
          <div class="rw-redeem-aside__preview">
            ${previewCoupons.map((c) => `
              <div class="rw-redeem-mini">
                <span class="rw-redeem-mini__name">${esc(c.name || formatCouponTypeShort(c))}</span>
                <span class="rw-redeem-mini__pts">
                  ${c.requiredPoints != null
                    ? `${esc(formatNumber(c.requiredPoints))} ${esc(t("account.pointsWord"))}`
                    : esc(formatCouponTypeShort(c))}
                </span>
              </div>
            `).join("")}
          </div>
        ` : ""}

        <div class="rw-redeem-aside__actions">
          <a href="${esc(route("coupons"))}?tab=redeem" class="btn btn--primary btn--lg">
            ${icon("sparkles")}
            <span>${esc(t("rewards.goToRedeemBtn"))}</span>
          </a>
          <a href="${esc(route("coupons"))}?tab=my" class="btn btn--ghost">
            <span>${esc(t("rewards.viewMyCouponsBtn"))}</span>
          </a>
        </div>
      </aside>
    </div>
  `;

  state.root.querySelectorAll("[data-tx-type]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const next = btn.dataset.txType || "";
      if (next === state.filterType) return;
      state.filterType = next;
      state.page = 1;
      await loadTransactions();
    });
  });

  document.getElementById("btn-tx-prev")?.addEventListener("click", async () => {
    if (state.page <= 1) return;
    state.page -= 1;
    await loadTransactions();
  });

  document.getElementById("btn-tx-next")?.addEventListener("click", async () => {
    const maxP = Math.max(1, Math.ceil(state.totalCount / PAGE_SIZE));
    if (state.page >= maxP) return;
    state.page += 1;
    await loadTransactions();
  });
}

async function loadTransactions() {
  state.loadingTx = true;
  renderPage();
  const res = await fetchUserLoyaltyTransactions({
    page: state.page,
    pageSize: PAGE_SIZE,
    type: state.filterType,
  });
  state.loadingTx = false;

  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  const data = res.data || {};
  state.transactions = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.data)
      ? data.data
      : [];
  state.totalCount = data.totalCount ?? state.transactions.length;
  renderPage();
}

export async function initLoyaltyPage() {
  state.root = document.getElementById("loyalty-root");
  if (!state.root) return;

  if (!isSignedIn()) {
    renderGuest();
    return;
  }

  renderLoading();

  const [profRes, txRes, cpnRes] = await Promise.all([
    fetchUserProfile(),
    fetchUserLoyaltyTransactions({ page: 1, pageSize: PAGE_SIZE, type: "" }),
    fetchActiveCoupons(),
  ]);

  if (profRes.status === 401 || txRes.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  state.loyalty = profRes.data?.userLoyaltyData || {};
  const txData = txRes.data || {};
  state.transactions = Array.isArray(txData.items) ? txData.items : Array.isArray(txData.data) ? txData.data : [];
  state.totalCount = txData.totalCount ?? state.transactions.length;
  state.activeCoupons = cpnRes.ok && Array.isArray(cpnRes.data) ? cpnRes.data : [];

  renderPage();
}
