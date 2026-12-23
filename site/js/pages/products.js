/**
 * site/js/pages/products.js
 * ------------------------------------------------------
 * Interactive controller for All Products & Search Results page.
 * Restores full Filters Sidebar matching ActiveProductsSpecPrams:
 * - Real Collections from /api/Collections
 * - Gender (ProductAvailability: Men, Women, Unisex)
 * - Sizes (ProductSizes: S, M, L, XL, XXL)
 * - Print Type
 * - Stock Availability
 * - Price Range
 * - Full Dynamic Sorting (Newest, Oldest, Price Asc/Desc)
 * - Working Wishlist sync & toggling
 * ------------------------------------------------------
 */

import { fetchProducts, fetchCollections } from "../site-api.js";
import { productCardHtml as renderProductCard, bindProductCards } from "../components/product-card.js";
import { formatMoney, esc } from "../core/utils.js";
import { t, getLang } from "../core/i18n.js";
import { route, productUrl } from "../core/routes.js";
import { isInWishlist, loadWishlist, toggleWishlist } from "../core/wishlist.js";
import { icon } from "../components/icons.js";

let state = {
  products: [],
  totalCount: 0,
  pageIndex: 1,
  pageSize: 20,
  totalPages: 1,
  search: "",
  collectionId: null,
  gender: null,
  selectedSizes: [],
  printType: null,
  stockFilter: null,
  onSaleOnly: false,
  maxPrice: 4000,
  sort: "newest", // newest | oldest | price-asc | price-desc
  viewMode: "grid", // grid | list
};

export async function initPage() {
  const search = window.location.search.replace(/^\?/, "").trim();
  const urlParams = new URLSearchParams(window.location.search);
  const singleSlug = urlParams.get("slug");
  const singleId = urlParams.get("id");
  if (singleSlug || singleId) {
    window.location.replace(productUrl(singleSlug || singleId));
    return;
  }
  if (search.length > 0 && !search.includes("=") && !["grid", "list"].includes(search)) {
    window.location.replace(productUrl(search));
    return;
  }
  await loadWishlist();
  parseUrlParams();
  setupEventListeners();
  await loadCollections();
  await loadCatalog();
}

function parseUrlParams() {
  const params = new URLSearchParams(window.location.search);
  state.search = params.get("search") || "";
  state.collectionId = params.get("collection") || null;

  const sortParam = params.get("sort");
  if (sortParam) state.sort = sortParam;

  const filter = params.get("filter");
  if (filter === "new") state.sort = "newest";
  if (filter === "sale") state.onSaleOnly = true;

  // Sync sort dropdown value
  const sortSelect = document.getElementById("sortSelect");
  if (sortSelect) sortSelect.value = state.sort;

  // Update header text if search or sale is present
  const headerTitle = document.getElementById("catalogTitle");
  const headerSubtitle = document.getElementById("catalogSubtitle");
  const popularSearches = document.getElementById("popularSearches");

  if (state.search) {
    if (headerTitle) headerTitle.textContent = t("search.resultsTitle") || "Search Results";
    if (headerSubtitle) headerSubtitle.innerHTML = `${t("search.foundFor") || "Showing results for"} "<strong>${esc(state.search)}</strong>"`;
    if (popularSearches) popularSearches.hidden = false;
  } else if (state.onSaleOnly) {
    const isAr = getLang() === "ar";
    if (headerTitle) headerTitle.textContent = isAr ? "عروض وتخفيضات خاصة" : "Special Offers & Sale";
    if (headerSubtitle) headerSubtitle.textContent = isAr ? "استكشف القمصان والإصدارات المخفضة حالياً بأسعار استثنائية." : "Explore authentic kits and rare editions currently on sale.";
    if (popularSearches) popularSearches.hidden = true;
  } else {
    if (headerTitle) headerTitle.textContent = t("catalog.title") || "All Products";
    if (headerSubtitle) headerSubtitle.textContent = t("catalog.subtitle") || "Explore our premium football kits and apparel.";
    if (popularSearches) popularSearches.hidden = true;
  }
}

