/**
 * site/js/components/privacy-modal.js
 * ------------------------------------------------------
 * Privacy Policy Popup Modal matching luxury brand theme.
 * - Localized content (en, ar, es)
 * - Scrollable high-end modal with shield badge and icons
 * ------------------------------------------------------
 */

import { icon } from "./icons.js";
import { t, getLang } from "../core/i18n.js";
import { esc } from "../core/utils.js";
import { getWebsiteSettings } from "../../../shared/js/website-config.js";

let modalEl = null;

function renderPrivacyModalHtml() {
  const lang = (getLang && getLang()) || "en";
  const settings = getWebsiteSettings();
  const privacy = settings?.privacy || {};

  const title = (privacy.title && privacy.title[lang]) || privacy.title?.en || t("privacyModal.title");
  const lastUpdated = (privacy.lastUpdated && privacy.lastUpdated[lang]) || privacy.lastUpdated?.en || t("privacyModal.lastUpdated");

  let sections = [];
  if (Array.isArray(privacy.sections) && privacy.sections.length > 0) {
    sections = privacy.sections.map((s) => ({
      icon: s.icon || "lock",
      title: (s.title && s.title[lang]) || s.title?.en || "",
      text: (s.text && s.text[lang]) || s.text?.en || "",
    }));
  } else {
    sections = t("privacyModal.sections") || [];
  }

  return `
    <div class="privacy-modal__backdrop" data-close-privacy-modal></div>
    <div class="privacy-modal__wrap" role="dialog" aria-modal="true" aria-labelledby="privacyModalTitle">
      <div class="privacy-modal__dialog">
        <button type="button" class="privacy-modal__close" data-close-privacy-modal aria-label="${esc(t("privacyModal.close"))}">
          ${icon("x")}
        </button>

        <div class="privacy-modal__header">
          <div class="privacy-modal__badge">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h2 class="privacy-modal__title" id="privacyModalTitle">${esc(title)}</h2>
          <span class="privacy-modal__updated">${esc(lastUpdated)}</span>
        </div>

        <div class="privacy-modal__body">
          ${sections
            .map(
              (sec) => `
            <div class="privacy-modal__section">
              <div class="privacy-modal__section-icon">
                ${icon(sec.icon || "lock")}
              </div>
              <div class="privacy-modal__section-content">
                <h3 class="privacy-modal__section-title">${esc(sec.title)}</h3>
                <p class="privacy-modal__section-text">${esc(sec.text)}</p>
              </div>
            </div>`
            )
            .join("")}
        </div>

        <div class="privacy-modal__footer">
          <button type="button" class="btn btn--ghost privacy-modal__close-btn" data-close-privacy-modal>
            ${esc(t("privacyModal.close"))}
          </button>
        </div>
      </div>
    </div>`;
}

function ensureModal() {
  if (modalEl && document.body.contains(modalEl)) return modalEl;

  modalEl = document.createElement("div");
  modalEl.className = "privacy-modal";
  modalEl.id = "privacyModal";
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.innerHTML = renderPrivacyModalHtml();
  document.body.appendChild(modalEl);

  bindModalEvents(modalEl);
  return modalEl;
}

function bindModalEvents(el) {
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-privacy-modal]")) {
      e.preventDefault();
      closePrivacyModal();
    }
  });
}

export function openPrivacyModal() {
  const el = ensureModal();
  el.innerHTML = renderPrivacyModalHtml();
  bindModalEvents(el);

  el.setAttribute("aria-hidden", "false");
  el.classList.add("is-open");
  document.body.classList.add("modal-open");
}

export function closePrivacyModal() {
  if (!modalEl) return;
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.classList.remove("is-open");
  document.body.classList.remove("modal-open");
}

export function initPrivacyModalListeners() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a, button");
    if (!link) return;

    const href = link.getAttribute("href") || "";
    const isPrivacyLink =
      link.hasAttribute("data-open-privacy") ||
      href === "#privacy" ||
      href.endsWith("privacy.html") ||
      href.includes("pages/privacy.html");

    if (isPrivacyLink) {
      e.preventDefault();
      openPrivacyModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && modalEl.classList.contains("is-open")) {
      closePrivacyModal();
    }
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("privacy") === "1" || window.location.hash === "#privacy") {
    setTimeout(openPrivacyModal, 300);
  }
}
