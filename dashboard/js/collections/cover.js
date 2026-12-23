/**
 * dashboard/js/collections/cover.js
 * Collection cover thumbnails. The photos are cut-out players (transparent
 * background), so they always sit on a dark-gold backdrop (.thumb--cutout).
 * If the image is missing/broken the collection's initials show instead.
 */

import { esc, initials, resolveImageUrl } from "../format.js";

export function coverHtml(url, name) {
  const src = resolveImageUrl(url);
  return `<span class="thumb thumb--cutout thumb--cover ${src ? "" : "is-broken"}">${
    src ? `<img src="${esc(src)}" alt="" loading="lazy" />` : ""
  }<span class="thumb__fallback">${esc(initials(name))}</span></span>`;
}
