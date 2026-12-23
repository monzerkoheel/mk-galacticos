/**
 * dashboard/js/dashboard-api.js
 * ------------------------------------------------------
 * Shared plumbing for ALL dashboard network calls + the dashboard-home calls.
 * - Uses authFetch (adds the token + refreshes it on 401).
 * - Always asks for English (`lang: "en"`) — the dashboard is English-only
 *   no matter what language was picked on the site/auth pages.
 * - Response keys are normalised to camelCase ("SKU" -> "sku", "UserId" -> "userId").
 * ------------------------------------------------------
 */

import { authFetch, apiFetch } from "../../shared/js/api-core.js";
import { getAccessToken } from "../../shared/js/token-storage.js";

/** Same rule System.Text.Json uses for camelCase. */
function camelKey(key) {
  let i = 0;
  while (i < key.length && key[i] !== key[i].toLowerCase()) i++; // leading capitals
  if (i === 0) return key;
  if (i === key.length) return key.toLowerCase(); // "SKU" -> "sku"
  if (i === 1) return key[0].toLowerCase() + key.slice(1); // "UserId" -> "userId"
  return key.slice(0, i - 1).toLowerCase() + key.slice(i - 1); // "SKUName" -> "skuName"
}

export function camelizeKeys(value) {
  if (Array.isArray(value)) return value.map(camelizeKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [camelKey(k), camelizeKeys(v)]));
  }
  return value;
}

/**
 * Generic authenticated request used by every dashboard page.
 * @param {string} endpoint
 * @param {{method?: string, body?: object|FormData}} options
 */
export async function request(endpoint, { method = "GET", body } = {}) {
  const result = await authFetch(endpoint, { method, body, lang: "en" });
  return { ...result, data: camelizeKeys(result.data) };
}

/* ---------- Dashboard home ---------- */

/**
 * GET /api/Dashboard
 * @param {{from?: string, to?: string}} period  "yyyy-MM-dd" strings; omit both for the server's default period.
 * NOTE: `from` / `to` are the query-string names I'm assuming for DashboardRangePrams.
 *       If your class names them differently, change them here (only place).
 */
export function getDashboard({ from, to } = {}) {
  const qs = new URLSearchParams();
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  const query = qs.toString();
  return request(`/api/Dashboard${query ? `?${query}` : ""}`);
}

/**
 * GET /api/Dashboard/sales-overview
 * @param {"Last7Days"|"Last30Days"|"Last12Months"} range
 */
export function getSalesOverview(range = "Last7Days") {
  return request(`/api/Dashboard/sales-overview?range=${encodeURIComponent(range)}`);
}

/**
 * POST /api/Account/logout   (needs the access token, no body)
 * Uses apiFetch with the header set by hand (not authFetch) on purpose:
 * if the token already expired we don't want a refresh attempt or a
 * "session expired" redirect while the person is just trying to leave.
 */
export function logoutRequest() {
  return apiFetch("/api/Account/logout", {
    method: "POST",
    lang: "en",
    headers: { Authorization: `Bearer ${getAccessToken()}` },
  });
}
