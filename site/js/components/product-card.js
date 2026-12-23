/**
 * site/js/components/product-card.js
 * ------------------------------------------------------
 * The product card used on the home page and every product list.
 *   productCardHtml(p)    -> markup for one ActiveProductsDto
 *   bindProductCards(el)  -> makes the heart buttons work with wishlist state
 * ------------------------------------------------------
 */

import { icon } from "./icons.js";
import { t } from "../core/i18n.js";
import { productUrl, assetUrl } from "../core/routes.js";
import { esc, resolveImageUrl, formatMoney, formatNumber } from "../core/utils.js";
import { isInWishlist, toggleWishlist } from "../core/wishlist.js";

export const renderProductCard = (p) => productCardHtml(p);
export function productCardHtml(p) {
  const price = Number(p.price) || 0;
  const sale = Number(p.salePrice) || 0;
  const onSale = sale > 0 && sale < price;
  const rating = Math.max(0, Math.min(5, Number(p.averageRating) || 0));
  const href = productUrl(p.slug || p.id);
  const img = resolveImageUrl(p.mainImageUrl) || assetUrl("images/cart/kit-real-madrid.png");
  const inWishlist = isInWishlist(p.id);
  const name = (p.name && p.name.trim()) || "MK Galácticos Kit";
  const favLabel = t(inWishlist ? "common.removeFromWishlist" : "common.addToWishlist");

  return `
    <article class="product-card ${p.isOutOfStock ? "is-soldout" : ""}">
      <div class="product-card__top">
        <a class="product-card__media" href="${esc(href)}" tabindex="-1" aria-hidden="true">
          ${img ? `<img src="${esc(img)}" alt="${esc(name)}" loading="lazy" />` : ""}
        </a>
        <div class="product-card__tags">
          ${p.isOutOfStock ? `<span class="tag tag--muted">${esc(t("common.outOfStock"))}</span>` : p.isNewArrival ? `<span class="tag">${esc(t("common.newArrival"))}</span>` : ""}
        </div>
        <button type="button" class="product-card__fav" data-fav="${esc(p.id)}" aria-pressed="${inWishlist ? "true" : "false"}"
          aria-label="${esc(favLabel)}" title="${esc(favLabel)}">${icon("heart")}</button>
        <a class="product-card__add" href="${esc(href)}" aria-label="${esc(t("common.chooseOptions"))}" title="${esc(t("common.chooseOptions"))}">${icon("plus")}</a>
      </div>
      <div class="product-card__body">
        <h3 class="product-card__name"><a href="${esc(href)}">${esc(name)}</a></h3>
        ${p.collectionName ? `<span class="product-card__collection">${esc(p.collectionName)}</span>` : ""}
        ${onSale ? `<span class="price price--sale">${esc(formatMoney(sale))} <s>${esc(formatMoney(price))}</s></span>` : `<span class="price">${esc(formatMoney(price))}</span>`}
        ${
          Number(p.ratingCount) > 0
            ? `<span class="rating"><span class="stars" style="--rating:${rating}" role="img" aria-label="${rating.toFixed(1)} / 5">★★★★★</span>(${esc(formatNumber(p.ratingCount))})</span>`
            : ""
        }
      </div>
    </article>`;
}

export function bindProductCards(root) {
  root.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-fav]");
    if (!btn) return;
    e.preventDefault();
    await toggleWishlist(btn.dataset.fav, btn);
  });
}
