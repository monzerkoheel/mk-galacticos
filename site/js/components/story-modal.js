/**
 * site/js/components/story-modal.js
 * ------------------------------------------------------
 * Our Story Popup Modal
 * The founding story of MK Galácticos by Monzer Koheel (MK),
 * capturing the passion, Real Madrid, Cristiano Ronaldo, and solving
 * collector frustrations.
 * ------------------------------------------------------
 */

import { icon } from "./icons.js";
import { t } from "../core/i18n.js";
import { esc } from "../core/utils.js";

let modalEl = null;

function renderStoryModalHtml() {
  const chapters = t("storyModal.chapters") || [];

  return `
    <div class="story-modal__backdrop" data-close-story-modal></div>
    <div class="story-modal__wrap" role="dialog" aria-modal="true" aria-labelledby="storyModalTitle">
      <div class="story-modal__dialog">
        <button type="button" class="story-modal__close" data-close-story-modal aria-label="${esc(t("storyModal.close"))}">
          ${icon("x")}
        </button>

        <div class="story-modal__header">
          <div class="story-modal__badge">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 17l-6.5 4 2-7.5L2 9h7z"/>
            </svg>
          </div>
          <h2 class="story-modal__title" id="storyModalTitle">${esc(t("storyModal.title"))}</h2>
          <p class="story-modal__subtitle">${esc(t("storyModal.subtitle"))}</p>

          <div class="story-modal__founder-card">
            <span class="story-modal__founder-label">${esc(t("storyModal.founderLabel"))}:</span>
            <a href="#" target="_blank" rel="noopener" class="story-modal__founder-link">
              <span class="story-modal__founder-name">Monzer Koheel (MK)</span>
              <span class="story-modal__founder-handle">MK Galácticos</span>
              <span class="story-modal__founder-icon">${icon("instagram")}</span>
            </a>
          </div>
        </div>

        <div class="story-modal__body">
          ${chapters
            .map(
              (ch) => `
            <div class="story-modal__chapter">
              <div class="story-modal__chapter-head">
                <span class="story-modal__chapter-tag">${esc(ch.tag)}</span>
                <h3 class="story-modal__chapter-title">${esc(ch.title)}</h3>
              </div>
              <div class="story-modal__chapter-content">
                <p>${ch.html ? ch.html : esc(ch.text)}</p>
              </div>
            </div>`
            )
            .join("")}
        </div>

        <div class="story-modal__footer">
          <button type="button" class="btn btn--ghost story-modal__close-btn" data-close-story-modal>
            ${esc(t("storyModal.close"))}
          </button>
        </div>
      </div>
    </div>`;
}

function ensureModal() {
  if (modalEl && document.body.contains(modalEl)) return modalEl;

  modalEl = document.createElement("div");
  modalEl.className = "story-modal";
  modalEl.id = "storyModal";
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.innerHTML = renderStoryModalHtml();
  document.body.appendChild(modalEl);

  bindModalEvents(modalEl);
  return modalEl;
}

function bindModalEvents(el) {
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-story-modal]")) {
      e.preventDefault();
      closeStoryModal();
    }
  });
}

export function openStoryModal() {
  const el = ensureModal();
  el.innerHTML = renderStoryModalHtml();
  bindModalEvents(el);

  el.setAttribute("aria-hidden", "false");
  el.classList.add("is-open");
  document.body.classList.add("modal-open");
}

export function closeStoryModal() {
  if (!modalEl) return;
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.classList.remove("is-open");
  document.body.classList.remove("modal-open");
}

export function initStoryModalListeners() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a, button");
    if (!link) return;

    const href = link.getAttribute("href") || "";
    const isStoryLink =
      link.hasAttribute("data-open-story") ||
      href === "#story" ||
      href.endsWith("story.html") ||
      href.includes("pages/story.html");

    if (isStoryLink) {
      e.preventDefault();
      openStoryModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && modalEl.classList.contains("is-open")) {
      closeStoryModal();
    }
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("story") === "1" || window.location.hash === "#story") {
    setTimeout(openStoryModal, 300);
  }
}
