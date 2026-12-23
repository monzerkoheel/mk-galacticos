/**
 * site/js/pages/home.js — the home page.
 *   Hero banner, benefits, stats, promo cards ...... written in code + lang/*.js (NOT from the API)
 *   Popular kits ...................................... GET /api/Products/featured-products/{count}
 *   Shop by collection ................................ GET /api/Collections (3 at random) + the Women's tile
 * ------------------------------------------------------
 */

import { initApp } from "../core/app.js";
import { t, translateDom, getLang } from "../core/i18n.js";
import { route, siteUrl, assetUrl, collectionUrl, productUrl } from "../core/routes.js";
import { esc, resolveImageUrl, pickRandom, isEmail } from "../core/utils.js";
import { HOME, HERO_BANNER, STAT_ICONS, NEWSLETTER_ENDPOINT } from "../core/config.js";
import { getFeaturedProducts, getActiveCollections } from "../core/api.js";
import { icon } from "../components/icons.js";
import { productCardHtml, bindProductCards } from "../components/product-card.js";
import { loadWishlist } from "../core/wishlist.js";
import { getWebsiteConfig, resolveConfigImage, getLocalizedText } from "../../../shared/js/website-config.js";

const $ = (id) => document.getElementById(id);
const home = (file) => assetUrl(`images/home/${file}`);
const projectRootUrl = () => assetUrl("").replace(/assets\/$/, "");

/* ---------- Hero Banner ---------- */
function renderHero() {
  const cfg = getWebsiteConfig();
  const lang = getLang();
  const c = t("home.hero") || {};
  const heroCfg = cfg.hero || {};
  const rootBase = projectRootUrl();

  const darkImg = resolveConfigImage(heroCfg.darkImage || "hero-1.jpg", "home", rootBase);
  const lightImg = heroCfg.sameImage
    ? darkImg
    : (resolveConfigImage(heroCfg.lightImage || "hero-1-light.jpg", "home", rootBase) || darkImg);

  const badge = getLocalizedText(heroCfg.badge, lang, c.badge || "NEW KIT");
  const name = getLocalizedText(heroCfg.name, lang, c.name || "Mbappé");
  const number = getLocalizedText(heroCfg.number, lang, c.number || "#10");
  const subtitle = getLocalizedText(heroCfg.subtitle, lang, c.subtitle || "Real Madrid 2025/26");
  const cta = getLocalizedText(heroCfg.cta, lang, c.cta || "Shop Now");
  const targetHref = heroCfg.productId
    ? productUrl(heroCfg.productId)
    : (heroCfg.href ? siteUrl(heroCfg.href) : siteUrl(HERO_BANNER.href));

  $("hero").innerHTML = `
    <div class="hero__slide" style="--img-dark:url('${esc(darkImg)}'); --img-light:url('${esc(lightImg)}');">
      <div class="hero__card">
        <span class="hero__badge">${esc(badge)}</span>
        <h1 class="hero__title">
          <span class="hero__name">${esc(name)}</span>
          <span class="hero__number">${esc(number)}</span>
        </h1>
        <p>${esc(subtitle)}</p>
        <a class="btn" href="${esc(targetHref)}">${esc(cta)}${icon("arrowRight", "icon--flip")}</a>
      </div>
    </div>`;
}

/* ---------- Benefits + stats (static) ---------- */
function renderBenefits() {
  const icons = ["shield", "truck", "lock", "star"];
  $("benefits").innerHTML = t("home.benefits")
    .map((b, i) => `<div class="benefit">${icon(icons[i])}<div><strong>${esc(b.title)}</strong><span>${esc(b.text)}</span></div></div>`)
    .join("");
}

function renderStats() {
  $("stats").innerHTML = t("home.stats")
    .map((s, i) => {
      const last = i === STAT_ICONS.length - 1;
      return `<div class="stat">${icon(STAT_ICONS[i])}<div><strong>${esc(s.value)}${last ? ` <span class="stars" style="--rating:5">★★★★★</span>` : ""}</strong><span>${esc(s.label)}</span></div></div>`;
    })
    .join("");
}

