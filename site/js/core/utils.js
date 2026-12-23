/**
 * site/js/core/utils.js — small helpers shared by every page.
 */

import { BASE_URL } from "../../../shared/js/api-core.js";
import { CURRENCY } from "./config.js";
import { getLocale } from "./i18n.js";

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Relative image paths from the API ("uploads/images/x.png") become full URLs. */
export function resolveImageUrl(url) {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  return `${BASE_URL}/${String(url).replace(/^\/+/, "")}`;
}

const moneyFormats = {};
export function formatMoney(value) {
  const locale = getLocale();
  moneyFormats[locale] ??= new Intl.NumberFormat(locale, {
    style: "currency",
    currency: CURRENCY,
    currencyDisplay: "code",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return moneyFormats[locale].format(Number(value) || 0);
}

export const formatNumber = (value) => new Intl.NumberFormat(getLocale()).format(Number(value) || 0);

export function pickRandom(list, count) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim());

export function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0]?.[0] || "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
