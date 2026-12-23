/**
 * site/js/pages/legend-cards.js
 * ------------------------------------------------------
 * Collector's Vault showcase for MK Galácticos Legend Cards:
 *   - Fetches active cards via GET /api/LegendCard/all-active
 *   - Explains the playing-card inspired collector concept
 *   - Lets collectors inspect cards & pre-select a card for Checkout
 * ------------------------------------------------------
 */

import { fetchLegendCards, fetchCart } from "../core/api.js";
import { t } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, formatMoney, resolveImageUrl } from "../core/utils.js";
import { route } from "../core/routes.js";
import { icon } from "../components/icons.js";
import { showToast } from "../components/toast.js";

const LEGEND_CARD_SESSION_KEY = "mk_preselected_legend_card_id";
const SUITS = ["♠", "♥", "♦", "♣"];

const state = {
  cards: [],
  loading: true,
  error: null,
  search: "",
  sort: "featured",
  selectedCardId: readSavedCardId(),
  hasCartItems: false,
};

function readSavedCardId() {
  try {
    const raw = sessionStorage.getItem(LEGEND_CARD_SESSION_KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

function saveCardId(id) {
  state.selectedCardId = id ? Number(id) : null;
  try {
    if (state.selectedCardId) {
      sessionStorage.setItem(LEGEND_CARD_SESSION_KEY, String(state.selectedCardId));
    } else {
      sessionStorage.removeItem(LEGEND_CARD_SESSION_KEY);
    }
  } catch {}
}

export async function initLegendCardsPage() {
  document.title = `${t("legendCards.pageTitle")} — MK Galácticos`;
  await loadData();
}

async function loadData() {
  state.loading = true;
  state.error = null;
  renderPage();

  const [cardsRes, cartRes] = await Promise.all([
    fetchLegendCards(),
    isSignedIn() ? fetchCart().catch(() => null) : Promise.resolve(null),
  ]);

  state.loading = false;
  state.hasCartItems = Array.isArray(cartRes?.data) && cartRes.data.length > 0;

  if (!cardsRes.ok || !Array.isArray(cardsRes.data)) {
    state.error = cardsRes.data?.message || t("legendCards.loadError");
    renderPage();
    return;
  }

  state.cards = cardsRes.data;

  // Validate pre-selected card still exists in active deck
  if (state.selectedCardId && !state.cards.some((c) => c.id === state.selectedCardId)) {
    saveCardId(null);
  }

  renderPage();

  // Optional deep link: ?cardId=123
  const qCardId = new URLSearchParams(window.location.search).get("cardId");
  if (qCardId) {
    const match = state.cards.find((c) => String(c.id) === String(qCardId));
    if (match) openInspectModal(match);
  }
}

function getFilteredCards() {
  const q = state.search.trim().toLowerCase();
  let list = state.cards.filter((c) => !q || String(c.name || "").toLowerCase().includes(q));

  if (state.sort === "priceAsc") {
    list = [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  } else if (state.sort === "priceDesc") {
    list = [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  } else if (state.sort === "name") {
    list = [...list].sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  }
  return list;
}

function renderHeroFan() {
  const top3 = state.cards.slice(0, 3);
  const fanSlot = (card, cls, fallbackSuit) => {
    const img = card ? resolveImageUrl(card.imageUrl) : "";
    if (img) {
      return `
        <div class="lc-fan-card ${cls}">
          <img class="lc-fan-card__thumb" src="${esc(img)}" alt="" />
        </div>`;
    }
    return `
      <div class="lc-fan-card ${cls}">
        <span class="lc-fan-card__pip">${fallbackSuit}</span>
        <div class="lc-fan-card__center-emblem">
          <span class="lc-fan-card__suit-lg">${fallbackSuit}</span>
          <span class="lc-fan-card__mini-label">MK LEGEND</span>
        </div>
        <span class="lc-fan-card__pip lc-fan-card__pip--btm">${fallbackSuit}</span>
      </div>`;
  };

  return `
    <div class="lc-hero__fan" aria-hidden="true">
      ${fanSlot(top3[1], "lc-fan-card--left", "♠")}
      ${fanSlot(top3[0], "lc-fan-card--center", "♥")}
      ${fanSlot(top3[2], "lc-fan-card--right", "♦")}
    </div>`;
}

function renderQueuedBanner() {
  if (!state.selectedCardId) return "";
  const card = state.cards.find((c) => c.id === state.selectedCardId);
  if (!card) return "";
  const img = resolveImageUrl(card.imageUrl);
  const nextHref = state.hasCartItems ? route("checkout") : route("products");
  const nextLabel = state.hasCartItems ? t("legendCards.goCheckoutBtn") : t("legendCards.shopKitsBtn");

  return `
    <section class="lc-queued-bar" aria-live="polite">
      <div class="lc-queued-bar__info">
        ${img ? `<img class="lc-queued-bar__thumb" src="${esc(img)}" alt="${esc(card.name)}" />` : ""}
        <div class="lc-queued-bar__text">
          <span class="lc-queued-bar__label">${esc(t("legendCards.queuedNotice"))}</span>
          <span class="lc-queued-bar__name">${esc(card.name)} (+${esc(formatMoney(card.price || 0))})</span>
          <span class="lc-queued-bar__hint">${esc(state.hasCartItems ? t("legendCards.queuedHintHasCart") : t("legendCards.queuedHintNoCart"))}</span>
        </div>
      </div>
      <div class="lc-queued-bar__actions">
        <button type="button" class="btn btn--sm btn--ghost" id="lc-clear-selection">${esc(t("legendCards.deselectBtn"))}</button>
        <a href="${esc(nextHref)}" class="btn btn--sm">${esc(nextLabel)} ${icon("arrowRight", "icon--flip")}</a>
      </div>
    </section>
  `;
}

function renderDeckSection() {
  if (state.loading) {
    return `
      <div class="lc-grid">
        ${Array.from({ length: 4 }, () => `<div class="lc-skeleton"></div>`).join("")}
      </div>`;
  }

  if (state.error) {
    return `
      <div class="lc-state-box">
        <h3>${esc(state.error)}</h3>
        <button type="button" class="btn btn--sm" id="lc-retry-btn">${esc(t("legendCards.retryBtn"))}</button>
      </div>`;
  }

  if (!state.cards.length) {
    return `
      <div class="lc-state-box">
        <h3>${esc(t("legendCards.emptyTitle"))}</h3>
        <p>${esc(t("legendCards.emptyDesc"))}</p>
      </div>`;
  }

  const filtered = getFilteredCards();

  if (!filtered.length) {
    return `
      <div class="lc-state-box">
        <h3>${esc(t("legendCards.noMatch"))}</h3>
        <button type="button" class="btn btn--sm btn--ghost" id="lc-clear-search">${esc(t("legendCards.clearSearch"))}</button>
      </div>`;
  }

  return `
    <div class="lc-grid">
      ${filtered
        .map((card, idx) => {
          const isSel = state.selectedCardId === card.id;
          const img = resolveImageUrl(card.imageUrl);
          const suit = SUITS[idx % SUITS.length];
          const num = String(idx + 1).padStart(2, "0");
          return `
            <article class="lc-card ${isSel ? "is-selected" : ""}" data-lc-id="${card.id}">
              <div class="lc-card__media" data-inspect-card="${card.id}">
                <span class="lc-card__pip">${suit} #${num}</span>
                ${isSel ? `<span class="lc-card__selected-tag">${esc(t("legendCards.selectedBtn"))}</span>` : ""}
                <div class="lc-card__frame">
                  ${img
                    ? `<img src="${esc(img)}" alt="${esc(card.name)}" loading="lazy" />`
                    : `<div class="lc-card__fallback">${suit}</div>`}
                </div>
              </div>
              <div class="lc-card__body">
                <div class="lc-card__meta-row">
                  <span class="lc-card__tag">${esc(t("legendCards.editionLabel"))}</span>
                  <span class="lc-card__price">+${esc(formatMoney(card.price || 0))}</span>
                </div>
                <h3 class="lc-card__name">${esc(card.name)}</h3>
                <div class="lc-card__actions">
                  <button type="button" class="btn btn--sm btn--ghost" data-inspect-card="${card.id}">${esc(t("legendCards.previewBtn"))}</button>
                  <button type="button" class="btn btn--sm ${isSel ? "btn--ghost" : ""}" data-select-card="${card.id}">
                    ${esc(isSel ? t("legendCards.selectedBtn") : t("legendCards.selectBtn"))}
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join("")}
    </div>`;
}

function renderPage() {
  const root = document.getElementById("lc-root");
  if (!root) return;

  const stories = Array.isArray(t("legendCards.storyCards")) ? t("legendCards.storyCards") : [];
  const filteredCount = state.loading || state.error ? state.cards.length : getFilteredCards().length;
  const countLabel = String(t("legendCards.cardsCount") || "{n} card(s)").replace("{n}", String(filteredCount));

  root.innerHTML = `
    <section class="lc-hero">
      <div class="lc-hero__content">
        <span class="lc-hero__eyebrow">${icon("sparkles")} ${esc(t("legendCards.eyebrow"))}</span>
        <h1 class="lc-hero__title">${esc(t("legendCards.title"))}</h1>
        <p class="lc-hero__desc">${esc(t("legendCards.desc"))}</p>
        <div class="lc-hero__actions">
          <a href="#lc-deck-section" class="btn">${esc(t("legendCards.exploreDeckBtn"))} ${icon("arrowRight", "icon--flip")}</a>
          <a href="${esc(state.hasCartItems ? route("checkout") : route("products"))}" class="btn btn--ghost">
            ${esc(state.hasCartItems ? t("legendCards.goCheckoutBtn") : t("legendCards.shopKitsBtn"))}
          </a>
        </div>
      </div>
      ${renderHeroFan()}
    </section>

    <section class="lc-story-grid" aria-label="Collector Concept">
      ${stories
        .map(
          (s) => `
          <article class="lc-story-card">
            <div class="lc-story-suit" aria-hidden="true">${esc(s.suit || "♠")}</div>
            <div>
              <h2 class="lc-story-title">${esc(s.title)}</h2>
              <p class="lc-story-text">${esc(s.text)}</p>
            </div>
          </article>
        `
        )
        .join("")}
    </section>

    ${renderQueuedBanner()}

    <section id="lc-deck-section">
      <div class="lc-deck-head">
        <div>
          <h2 class="lc-deck-title">${esc(t("legendCards.deckHeading"))}</h2>
          <p class="lc-deck-sub">${esc(t("legendCards.deckSub"))}</p>
        </div>
        <div class="lc-toolbar">
          <span class="lc-count-pill">${esc(countLabel)}</span>
          <div class="lc-search-box">
            ${icon("search")}
            <input type="search" id="lc-search-input" class="lc-search-input" value="${esc(state.search)}" placeholder="${esc(t("legendCards.searchPh"))}" />
          </div>
          <select id="lc-sort-select" class="lc-sort-select" aria-label="Sort">
            <option value="featured" ${state.sort === "featured" ? "selected" : ""}>${esc(t("legendCards.sortNewest"))}</option>
            <option value="priceAsc" ${state.sort === "priceAsc" ? "selected" : ""}>${esc(t("legendCards.sortPriceAsc"))}</option>
            <option value="priceDesc" ${state.sort === "priceDesc" ? "selected" : ""}>${esc(t("legendCards.sortPriceDesc"))}</option>
            <option value="name" ${state.sort === "name" ? "selected" : ""}>${esc(t("legendCards.sortName"))}</option>
          </select>
        </div>
      </div>

      <div id="lc-deck-body">${renderDeckSection()}</div>
    </section>

    <div id="lc-modal-host"></div>
  `;

  bindPageEvents();
}

function updateDeckOnly() {
  const body = document.getElementById("lc-deck-body");
  if (body) body.innerHTML = renderDeckSection();
  const countPill = document.querySelector(".lc-count-pill");
  if (countPill) {
    const filteredCount = getFilteredCards().length;
    countPill.textContent = String(t("legendCards.cardsCount") || "{n} card(s)").replace("{n}", String(filteredCount));
  }
  bindDeckEvents();
}

function bindPageEvents() {
  const searchInput = document.getElementById("lc-search-input");
  searchInput?.addEventListener("input", (e) => {
    state.search = e.target.value || "";
    updateDeckOnly();
  });

  document.getElementById("lc-sort-select")?.addEventListener("change", (e) => {
    state.sort = e.target.value || "featured";
    updateDeckOnly();
  });

  document.getElementById("lc-clear-selection")?.addEventListener("click", () => {
    saveCardId(null);
    showToast(t("legendCards.toastCleared"), "info");
    renderPage();
  });

  bindDeckEvents();
}

function bindDeckEvents() {
  document.getElementById("lc-retry-btn")?.addEventListener("click", loadData);
  document.getElementById("lc-clear-search")?.addEventListener("click", () => {
    state.search = "";
    renderPage();
  });

  document.querySelectorAll("[data-inspect-card]").forEach((el) => {
    el.addEventListener("click", () => {
      const card = state.cards.find((c) => String(c.id) === String(el.dataset.inspectCard));
      if (card) openInspectModal(card);
    });
  });

  document.querySelectorAll("[data-select-card]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = state.cards.find((c) => String(c.id) === String(btn.dataset.selectCard));
      if (!card) return;
      toggleSelectCard(card);
    });
  });
}

function toggleSelectCard(card) {
  if (state.selectedCardId === card.id) {
    saveCardId(null);
    showToast(t("legendCards.toastCleared"), "info");
  } else {
    saveCardId(card.id);
    showToast(t("legendCards.toastSelected", { name: card.name }), "success");
  }
  renderPage();
}

function openInspectModal(card) {
  const host = document.getElementById("lc-modal-host");
  if (!host) return;
  const img = resolveImageUrl(card.imageUrl);
  const isSel = state.selectedCardId === card.id;
  const nextHref = state.hasCartItems ? route("checkout") : route("products");
  const nextLabel = state.hasCartItems ? t("legendCards.goCheckoutBtn") : t("legendCards.shopKitsBtn");

  host.innerHTML = `
    <div class="lc-modal-backdrop" id="lc-modal-backdrop">
      <div class="lc-modal" role="dialog" aria-modal="true" aria-label="${esc(card.name)}">
        <button type="button" class="lc-modal__close" id="lc-modal-close" aria-label="${esc(t("nav.close"))}">${icon("x")}</button>
        <div class="lc-modal__art">
          ${img ? `<img src="${esc(img)}" alt="${esc(card.name)}" />` : `<div class="lc-card__fallback">♠</div>`}
        </div>
        <div class="lc-modal__info">
          <span class="lc-modal__badge">${esc(t("legendCards.modalBadge"))}</span>
          <h3 class="lc-modal__title">${esc(card.name)}</h3>
          <div class="lc-modal__price">+${esc(formatMoney(card.price || 0))} <small style="font-size:0.75rem;color:var(--muted);font-weight:600;">• ${esc(t("legendCards.addonNote"))}</small></div>
          <p class="lc-modal__desc">${esc(t("legendCards.modalStory"))}</p>
          <div class="lc-modal__actions">
            <button type="button" class="btn ${isSel ? "btn--ghost" : ""}" id="lc-modal-select">
              ${esc(isSel ? t("legendCards.deselectBtn") : t("legendCards.selectBtn"))}
            </button>
            <a href="${esc(nextHref)}" class="btn btn--ghost">${esc(nextLabel)} ${icon("arrowRight", "icon--flip")}</a>
          </div>
        </div>
      </div>
    </div>
  `;

  const closeModal = () => {
    host.innerHTML = "";
  };

  document.getElementById("lc-modal-close")?.addEventListener("click", closeModal);
  document.getElementById("lc-modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "lc-modal-backdrop") closeModal();
  });
  document.getElementById("lc-modal-select")?.addEventListener("click", () => {
    toggleSelectCard(card);
    closeModal();
  });
}
