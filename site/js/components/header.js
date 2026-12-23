/**
 * site/js/components/header.js
 * ------------------------------------------------------
 * The header (logo, search, menu, language, theme, wishlist, cart, user)
 * and the mobile drawer. Mounted by app.js on EVERY page.
 *   const header = mountHeader(el, { active: "home" });
 *   header.setUser(user | null)       // who is signed in
 *   header.setCartCount(3)            // little badge on the bag
 * ------------------------------------------------------
 */

import { icon } from "./icons.js";
import { t, SUPPORTED_LANGUAGES, getLang, changeLanguage } from "../core/i18n.js";
import { toggleTheme } from "../core/theme.js";
import { route, assetUrl, authUrl, dashboardUrl, searchUrl, productUrl } from "../core/routes.js";
import { esc, resolveImageUrl, initials, formatMoney } from "../core/utils.js";
import { CURRENCY } from "../core/config.js";
import { isSignedIn, isStaff, signOut, loadUser } from "../core/session.js";
import { getAccessToken } from "../../../shared/js/token-storage.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { fetchCart, removeCartItem } from "../core/api.js";
import { fetchProducts } from "../site-api.js";

const NAV = [
  { key: "home", route: "home", label: "nav.home" },
  { key: "products", route: "products", label: "nav.products" },
  { key: "collections", route: "collections", label: "nav.collections" },
  { key: "legend-cards", route: "legendCards", label: "nav.legendCards" },
  { key: "fan-requests", route: "fanRequests", label: "nav.fanRequests" },
  { key: "profile", route: "account", label: "nav.profile" },
];

const navLinks = (active) =>
  NAV.map((n) => `<a href="${esc(route(n.route))}" class="${n.key === active ? "is-active" : ""}" ${n.key === active ? 'aria-current="page"' : ""}>${esc(t(n.label))}</a>`).join("");

const searchForm = () => `
  <form class="search js-search" role="search">
    <label class="visually-hidden" for="q-${Math.random().toString(36).slice(2, 7)}">${esc(t("header.search"))}</label>
    <input type="search" name="q" autocomplete="off" placeholder="${esc(t("header.searchPlaceholder"))}" />
    <button type="submit" aria-label="${esc(t("header.search"))}">${icon("search")}</button>
    <div class="search__dropdown js-search-dropdown" aria-live="polite" style="display: none;"></div>
  </form>`;

function langMenu() {
  return SUPPORTED_LANGUAGES.map(
    (l) => `<button type="button" class="dropdown__item ${l.code === getLang() ? "is-current" : ""}" data-lang="${l.code}">
      <img src="${esc(assetUrl(`images/${l.code}.png`))}" alt="" /><span>${esc(l.label)}</span></button>`
  ).join("");
}

function userSlot(user) {
  if (!isSignedIn()) {
    return `<a class="btn btn--sm hide-sm" href="${esc(authUrl("login.html"))}">${esc(t("header.login"))}</a>
            <a class="icon-btn show-sm" href="${esc(authUrl("login.html"))}" aria-label="${esc(t("header.login"))}">${icon("user")}</a>`;
  }
  const name = user?.userName || "";
  const avatar = user?.userImage
    ? `<img src="${esc(resolveImageUrl(user.userImage))}" alt="" />`
    : name
      ? esc(initials(name))
      : icon("user");

  return `
    <div class="dropdown">
      <button type="button" class="icon-btn" data-dropdown-toggle="user" aria-haspopup="menu" aria-label="${esc(t("header.account"))}"><span class="avatar">${avatar}</span></button>
      <div class="dropdown__menu" data-dropdown-menu="user" role="menu" hidden>
        ${name ? `<div class="dropdown__head"><strong>${esc(name)}</strong><small>${esc(user.userRole || "")}</small></div>` : ""}
        <a class="dropdown__item" role="menuitem" href="${esc(route("account"))}">${icon("user")}<span>${esc(t("header.account"))}</span></a>
        <a class="dropdown__item" role="menuitem" href="${esc(route("orders"))}">${icon("package")}<span>${esc(t("header.orders"))}</span></a>
        <a class="dropdown__item" role="menuitem" href="${esc(route("wishlist"))}">${icon("heart")}<span>${esc(t("header.wishlist"))}</span></a>
        ${isStaff(user) ? `<a class="dropdown__item" role="menuitem" href="${esc(dashboardUrl())}">${icon("grid")}<span>${esc(t("header.dashboard"))}</span></a>` : ""}
        <button type="button" class="dropdown__item" role="menuitem" data-logout>${icon("logout")}<span>${esc(t("header.logout"))}</span></button>
      </div>
    </div>`;
}

