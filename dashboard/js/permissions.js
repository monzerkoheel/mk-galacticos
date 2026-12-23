/**
 * dashboard/js/permissions.js
 * ------------------------------------------------------
 * Who may see/do what inside the dashboard UI. ONE place to edit.
 * (The API still enforces its own rules — this only controls what is shown.)
 * Role names are compared ignoring case and spaces ("Customer Support" = "customersupport").
 * ------------------------------------------------------
 */

const norm = (role) => String(role || "").toLowerCase().replace(/[^a-z]/g, "");

const MANAGERS = ["owner", "manager", "admin"];
const ALL_STAFF = ["owner", "manager", "admin", "editor", "customersupport"];

export function getNormalizedRoles(role) {
  if (!role) return [];
  if (Array.isArray(role)) {
    return role.map(norm).filter(Boolean);
  }
  if (typeof role === "string") {
    return role.split(",").map(norm).filter(Boolean);
  }
  return [norm(role)].filter(Boolean);
}

export function matchesRole(userRole, allowedList) {
  const roles = getNormalizedRoles(userRole);
  const allowed = allowedList.map(norm);
  return roles.some((r) => allowed.includes(r));
}

/* ---------- Revenue numbers ---------- */
export function canSeeRevenue(role) {
  return matchesRole(role, MANAGERS);
}
/** Shown in place of money values for roles that may not see them. */
export const REVENUE_MASK = "????";

/* ---------- Which dashboard pages each role can open ----------
   Keys are the same as the sidebar item keys in layout.js. */
const PAGE_ACCESS = {
  dashboard: ALL_STAFF,
  products: ALL_STAFF,
  collections: ALL_STAFF,
  orders: ALL_STAFF,
  "fan-requests": ALL_STAFF,
  customers: [...MANAGERS, "customersupport"],
  "customer-details": [...MANAGERS, "customersupport"],
  coupons: ALL_STAFF,
  "legend-cards": ALL_STAFF,
  notifications: [...MANAGERS, "customersupport"],
  website: [...MANAGERS, "editor"],
  settings: ALL_STAFF,
  "users-roles": ["owner", "manager"],
};
const PAGE_ORDER = Object.keys(PAGE_ACCESS);

export function canAccessPage(role, key) {
  const allowed = PAGE_ACCESS[key] || ["owner", "manager"];
  return matchesRole(role, allowed);
}

export function pageHref(key) {
  return key === "dashboard"
    ? new URL("../index.html", import.meta.url).href
    : new URL(`../pages/${key}.html`, import.meta.url).href;
}

/** First page this role is allowed to open (used when they land somewhere they can't be). */
export function firstAllowedPage(role) {
  return PAGE_ORDER.find((key) => canAccessPage(role, key)) || null;
}

/* ---------- Settings Tabs Permissions ----------
   - Shipping & Payment Methods: Owner, Manager only
   - Website Settings & Store Localization: Owner, Manager, Admin
   - Admin & Security: All staff roles */
export const SETTINGS_TAB_ACCESS = {
  shipping: ["owner", "manager"],
  payment: ["owner", "manager"],
  website: ["owner", "manager", "admin"],
  store: ["owner", "manager", "admin"],
  security: ALL_STAFF,
};

export function canAccessSettingsTab(role, tabKey) {
  const allowed = SETTINGS_TAB_ACCESS[tabKey];
  if (!allowed) return false;
  return matchesRole(role, allowed);
}

export function firstAllowedSettingsTab(role) {
  const tabKeys = ["website", "shipping", "payment", "store", "security"];
  return tabKeys.find((tab) => canAccessSettingsTab(role, tab)) || "security";
}

/* ---------- Products: what each role may do (mirrors ProductsController) ---------- */
const PRODUCT_CAPS = {
  create: MANAGERS,
  editBasic: MANAGERS, // sku, type, availability, visibility, prices, low-stock threshold, custom-print flag
  editPrints: MANAGERS,
  editStock: MANAGERS,
  delete: MANAGERS,
  viewOrders: MANAGERS,
  viewAudit: MANAGERS,
  editDesign: [...MANAGERS, "editor"], // slug, flags, names/descriptions, images
  editCollections: [...MANAGERS, "editor"],
  viewRatings: [...MANAGERS, "customersupport"],
};

export function productCaps(role) {
  return Object.fromEntries(Object.entries(PRODUCT_CAPS).map(([cap, roles]) => [cap, matchesRole(role, roles)]));
}

/* ---------- Collections: what each role may do (mirrors CollectionsController) ---------- */
const COLLECTION_CAPS = {
  create: MANAGERS,
  delete: MANAGERS,
  edit: [...MANAGERS, "editor"],
  details: [...MANAGERS, "editor"], // GET /api/Collections/{id}: needed to open the editor
};

export function collectionCaps(role) {
  return Object.fromEntries(Object.entries(COLLECTION_CAPS).map(([cap, roles]) => [cap, matchesRole(role, roles)]));
}

/* ---------- Orders: what each role may do (mirrors OrderController) ---------- */
const ORDER_CAPS = {
  changeState: MANAGERS,
  cancel: [...MANAGERS, "customersupport"],
  details: [...MANAGERS, "customersupport"],
  auditLogs: MANAGERS,
  invoice: [...MANAGERS, "editor", "customersupport"],
};

export function orderCaps(role) {
  return Object.fromEntries(Object.entries(ORDER_CAPS).map(([cap, roles]) => [cap, matchesRole(role, roles)]));
}

/* ---------- Fan Requests: what each role may do (mirrors FanRequestsController) ---------- */
const FAN_REQUEST_CAPS = {
  changeStatus: MANAGERS,
  delete: MANAGERS,
  auditLogs: MANAGERS,
};

export function fanRequestCaps(role) {
  return Object.fromEntries(Object.entries(FAN_REQUEST_CAPS).map(([cap, roles]) => [cap, matchesRole(role, roles)]));
}
