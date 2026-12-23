/**
 * site/js/pages/wishlist.js
 * ------------------------------------------------------
 * Customer Saved Wishlist Page Controller.
 * Connects to GET /api/UserInformation/user-wish-list,
 * supports Grid / List view toggle, and updates live
 * when items are un-hearted.
 * ------------------------------------------------------
 */

import { fetchWishlist } from "../core/api.js";
import { t } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, formatMoney, formatNumber, resolveImageUrl } from "../core/utils.js";
import { route, authUrl, productUrl, assetUrl } from "../core/routes.js";
import { productCardHtml } from "../components/product-card.js";
import { toggleWishlist, loadWishlist, isInWishlist } from "../core/wishlist.js";
import { icon } from "../components/icons.js";

const VIEW_STORAGE_KEY = "mk_wishlist_view";

const state = {
  root: null,
  items: [],
  viewMode: readSavedViewMode(),
};

function readSavedViewMode() {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function saveViewMode(mode) {
  state.viewMode = mode === "list" ? "list" : "grid";
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, state.viewMode);
  } catch {}
}

function renderHeader(showToggle = false) {
  return `
    <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:26px;">
      <header class="rw-header" style="margin-bottom:0;">
        <span class="rw-header__eyebrow">${esc(t("wishlist.eyebrow"))}</span>
        <h1 class="rw-header__title">${esc(t("wishlist.title"))}</h1>
        <p style="margin:6px 0 0;color:var(--muted);font-size:0.9rem;">${esc(t("wishlist.subtitle"))}</p>
      </header>
      ${showToggle ? `
        <div class="view-toggle" role="group" aria-label="View switch">
          <button type="button" class="view-btn ${state.viewMode === "grid" ? "is-active" : ""}" id="wl-view-grid"
            aria-label="${esc(t("catalog.gridView") || "Grid view")}" title="${esc(t("catalog.gridView") || "Grid view")}">
            ${icon("grid")}
          </button>
          <button type="button" class="view-btn ${state.viewMode === "list" ? "is-active" : ""}" id="wl-view-list"
            aria-label="${esc(t("catalog.listView") || "List view")}" title="${esc(t("catalog.listView") || "List view")}">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
          </button>
        </div>
      ` : ""}
    </div>
  `;
}

function renderWishlistListCard(p) {
  const href = productUrl(p.slug || p.id);
  const img = resolveImageUrl(p.mainImageUrl || p.imageUrl) || assetUrl("images/cart/kit-real-madrid.png");
  const name = (p.name && p.name.trim()) || "MK Galácticos Kit";
  const price = Number(p.price) || 0;
  const sale = Number(p.salePrice) || 0;
  const onSale = sale > 0 && sale < price;
  const priceDisplay = onSale
    ? `<span style="text-decoration:line-through;font-size:0.9rem;color:var(--muted);margin-inline-end:6px;">${esc(formatMoney(price))}</span>${esc(formatMoney(sale))}`
    : esc(formatMoney(price));
  const inWish = isInWishlist(p.id);
  const favLabel = t(inWish ? "common.removeFromWishlist" : "common.addToWishlist");

  return `
    <article class="product-list-card" data-product-id="${esc(p.id)}">
      <a href="${esc(href)}" class="product-list-card__thumb">
        <img src="${esc(img)}" alt="${esc(name)}" loading="lazy" />
      </a>
      <div class="product-list-card__info">
        <a href="${esc(href)}" class="product-list-card__title">${esc(name)}</a>
        <div class="product-list-card__meta">
          ${p.collectionName ? `<span>${esc(p.collectionName)}</span>` : ""}
          ${p.isOutOfStock ? `<span style="color:#f87171;font-weight:700;">${esc(t("common.outOfStock"))}</span>` : ""}
          ${Number(p.ratingCount) > 0 ? `<span>★ ${Number(p.averageRating || 0).toFixed(1)} (${esc(formatNumber(p.ratingCount))})</span>` : ""}
        </div>
      </div>
      <div class="product-list-card__actions">
        <div class="product-list-card__price">${priceDisplay}</div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button type="button" class="btn btn--ghost btn--sm" data-fav="${esc(p.id)}"
            aria-pressed="${inWish ? "true" : "false"}" aria-label="${esc(favLabel)}" title="${esc(favLabel)}"
            style="${inWish ? "color:var(--danger);" : ""}">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="${inWish ? "fill:currentColor;" : ""}">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
          <a href="${esc(href)}" class="btn btn--primary btn--sm">
            ${esc(t("common.chooseOptions"))}
          </a>
        </div>
      </div>
    </article>
  `;
}

