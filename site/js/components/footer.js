/**
 * site/js/components/footer.js — the footer, mounted on every page.
 * To add/remove a link edit the arrays below (labels live in lang/*.js under "footer").
 */

import { icon } from "./icons.js";
import { t } from "../core/i18n.js";
import { route, assetUrl, dashboardUrl } from "../core/routes.js";
import { esc, resolveImageUrl } from "../core/utils.js";
import { SOCIAL } from "../core/config.js";
import { getAvailablePaymentMethods } from "../core/api.js";
import { getWebsiteSettings } from "../../../shared/js/website-config.js";
import { isSignedIn, isStaff, loadUser } from "../core/session.js";

const COLUMNS = [
  { title: "footer.shop.title", links: [["products", "footer.shop.all"], ["newArrivals", "footer.shop.new"], ["sale", "footer.shop.sale"], ["legendCards", "footer.shop.legendCards"]] },
  { title: "footer.service.title", links: [["shipping", "footer.service.shipping"], ["returns", "footer.service.returns"], ["contact", "footer.service.contact"]] },
  { title: "footer.company.title", links: [["about", "footer.company.about"], ["story", "footer.company.story"]] },
  { title: "footer.legal.title", links: [["terms", "footer.legal.terms"], ["privacy", "footer.legal.privacy"], ["refund", "footer.legal.refund"]] },
];

async function loadFooterPayments(host) {
  const container = host.querySelector("[data-footer-payments]");
  if (!container) return;

  try {
    const { status, data } = await getAvailablePaymentMethods();
    if (status !== 200 || !Array.isArray(data)) {
      container.innerHTML = "";
      return;
    }

    // Filter strictly Available methods (not CommingSoon and not Inactive), excluding COD (handled separately)
    const available = data.filter((p) => {
      const s = String(p.status || "").toLowerCase();
      const isAvailable = s === "available" || p.status === 0;
      if (!isAvailable) return false;
      const name = String(p.name || "").toLowerCase();
      const isCod = p.id === 4 || name.includes("cash") || name.includes("الدفع عند الاستلام") || name.includes("contra entrega");
      return !isCod;
    });

    if (!available.length) {
      container.innerHTML = "";
      return;
    }

    container.innerHTML = available
      .map((p) => {
        const img = resolveImageUrl(p.iconImageUrl);
        return img
          ? `<span class="pay-logo" title="${esc(p.name)}"><img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" /></span>`
          : `<span class="pay-badge" title="${esc(p.name)}">${esc(p.name)}</span>`;
      })
      .join("");
  } catch (err) {
    console.warn("Failed to load payment methods:", err);
    container.innerHTML = "";
  }
}

