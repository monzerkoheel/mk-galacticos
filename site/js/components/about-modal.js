/**
 * site/js/components/about-modal.js
 * ------------------------------------------------------
 * About Us Popup Modal
 * Highlights the store's specialization, brand values & premium features.
 * ------------------------------------------------------
 */

import { icon } from "./icons.js";
import { t } from "../core/i18n.js";
import { esc } from "../core/utils.js";

let modalEl = null;

function renderAboutModalHtml() {
  const pillars = t("aboutModal.pillars") || [];

  return `
    <div class="about-modal__backdrop" data-close-about-modal></div>
    <div class="about-modal__wrap" role="dialog" aria-modal="true" aria-labelledby="aboutModalTitle">
      <div class="about-modal__dialog">
        <button type="button" class="about-modal__close" data-close-about-modal aria-label="${esc(t("aboutModal.close"))}">
          ${icon("x")}
        </button>

        <div class="about-modal__header">
          <div class="about-modal__badge">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/>
              <path d="M12 8v4M12 16h.01"/>
            </svg>
          </div>
          <h2 class="about-modal__title" id="aboutModalTitle">${esc(t("aboutModal.title"))}</h2>
          <p class="about-modal__subtitle">${esc(t("aboutModal.subtitle"))}</p>
        </div>

        <div class="about-modal__body">
          <div class="about-modal__intro">
            <p>${esc(t("aboutModal.intro"))}</p>
          </div>

          <div class="about-modal__pillars">
            ${pillars
              .map(
                (p) => `
              <div class="about-modal__pillar">
                <div class="about-modal__pillar-icon">${icon(p.icon || "star")}</div>
                <div class="about-modal__pillar-content">
                  <h3 class="about-modal__pillar-title">${esc(p.title)}</h3>
                  <p class="about-modal__pillar-text">${esc(p.text)}</p>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>

        <div class="about-modal__footer">
          <button type="button" class="btn btn--ghost about-modal__close-btn" data-close-about-modal>
            ${esc(t("aboutModal.close"))}
          </button>
        </div>
      </div>
    </div>`;
}

function ensureModal() {
  if (modalEl && document.body.contains(modalEl)) return modalEl;

  modalEl = document.createElement("div");
  modalEl.className = "about-modal";
  modalEl.id = "aboutModal";
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.innerHTML = renderAboutModalHtml();
  document.body.appendChild(modalEl);

  bindModalEvents(modalEl);
  return modalEl;
}

function bindModalEvents(el) {
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-about-modal]")) {
      e.preventDefault();
      closeAboutModal();
    }
  });
}

export function openAboutModal() {
  const el = ensureModal();
  el.innerHTML = renderAboutModalHtml();
  bindModalEvents(el);

  el.setAttribute("aria-hidden", "false");
  el.classList.add("is-open");
  document.body.classList.add("modal-open");
}

export function closeAboutModal() {
  if (!modalEl) return;
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.classList.remove("is-open");
  document.body.classList.remove("modal-open");
}

export function initAboutModalListeners() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a, button");
    if (!link) return;

    const href = link.getAttribute("href") || "";
    const isAboutLink =
      link.hasAttribute("data-open-about") ||
      href === "#about" ||
      href.endsWith("about.html") ||
      href.includes("pages/about.html");

    if (isAboutLink) {
      e.preventDefault();
      openAboutModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && modalEl.classList.contains("is-open")) {
      closeAboutModal();
    }
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("about") === "1" || window.location.hash === "#about") {
    setTimeout(openAboutModal, 300);
  }
}