function renderLoading() {
  state.root.innerHTML = `
    <div class="rw-skeleton" style="height:104px;"></div>
    <div class="product-grid" style="margin-top:20px;">
      ${Array.from({ length: 4 }, () => `<div class="rw-skeleton" style="height:320px;margin:0;"></div>`).join("")}
    </div>
  `;
}

function renderGuest() {
  state.root.innerHTML = `
    <div class="rw-state-box">
      <div class="rw-state-box__icon">${icon("lock")}</div>
      <h2 class="rw-state-box__title">${esc(t("wishlist.guestTitle"))}</h2>
      <p class="rw-state-box__desc">${esc(t("wishlist.guestDesc"))}</p>
      <div class="rw-state-box__actions">
        <a href="${esc(authUrl("login.html"))}" class="btn btn--primary">${esc(t("cart.signInBtn"))}</a>
        <a href="${esc(authUrl("register.html"))}" class="btn btn--ghost">${esc(t("cart.createAccount"))}</a>
      </div>
    </div>
  `;
}

function renderError() {
  state.root.innerHTML = `
    ${renderHeader(false)}
    <div class="rw-state-box">
      <div class="rw-state-box__icon">${icon("alertCircle")}</div>
      <h2 class="rw-state-box__title">${esc(t("wishlist.loadError"))}</h2>
      <div class="rw-state-box__actions">
        <button type="button" class="btn btn--primary" id="btn-wishlist-retry">${esc(t("wishlist.retryBtn"))}</button>
      </div>
    </div>
  `;
  document.getElementById("btn-wishlist-retry")?.addEventListener("click", loadAndRender);
}

function renderWishlist() {
  if (!state.items.length) {
    state.root.innerHTML = `
      ${renderHeader(false)}
      <div class="rw-state-box">
        <div class="rw-state-box__icon">${icon("heart")}</div>
        <h2 class="rw-state-box__title">${esc(t("wishlist.emptyTitle"))}</h2>
        <p class="rw-state-box__desc">${esc(t("wishlist.emptyDesc"))}</p>
        <div class="rw-state-box__actions">
          <a href="${esc(route("products"))}" class="btn btn--primary">${esc(t("wishlist.emptyBtn"))}</a>
        </div>
      </div>
    `;
    return;
  }

  const isList = state.viewMode === "list";
  const gridHtml = isList
    ? `<div class="products-list-view" id="wishlist-grid">${state.items.map((p) => renderWishlistListCard(p)).join("")}</div>`
    : `<div class="product-grid" id="wishlist-grid">${state.items.map((p) => productCardHtml(p)).join("")}</div>`;

  state.root.innerHTML = `
    ${renderHeader(true)}
    ${gridHtml}
  `;

  document.getElementById("wl-view-grid")?.addEventListener("click", () => {
    if (state.viewMode === "grid") return;
    saveViewMode("grid");
    renderWishlist();
  });

  document.getElementById("wl-view-list")?.addEventListener("click", () => {
    if (state.viewMode === "list") return;
    saveViewMode("list");
    renderWishlist();
  });

  const gridEl = document.getElementById("wishlist-grid");
  gridEl?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-fav]");
    if (!btn) return;
    e.preventDefault();
    const id = Number(btn.dataset.fav);
    await toggleWishlist(id, btn);
    if (!isSignedIn()) return;
    if (!isInWishlist(id)) {
      state.items = state.items.filter((item) => Number(item.id) !== id);
      renderWishlist();
    }
  });
}

async function loadAndRender() {
  if (!isSignedIn()) {
    renderGuest();
    return;
  }

  renderLoading();
  const [res] = await Promise.all([fetchWishlist(), loadWishlist()]);

  if (res.status === 401 || !isSignedIn()) {
    renderGuest();
    return;
  }

  if (!res.ok) {
    renderError();
    return;
  }

  const raw = res.data;
  state.items = Array.isArray(raw) ? raw : (raw?.items || raw?.data || []);
  renderWishlist();
}

export async function initWishlistPage() {
  state.root = document.getElementById("wishlist-root");
  if (!state.root) return;
  await loadAndRender();
}
