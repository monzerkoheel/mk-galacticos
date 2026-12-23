import { t } from "../core/i18n.js";
import { esc } from "../core/utils.js";
import { route, assetUrl } from "../core/routes.js";
import { icon } from "../components/icons.js";

function render404DigitsSvg() {
  return `
    <svg class="nf-digits-svg" viewBox="0 0 620 240" aria-hidden="true">
      <defs>
        <linearGradient id="nfGoldStroke" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color: var(--nf-stroke-top, rgba(245, 196, 81, 0.92))" />
          <stop offset="65%" style="stop-color: var(--nf-stroke-mid, rgba(245, 196, 81, 0.58))" />
          <stop offset="100%" style="stop-color: var(--nf-stroke-bot, rgba(245, 196, 81, 0.16))" />
        </linearGradient>
      </defs>
      <!-- Left 4: clean hollow silhouette (outer + inner triangle) -->
      <path d="M 104 14 H 134 V 146 H 158 V 174 H 134 V 226 H 104 V 174 H 20 V 146 L 98 14 Z M 104 56 L 52 146 H 104 Z"
        fill="none" stroke="url(#nfGoldStroke)" stroke-width="2.2" stroke-linejoin="round" />
      <!-- Center 0: tall stadium pill ring -->
      <rect x="242" y="14" width="136" height="212" rx="68"
        fill="none" stroke="url(#nfGoldStroke)" stroke-width="2.2" />
      <rect x="272" y="44" width="76" height="152" rx="38"
        fill="none" stroke="url(#nfGoldStroke)" stroke-width="2.2" />
      <!-- Right 4: mirrored translate -->
      <path transform="translate(442, 0)"
        d="M 104 14 H 134 V 146 H 158 V 174 H 134 V 226 H 104 V 174 H 20 V 146 L 98 14 Z M 104 56 L 52 146 H 104 Z"
        fill="none" stroke="url(#nfGoldStroke)" stroke-width="2.2" stroke-linejoin="round" />
    </svg>
  `;
}

function renderFootballSvg() {
  return `
    <svg class="nf-ball-svg" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="ballShade" cx="38%" cy="28%" r="70%">
          <stop offset="0%" stop-color="#f3f4f6" />
          <stop offset="50%" stop-color="#c6cdd8" />
          <stop offset="86%" stop-color="#454c5c" />
          <stop offset="100%" stop-color="#11131a" />
        </radialGradient>
        <clipPath id="ballClip">
          <circle cx="100" cy="100" r="92" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="92" fill="url(#ballShade)" />
      <g clip-path="url(#ballClip)" stroke="#1a1d26" stroke-width="2.4" fill="none">
        <!-- Dark outer pentagons + seams + central dark MK badge backing -->
        <polygon points="100,6 130,26 118,54 82,54 70,26" fill="#171a23" />
        <polygon points="100,194 128,174 118,148 82,148 72,174" fill="#171a23" />
        <polygon points="8,88 30,68 48,96 36,128 10,118" fill="#171a23" />
        <polygon points="192,88 170,68 152,96 164,128 190,118" fill="#171a23" />
        <polygon points="100,66 130,88 118,124 82,124 70,88" fill="#141720" stroke="#141720" />
        <line x1="82" y1="54" x2="48" y2="96" />
        <line x1="118" y1="54" x2="152" y2="96" />
        <line x1="48" y1="96" x2="82" y2="148" />
        <line x1="152" y1="96" x2="118" y2="148" />
        <line x1="70" y1="26" x2="30" y2="68" />
        <line x1="130" y1="26" x2="170" y2="68" />
        <line x1="36" y1="128" x2="72" y2="174" />
        <line x1="164" y1="128" x2="128" y2="174" />
        <line x1="100" y1="54" x2="100" y2="66" />
        <line x1="100" y1="124" x2="100" y2="148" />
      </g>
      <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2" />
    </svg>
  `;
}

export function initNotFoundPage() {
  const root = document.getElementById("nf-root");
  if (!root) return;

  const quickLinks = [
    { href: route("products"), iconName: "shirt", label: t("notFound.cardProducts") },
    { href: route("collections"), iconName: "star", label: t("notFound.cardCollections") },
    { href: route("fanRequests"), iconName: "users", label: t("notFound.cardFanRequests") },
    { href: route("account"), iconName: "user", label: t("notFound.cardProfile") },
  ];

  root.innerHTML = `
    <div class="nf-stage">
      <div class="nf-hero-visual">
        <div class="nf-stadium-bg" aria-hidden="true"></div>
        <div class="nf-spotlight" aria-hidden="true"></div>
        ${render404DigitsSvg()}
        <div class="nf-ball-wrap" aria-hidden="true">
          ${renderFootballSvg()}
          <img class="nf-ball-crest" src="${esc(assetUrl("images/logo.png"))}" alt="" />
        </div>
      </div>

      <h1 class="nf-headline">
        <span class="nf-headline__accent">${esc(t("notFound.oops"))}</span>
        <span>${esc(t("notFound.headline"))}</span>
      </h1>

      <p class="nf-desc">
        ${esc(t("notFound.descLine1"))}<br />
        ${esc(t("notFound.descLine2"))}
      </p>

      <div class="nf-divider" aria-hidden="true">
        ${icon("crown")}
      </div>

      <div class="nf-actions">
        <a href="${esc(route("home"))}" class="btn btn--primary btn--lg">
          ${icon("home")}
          <span>${esc(t("notFound.homeBtn"))}</span>
        </a>
        <a href="${esc(route("products"))}" class="btn btn--ghost btn--lg">
          <span>${esc(t("notFound.productsBtn"))}</span>
        </a>
      </div>

      <p class="nf-suggest-title">${esc(t("notFound.lookingFor"))}</p>

      <div class="nf-quick-grid">
        ${quickLinks.map((item) => `
          <a href="${esc(item.href)}" class="nf-quick-card">
            ${icon(item.iconName)}
            <span>${esc(item.label)}</span>
          </a>
        `).join("")}
      </div>
    </div>
  `;
}
