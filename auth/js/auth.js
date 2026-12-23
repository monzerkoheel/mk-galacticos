/**
 * auth/js/auth.js
 * ------------------------------------------------------
 * UI logic for login.html only.
 * Talks to the backend through auth-api.js, never with fetch directly.
 * ------------------------------------------------------
 */

import { loginRequest, goToGoogleLogin } from "./auth-api.js";
import { saveTokens } from "../../shared/js/token-storage.js";
import { clearUserInfo } from "../../shared/js/user-storage.js";
import { extractErrorMessage } from "../../shared/js/api-core.js";
import { openContactModal, getSupportButtonText } from "../../shared/js/contact-modal.js";

const form = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const rememberInput = document.getElementById("rememberme");
const submitBtn = document.getElementById("loginSubmitBtn");
const submitLabel = document.getElementById("loginSubmitLabel");
const errorBox = document.getElementById("authError");
const togglePasswordBtn = document.getElementById("togglePassword");
const googleBtn = document.getElementById("googleLoginBtn");

/* -------- Google login (GET, no payload — just navigate) -------- */
googleBtn.addEventListener("click", () => {
  goToGoogleLogin();
});

/* -------- Show/hide password -------- */
togglePasswordBtn.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  togglePasswordBtn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
});

/* -------- Keep the submit button disabled until both fields are filled -------- */
function updateSubmitState() {
  const emailFilled = emailInput.value.trim().length > 0;
  const passwordFilled = passwordInput.value.trim().length > 0;
  submitBtn.disabled = !(emailFilled && passwordFilled);
}
emailInput.addEventListener("input", updateSubmitState);
passwordInput.addEventListener("input", updateSubmitState);
emailInput.addEventListener("input", hideError);
passwordInput.addEventListener("input", hideError);
updateSubmitState(); // initial state: disabled

/* -------- Show an error carried over from the Google callback redirect, if any -------- */
const urlParams = new URLSearchParams(window.location.search);
const carriedError = urlParams.get("error");
if (carriedError) {
  showError(carriedError, { withContact: true });
  // clean the url so refreshing the page doesn't keep showing the old error
  window.history.replaceState({}, "", window.location.pathname);
}

/* -------- Error message helper -------- */
function showError(message, { withContact = false } = {}) {
  errorBox.innerHTML = "";

  const body = document.createElement("div");
  body.className = "auth-error-body";

  const text = document.createElement("span");
  text.className = "auth-error-text";
  text.textContent = message;
  body.appendChild(text);

  if (withContact) {
    const action = document.createElement("div");
    action.className = "auth-error-action";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "auth-error-contact-btn";
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
      <span>${getSupportButtonText()}</span>
    `;
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      openContactModal({
        email: emailInput.value.trim(),
        message: `Account assistance needed: ${message}`,
      });
    });

    action.appendChild(btn);
    body.appendChild(action);
  }

  errorBox.appendChild(body);
  errorBox.classList.add("is-visible");
}

function hideError() {
  errorBox.innerHTML = "";
  errorBox.classList.remove("is-visible");
}

/* -------- Submit -------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();

  // Native required/type validation as a first guard
  if (!form.checkValidity()) {
    emailInput.setAttribute("data-touched", "true");
    passwordInput.setAttribute("data-touched", "true");
    showError("Please fill in a valid email and password.", { withContact: false });
    return;
  }

  submitBtn.disabled = true;
  submitLabel.textContent = "Logging in...";

  const { ok, status, data } = await loginRequest(
    emailInput.value.trim(),
    passwordInput.value,
    rememberInput.checked
  );

  if (!ok || status !== 200) {
    const message = extractErrorMessage(data, "Login failed. Please try again.");

    // Check if account is banned, locked, or suspended
    const lower = message.toLowerCase();
    const isBanOrSuspended =
      lower.includes("ban") ||
      lower.includes("suspend") ||
      lower.includes("lock") ||
      lower.includes("block") ||
      lower.includes("deactivat") ||
      message.includes("محظور") ||
      message.includes("موقوف");

    // Special case: email not confirmed yet — send them to finish confirming it (only if not banned)
    if (status === 403 && !isBanOrSuspended) {
      const email = emailInput.value.trim();
      window.location.href =
        "register.html?view=confirm" +
        "&email=" + encodeURIComponent(email) +
        "&notice=" + encodeURIComponent(message);
      return;
    }

    // Always show contact support button on server errors or banned/suspended accounts
    showError(message, { withContact: true });
    submitBtn.disabled = false;
    submitLabel.textContent = "Login";
    return;
  }

  // status 200 — clear any stale cached user role, save new tokens, and move to the main site
  clearUserInfo();
  try { sessionStorage.removeItem("mk_site_user"); } catch (_) {}
  saveTokens({
    accessToken: data.accessToken,
    accessTokenExpiration: data.accessTokenExpiration,
    refreshToken: data.refreshToken,
  });

  window.location.href = "../site/index.html";
});