const PRODUCT_SIZES = ["S", "M", "L", "XL", "XXL"];

function renderCartItems(items) {
  if (!items.length) {
    return `<div class="cart-menu__empty">${esc(t("header.emptyCart"))}</div>`;
  }
  return items
    .map(
      (item) => `
    <div class="cart-item" data-cart-item-id="${esc(item.id)}">
      <div class="cart-item__thumb">
        <img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" />
      </div>
      <div class="cart-item__details">
        <strong class="cart-item__title">${esc(item.title)}</strong>
        <span class="cart-item__sub">${esc(item.sub)}</span>
        <span class="cart-item__meta">${esc(item.meta)}</span>
        <span class="cart-item__price">${esc(CURRENCY)} ${Number(item.price || 0).toLocaleString()}</span>
      </div>
      <button type="button" class="cart-item__remove" data-cart-remove="${esc(item.id)}" aria-label="${esc(t("nav.close"))}">
        ${icon("x")}
      </button>
    </div>`
    )
    .join("");
}

function guestCartMenuHtml() {
  return `
    <div class="cart-menu" data-dropdown-menu="cart" role="dialog" aria-label="${esc(t("header.myCart"))}" hidden>
      <div class="cart-menu__head">
        <div class="cart-menu__title-box">
          <strong class="cart-menu__title">${esc(t("header.myCart"))}</strong>
        </div>
      </div>
      <div class="cart-menu__guest">
        <div class="cart-menu__guest-icon">${icon("lock")}</div>
        <strong class="cart-menu__guest-title">${esc(t("header.signInRequired"))}</strong>
        <p class="cart-menu__guest-text">${esc(t("header.signInToAccess"))}</p>
        <a class="btn btn--block cart-menu__cta" href="${esc(authUrl("login.html"))}">
          ${esc(t("header.signInBtn"))}
        </a>
        <a class="cart-menu__guest-link" href="${esc(authUrl("signup.html"))}">
          ${esc(t("header.createAccount"))}
        </a>
      </div>
    </div>`;
}

function cartMenuHtml(items) {
  const count = items.reduce((sum, it) => sum + (it.quantity || 1), 0);
  const countText = t("header.itemsCount").replace("{n}", count);
  const subtotal = items.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);

  return `
    <div class="cart-menu" data-dropdown-menu="cart" role="dialog" aria-label="${esc(t("header.myCart"))}" hidden>
      <div class="cart-menu__head">
        <div class="cart-menu__title-box">
          <strong class="cart-menu__title">${esc(t("header.myCart"))}</strong>
          <span class="cart-menu__count" data-cart-summary-count>${esc(countText)}</span>
        </div>
      </div>

      <div class="cart-menu__list" data-cart-items-container>
        ${renderCartItems(items)}
      </div>

      <div class="cart-menu__footer" ${count === 0 ? 'style="display:none;"' : ""}>
        <div class="cart-menu__subtotal">
          <span>${esc(t("header.subtotal"))}</span>
          <strong data-cart-subtotal-val>${esc(CURRENCY)} ${subtotal.toLocaleString()}</strong>
        </div>

        <a class="btn btn--block cart-menu__cta" href="${esc(route("cart"))}">
          ${esc(t("header.viewCart"))}
        </a>
      </div>
    </div>`;
}