export function mountFooter(host) {
  const columns = COLUMNS.map(
    (c) => `
      <div class="footer__col">
        <h4>${esc(t(c.title))}</h4>
        <ul>${c.links.map(([r, label]) => `<li><a href="${esc(route(r))}" ${r === "contact" ? 'data-open-contact' : ''} ${r === "terms" ? 'data-open-terms' : ''} ${r === "privacy" ? 'data-open-privacy' : ''} ${r === "about" ? 'data-open-about' : ''} ${r === "story" ? 'data-open-story' : ''}>${esc(t(label))}</a></li>`).join("")}</ul>
      </div>`
  ).join("");

  const settings = getWebsiteSettings();
  const dynamicSocials = settings?.socials || {};
  const activeSocialKeys = ["instagram", "facebook", "tiktok", "telegram"].filter(
    (name) => dynamicSocials[name] && dynamicSocials[name] !== ""
  );
  const keysToRender = activeSocialKeys.length ? activeSocialKeys : ["instagram", "facebook", "tiktok", "telegram"];

  const social = keysToRender
    .map((name) => {
      const url = dynamicSocials[name] || SOCIAL[name] || "#";
      return `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}">${icon(name)}</a>`;
    })
    .join("");

  host.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer__grid">
          <div class="footer__brand">
            <a class="brand" href="${esc(route("home"))}" aria-label="MK Galácticos">
              <img class="brand__logo brand__logo--dark" src="${esc(assetUrl("images/logo.png"))}" alt="" />
              <img class="brand__logo brand__logo--light" src="${esc(assetUrl("images/logo-light.png"))}" alt="" />
              <span class="brand__text">
                <span class="brand__title">MK</span>
                <span class="brand__sub">GALÁCTICOS</span>
              </span>
            </a>
            <p>${esc(t("footer.tagline"))}</p>
            <div class="footer__social" aria-label="${esc(t("footer.social"))}">${social}</div>
          </div>
          ${columns}
          <div class="footer__col">
            <h4>${esc(t("footer.accept"))}</h4>
            <div class="pay" data-footer-payments></div>
            <div class="pay-cod">${icon("cash")}<span>${esc(t("footer.cod"))}</span></div>
          </div>
        </div>
        <div class="footer__bottom">© ${new Date().getFullYear()} MK Galácticos. ${esc(t("footer.rights"))}</div>
      </div>
    </footer>`;

  loadFooterPayments(host);
  setupFooterPortal(host);
}

/* ---------- Footer Logo Portal Gateway ---------- */
function showPortalTransition() {
  if (document.getElementById("mkPortalTransitionOverlay")) return;
  const overlay = document.createElement("div");
  overlay.id = "mkPortalTransitionOverlay";
  overlay.style.cssText = `
    position: fixed; inset: 0; z-index: 999999;
    background: #090a0f; display: flex; align-items: center; justify-content: center;
    opacity: 0; transition: opacity 0.2s ease; pointer-events: all;
  `;
  overlay.innerHTML = `
    <div style="text-align: center; display: flex; flex-direction: column; align-items: center;">
      <div style="width: 80px; height: 80px; position: relative; margin-bottom: 20px;">
        <div style="position: absolute; inset: 0; border-radius: 50%; border: 2px solid rgba(212,175,55,0.2); border-top-color: #d4af37; animation: portalSpin 1s linear infinite;"></div>
        <img src="${assetUrl("images/favicon.png")}" style="width: 48px; height: 48px; position: absolute; top: 16px; left: 16px; object-fit: contain;" alt="" />
      </div>
      <div style="font-weight: 800; font-size: 1.2rem; color: #d4af37; letter-spacing: 0.1em;">MK GALÁCTICOS</div>
    </div>
    <style>@keyframes portalSpin { to { transform: rotate(360deg); } }</style>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => {
    overlay.style.opacity = "1";
  });
}

function dismissPortalTransition() {
  const overlay = document.getElementById("mkPortalTransitionOverlay");
  if (!overlay) return;
  overlay.style.opacity = "0";
  setTimeout(() => {
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
  }, 200);
}

// Ensure BFCache (browser Back/Forward navigation) never leaves overlay visible
window.addEventListener("pageshow", () => {
  const overlay = document.getElementById("mkPortalTransitionOverlay");
  if (overlay) overlay.remove();
});

function isAlreadyOnHome() {
  try {
    const homePath = new URL(route("home"), window.location.origin).pathname.replace(/\/+$/, "");
    const currentPath = window.location.pathname.replace(/\/+$/, "");
    if (homePath === currentPath) return true;
    if (currentPath.endsWith("/site/index.html") || currentPath.endsWith("/site")) return true;
    return false;
  } catch {
    return window.location.pathname.endsWith("index.html");
  }
}

function setupFooterPortal(host) {
  const brandLink = host.querySelector(".footer__brand .brand");
  if (!brandLink) return;

  brandLink.addEventListener("click", async (e) => {
    e.preventDefault();

    // If user is not logged in:
    if (!isSignedIn()) {
      if (isAlreadyOnHome()) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        window.location.href = route("home");
      }
      return;
    }

    // If signed in, show transition overlay while verifying role & syncing mk_user_info
    showPortalTransition();

    let hasDashboardAccess = false;
    let safetyTimer;

    try {
      const user = await Promise.race([
        loadUser({ fresh: true }),
        new Promise((resolve) => {
          safetyTimer = setTimeout(() => resolve(null), 4000);
        }),
      ]);
      hasDashboardAccess = Boolean(user && isStaff(user));
    } catch {
      hasDashboardAccess = false;
    } finally {
      clearTimeout(safetyTimer);
    }

    if (hasDashboardAccess) {
      // Authorized (Staff/Admin): redirect to dashboard (with mk_user_info synced)
      dismissPortalTransition();
      window.location.href = dashboardUrl();
    } else {
      // Customer or unauthorized -> Stay or navigate to home
      dismissPortalTransition();
      if (isAlreadyOnHome()) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        window.location.href = route("home");
      }
    }
  });
}
