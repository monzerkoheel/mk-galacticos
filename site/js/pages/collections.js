/**
 * site/js/pages/collections.js
 * ------------------------------------------------------
 * Collections Hub Controller.
 * Features:
 * - Hero Spotlight with prominent player cutout & gold vector art.
 * - Dynamic Odd/Even Grid:
 *     If remaining collections count is ODD -> last card spans full width (.col-card--wide).
 *     If remaining collections count is EVEN -> last two cards sit side-by-side cleanly.
 * - Rich theme-specific SVG graphic compositions ("تكوينات وخطوط وخربشات") behind each player.
 * ------------------------------------------------------
 */

import { fetchCollections } from "../site-api.js";
import { collectionUrl } from "../core/routes.js";
import { getLang } from "../core/i18n.js";

export async function initCollectionsPage() {
  const isAr = getLang() === "ar";
  const heroEl = document.getElementById("collections-hero");
  const gridEl = document.getElementById("collections-grid");

  if (gridEl) {
    gridEl.innerHTML = `<div class="products-loader" style="grid-column: 1 / -1; text-align: center; padding: 60px;"><div class="spinner"></div></div>`;
  }

  let collections = [];
  try {
    const res = await fetchCollections();
    if (res && res.ok && Array.isArray(res.data) && res.data.length > 0) {
      collections = res.data;
    } else if (Array.isArray(res) && res.length > 0) {
      collections = res;
    }
  } catch (err) {
    console.warn("Could not fetch collections from backend:", err);
  }

  if (!collections || collections.length === 0) {
    collections = [
      { id: 4, slug: "real-madrid-legends", name: isAr ? "أساطير ريال مدريد" : "Real Madrid Legends", description: "Draped in royal white, these editions carry echoes of greatness from thunderous volleys in Bernabéu nights." },
      { id: 5, slug: "cristiano-editions", name: isAr ? "إصدارات كريستيانو" : "Cristiano Editions", description: "Forged in the fire of relentless ambition, this edition pulses with the legacy of a singular name — Cristiano." },
      { id: 6, slug: "iconic-players", name: isAr ? "اللاعبون الأيقونيون" : "Iconic Players", description: "Time bends for icons. Celebrating the few who played not just for victory, but for legacy." },
      { id: 7, slug: "current-season", name: isAr ? "الموسم الحالي" : "Current Season", description: "This is the now. Adrenaline laced and ever-changing, these editions capture the energy of a season in motion." },
      { id: 8, slug: "national-teams", name: isAr ? "المنتخبات الوطنية" : "National Teams", description: "Bound by borders, yet united by pride, these editions carry the soul of nations." },
      { id: 9, slug: "concept-editions", name: isAr ? "إصدارات مبتكرة" : "Concept Editions", description: "Born of imagination and rebellion, these pieces break away from tradition to dream aloud in fabric form." },
    ];
  }

  // Hero takes the first / Legends collection; Grid takes the remaining collections (no duplicates)
  const heroCollection = collections.find((c) => (c.slug || "").includes("real-madrid") || (c.name || "").includes("Legends")) || collections[0];
  const gridCollections = collections.filter((c) => c.id !== heroCollection.id);

  renderHero(heroEl, heroCollection, isAr);

  if (gridEl) {
    renderGrid(gridEl, gridCollections, isAr);
  }
}

/* ========================================================
   Thematic SVG Art Compositions ("تكوينات وخطوط وخربشات")
   ======================================================== */
function getHeroArtSvg() {
  return `
    <svg class="collections-hero__art" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <linearGradient id="goldSlash" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#d4af37" stop-opacity="0"/>
          <stop offset="50%" stop-color="#d4af37" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="#d4af37" stop-opacity="0"/>
        </linearGradient>
        <pattern id="heroDots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#d4af37" fill-opacity="0.16"/>
        </pattern>
      </defs>
      <!-- Halftone mesh behind right side -->
      <rect x="650" y="40" width="520" height="420" fill="url(#heroDots)" />
      <!-- Dynamic diagonal slashes -->
      <path d="M580 500 L960 0" stroke="url(#goldSlash)" stroke-width="2.5"/>
      <path d="M620 500 L1000 0" stroke="#d4af37" stroke-opacity="0.22" stroke-width="1"/>
      <path d="M730 500 L1140 0" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1.5"/>
      <!-- Kinetic sketch strokes -->
      <path d="M840 120 C 900 80, 990 110, 1060 70" stroke="#d4af37" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="14 8" stroke-linecap="round"/>
      <path d="M720 420 Q 880 320, 1080 390" stroke="#d4af37" stroke-opacity="0.2" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Glowing circle ring behind Zidane -->
      <circle cx="920" cy="240" r="175" stroke="#d4af37" stroke-opacity="0.15" stroke-width="1.5" stroke-dasharray="20 12"/>
      <circle cx="920" cy="240" r="210" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1"/>
    </svg>
  `;
}