export function mountHeader(host, { active = "" } = {}) {
  const loggedIn = isSignedIn();
  let items = [];

  const cartTriggerHtml = loggedIn
    ? `<button type="button" class="icon-btn cart-btn" data-dropdown-toggle="cart" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(t("header.cart"))}">
         ${icon("cart")}<span class="cart-badge" data-cart-count hidden>0</span>
       </button>
       ${cartMenuHtml(items)}`
    : `<button type="button" class="icon-btn cart-btn" data-dropdown-toggle="cart" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(t("header.cart"))}">
         ${icon("cart")}<span class="cart-dot" aria-label="Guest cart"></span>
       </button>
       ${guestCartMenuHtml()}`;

  host.innerHTML = `
    <a class="skip-link" href="#main">${esc(t("header.skip"))}</a>
    <div class="header-hover-zone" aria-hidden="true"></div>

    <header class="site-header">
      <div class="container site-header__inner">
        <a class="brand" href="${esc(route("home"))}" aria-label="MK Galácticos">
          <img class="brand__logo brand__logo--dark" src="${esc(assetUrl("images/logo.png"))}" alt="" />
          <img class="brand__logo brand__logo--light" src="${esc(assetUrl("images/logo-light.png"))}" alt="" />
          <span class="brand__text">
            <span class="brand__title">MK</span>
            <span class="brand__sub">GALÁCTICOS</span>
          </span>
        </a>

        <div class="site-header__center">
          ${searchForm()}
          <nav class="main-nav" aria-label="Main">${navLinks(active)}</nav>
        </div>

        <div class="site-header__actions">
          <div class="dropdown">
            <button type="button" class="lang-btn" data-dropdown-toggle="lang" aria-haspopup="menu" aria-label="${esc(t("header.language"))}">
              <span>${esc(getLang().toUpperCase())} | ${esc(CURRENCY)}</span>${icon("chevronDown")}
            </button>
            <div class="dropdown__menu" data-dropdown-menu="lang" role="menu" hidden>${langMenu()}</div>
          </div>

          <button type="button" class="icon-btn" data-theme-toggle aria-label="${esc(t("header.theme"))}" title="${esc(t("header.theme"))}">
            <span class="theme-icon theme-icon--sun">${icon("sun")}</span><span class="theme-icon theme-icon--moon">${icon("moon")}</span>
          </button>

          <a class="icon-btn" href="${esc(route("wishlist"))}" aria-label="${esc(t("header.wishlist"))}">${icon("heart")}</a>

          <div class="dropdown cart-dropdown" data-cart-dropdown-wrapper>
            ${cartTriggerHtml}
          </div>

          <div data-user-slot style="display:none;">${userSlot(null)}</div>
        </div>
      </div>
    </header>

    <div class="drawer-scrim" data-drawer-close></div>
    <aside class="drawer" aria-label="${esc(t("nav.menu"))}">
      <div class="drawer__head">
        <strong>${esc(t("nav.menu"))}</strong>
        <button type="button" class="icon-btn" data-drawer-close aria-label="${esc(t("nav.close"))}">${icon("x")}</button>
      </div>
      ${searchForm()}
      <nav class="main-nav" aria-label="Main">${navLinks(active)}</nav>
      <a class="dropdown__item" href="${esc(route("wishlist"))}">${icon("heart")}<span>${esc(t("header.wishlist"))}</span></a>
      <div class="drawer__langs">${SUPPORTED_LANGUAGES.map((l) => `<button type="button" class="btn btn--sm ${l.code === getLang() ? "" : "btn--ghost"}" data-lang="${l.code}">${esc(l.label)}</button>`).join("")}</div>
    </aside>`;

  const headerEl = host.querySelector(".site-header");
  const drawer = host.querySelector(".drawer");
  const scrim = host.querySelector(".drawer-scrim");

  const setDrawer = (open) => {
    drawer.classList.toggle("is-open", open);
    scrim.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  const closeMenus = () => host.querySelectorAll("[data-dropdown-menu]").forEach((m) => (m.hidden = true));

  /* ---------- Scroll hide / mouse hover reveal ---------- */
  let lastScrollY = window.scrollY;

  function onScroll() {
    const currentScrollY = window.scrollY;
    const hasOpenDropdown = Boolean(host.querySelector("[data-dropdown-menu]:not([hidden])"));

    if (currentScrollY > 70 && currentScrollY > lastScrollY && !hasOpenDropdown) {
      headerEl.classList.add("is-hidden");
      headerEl.classList.remove("is-revealed");
    } else if (currentScrollY <= 40 || currentScrollY < lastScrollY) {
      headerEl.classList.remove("is-hidden");
      headerEl.classList.remove("is-revealed");
    }
    lastScrollY = currentScrollY;
  }

  window.addEventListener("scroll", onScroll, { passive: true });

  const hoverZone = host.querySelector(".header-hover-zone");
  if (hoverZone) {
    hoverZone.addEventListener("mouseenter", () => {
      if (window.scrollY > 60) {
        headerEl.classList.add("is-revealed");
      }
    });
  }

  window.addEventListener("mousemove", (e) => {
    if (window.scrollY <= 60) return;
    if (e.clientY <= 50) {
      headerEl.classList.add("is-revealed");
    } else if (e.clientY > (headerEl.offsetHeight || 88) + 20) {
      headerEl.classList.remove("is-revealed");
    }
  });

  headerEl.addEventListener("mouseleave", () => {
    if (window.scrollY > 60) {
      headerEl.classList.remove("is-revealed");
    }
  });

  /* ---------- Cart Data & Backend Sync ---------- */
  function updateCartDom() {
    const listEl = host.querySelector("[data-cart-items-container]");
    if (listEl) listEl.innerHTML = renderCartItems(items);

    const count = items.reduce((sum, it) => sum + (it.quantity || 1), 0);
    const countEl = host.querySelector("[data-cart-summary-count]");
    if (countEl) countEl.textContent = t("header.itemsCount").replace("{n}", count);

    const subtotal = items.reduce((sum, it) => sum + ((it.price || 0) * (it.quantity || 1)), 0);
    const subtotalEl = host.querySelector("[data-cart-subtotal-val]");
    if (subtotalEl) subtotalEl.textContent = `${CURRENCY} ${subtotal.toLocaleString()}`;

    const footerEl = host.querySelector(".cart-menu__footer");
    if (footerEl) footerEl.style.display = items.length === 0 ? "none" : "";

    host.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = count > 99 ? "99+" : String(count);
      el.hidden = count === 0;
    });
  }

  async function loadUserCart() {
    if (!isSignedIn()) return;
    try {
      const { status, data } = await fetchCart();
      if (status === 200 && Array.isArray(data)) {
        items = data.map((it) => ({
          id: it.id,
          productId: it.productId,
          title: it.productName || "MK Jersey",
          sub: it.gender === 0 ? "Men's Edition" : it.gender === 1 ? "Women's Edition" : "Fan Edition",
          meta: `Size: ${PRODUCT_SIZES[it.size] || it.size || "M"}${it.quantity > 1 ? ` • Qty: ${it.quantity}` : ""}`,
          price: (it.productSalePrice ?? it.productPrice ?? 0),
          quantity: it.quantity || 1,
          image: resolveImageUrl(it.productMainImageUrl) || assetUrl("images/cart/kit-real-madrid.png"),
        }));
      } else {
        items = [];
      }
    } catch (err) {
      console.warn("Failed to load user cart:", err);
      items = [];
    }
    updateCartDom();
  }

  if (loggedIn) {
    loadUserCart();
  }

  window.addEventListener("mk_cart_updated", () => {
    if (isSignedIn()) loadUserCart();
  });

  /* ---------- Event Listeners ---------- */
  host.addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-dropdown-toggle]");
    if (toggle) {
      e.stopPropagation();
      const menu = host.querySelector(`[data-dropdown-menu="${toggle.dataset.dropdownToggle}"]`);
      if (menu) {
        const wasHidden = menu.hidden;
        closeMenus();
        menu.hidden = !wasHidden;
      }
      return;
    }

    if (e.target.closest("[data-dropdown-close]")) {
      closeMenus();
      return;
    }

    const removeBtn = e.target.closest("[data-cart-remove]");
    if (removeBtn) {
      e.stopPropagation();
      const id = removeBtn.dataset.cartRemove;
      items = items.filter((it) => String(it.id) !== String(id));
      updateCartDom();

      if (isSignedIn()) {
        removeCartItem(id).catch((err) => console.warn("Failed to remove cart item:", err));
      }
      return;
    }

    if (e.target.closest(".cart-menu")) {
      if (e.target.closest("a")) {
        closeMenus();
      } else {
        e.stopPropagation();
      }
      return;
    }

    const lang = e.target.closest("[data-lang]");
    if (lang) return changeLanguage(lang.dataset.lang);
    if (e.target.closest("[data-theme-toggle]")) return toggleTheme();
    if (e.target.closest("[data-drawer-open]")) return setDrawer(true);
    if (e.target.closest("[data-drawer-close]")) return setDrawer(false);
    if (e.target.closest("[data-logout]")) return signOut();
  });

  document.addEventListener("click", closeMenus);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeMenus();
      setDrawer(false);
    }
  });

  host.addEventListener("submit", (e) => {
    if (!e.target.matches(".js-search")) return;
    e.preventDefault();
    const q = e.target.elements.q.value.trim();
    if (q) window.location.href = searchUrl(q);
  });

  // Initialize Live Search Autocomplete on all search inputs in header/drawer
  host.querySelectorAll(".js-search").forEach((form) => bindLiveSearch(form));

  const lightLogo = host.querySelector(".brand__logo--light");
  if (lightLogo) {
    lightLogo.addEventListener("error", () => document.documentElement.classList.add("no-logo-light"));
  }

  /* ---------- Logo click: Navbar logo always leads to Home ---------- */
  const brandLink = host.querySelector(".brand");

  function isAlreadyOnHome() {
    try {
      const homePath = new URL(route("home"), window.location.origin).pathname.replace(/\/+$/, "");
      const currentPath = window.location.pathname.replace(/\/+$/, "");
      if (homePath === currentPath) return true;
      if (currentPath.endsWith("/site/index.html") || currentPath.endsWith("/site")) return true;
      return false;
    } catch {
      return window.location.pathname.endsWith("index.html");
    }
  }

  function updateBrandDestination() {
    if (!brandLink) return;
    brandLink.href = route("home");
  }

  updateBrandDestination();

  if (brandLink) {
    brandLink.addEventListener("click", (e) => {
      // Navbar logo always leads directly to the Home page for seamless customer browsing
      if (isAlreadyOnHome()) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  return {
    setUser(user) {
      currentUser = user;
      updateBrandDestination();

      const userSlotEl = host.querySelector("[data-user-slot]");
      if (userSlotEl) userSlotEl.innerHTML = userSlot(user);
      if (isSignedIn()) {
        const wrapper = host.querySelector("[data-cart-dropdown-wrapper]");
        if (wrapper && !wrapper.querySelector("[data-cart-items-container]")) {
          wrapper.innerHTML = `
            <button type="button" class="icon-btn cart-btn" data-dropdown-toggle="cart" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(t("header.cart"))}">
              ${icon("cart")}<span class="cart-badge" data-cart-count hidden>0</span>
            </button>
            ${cartMenuHtml([])}`;
        }
        loadUserCart();
      }
    },
    refreshCart: loadUserCart,
    setCartCount(count) {
      host.querySelectorAll("[data-cart-count]").forEach((el) => {
        el.textContent = count > 99 ? "99+" : String(count);
        el.hidden = !(count > 0);
      });
    },
  };
}

/* ==========================================================
   Live Search Autocomplete Engine
   ========================================================== */

function highlightMatch(text, query) {
  if (!text || !query) return esc(text || "");
  const trimmed = query.trim();
  if (!trimmed) return esc(text);
  const escapedQ = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedQ})`, "gi");
  const parts = text.split(regex);
  return parts.map((part) => {
    if (part.toLowerCase() === trimmed.toLowerCase()) {
      return `<mark class="search-highlight">${esc(part)}</mark>`;
    }
    return esc(part);
  }).join("");
}

function bindLiveSearch(form) {
  const input = form.querySelector('input[type="search"]');
  const dropdown = form.querySelector(".js-search-dropdown");
  if (!input || !dropdown) return;

  let debounceTimer = null;
  let activeQuery = "";
  let selectedIndex = -1;

  function closeDropdown() {
    dropdown.style.display = "none";
    dropdown.innerHTML = "";
    selectedIndex = -1;
  }

  function updateSelection(items) {
    items.forEach((item, idx) => {
      item.classList.toggle("is-selected", idx === selectedIndex);
      if (idx === selectedIndex) {
        item.scrollIntoView({ block: "nearest" });
      }
    });
  }

  async function performSearch(query) {
    if (!query) {
      closeDropdown();
      return;
    }

    dropdown.style.display = "flex";
    dropdown.innerHTML = `
      <div class="search__dropdown-loading">
        <div class="search__spinner"></div>
        <span>${esc(t("search.searching") || "Searching...")}</span>
      </div>
    `;

    try {
      const res = await fetchProducts({ search: query, pageSize: 6 });
      if (input.value.trim() !== query) return;

      let items = [];
      let totalCount = 0;
      const payload = res?.data;
      if (payload) {
        if (Array.isArray(payload)) {
          items = payload;
          totalCount = items.length;
        } else if (Array.isArray(payload.data)) {
          items = payload.data;
          totalCount = payload.totalCount || items.length;
        } else if (Array.isArray(payload.items)) {
          items = payload.items;
          totalCount = payload.totalCount || items.length;
        }
      }

      if (!items || items.length === 0) {
        dropdown.innerHTML = `
          <div class="search__dropdown-empty">
            <p>${esc(t("search.noProductsMatching") || "No products found matching")} "<strong>${esc(query)}</strong>"</p>
            <a href="${esc(route("products"))}" class="search__empty-link">${esc(t("catalog.allProducts") || "Browse all products")}</a>
          </div>
        `;
        return;
      }

      const rowsHtml = items.map((p) => {
        const price = Number(p.price) || 0;
        const sale = Number(p.salePrice) || 0;
        const onSale = sale > 0 && sale < price;
        const href = productUrl(p.slug || p.id);
        const img = resolveImageUrl(p.mainImageUrl) || assetUrl("images/cart/kit-real-madrid.png");
        const name = (p.name && p.name.trim()) || "MK Galácticos Kit";

        return `
          <a href="${esc(href)}" class="search__item" role="option">
            <div class="search__item-media">
              <img src="${esc(img)}" alt="${esc(name)}" loading="lazy" />
            </div>
            <div class="search__item-info">
              <div class="search__item-title">${highlightMatch(name, query)}</div>
              <div class="search__item-meta">
                ${p.collectionName ? `<span class="search__item-tag">${esc(p.collectionName)}</span>` : ""}
                ${p.isOutOfStock ? `<span class="search__item-badge search__item-badge--out">${esc(t("product.outOfStock") || "Out of Stock")}</span>` : ""}
              </div>
            </div>
            <div class="search__item-price">
              ${onSale ? `<div class="price--sale"><span>${esc(formatMoney(sale))}</span><s class="price--old">${esc(formatMoney(price))}</s></div>` : `<span>${esc(formatMoney(price))}</span>`}
            </div>
          </a>
        `;
      }).join("");

      const footerHtml = `
        <a href="${esc(searchUrl(query))}" class="search__dropdown-footer">
          <span>${esc(t("search.viewAllResults") || "View all results for")} "<strong>${esc(query)}</strong>"${totalCount ? ` (${totalCount} ${esc(t("search.itemsFound") || "items")})` : ""}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </a>
      `;

      dropdown.innerHTML = `
        <div class="search__dropdown-list">${rowsHtml}</div>
        ${footerHtml}
      `;
      selectedIndex = -1;
    } catch (err) {
      console.warn("Live search fetch error:", err);
      dropdown.innerHTML = `
        <div class="search__dropdown-empty">
          <p>${esc(t("search.noProductsMatching") || "No products found matching")} "<strong>${esc(query)}</strong>"</p>
        </div>
      `;
    }
  }

  input.addEventListener("input", () => {
    const q = input.value.trim();
    activeQuery = q;
    clearTimeout(debounceTimer);

    if (q.length === 0) {
      closeDropdown();
      return;
    }

    debounceTimer = setTimeout(() => {
      performSearch(q);
    }, 250);
  });

  input.addEventListener("focus", () => {
    const q = input.value.trim();
    if (q.length > 0 && dropdown.innerHTML.trim() !== "") {
      dropdown.style.display = "flex";
    }
  });

  input.addEventListener("keydown", (e) => {
    const items = dropdown.querySelectorAll(".search__item, .search__dropdown-footer");
    if (!items.length || dropdown.style.display === "none") return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectedIndex = (selectedIndex + 1) % items.length;
      updateSelection(items);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectedIndex = (selectedIndex - 1 + items.length) % items.length;
      updateSelection(items);
    } else if (e.key === "Escape") {
      closeDropdown();
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      const selectedEl = items[selectedIndex];
      if (selectedEl && selectedEl.href) {
        window.location.href = selectedEl.href;
      }
    }
  });

  document.addEventListener("click", (e) => {
    if (!form.contains(e.target)) {
      closeDropdown();
    }
  });
}
