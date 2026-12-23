/** site/js/components/toast.js — toast("Saved") / toast("Oops", "error") */

let stack;

export const showToast = (m, t) => toast(m, t);
export function toast(message, type = "info") {
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), type === "error" ? 5000 : 3000);
}
