/**
 * dashboard/js/layout.js
 * ------------------------------------------------------
 * The sidebar, topbar buttons and footer are the same on EVERY dashboard
 * page, so they live here (one menu definition) and get injected into the
 * [data-slot="sidebar" | "topbar-actions" | "footer"] elements.
 *
 * Each page marks itself with <body data-page="..."> — the matching menu
 * item (see `key` below) is highlighted automatically.
 *
 * To add a page to the menu: add one line to NAV.
 * ------------------------------------------------------
 */

import { icon, hydrateIcons } from "./icons.js";
import { esc, thumbHtml } from "./format.js";
import { getUserInfo, clearUserInfo } from "../../shared/js/user-storage.js";
import { clearTokens } from "../../shared/js/token-storage.js";
import { logoutRequest } from "./dashboard-api.js";
import { canAccessPage } from "./permissions.js";

const DASH_ROOT = new URL("../", import.meta.url); // .../dashboard/
const LOGO_URL = new URL("../../assets/images/DbLogo.png", import.meta.url).href;
const FAVICON_URL = new URL("../../assets/images/db-favicon.png", import.meta.url).href;
const SITE_HOME = new URL("../../site/index.html", import.meta.url).href;
const LOGIN_URL = new URL("../../auth/login.html", import.meta.url).href;

const pageUrl = (slug) => new URL(`pages/${slug}.html`, DASH_ROOT).href;

/* ---------- The menu (edit here) ---------- */
const NAV = [
  [
    { key: "dashboard", label: "Dashboard", icon: "home", href: new URL("index.html", DASH_ROOT).href },
  ],
  [
    { key: "products", label: "Products", icon: "cube", href: pageUrl("products") },
    { key: "collections", label: "Collections", icon: "folder", href: pageUrl("collections") },
    { key: "orders", label: "Orders", icon: "cart", href: pageUrl("orders") },
    { key: "fan-requests", label: "Fan Requests", icon: "heart", href: pageUrl("fan-requests") },
    { key: "customers", label: "Customers", icon: "users", href: pageUrl("customers") },
    { key: "coupons", label: "Coupons", icon: "ticket", href: pageUrl("coupons") },
    { key: "legend-cards", label: "Legend Cards", icon: "star", href: pageUrl("legend-cards") },
  ],
  [
    { key: "notifications", label: "Notifications", icon: "bell", href: pageUrl("notifications"), badge: true },
  ],
  [
    { key: "website", label: "Website", icon: "globe", href: pageUrl("website") },
    { key: "settings", label: "Settings", icon: "settings", href: pageUrl("settings") },
    { key: "users-roles", label: "Users & Roles", icon: "users", href: pageUrl("users-roles") },
  ],
];

/* ---------- Actions ---------- */
export async function logout() {
  document.querySelectorAll("#logoutBtn, #userMenuLogout").forEach((b) => (b.disabled = true));

  // Tell the API first (POST /api/Account/logout). Whatever it answers
  // (even if the token already expired), the person is signed out locally.
  await logoutRequest();

  clearTokens();
  clearUserInfo();
  window.location.href = LOGIN_URL;
}

/** Show/hide the unread badge (sidebar + bell). Pass 0 to hide. */
export function setNotificationCount(count) {
  document.querySelectorAll("[data-notif-badge]").forEach((el) => {
    el.textContent = count > 99 ? "99+" : String(count);
    el.hidden = !(count > 0);
  });
}

/* ---------- Renderers ---------- */
function renderSidebar(activeKey, user) {
  const userRole = user?.userRole || user?.role || "";
  const groups = NAV.map((group) => group.filter((item) => canAccessPage(userRole, item.key)))
    .filter((group) => group.length > 0)
    .map(
    (group) => `
      <div class="nav__group">
        ${group
          .map(
            (item) => `
          <a class="nav__link ${item.key === activeKey ? "is-active" : ""}" href="${esc(item.href)}">
            ${icon(item.icon)}
            <span>${esc(item.label)}</span>
            ${item.badge ? '<span class="nav__badge" data-notif-badge hidden>0</span>' : ""}
          </a>`
          )
          .join("")}
      </div>`
  ).join("");

  const name = user.userName || "User";
  const displayRole = user.userRole || user.role || "";

  return `
    <div class="sidebar__brand">
      <img src="${esc(LOGO_URL)}" alt="MK Galácticos" />
    </div>

    <nav class="nav" aria-label="Dashboard">
      ${groups}
      <div class="nav__group">
        <button type="button" class="nav__link" id="logoutBtn">${icon("logout")}<span>Logout</span></button>
      </div>
    </nav>

    <div class="sidebar__user">
      <div class="user-menu" id="userMenu" hidden>
        <a class="menu-item" href="${esc(SITE_HOME)}">${icon("external")}<span>Return to Website</span></a>
        <button type="button" class="menu-item" id="userMenuLogout">${icon("logout")}<span>Log out</span></button>
      </div>
      <button type="button" class="user-card" id="userCard" aria-haspopup="menu" aria-expanded="false">
        ${thumbHtml(user.userImage, name, { large: true })}
        <span class="user-card__text">
          <span class="user-card__name">${esc(name)}</span>
          <span class="user-card__role">${esc(displayRole)}</span>
        </span>
        ${icon("chevronDown")}
      </button>
    </div>`;
}

function renderTopbarActions() {
  return `
    <a class="btn btn--gold-outline" href="${esc(SITE_HOME)}">
      <span>Return to Website</span>${icon("external")}
    </a>`;
}

function ensureFavicon() {
  try {
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/png";
      document.head.appendChild(link);
    }
    link.href = FAVICON_URL;
  } catch (_) {}
}

/* ---------- Boot ---------- */
export function initLayout() {
  ensureFavicon();
  const activeKey = document.body.dataset.page;
  const user = getUserInfo() || {};

  const sidebar = document.querySelector('[data-slot="sidebar"]');
  const actions = document.querySelector('[data-slot="topbar-actions"]');
  const footer = document.querySelector('[data-slot="footer"]');

  if (sidebar) sidebar.innerHTML = renderSidebar(activeKey, user);
  if (actions) actions.innerHTML = renderTopbarActions();
  if (footer) footer.textContent = `© ${new Date().getFullYear()} MK Galácticos. All rights reserved.`;

  const menuToggle = document.getElementById("menuToggle");
  if (menuToggle) menuToggle.innerHTML = icon("menu");

  hydrateIcons();

  /* mobile: off-canvas sidebar */
  const scrim = document.getElementById("scrim");
  const setOpen = (open) => {
    sidebar?.classList.toggle("is-open", open);
    scrim?.classList.toggle("is-visible", open);
  };
  menuToggle?.addEventListener("click", () => setOpen(!sidebar.classList.contains("is-open")));
  scrim?.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));

  /* logout + user menu */
  document.getElementById("logoutBtn")?.addEventListener("click", logout);
  document.getElementById("userMenuLogout")?.addEventListener("click", logout);

  const userCard = document.getElementById("userCard");
  const userMenu = document.getElementById("userMenu");
  userCard?.addEventListener("click", (e) => {
    e.stopPropagation();
    userMenu.hidden = !userMenu.hidden;
    userCard.setAttribute("aria-expanded", String(!userMenu.hidden));
  });
  document.addEventListener("click", () => {
    if (userMenu) userMenu.hidden = true;
  });

  /* any thumbnail whose image fails to load falls back to initials */
  document.addEventListener(
    "error",
    (e) => {
      if (e.target instanceof HTMLImageElement) e.target.closest(".thumb")?.classList.add("is-broken");
    },
    true
  );
}