function getCardArtSvg(theme) {
  if (theme === "cristiano") {
    return `
      <svg class="col-card__art" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <defs>
          <linearGradient id="purpleBeam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#c084fc" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#9333ea" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <!-- Diagonal neon purple ribbons -->
        <polygon points="0,0 140,0 0,140" fill="url(#purpleBeam)" opacity="0.35"/>
        <path d="M-20 350 L280 0" stroke="#c084fc" stroke-opacity="0.35" stroke-width="3"/>
        <path d="M30 400 L330 20" stroke="#a855f7" stroke-opacity="0.2" stroke-width="1.5" stroke-dasharray="10 6"/>
        <!-- Giant subtle watermark '7' behind Cristiano -->
        <text x="115" y="330" font-family="Cinzel, serif" font-weight="900" font-size="310" fill="#c084fc" fill-opacity="0.07">7</text>
        <!-- Electric brush strokes -->
        <path d="M60 110 C 120 70, 210 95, 270 40" stroke="#e9d5ff" stroke-opacity="0.3" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M40 280 Q 150 220, 240 290" stroke="#c084fc" stroke-opacity="0.25" stroke-width="2" stroke-linecap="round"/>
        <circle cx="165" cy="210" r="115" stroke="#c084fc" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="16 10"/>
      </svg>
    `;
  }

  if (theme === "iconic") {
    return `
      <svg class="col-card__art" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <defs>
          <pattern id="iconicGrid" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill="#d4af37" fill-opacity="0.18"/>
          </pattern>
        </defs>
        <rect x="300" y="30" width="270" height="340" fill="url(#iconicGrid)"/>
        <!-- Retro stadium shield geometry -->
        <polygon points="440,55 545,155 440,340 335,155" stroke="#d4af37" stroke-opacity="0.22" stroke-width="1.8" fill="none"/>
        <polygon points="440,85 520,165 440,310 360,165" stroke="#ef4444" stroke-opacity="0.22" stroke-width="1.2" fill="none"/>
        <!-- Dynamic red & gold streaks -->
        <path d="M290 380 L580 40" stroke="#ef4444" stroke-opacity="0.3" stroke-width="2.5"/>
        <path d="M320 400 L600 80" stroke="#d4af37" stroke-opacity="0.28" stroke-width="1.5"/>
        <!-- Vintage brush underline stroke -->
        <path d="M45 310 Q 150 295, 260 315" stroke="#d4af37" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }

  if (theme === "current") {
    return `
      <svg class="col-card__art" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <!-- Architectural pitch & kinetic speed slashes -->
        <path d="M310 400 L520 0" stroke="#d4af37" stroke-opacity="0.4" stroke-width="2.5"/>
        <path d="M335 400 L545 0" stroke="#ffffff" stroke-opacity="0.15" stroke-width="1.5"/>
        <path d="M370 400 L580 0" stroke="#d4af37" stroke-opacity="0.18" stroke-width="1"/>
        <!-- Modern radial crown aura behind player -->
        <circle cx="445" cy="200" r="130" stroke="#d4af37" stroke-opacity="0.2" stroke-width="1.5" stroke-dasharray="14 8"/>
        <circle cx="445" cy="200" r="95" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1"/>
        <!-- Sharp accent ticks -->
        <path d="M360 95 L410 75 M375 110 L425 90" stroke="#d4af37" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }

  if (theme === "national") {
    return `
      <svg class="col-card__art" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none">
        <!-- Dynamic flowing ribbon waves in Azzurri blue & Crimson red -->
        <path d="M260 340 C 340 240, 440 280, 580 120" stroke="#38bdf8" stroke-opacity="0.38" stroke-width="3" stroke-linecap="round"/>
        <path d="M280 370 C 370 265, 460 300, 600 145" stroke="#e63946" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
        <!-- Starburst / national crest lines -->
        <circle cx="445" cy="195" r="125" stroke="#38bdf8" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="18 10"/>
        <path d="M340 60 L570 360" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1.5"/>
        <path d="M560 40 L320 380" stroke="#e63946" stroke-opacity="0.22" stroke-width="2"/>
      </svg>
    `;
  }

  // Concept Editions (Golden Manga / Energy Shards Composition)
  return `
    <svg class="col-card__art" viewBox="0 0 1100 420" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <pattern id="conceptHalftone" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.4" fill="#fbbf24" fill-opacity="0.18"/>
        </pattern>
      </defs>
      <rect x="480" y="0" width="620" height="420" fill="url(#conceptHalftone)" opacity="0.6"/>
      <!-- Manga action sunburst rays radiating from center-right -->
      <line x1="780" y1="210" x2="450" y2="20" stroke="#fbbf24" stroke-opacity="0.22" stroke-width="2"/>
      <line x1="780" y1="210" x2="480" y2="390" stroke="#fbbf24" stroke-opacity="0.18" stroke-width="1.5"/>
      <line x1="780" y1="210" x2="1080" y2="30" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2"/>
      <line x1="780" y1="210" x2="1090" y2="360" stroke="#fbbf24" stroke-opacity="0.25" stroke-width="2.5"/>
      <line x1="780" y1="210" x2="620" y2="0" stroke="#fbbf24" stroke-opacity="0.16" stroke-width="1.5"/>
      <!-- Geometric floating shards -->
      <polygon points="560,80 595,60 580,105" stroke="#fbbf24" stroke-opacity="0.45" stroke-width="1.8" fill="rgba(251,191,36,0.08)"/>
      <polygon points="990,110 1030,90 1010,140" stroke="#fbbf24" stroke-opacity="0.4" stroke-width="1.8" fill="rgba(251,191,36,0.08)"/>
      <polygon points="620,320 650,305 640,340" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>
      <!-- Kinetic energy rings -->
      <circle cx="780" cy="210" r="150" stroke="#fbbf24" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="22 10"/>
      <circle cx="780" cy="210" r="195" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1"/>
      <!-- Bold anime brush slashes -->
      <path d="M510 260 Q 640 180, 740 240" stroke="#fbbf24" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>
      <path d="M840 160 Q 950 100, 1040 175" stroke="#fbbf24" stroke-opacity="0.4" stroke-width="2.5" stroke-linecap="round"/>
    </svg>
  `;
}

