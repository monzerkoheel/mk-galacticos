/**
 * site/js/pages/shipping.js
 * ------------------------------------------------------
 * Returns & Shipping Page Script
 * - Mounts global app layout (header/footer)
 * - Renders localized sections and sticky sidebar
 * - Handles scrollspy and hash navigation (#returns, #shipping)
 * ------------------------------------------------------
 */

import { initApp } from "../core/app.js";
import { icon } from "../components/icons.js";
import { t, getLang } from "../core/i18n.js";
import { esc } from "../core/utils.js";
import { route, assetUrl } from "../core/routes.js";
import { openContactModal } from "../components/contact-modal.js";
import { getWebsiteConfig, getWebsiteSettings, resolveConfigImage, getLocalizedText } from "../../../shared/js/website-config.js";

function renderShippingPage(host) {
  const steps = t("shippingReturns.returns.howTo.steps") || [];
  const courierRules = t("shippingReturns.returns.howTo.methods.courier.rules") || [];
  const inPersonRules = t("shippingReturns.returns.howTo.methods.inPerson.rules") || [];

  const cfg = getWebsiteConfig();
  const lang = getLang ? getLang() : "en";
  const sCfg = cfg.shippingBanner || {};
  const darkImg = resolveConfigImage(sCfg.darkImage || "returns-box-dark.jpg", "shipping", "../../");
  const lightImg = sCfg.sameImage
    ? darkImg
    : (resolveConfigImage(sCfg.lightImage || "returns-box-light.jpg", "shipping", "../../") || darkImg);

  const badgeText = getLocalizedText(sCfg.badge, lang, "MK Galácticos Exclusive");
  const heroTitle = getLocalizedText(sCfg.title, lang, t("shippingReturns.hero.title"));
  const heroSubtitle = getLocalizedText(sCfg.subtitle, lang, t("shippingReturns.hero.subtitle"));

  const siteSettings = getWebsiteSettings();
  const refundCfg = siteSettings?.refund || {};

  const returnsTitle = getLocalizedText(refundCfg.title, lang, t("shippingReturns.returns.title"));
  const returnsOverview = getLocalizedText(refundCfg.overview, lang, t("shippingReturns.returns.overview"));
  const refusalTitle = getLocalizedText(refundCfg.refusalTitle, lang, t("shippingReturns.returns.notices.courierDoor.title"));
  const refusalText = getLocalizedText(refundCfg.refusalText, lang, t("shippingReturns.returns.notices.courierDoor.text"));
  const guaranteeTitle = getLocalizedText(refundCfg.guaranteeTitle, lang, t("shippingReturns.returns.notices.storeError.title"));
  const guaranteeText = getLocalizedText(refundCfg.guaranteeText, lang, t("shippingReturns.returns.notices.storeError.text"));
  const customPrintTitle = getLocalizedText(refundCfg.customPrintTitle, lang, t("shippingReturns.returns.custom.customItem.title"));
  const customPrintText = getLocalizedText(refundCfg.customPrintText, lang, t("shippingReturns.returns.custom.customItem.text"));

  host.innerHTML = `
    <div class="container">
      <!-- Hero Banner (Inside container, matching home page hero style) -->
      <section class="shipping-hero">
        <div class="shipping-hero__slide" style="--img-dark:url('${esc(darkImg)}'); --img-light:url('${esc(lightImg)}');">
          <div class="shipping-hero__card">
            <div class="shipping-hero__badge">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/>
                <path d="M9 12l2 2 4-4"/>
              </svg>
              <span>${esc(badgeText)}</span>
            </div>
            <h1 class="shipping-hero__title">${esc(heroTitle)}</h1>
            <p class="shipping-hero__subtitle">${esc(heroSubtitle)}</p>
          </div>
        </div>
      </section>

      <!-- Main Layout: Sticky Sidebar + Content Sections -->
      <div class="shipping-layout">
        <aside class="shipping-sidebar" aria-label="Table of Contents">
          <div class="shipping-nav__group">
            <div class="shipping-nav__header">${esc(t("shippingReturns.nav.returnsHeader"))}</div>
            <a href="#returns" class="shipping-nav__link is-active" data-spy-link="returns">
              ${icon("rotateCcw")}
              <span>${esc(t("shippingReturns.nav.policy"))}</span>
            </a>
            <a href="#custom-prints" class="shipping-nav__link" data-spy-link="custom-prints">
              ${icon("tag")}
              <span>${esc(t("shippingReturns.nav.customPrints"))}</span>
            </a>
            <a href="#how-to-return" class="shipping-nav__link" data-spy-link="how-to-return">
              ${icon("package")}
              <span>${esc(t("shippingReturns.nav.howToReturn"))}</span>
            </a>
            <a href="#refunds" class="shipping-nav__link" data-spy-link="refunds">
              ${icon("cash")}
              <span>${esc(t("shippingReturns.nav.refunds"))}</span>
            </a>
          </div>

          <div class="shipping-nav__group">
            <div class="shipping-nav__header">${esc(t("shippingReturns.nav.shippingHeader"))}</div>
            <a href="#shipping" class="shipping-nav__link" data-spy-link="shipping">
              ${icon("truck")}
              <span>${esc(t("shippingReturns.nav.shippingInfo"))}</span>
            </a>
          </div>

          <div class="shipping-nav__group">
            <div class="shipping-nav__header">${esc(t("shippingReturns.nav.helpHeader"))}</div>
            <a href="#need-help" class="shipping-nav__link" data-spy-link="need-help">
              ${icon("headphones")}
              <span>${esc(t("shippingReturns.nav.needHelp"))}</span>
            </a>
          </div>
        </aside>

        <div class="shipping-content">
          <!-- 1. RETURNS POLICY -->
          <section class="shipping-section" id="returns">
            <div class="shipping-section__head">
              <h2 class="shipping-section__title">${esc(returnsTitle)}</h2>
              <p class="shipping-section__desc">${esc(returnsOverview)}</p>
            </div>

            <!-- 4 Badges -->
            <div class="shipping-badges">
              <div class="shipping-badge-card">
                <div class="shipping-badge-card__icon">${icon("calendar")}</div>
                <strong class="shipping-badge-card__title">${esc(t("shippingReturns.returns.badges.window.title"))}</strong>
                <span class="shipping-badge-card__desc">${esc(t("shippingReturns.returns.badges.window.desc"))}</span>
              </div>
              <div class="shipping-badge-card">
                <div class="shipping-badge-card__icon">${icon("check")}</div>
                <strong class="shipping-badge-card__title">${esc(t("shippingReturns.returns.badges.condition.title"))}</strong>
                <span class="shipping-badge-card__desc">${esc(t("shippingReturns.returns.badges.condition.desc"))}</span>
              </div>
              <div class="shipping-badge-card">
                <div class="shipping-badge-card__icon">${icon("tag")}</div>
                <strong class="shipping-badge-card__title">${esc(t("shippingReturns.returns.badges.tags.title"))}</strong>
                <span class="shipping-badge-card__desc">${esc(t("shippingReturns.returns.badges.tags.desc"))}</span>
              </div>
              <div class="shipping-badge-card">
                <div class="shipping-badge-card__icon">${icon("headphones")}</div>
                <strong class="shipping-badge-card__title">${esc(t("shippingReturns.returns.badges.contact.title"))}</strong>
                <span class="shipping-badge-card__desc">${esc(t("shippingReturns.returns.badges.contact.desc"))}</span>
              </div>
            </div>

            <!-- Notice Boxes -->
            <div class="shipping-notices">
              <div class="shipping-notice-box">
                <div class="shipping-notice-box__icon">${icon("alertCircle")}</div>
                <div class="shipping-notice-box__text">
                  <strong>${esc(refusalTitle)}</strong>
                  <p>${esc(refusalText)}</p>
                </div>
              </div>
              <div class="shipping-notice-box shipping-notice-box--error">
                <div class="shipping-notice-box__icon">${icon("shield")}</div>
                <div class="shipping-notice-box__text">
                  <strong>${esc(guaranteeTitle)}</strong>
                  <p>${esc(guaranteeText)}</p>
                </div>
              </div>
            </div>
          </section>

          <!-- 2. CUSTOM PRINTS -->
          <section class="shipping-section" id="custom-prints">
            <div class="shipping-section__head">
              <h2 class="shipping-section__title">${esc(t("shippingReturns.returns.custom.title"))}</h2>
            </div>

            <div class="shipping-custom-grid">
              <div class="shipping-custom-card">
                <span class="shipping-custom-card__badge shipping-custom-card__badge--warn">
                  ${esc(t("shippingReturns.returns.custom.customItem.badge"))}
                </span>
                <h3 class="shipping-custom-card__title">${esc(customPrintTitle)}</h3>
                <p class="shipping-custom-card__desc">${esc(customPrintText)}</p>
              </div>

              <div class="shipping-custom-card">
                <span class="shipping-custom-card__badge shipping-custom-card__badge--ok">
                  ${esc(t("shippingReturns.returns.custom.fanRequests.badge"))}
                </span>
                <h3 class="shipping-custom-card__title">${esc(t("shippingReturns.returns.custom.fanRequests.title"))}</h3>
                <p class="shipping-custom-card__desc">${esc(t("shippingReturns.returns.custom.fanRequests.text"))}</p>
              </div>
            </div>
          </section>

          <!-- 3. HOW TO RETURN -->
          <section class="shipping-section" id="how-to-return">
            <div class="shipping-section__head">
              <h2 class="shipping-section__title">${esc(t("shippingReturns.returns.howTo.title"))}</h2>
            </div>

            <!-- Steps Chain -->
            <div class="shipping-steps">
              ${steps
                .map(
                  (s) => `
                <div class="shipping-step-item">
                  <span class="shipping-step-item__num">${esc(s.num)}</span>
                  <strong class="shipping-step-item__title">${esc(s.title)}</strong>
                  <span class="shipping-step-item__desc">${esc(s.desc)}</span>
                </div>`
                )
                .join("")}
            </div>

            <!-- Two Return Methods -->
            <div class="shipping-methods">
              <div class="shipping-method-card">
                <div class="shipping-method-card__head">
                  <div class="shipping-method-card__icon">${icon("truck")}</div>
                  <h3 class="shipping-method-card__title">${esc(t("shippingReturns.returns.howTo.methods.courier.title"))}</h3>
                </div>
                <p class="shipping-method-card__desc">${esc(t("shippingReturns.returns.howTo.methods.courier.desc"))}</p>
                <ul class="shipping-method-card__list">
                  ${courierRules.map((r) => `<li>${esc(r)}</li>`).join("")}
                </ul>
              </div>

              <div class="shipping-method-card">
                <div class="shipping-method-card__head">
                  <div class="shipping-method-card__icon">${icon("user")}</div>
                  <h3 class="shipping-method-card__title">${esc(t("shippingReturns.returns.howTo.methods.inPerson.title"))}</h3>
                </div>
                <p class="shipping-method-card__desc">${esc(t("shippingReturns.returns.howTo.methods.inPerson.desc"))}</p>
                <ul class="shipping-method-card__list">
                  ${inPersonRules.map((r) => `<li>${esc(r)}</li>`).join("")}
                </ul>
              </div>
            </div>
          </section>

          <!-- 4. REFUNDS -->
          <section class="shipping-section" id="refunds">
            <div class="shipping-section__head">
              <h2 class="shipping-section__title">${esc(t("shippingReturns.returns.refunds.title"))}</h2>
              <p class="shipping-section__desc">${esc(t("shippingReturns.returns.refunds.text"))}</p>
            </div>
          </section>

          <!-- 5. SHIPPING & DELIVERY -->
          <section class="shipping-section" id="shipping">
            <div class="shipping-section__head">
              <h2 class="shipping-section__title">${esc(t("shippingReturns.shipping.title"))}</h2>
              <p class="shipping-section__desc">${esc(t("shippingReturns.shipping.subtitle"))}</p>
            </div>

            <!-- 4 Info Cards -->
            <div class="shipping-info-grid">
              <!-- Areas -->
              <div class="shipping-info-card">
                <div class="shipping-info-card__icon">${icon("globe")}</div>
                <h3 class="shipping-info-card__title">${esc(t("shippingReturns.shipping.cards.areas.title"))}</h3>
                <div class="shipping-info-card__details">
                  <div class="shipping-info-card__detail-item">
                    <strong>${esc(t("shippingReturns.shipping.cards.areas.standardTitle"))}</strong>
                    <span>${esc(t("shippingReturns.shipping.cards.areas.standardText"))}</span>
                  </div>
                  <div class="shipping-info-card__detail-item">
                    <strong>${esc(t("shippingReturns.shipping.cards.areas.expressTitle"))}</strong>
                    <span>${esc(t("shippingReturns.shipping.cards.areas.expressText"))}</span>
                  </div>
                </div>
              </div>

              <!-- Times -->
              <div class="shipping-info-card">
                <div class="shipping-info-card__icon">${icon("clock")}</div>
                <h3 class="shipping-info-card__title">${esc(t("shippingReturns.shipping.cards.times.title"))}</h3>
                <div class="shipping-info-card__details">
                  <div class="shipping-info-card__detail-item">
                    <strong>${esc(t("shippingReturns.shipping.cards.times.standardTitle"))}</strong>
                    <span>${esc(t("shippingReturns.shipping.cards.times.standardText"))}</span>
                  </div>
                  <div class="shipping-info-card__detail-item">
                    <strong>${esc(t("shippingReturns.shipping.cards.times.expressTitle"))}</strong>
                    <span>${esc(t("shippingReturns.shipping.cards.times.expressText"))}</span>
                  </div>
                </div>
              </div>

              <!-- Costs -->
              <div class="shipping-info-card">
                <div class="shipping-info-card__icon">${icon("tag")}</div>
                <h3 class="shipping-info-card__title">${esc(t("shippingReturns.shipping.cards.costs.title"))}</h3>
                <div class="shipping-info-card__details">
                  <p>${esc(t("shippingReturns.shipping.cards.costs.text"))}</p>
                  <span class="shipping-info-card__sub">${esc(t("shippingReturns.shipping.cards.costs.coupons"))}</span>
                </div>
              </div>

              <!-- Tracking -->
              <div class="shipping-info-card">
                <div class="shipping-info-card__icon">${icon("mapPin")}</div>
                <h3 class="shipping-info-card__title">${esc(t("shippingReturns.shipping.cards.tracking.title"))}</h3>
                <div class="shipping-info-card__details">
                  <p>${esc(t("shippingReturns.shipping.cards.tracking.text"))}</p>
                  <span class="shipping-info-card__sub">${esc(t("shippingReturns.shipping.cards.tracking.support"))}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- 6. NEED HELP? -->
          <section class="shipping-help-card" id="need-help">
            <div class="shipping-help-card__left">
              <div class="shipping-help-card__icon">${icon("headphones")}</div>
              <div>
                <h3 class="shipping-help-card__title">${esc(t("shippingReturns.help.title"))}</h3>
                <p class="shipping-help-card__desc">${esc(t("shippingReturns.help.text"))}</p>
              </div>
            </div>
            <button type="button" class="btn shipping-help-card__btn" data-open-contact>
              ${icon("mail")}
              <span>${esc(t("shippingReturns.help.button"))}</span>
            </button>
          </section>
        </div>
      </div>
    </div>`;
}

