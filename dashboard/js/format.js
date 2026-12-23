/**
 * dashboard/js/format.js
 * ------------------------------------------------------
 * Everything that turns raw API values into display text:
 * money, numbers, dates, status labels/colours, images.
 * ------------------------------------------------------
 */

import { BASE_URL } from "../../shared/js/api-core.js";

/* ---------- Money / numbers ---------- */

// TODO: set your store's real currency code here (e.g. "EGP", "USD", "SAR").
export const CURRENCY = "USD";

export const currencySymbol = new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY })
  .formatToParts(0)
  .find((part) => part.type === "currency")?.value ?? CURRENCY;

const moneyFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY });
const moneyCompactFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: CURRENCY,
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});
const numberFmt = new Intl.NumberFormat("en-US");
const numberCompactFmt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export const formatMoney = (n) => moneyFmt.format(Number(n) || 0);
export const formatCompactMoney = (n) => moneyCompactFmt.format(Number(n) || 0);
export const formatNumber = (n) => numberFmt.format(Number(n) || 0);
export const formatCompactNumber = (n) => {
  const v = Number(n) || 0;
  return v >= 1000 ? numberCompactFmt.format(v) : numberFmt.format(v);
};

/* ---------- Dates ---------- */

/** "2026-05-18T00:00:00" (a calendar day) -> local Date at midnight, regardless of any timezone suffix. */
export function parseCalendarDay(value) {
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** API timestamps are UTC; add the "Z" when the server leaves it off. */
export function parseUtc(value) {
  const s = String(value);
  return new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);
}

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const fmt = (date, opts) => new Intl.DateTimeFormat("en-US", opts).format(date);

export function formatDate(date) {
  if (!date) return "—";
  const d = date instanceof Date ? date : parseUtc(date);
  if (isNaN(d.getTime())) return "—";
  return fmt(d, { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(date) {
  if (!date) return "—";
  const d = date instanceof Date ? date : parseUtc(date);
  if (isNaN(d.getTime())) return "—";
  return fmt(d, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function formatPeriod(from, to) {
  if (from.getFullYear() === to.getFullYear()) {
    return `${fmt(from, { month: "short", day: "numeric" })} - ${formatDate(to)}`;
  }
  return `${formatDate(from)} - ${formatDate(to)}`;
}

/* ---------- Safe text / images ---------- */

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0]?.[0] || "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function resolveImageUrl(url) {
  if (!url) return null;
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  return `${BASE_URL}/${String(url).replace(/^\/+/, "")}`;
}

/**
 * Avatar / product thumbnail. If the image is missing or fails to load,
 * the fallback (initials) shows instead — see the "error" listener in layout.js.
 */
export function thumbHtml(url, name, { square = false, large = false } = {}) {
  const src = resolveImageUrl(url);
  const cls = ["thumb", square && "thumb--square", large && "thumb--lg", !src && "is-broken"].filter(Boolean).join(" ");
  const img = src ? `<img src="${esc(src)}" alt="" loading="lazy" />` : "";
  return `<span class="${cls}">${img}<span class="thumb__fallback">${esc(square ? "" : initials(name))}</span></span>`;
}

/* ---------- Enums -> label + colour ----------
   Works when the API sends enums as strings ("ComingSoon").
   If it sends numbers, add JsonStringEnumConverter on the backend
   (one line in Program.cs) — otherwise the raw number is shown. */

export function humanize(value) {
  return String(value ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .trim();
}
const keyOf = (value) => String(value ?? "").toLowerCase().replace(/[^a-z]/g, "");

const ORDER_STATUS_CLASS = {
  pending: "badge--blue",
  processing: "badge--gold",
  confirmed: "badge--gold",
  shipped: "badge--purple",
  delivered: "badge--green",
  completed: "badge--green",
  cancelled: "badge--red",
  canceled: "badge--red",
  refunded: "badge--gray",
  returned: "badge--gray",
};
export function orderStatusView(status) {
  return { label: humanize(status), cls: ORDER_STATUS_CLASS[keyOf(status)] || "badge--gray" };
}

export function fanStatusView(status) {
  const key = keyOf(status);
  if (key === "approved") return { label: "Open", cls: "badge--purple" };
  if (key === "comingsoon") return { label: "Coming Soon", cls: "badge--orange" };
  return { label: humanize(status), cls: "badge--gray" };
}