function renderHero(heroEl, col, isAr) {
  if (!heroEl || !col) return;

  const badgeText = isAr ? "أساطير لا تُنسى" : "LEGENDS NEVER FADE";
  const shopKitsText = isAr ? "تسوق القمصان" : "Shop Kits";

  let titleHtml = col.name;
  if (col.name.includes("Real Madrid")) {
    titleHtml = `Real Madrid <span class="gold-part">Legends</span>`;
  } else if (isAr && col.name.includes("ريال مدريد")) {
    titleHtml = `أساطير <span class="gold-part">ريال مدريد</span>`;
  }

  heroEl.innerHTML = `
    <a href="${collectionUrl(col.slug || col.id)}" class="collections-hero__link">
      <div class="collections-hero__stadium"></div>
      <div class="collections-hero__watermark"></div>
      ${getHeroArtSvg()}

      <div class="collections-hero__content">
        <span class="collections-hero__badge">${badgeText}</span>
        <h1 class="collections-hero__title">${titleHtml}</h1>
        <p class="collections-hero__desc">${col.description || ""}</p>
        <div class="collections-hero__actions">
          <span class="btn-shop-kits">
            <span>${shopKitsText}</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </span>
        </div>
      </div>

      ${col.imageUrl ? `<img class="collections-hero__player" src="${col.imageUrl}" alt="${col.name}" />` : ""}
    </a>
  `;
}