async function loadCollections() {
  const listContainer = document.getElementById("sidebarCollectionsList");
  if (!listContainer) return;

  const isAr = getLang() === "ar";

  try {
    const res = await fetchCollections();
    let collections = [];
    if (res && res.data) {
      collections = Array.isArray(res.data) ? res.data : (res.data.data || []);
    }

    listContainer.innerHTML = `
      <label class="filter-item">
        <span class="filter-item__label">
          <input type="radio" name="sidebarCol" value="" ${!state.collectionId ? "checked" : ""} />
          <span>${isAr ? "جميع المجموعات" : "All Collections"}</span>
        </span>
      </label>
      ${collections
        .map(
          (c) => `
        <label class="filter-item">
          <span class="filter-item__label">
            <input type="radio" name="sidebarCol" value="${c.id}" ${state.collectionId == c.id ? "checked" : ""} />
            <span>${esc(c.name)}</span>
          </span>
        </label>
      `
        )
        .join("")}
    `;

    listContainer.querySelectorAll("input[name='sidebarCol']").forEach((radio) => {
      radio.addEventListener("change", () => {
        state.collectionId = radio.value || null;
        state.pageIndex = 1;
        loadCatalog();
      });
    });
  } catch (err) {
    console.warn("Could not load collections for sidebar:", err);
  }
}

async function loadCatalog() {
  const container = document.getElementById("productsContainer");
  const countEl = document.getElementById("resultsCount");
  if (!container) return;

  container.innerHTML = `<div class="catalog-empty" style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;"><div class="spinner" style="margin: 0 auto 16px;"></div><p>${t("common.loading") || "Loading collection..."}</p></div>`;

  try {
    const res = await fetchProducts({
      pageIndex: state.pageIndex,
      pageSize: state.pageSize,
      search: state.search,
      collectionId: state.collectionId,
      gender: state.gender,
      productSizes: state.selectedSizes,
      maxPrice: state.maxPrice < 4000 ? state.maxPrice : null,
      sort: state.sort,
    });

    let items = [];
    const payload = res?.data;
    if (payload) {
      if (Array.isArray(payload)) {
        items = payload;
      } else if (Array.isArray(payload.data)) {
        items = payload.data;
        state.totalCount = payload.totalCount || items.length;
        state.totalPages = payload.totalPages || 1;
      } else if (Array.isArray(payload.items)) {
        items = payload.items;
        state.totalCount = payload.totalCount || items.length;
        state.totalPages = payload.totalPages || 1;
      }
    }

    // Filter by sale items if onSaleOnly is active
    if (state.onSaleOnly) {
      items = items.filter(
        (p) => p.salePrice !== null && p.salePrice !== undefined && Number(p.salePrice) > 0 && Number(p.salePrice) < Number(p.price)
      );
    }

    // Local client-side filters for printType and stockFilter if selected
    if (state.stockFilter === "in-stock") {
      items = items.filter((p) => !p.isOutOfStock);
    }
    if (state.printType === "players") {
      items = items.filter((p) => p.name && (p.name.includes("#") || p.name.includes("Ronaldo") || p.name.includes("Zidane") || p.name.includes("Beckham")));
    } else if (state.printType === "custom") {
      items = items.filter((p) => p.isCustomizable !== false);
    }

    state.products = items;
    renderProducts(items);

    if (countEl) {
      countEl.textContent = `${t("catalog.showing") || "Showing"} ${items.length} ${t("catalog.products") || "products"}`;
    }
  } catch (err) {
    console.warn("Failed fetching products from API:", err);
    state.products = [];
    renderProducts([]);
    if (countEl) {
      countEl.textContent = `${t("catalog.showing") || "Showing"} 0 ${t("catalog.products") || "products"}`;
    }
  }
}