/* ---------- Promo cards ---------- */
function renderPromos() {
  const cfg = getWebsiteConfig();
  const lang = getLang();
  const p = t("home.promos");
  const fanCfg = cfg.promos?.fan || {};
  const dropsCfg = cfg.promos?.drops || {};

  const fanImg = resolveConfigImage(fanCfg.image || "fan-request.png", "home", "../");
  const dropsImg = resolveConfigImage(dropsCfg.image || "exclusive-drop.png", "home", "../");

  const fanTitle = getLocalizedText(fanCfg.title, lang, p.fan.title);
  const fanText = getLocalizedText(fanCfg.text, lang, p.fan.text);
  const fanCta = getLocalizedText(fanCfg.cta, lang, p.fan.cta);

  const dropsTitle = getLocalizedText(dropsCfg.title, lang, p.drops.title);
  const dropsText = getLocalizedText(dropsCfg.text, lang, p.drops.text);
  const dropsCta = getLocalizedText(dropsCfg.cta, lang, p.drops.cta);

  $("promos").innerHTML = `
    <article class="promo promo--fan">
      <div class="promo__text">
        <h3>${esc(fanTitle)}</h3>
        <p>${esc(fanText)}</p>
        <a class="btn" href="${esc(route("fanRequests"))}">${esc(fanCta)}</a>
      </div>
      <img class="promo__img" src="${esc(fanImg)}" alt="" loading="lazy" />
    </article>

    <article class="promo promo--drops">
      <div class="promo__text">
        <h3>${esc(dropsTitle)}</h3>
        <p>${esc(dropsText)}</p>
        <a class="btn" href="${esc(route("newArrivals"))}">${esc(dropsCta)}</a>
      </div>
      <img class="promo__img" src="${esc(dropsImg)}" alt="" loading="lazy" />
    </article>

    <article class="promo promo--news">
      <div class="promo-news__info">
        <span class="promo-news__icon">${icon("mail")}</span>
        <div class="promo-news__copy">
          <h3>${esc(p.newsletter.title)}</h3>
          <p>${esc(p.newsletter.text)}</p>
        </div>
      </div>
      <div class="promo-news__action">
        <form class="news-form" id="newsForm" novalidate>
          <input type="email" name="email" placeholder="${esc(p.newsletter.placeholder)}" aria-label="${esc(p.newsletter.placeholder)}" />
          <button type="submit">${esc(p.newsletter.button)}</button>
        </form>
        <span class="news-msg" id="newsMsg" role="status"></span>
      </div>
    </article>`;

  $("newsForm").addEventListener("submit", (e) => {
    const msg = $("newsMsg");
    const email = e.target.elements.email.value;
    if (!isEmail(email)) {
      msg.className = "news-msg is-error";
      msg.textContent = p.newsletter.invalid;
      return;
    }
    msg.className = "news-msg is-ok";
    msg.textContent = p.newsletter.soon;
    if (NEWSLETTER_ENDPOINT) {
      /* TODO: post the email here once the endpoint exists */
    }
  });
}

/* ---------- Popular kits (API) ---------- */
function skeletons(count) {
  return `<div class="product-grid">${Array.from({ length: count }, () => `<div class="skeleton" style="aspect-ratio:1/1.5"></div>`).join("")}</div>`;
}

async function loadPopular() {
  const body = $("popularBody");
  body.innerHTML = skeletons(HOME.popularKitsCount);

  // Sync wishlist state so cards immediately display accurate heart status
  await loadWishlist();

  const { status, data } = await getFeaturedProducts(HOME.popularKitsCount);
  if (status !== 200 || !Array.isArray(data)) {
    body.innerHTML = `<div class="state-box"><span>${esc(t("common.loadError"))}</span><button type="button" class="btn btn--sm btn--ghost" id="popularRetry">${esc(t("common.retry"))}</button></div>`;
    $("popularRetry").addEventListener("click", loadPopular);
    return;
  }
  if (!data.length) {
    body.innerHTML = `<div class="state-box">${esc(t("home.popular.empty"))}</div>`;
    return;
  }

  body.innerHTML = `<div class="product-grid">${data.map(productCardHtml).join("")}</div>`;
}

