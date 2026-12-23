/**
 * site/js/components/terms-modal.js
 * ------------------------------------------------------
 * Terms & Conditions Popup Modal matching reference design.
 * - Localized content (en, ar, es)
 * - Scrollable high-end modal with crown badge and icons
 * - Clean close button without login agreement checkboxes
 * ------------------------------------------------------
 */

import { icon } from "./icons.js";
import { t, getLang } from "../core/i18n.js";
import { esc } from "../core/utils.js";
import { getWebsiteSettings } from "../../../shared/js/website-config.js";

let modalEl = null;

function renderTermsModalHtml() {
  const lang = (getLang && getLang()) || "en";
  const settings = getWebsiteSettings();
  const terms = settings?.terms || {};

  const title = (terms.title && terms.title[lang]) || terms.title?.en || t("termsModal.title");
  const lastUpdated = (terms.lastUpdated && terms.lastUpdated[lang]) || terms.lastUpdated?.en || t("termsModal.lastUpdated");

  let sections = [];
  if (Array.isArray(terms.sections) && terms.sections.length > 0) {
    sections = terms.sections.map((s) => ({
      icon: s.icon || "shield",
      title: (s.title && s.title[lang]) || s.title?.en || "",
      text: (s.text && s.text[lang]) || s.text?.en || "",
    }));
  } else {
    sections = t("termsModal.sections") || [];
  }

  return `
    <div class="terms-modal__backdrop" data-close-terms-modal></div>
    <div class="terms-modal__wrap" role="dialog" aria-modal="true" aria-labelledby="termsModalTitle">
      <div class="terms-modal__dialog">
        <button type="button" class="terms-modal__close" data-close-terms-modal aria-label="${esc(t("termsModal.close"))}">
          ${icon("x")}
        </button>

        <div class="terms-modal__header">
          <div class="terms-modal__badge">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/>
              <path d="M12 6v6M9 9h6"/>
            </svg>
          </div>
          <h2 class="terms-modal__title" id="termsModalTitle">${esc(title)}</h2>
          <span class="terms-modal__updated">${esc(lastUpdated)}</span>
        </div>

        <div class="terms-modal__body">
          ${sections
            .map(
              (sec) => `
            <div class="terms-modal__section">
              <div class="terms-modal__section-icon">
                ${icon(sec.icon || "check")}
              </div>
              <div class="terms-modal__section-content">
                <h3 class="terms-modal__section-title">${esc(sec.title)}</h3>
                <p class="terms-modal__section-text">${esc(sec.text)}</p>
              </div>
            </div>`
            )
            .join("")}
        </div>

        <div class="terms-modal__footer">
          <button type="button" class="btn btn--ghost terms-modal__close-btn" data-close-terms-modal>
            ${esc(t("termsModal.close"))}
          </button>
        </div>
      </div>
    </div>`;
}

function ensureModal() {
  if (modalEl && document.body.contains(modalEl)) return modalEl;

  modalEl = document.createElement("div");
  modalEl.className = "terms-modal";
  modalEl.id = "termsModal";
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.innerHTML = renderTermsModalHtml();
  document.body.appendChild(modalEl);

  bindModalEvents(modalEl);
  return modalEl;
}

function bindModalEvents(el) {
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-terms-modal]")) {
      e.preventDefault();
      closeTermsModal();
    }
  });
}

export function openTermsModal() {
  const el = ensureModal();
  el.innerHTML = renderTermsModalHtml();
  bindModalEvents(el);

  el.setAttribute("aria-hidden", "false");
  el.classList.add("is-open");
  document.body.classList.add("modal-open");
}

export function closeTermsModal() {
  if (!modalEl) return;
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.classList.remove("is-open");
  document.body.classList.remove("modal-open");
}

export function initTermsModalListeners() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a, button");
    if (!link) return;

    const href = link.getAttribute("href") || "";
    const isTermsLink =
      link.hasAttribute("data-open-terms") ||
      href === "#terms" ||
      href.endsWith("terms.html") ||
      href.includes("pages/terms.html");

    if (isTermsLink) {
      e.preventDefault();
      openTermsModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && modalEl.classList.contains("is-open")) {
      closeTermsModal();
    }
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("terms") === "1" || window.location.hash === "#terms") {
    setTimeout(openTermsModal, 300);
  }
}