function renderProducts(items) {
  const container = document.getElementById("productsContainer");
  if (!container) return;

  if (!items.length) {
    container.innerHTML = `
      <div class="catalog-empty" style="grid-column: 1 / -1; text-align: center; padding: 80px 20px;">
        <span class="icon" style="display: block; margin-bottom: 12px;">${icon("shirt")}</span>
        <h3 style="color: #fff; margin-bottom: 8px;">${t("catalog.noProductsFound") || "No Products Found"}</h3>
        <p style="color: var(--text-dim); margin-bottom: 20px;">${t("catalog.noProductsHint") || "Try adjusting your search criteria or resetting filters to browse our full collection."}</p>
        <button type="button" class="btn btn--gold" id="clearFiltersBtn">${t("catalog.clearFilters") || "Clear All Filters"}</button>
      </div>
    `;
    document.getElementById("clearFiltersBtn")?.addEventListener("click", resetAllFilters);
    return;
  }

  if (state.viewMode === "grid") {
    container.className = "products-grid-view";
    container.innerHTML = items.map((p) => renderProductCard(p)).join("");
  } else {
    container.className = "products-list-view";
    container.innerHTML = items.map((p) => renderProductListCard(p)).join("");
  }

  renderPagination();
}

function renderProductListCard(p) {
  const priceDisplay = p.salePrice
    ? `<span style="text-decoration: line-through; font-size: 0.9rem; color: var(--text-dim); margin-inline-end: 6px;">${formatMoney(p.price)}</span>${formatMoney(p.salePrice)}`
    : formatMoney(p.price);

  const inWish = isInWishlist(p.id);

  return `
    <article class="product-list-card" data-product-id="${p.id}">
      <a href="${esc(productUrl(p.slug || p.id))}" class="product-list-card__thumb">
        <img src="${esc(p.mainImageUrl || p.imageUrl || "")}" alt="${esc(p.name)}" loading="lazy" />
      </a>
      <div class="product-list-card__info">
        <a href="${esc(productUrl(p.slug || p.id))}" class="product-list-card__title">${esc(p.name)}</a>
        <div class="product-list-card__meta">
          <span>${esc(p.collectionName || "Official Kit")}</span>
        </div>
      </div>
      <div class="product-list-card__actions">
        <div class="product-list-card__price">${priceDisplay}</div>
        <div style="display: flex; gap: 8px;">
          <button type="button" class="btn btn--outline btn--sm" data-fav="${p.id}" aria-pressed="${inWish ? "true" : "false"}" aria-label="Favorite">
            ${icon("heart")}
          </button>
          <a href="${esc(productUrl(p.slug || p.id))}" class="btn btn--gold btn--sm">
            ${t("product.view") || "View Details"}
          </a>
        </div>
      </div>
    </article>
  `;
}

