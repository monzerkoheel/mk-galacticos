/**
 * site/js/pages/collection.js
 * ------------------------------------------------------
 * Single Collection Showcase Page Controller.
 * Loads collection metadata and its active products from:
 * /api/Collections/{id}/products OR /api/Collections/women.
 * ------------------------------------------------------
 */

import { fetchCollections } from "../site-api.js";
import { apiFetch } from "../../../shared/js/api-core.js";
import { getLang, t } from "../core/i18n.js";
import { renderProductCard, bindProductCards } from "../components/product-card.js";
import { loadWishlist } from "../core/wishlist.js";
import { route } from "../core/routes.js";
import { icon } from "../components/icons.js";

let allProducts = [];

function parseCollectionQuery() {
  const search = window.location.search.replace(/^\?/, "").trim();
  const params = new URLSearchParams(window.location.search);

  if (params.get("women") === "1" || search === "women" || params.get("slug") === "women") {
    return { isWomen: true, id: null, slug: "women" };
  }

  let id = params.get("id");
  let slug = params.get("slug");

  if (!slug && !id && search.length > 0) {
    const firstPart = search.split("&")[0];
    if (!firstPart.includes("=")) {
      if (!isNaN(Number(firstPart))) {
        id = firstPart;
      } else {
        slug = decodeURIComponent(firstPart);
      }
    }
  }

  return {
    isWomen: false,
    id: id ? parseInt(id, 10) : null,
    slug: slug || null,
  };
}

export async function initCollectionPage() {
  await loadWishlist();
  const query = parseCollectionQuery();
  const isWomen = query.isWomen;
  const rawId = query.id;
  const rawSlug = query.slug;
  let collectionId = rawId;
  const isAr = getLang() === "ar";

  const bannerEl = document.getElementById("collection-banner");
  const gridEl = document.getElementById("collection-products-grid");
  const countEl = document.getElementById("collection-count");
  const sortSelect = document.getElementById("collectionSortSelect");

  let colInfo = {
    name: isAr ? "المجموعة" : "Collection",
    description: "",
    imageUrl: "",
    slug: "",
  };

  // 1. Fetch Collection Metadata
  if (isWomen) {
    colInfo = {
      name: isAr ? "مجموعة السيدات الملكية" : "Women's Edition",
      description: isAr
        ? "تصاميم وأزياء بقصّات خاصة ومتناسقة لعاشقات الملكي حول العالم."
        : "Tailored fit silhouettes designed specifically for passionate women supporters.",
      imageUrl: "../../assets/images/home/women-collection.png",
      slug: "women",
    };
  } else {
    try {
      const res = await fetchCollections();
      const collections = (res && res.data && Array.isArray(res.data)) ? res.data : (Array.isArray(res) ? res : []);
      let matched = null;
      if (rawSlug) {
        matched = collections.find((c) => String(c.slug || "").toLowerCase() === rawSlug.toLowerCase());
      }
      if (!matched && collectionId) {
        matched = collections.find((c) => c.id === collectionId);
      }
      if (!matched && !rawSlug && !collectionId) {
        matched = collections[0];
      }
      if (matched) {
        collectionId = matched.id;
        colInfo = {
          name: matched.name,
          description: matched.description || "",
          imageUrl: matched.imageUrl || "",
          slug: matched.slug || "",
        };

        // Beautify URL in browser address bar: clean ?<slug> with no "slug="
        if (matched.slug) {
          const expectedSearch = `?${encodeURIComponent(matched.slug)}`;
          if (window.location.search !== expectedSearch) {
            const cleanUrl = `${window.location.pathname}${expectedSearch}`;
            window.history.replaceState(null, "", cleanUrl);
          }
        }
      }
    } catch (e) {
      console.warn("Could not fetch collection info:", e);
    }
  }

  // 2. Render Thematic Banner (matching Collections Hub identity)
  renderBanner(bannerEl, colInfo, isAr);

  // 3. Fetch Collection Products
  if (gridEl) {
    gridEl.innerHTML = `<div class="products-loader" style="grid-column: 1 / -1; text-align: center; padding: 60px;"><div class="spinner"></div></div>`;
  }

  try {
    const endpoint = isWomen
      ? "/api/Collections/women?pageSize=50"
      : `/api/Collections/${collectionId || 4}/products?pageSize=50`;

    const res = await apiFetch(endpoint);
    if (res && res.ok && res.data) {
      if (Array.isArray(res.data.data)) {
        allProducts = res.data.data;
      } else if (Array.isArray(res.data)) {
        allProducts = res.data;
      }
    }
  } catch (err) {
    console.warn("Could not fetch collection products:", err);
  }

  // 4. Update Count
  if (countEl) {
    countEl.textContent = isAr
      ? `${allProducts.length} منتج`
      : `${allProducts.length} ${allProducts.length === 1 ? "Product" : "Products"}`;
  }

  // 5. Render Products
  renderProductsList(gridEl, allProducts, isAr);

  // 6. Wire Sort
  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      const sorted = sortProducts(allProducts, sortSelect.value);
      renderProductsList(gridEl, sorted, isAr);
    });
  }
}