function renderGrid(container, list, isAr) {
  const shopKitsText = isAr ? "تسوق القمصان" : "Shop Kits";
  const isOddCount = list.length % 2 === 1;

  container.innerHTML = list
    .map((col, index) => {
      const slug = (col.slug || "").toLowerCase();
      const name = col.name || "";
      const desc = col.description || "";
      const link = collectionUrl(col.slug || col.id);
      const wideClass = (isOddCount && index === list.length - 1) ? "col-card--wide" : "";

      // 1. Cristiano Editions
      if (slug.includes("cristiano")) {
        const badge = isAr ? "الإرث مستمر" : "THE LEGACY CONTINUES";
        const title = isAr ? `إصدارات <span class="highlight">كريستيانو</span>` : `Cristiano <span class="highlight">Editions</span>`;
        return `
          <a href="${link}" class="col-card col-card--cristiano ${wideClass}">
            ${getCardArtSvg("cristiano")}
            <img class="col-card__player" src="${col.imageUrl || ''}" alt="${name}" />
            <div class="col-card__content">
              <span class="col-card__badge">${badge}</span>
              <h2 class="col-card__title">${title}</h2>
              <p class="col-card__desc">${desc}</p>
              <span class="col-card__btn">
                <span>${shopKitsText}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </span>
            </div>
          </a>
        `;
      }

      // 2. Iconic Players
      if (slug.includes("iconic")) {
        const badge = isAr ? "نجوم التاريخ" : "ICONIC ICONS";
        return `
          <a href="${link}" class="col-card col-card--iconic ${wideClass}">
            ${getCardArtSvg("iconic")}
            <div class="col-card__content">
              <span class="col-card__badge">${badge}</span>
              <h2 class="col-card__title">${name}</h2>
              <p class="col-card__desc">${desc}</p>
              <span class="col-card__btn">
                <span>${shopKitsText}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </span>
              <div class="col-card--iconic__signature">Icons live forever</div>
            </div>
            <img class="col-card__player" src="${col.imageUrl || ''}" alt="${name}" />
          </a>
        `;
      }

      // 3. Current Season
      if (slug.includes("current") || slug.includes("season")) {
        const badge = isAr ? "الموسم الجديد" : "CURRENT SEASON";
        return `
          <a href="${link}" class="col-card col-card--current ${wideClass}">
            ${getCardArtSvg("current")}
            <div class="col-card__content">
              <span class="col-card__badge">
                <span class="col-card__badge-bar"></span>
                ${badge}
              </span>
              <h2 class="col-card__title">${name}</h2>
              <p class="col-card__desc">${desc}</p>
              <span class="col-card__btn">
                <span>${shopKitsText}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </span>
            </div>
            <img class="col-card__player" src="${col.imageUrl || ''}" alt="${name}" />
          </a>
        `;
      }

      // 4. National Teams
      if (slug.includes("national")) {
        const badge = isAr ? "فخر الأمم" : "NATIONAL PRIDE";
        return `
          <a href="${link}" class="col-card col-card--national ${wideClass}">
            ${getCardArtSvg("national")}
            <div class="col-card__content">
              <span class="col-card__badge">
                <span class="col-card__badge-bar"></span>
                ${badge}
              </span>
              <h2 class="col-card__title">${name}</h2>
              <p class="col-card__desc">${desc}</p>
              <span class="col-card__btn">
                <span>${shopKitsText}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </span>
            </div>
            <img class="col-card__player" src="${col.imageUrl || ''}" alt="${name}" />
          </a>
        `;
      }

      // 5. Concept Editions (Unified Anime Golden Composition - NO extra t-shirts beside)
      if (slug.includes("concept")) {
        const badge = isAr ? "خارج التقاليد" : "BEYOND TRADITION";
        return `
          <a href="${link}" class="col-card col-card--concept ${wideClass}">
            ${getCardArtSvg("concept")}
            <div class="col-card__content">
              <span class="col-card__badge">${badge}</span>
              <h2 class="col-card__title">${name}</h2>
              <p class="col-card__desc">${desc}</p>
              <span class="col-card__btn">
                <span>${shopKitsText}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </span>
            </div>
            <img class="col-card__player" src="${col.imageUrl || ''}" alt="${name}" />
          </a>
        `;
      }

      // Fallback for any newly added dynamic collection from backend
      return `
        <a href="${link}" class="col-card col-card--current ${wideClass}">
          ${getCardArtSvg("current")}
          <div class="col-card__content">
            <h2 class="col-card__title">${name}</h2>
            <p class="col-card__desc">${desc}</p>
            <span class="col-card__btn">
              <span>${shopKitsText}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </span>
          </div>
          <img class="col-card__player" src="${col.imageUrl || ''}" alt="${name}" />
        </a>
      `;
    })
    .join("");
}