function renderPagination() {
  const wrap = document.getElementById("paginationWrap");
  if (!wrap) return;

  const totalPages = Math.max(1, state.totalPages);
  if (totalPages <= 1) {
    wrap.hidden = true;
    return;
  }

  wrap.hidden = false;
  let buttons = `
    <button type="button" class="page-btn" id="prevPageBtn" ${state.pageIndex === 1 ? "disabled" : ""} aria-label="Previous">
      ${icon("chevronLeft")}
    </button>
  `;

  for (let i = 1; i <= totalPages; i++) {
    buttons += `
      <button type="button" class="page-btn ${i === state.pageIndex ? "is-active" : ""}" data-page="${i}">
        ${i}
      </button>
    `;
  }

  buttons += `
    <button type="button" class="page-btn" id="nextPageBtn" ${state.pageIndex === totalPages ? "disabled" : ""} aria-label="Next">
      ${icon("chevronRight")}
    </button>
  `;

  wrap.innerHTML = buttons;

  wrap.querySelectorAll(".page-btn[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.pageIndex = Number(btn.dataset.page);
      loadCatalog();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  document.getElementById("prevPageBtn")?.addEventListener("click", () => {
    if (state.pageIndex > 1) {
      state.pageIndex--;
      loadCatalog();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  document.getElementById("nextPageBtn")?.addEventListener("click", () => {
    if (state.pageIndex < totalPages) {
      state.pageIndex++;
      loadCatalog();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
}

function setupEventListeners() {
  // Bind wishlist delegation on container once
  const container = document.getElementById("productsContainer");
  if (container) {
    bindProductCards(container);
  }

  // Sort selector with dynamic backend re-fetch
  const sortSelect = document.getElementById("sortSelect");
  sortSelect?.addEventListener("change", (e) => {
    state.sort = e.target.value;
    state.pageIndex = 1;
    loadCatalog();
  });

  // View toggle buttons (Grid / List)
  const gridBtn = document.getElementById("viewGridBtn");
  const listBtn = document.getElementById("viewListBtn");

  gridBtn?.addEventListener("click", () => {
    state.viewMode = "grid";
    gridBtn.classList.add("is-active");
    listBtn?.classList.remove("is-active");
    renderProducts(state.products);
  });

  listBtn?.addEventListener("click", () => {
    state.viewMode = "list";
    listBtn.classList.add("is-active");
    gridBtn?.classList.remove("is-active");
    renderProducts(state.products);
  });

  // Gender / AvailableFor Filter
  document.querySelectorAll("input[name='filterGender']").forEach((radio) => {
    radio.addEventListener("change", () => {
      state.gender = radio.value || null;
      state.pageIndex = 1;
      loadCatalog();
    });
  });

  // Size Filter Pills
  document.querySelectorAll(".size-filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      const sz = pill.dataset.size;
      pill.classList.toggle("is-active");
      if (state.selectedSizes.includes(sz)) {
        state.selectedSizes = state.selectedSizes.filter((s) => s !== sz);
      } else {
        state.selectedSizes.push(sz);
      }
      state.pageIndex = 1;
      loadCatalog();
    });
  });

  // Print Type Filter
  document.querySelectorAll("input[name='filterPrint']").forEach((radio) => {
    radio.addEventListener("change", () => {
      state.printType = radio.value || null;
      state.pageIndex = 1;
      loadCatalog();
    });
  });

  // Stock Filter
  document.querySelectorAll("input[name='filterStock']").forEach((radio) => {
    radio.addEventListener("change", () => {
      state.stockFilter = radio.value || null;
      state.pageIndex = 1;
      loadCatalog();
    });
  });

  // Price Slider
  const priceSlider = document.getElementById("priceSlider");
  const maxPriceDisplay = document.getElementById("maxPriceDisplay");
  priceSlider?.addEventListener("input", (e) => {
    state.maxPrice = Number(e.target.value);
    if (maxPriceDisplay) maxPriceDisplay.textContent = state.maxPrice;
  });
  priceSlider?.addEventListener("change", () => {
    state.pageIndex = 1;
    loadCatalog();
  });

  // Reset All Filters
  document.getElementById("clearSidebarFiltersBtn")?.addEventListener("click", resetAllFilters);

  // Mobile Filter Drawer Toggle
  const mobileFilterBtn = document.getElementById("mobileFilterBtn");
  const filterSidebar = document.getElementById("filterSidebar");
  const closeSidebarBtn = document.getElementById("closeFilterSidebarBtn");

  mobileFilterBtn?.addEventListener("click", () => {
    filterSidebar?.classList.add("is-open");
  });
  closeSidebarBtn?.addEventListener("click", () => {
    filterSidebar?.classList.remove("is-open");
  });
}

function resetAllFilters() {
  state.onSaleOnly = false;
  state.collectionId = null;
  state.gender = null;
  state.selectedSizes = [];
  state.printType = null;
  state.stockFilter = null;
  state.maxPrice = 4000;
  state.pageIndex = 1;

  const headerTitle = document.getElementById("catalogTitle");
  const headerSubtitle = document.getElementById("catalogSubtitle");
  if (headerTitle) headerTitle.textContent = t("catalog.title") || "All Products";
  if (headerSubtitle) headerSubtitle.textContent = t("catalog.subtitle") || "Explore our premium football kits and apparel.";

  // Uncheck / reset DOM controls
  document.querySelectorAll("input[name='sidebarCol']").forEach((r, idx) => (r.checked = idx === 0));
  document.querySelectorAll("input[name='filterGender']").forEach((r, idx) => (r.checked = idx === 0));
  document.querySelectorAll("input[name='filterPrint']").forEach((r, idx) => (r.checked = idx === 0));
  document.querySelectorAll("input[name='filterStock']").forEach((r, idx) => (r.checked = idx === 0));
  document.querySelectorAll(".size-filter-pill").forEach((p) => p.classList.remove("is-active"));

  const priceSlider = document.getElementById("priceSlider");
  const maxPriceDisplay = document.getElementById("maxPriceDisplay");
  if (priceSlider) priceSlider.value = 4000;
  if (maxPriceDisplay) maxPriceDisplay.textContent = "4000";

  loadCatalog();
}