function getThemeKey(slug) {
  const s = (slug || "").toLowerCase();
  if (s.includes("cristiano")) return "cristiano";
  if (s.includes("iconic")) return "iconic";
  if (s.includes("national")) return "national";
  if (s.includes("concept")) return "concept";
  if (s.includes("women")) return "women";
  return "legends";
}

function getBannerArtSvg(theme) {
  if (theme === "cristiano") {
    return `
      <svg class="col-card__art" viewBox="0 0 1100 320" preserveAspectRatio="xMidYMid slice" fill="none">
        <path d="M520 320 L780 0" stroke="#c084fc" stroke-opacity="0.32" stroke-width="2.5"/>
        <path d="M560 320 L820 0" stroke="#a855f7" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="10 6"/>
        <text x="640" y="275" font-family="Cinzel, serif" font-weight="900" font-size="250" fill="#c084fc" fill-opacity="0.06">7</text>
        <circle cx="880" cy="160" r="120" stroke="#c084fc" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="16 10"/>
      </svg>`;
  }
  if (theme === "national") {
    return `
      <svg class="col-card__art" viewBox="0 0 1100 320" preserveAspectRatio="xMidYMid slice" fill="none">
        <path d="M560 280 C 660 180, 780 220, 960 70" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>
        <path d="M580 310 C 690 210, 810 245, 990 95" stroke="#e63946" stroke-opacity="0.32" stroke-width="2" stroke-linecap="round"/>
        <circle cx="880" cy="160" r="120" stroke="#38bdf8" stroke-opacity="0.2" stroke-width="1.5" stroke-dasharray="18 10"/>
      </svg>`;
  }
  return `
    <svg class="col-card__art" viewBox="0 0 1100 320" preserveAspectRatio="xMidYMid slice" fill="none">
      <path d="M540 320 L840 0" stroke="#d4af37" stroke-opacity="0.38" stroke-width="2.5"/>
      <path d="M590 320 L890 0" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1.5"/>
      <circle cx="880" cy="160" r="125" stroke="#d4af37" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="16 10"/>
    </svg>`;
}

function renderBanner(bannerEl, colInfo, isAr) {
  if (!bannerEl) return;
  const theme = getThemeKey(colInfo.slug);
  bannerEl.className = `collection-detail-hero collection-detail-hero--${theme}`;

  const subtitleText = isAr ? "أرشيف إم كيه المختار" : "MK CURATED ARCHIVE";

  bannerEl.innerHTML = `
    ${getBannerArtSvg(theme)}
    <div class="collection-detail-hero__content">
      <span class="collection-detail-hero__subtitle">${subtitleText}</span>
      <h1 class="collection-detail-hero__title">${colInfo.name}</h1>
      <p class="collection-detail-hero__desc">${colInfo.description || ""}</p>
    </div>
    ${colInfo.imageUrl ? `<img class="collection-detail-hero__player" src="${colInfo.imageUrl}" alt="${colInfo.name}" />` : ""}
  `;
}

function sortProducts(list, mode) {
  const arr = [...list];
  const effectivePrice = (p) => (p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price);
  if (mode === "price-asc") {
    return arr.sort((a, b) => effectivePrice(a) - effectivePrice(b));
  }
  if (mode === "price-desc") {
    return arr.sort((a, b) => effectivePrice(b) - effectivePrice(a));
  }
  if (mode === "oldest") {
    return arr.sort((a, b) => a.id - b.id);
  }
  return arr.sort((a, b) => b.id - a.id);
}

function renderProductsList(gridEl, products, isAr) {
  if (!gridEl) return;
  if (products.length > 0) {
    gridEl.innerHTML = products.map((p) => renderProductCard(p)).join("");
    bindProductCards(gridEl);
  } else {
    const noProdText = isAr
      ? "لا توجد منتجات متوفرة في هذه المجموعة حالياً."
      : "No products currently available in this collection.";
    const browseAllText = isAr ? "تصفح جميع المنتجات" : "Browse All Products";

    gridEl.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 80px 20px;">
        <span style="display: block; margin: 0 auto 16px; width: 48px; height: 48px; color: var(--gold);">${icon("shirt")}</span>
        <h3 style="color: #fff; font-size: 1.3rem; margin-bottom: 8px;">${noProdText}</h3>
        <a href="${route("products")}" class="btn btn--primary" style="margin-top: 16px; display: inline-flex;">
          ${browseAllText}
        </a>
      </div>
    `;
  }
}