function initScrollSpy() {
  const links = document.querySelectorAll("[data-spy-link]");
  const sections = document.querySelectorAll(".shipping-section, .shipping-help-card");
  if (!links.length || !sections.length) return;

  const setActive = (id) => {
    links.forEach((l) => {
      if (l.dataset.spyLink === id) {
        l.classList.add("is-active");
      } else {
        l.classList.remove("is-active");
      }
    });
  };

  const onScroll = () => {
    // If scrolled to the bottom of the page, activate the last section (#need-help)
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;
    if (atBottom) {
      const lastSection = sections[sections.length - 1];
      if (lastSection) {
        setActive(lastSection.id);
        return;
      }
    }

    let currentId = "";
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= 200 && rect.bottom >= 100) {
        currentId = sec.id;
      }
    });

    if (currentId) {
      setActive(currentId);
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });

  // Handle smooth scroll on link clicks & immediate active state
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = link.getAttribute("href")?.replace("#", "");
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        setActive(targetId);
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", `#${targetId}`);
      }
    });
  });

  // Handle initial hash in URL
  if (window.location.hash) {
    const targetId = window.location.hash.replace("#", "");
    setTimeout(() => {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        setActive(targetId);
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 200);
  }
}

async function boot() {
  await initApp({ active: "shipping" });
  const host = document.getElementById("shippingBody");
  if (host) {
    renderShippingPage(host);
    initScrollSpy();
  }
}

boot();
