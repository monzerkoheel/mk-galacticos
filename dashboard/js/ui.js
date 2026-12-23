/**
 * dashboard/js/ui.js
 * ------------------------------------------------------
 * Tiny UI helpers shared by every dashboard page:
 *   toast("Saved")              small message bottom-right
 *   await confirmDialog({...})  styled replacement for window.confirm
 *   debounce(fn, ms)
 * ------------------------------------------------------
 */

import { icon } from "./icons.js";
import { esc } from "./format.js";

let stack;

export function toast(message, type = "success") {
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.innerHTML = `${icon(type === "error" ? "alert" : "check")}<span>${esc(message)}</span>`;
  stack.appendChild(el);
  setTimeout(() => el.remove(), type === "error" ? 6000 : 3500);
}

/** @returns {Promise<boolean>} true when the person confirms */
export function confirmDialog({ title, message, confirmText = "Confirm", danger = false }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal" role="alertdialog" aria-modal="true" aria-label="${esc(title)}">
        <h2>${esc(title)}</h2>
        <p>${esc(message)}</p>
        <div class="modal__actions">
          <button type="button" class="btn" data-cancel>Cancel</button>
          <button type="button" class="btn ${danger ? "btn--danger" : "btn--gold"}" data-ok>${esc(confirmText)}</button>
        </div>
      </div>`;

    const close = (result) => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      resolve(result);
    };
    const onKey = (e) => e.key === "Escape" && close(false);

    overlay.addEventListener("click", (e) => e.target === overlay && close(false));
    overlay.querySelector("[data-cancel]").addEventListener("click", () => close(false));
    overlay.querySelector("[data-ok]").addEventListener("click", () => close(true));
    document.addEventListener("keydown", onKey);

    document.body.appendChild(overlay);
    overlay.querySelector("[data-cancel]").focus();
  });
}

export function debounce(fn, ms = 350) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