/* ---------- Shop by collection ---------- */
function tileHtml({ slot, tall, href, title, text, imageUrl }) {
  return `
    <a class="tile tile--${slot} ${tall ? "tile--tall" : "tile--wide"}" href="${esc(href)}">
      ${imageUrl ? `<img class="tile__img" src="${esc(imageUrl)}" alt="" loading="lazy" />` : ""}
      <div class="tile__text">
        <h3>${esc(title)}</h3>
        ${text ? `<p>${esc(text)}</p>` : ""}
      </div>
    </a>`;
}

async function loadCollections() {
  const grid = $("collectionGrid");
  const women = t("home.collections.women");
  const cfg = getWebsiteConfig();
  const colCfg = cfg.collections || {};

  grid.innerHTML = `<div class="skeleton" style="grid-column:1/-1;min-height:260px"></div>`;

  const { status, data } = await getActiveCollections();
  const all = status === 200 && Array.isArray(data) ? data : [];

  const slots = [
    { key: "tileA", slot: "a", tall: true },
    { key: "tileB", slot: "b", tall: false },
    { key: "tileW", slot: "w", tall: false },
    { key: "tileC", slot: "c", tall: true },
  ];

  // Track specifically assigned collection IDs
  const usedIds = new Set();
  slots.forEach(({ key }) => {
    const s = colCfg[key];
    if (s && s.type === "collection" && s.collectionId) {
      usedIds.add(String(s.collectionId));
    }
  });

  const availableRandom = all.filter((c) => !usedIds.has(String(c.id)));
  const shuffledRandom = [...availableRandom].sort(() => 0.5 - Math.random());
  let randomIdx = 0;

  const htmlParts = slots.map(({ key, slot, tall }) => {
    const s = colCfg[key] || { type: key === "tileW" ? "women" : "random" };

    if (s.type === "women") {
      return tileHtml({
        slot,
        tall,
        href: route("women"),
        title: s.customTitle || women.title,
        text: s.customText || women.text,
        imageUrl: s.customImage ? resolveConfigImage(s.customImage, "home", "../") : home("women-collection.png"),
      });
    }

    let col = null;
    if (s.type === "collection" && s.collectionId) {
      col = all.find((c) => String(c.id) === String(s.collectionId));
    }

    if (!col) {
      col = shuffledRandom[randomIdx++] || all.find((c) => !usedIds.has(String(c.id))) || all[0];
      if (col) usedIds.add(String(col.id));
    }

    if (!col) {
      return tileHtml({
        slot,
        tall,
        href: route("products"),
        title: "Exclusive Collection",
        text: "Official authentic match kits",
        imageUrl: home("collection-b.png"),
      });
    }

    return tileHtml({
      slot,
      tall,
      href: collectionUrl(col.slug || col.id),
      title: s.customTitle || col.name,
      text: s.customText || col.description,
      imageUrl: s.customImage ? resolveConfigImage(s.customImage, "home", "../") : resolveImageUrl(col.imageUrl),
    });
  });

  grid.innerHTML = htmlParts.join("");
}

/* ---------- go ---------- */
async function start() {
  await initApp({ active: "home" });

  document.title = t("meta.homeTitle");
  document.querySelector('meta[name="description"]')?.setAttribute("content", t("meta.description"));
  $("popularMore").setAttribute("href", route("products"));

  renderHero();
  renderBenefits();
  renderStats();
  renderPromos();
  translateDom();

  bindProductCards($("popularBody"));
  loadPopular();
  loadCollections();
}

start();
