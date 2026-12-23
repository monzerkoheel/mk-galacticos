/**
 * auth/js/register.js
 * ------------------------------------------------------
 * Drives register.html: Create Account -> Confirm Email -> (optional) Edit Email.
 * Also handles the case where login.html redirects here after a 403
 * ("email not confirmed") response.
 * ------------------------------------------------------
 */

import {
  registerRequest,
  resendOtpRequest,
  confirmEmailRequest,
  editEmailRequest,
  goToGoogleLogin,
} from "./auth-api.js";
import { extractErrorMessage } from "../../shared/js/api-core.js";
import { openLegalModal } from "../../shared/js/legal-modal.js";
import { openContactModal, getSupportButtonText } from "../../shared/js/contact-modal.js";

/* -------- Elements: views -------- */
const registerView = document.getElementById("registerView");
const confirmEmailView = document.getElementById("confirmEmailView");
const editEmailView = document.getElementById("editEmailView");
const allViews = [registerView, confirmEmailView, editEmailView];

/* -------- Elements: register form -------- */
const registerForm = document.getElementById("registerForm");
const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const registerEmailInput = document.getElementById("registerEmail");
const registerPasswordInput = document.getElementById("registerPassword");
const registerConfirmPasswordInput = document.getElementById("registerConfirmPassword");
const agreeTermsInput = document.getElementById("agreeTerms");
const registerError = document.getElementById("registerError");
const registerSubmitBtn = document.getElementById("registerSubmitBtn");
const registerSubmitLabel = document.getElementById("registerSubmitLabel");
const toggleRegisterPassword = document.getElementById("toggleRegisterPassword");
const toggleRegisterConfirmPassword = document.getElementById("toggleRegisterConfirmPassword");
const googleSignupBtn = document.getElementById("googleSignupBtn");
const openTermsBtn = document.getElementById("openTerms");
const openPrivacyBtn = document.getElementById("openPrivacy");

/* -------- Elements: confirm email -------- */
const ceEmailDisplay = document.getElementById("ceEmailDisplay");
const ceEditEmailBtn = document.getElementById("ceEditEmailBtn");
const ceOtpBoxes = Array.from(document.querySelectorAll("#ceOtpGroup .fp-otp-box"));
const ceResendBtn = document.getElementById("ceResendBtn");
const ceNotice = document.getElementById("ceNotice");
const ceConfirmBtn = document.getElementById("ceConfirmBtn");
const ceConfirmBtnLabel = document.getElementById("ceConfirmBtnLabel");

/* -------- Elements: edit email -------- */
const newEmailInput = document.getElementById("newEmail");
const eeReturnToConfirm = document.getElementById("eeReturnToConfirm");
const eeError = document.getElementById("eeError");
const eeSubmitBtn = document.getElementById("eeSubmitBtn");
const eeSubmitBtnLabel = document.getElementById("eeSubmitBtnLabel");

/* -------- Elements: success modal -------- */
const ceSuccessModal = document.getElementById("ceSuccessModal");
const ceSuccessMessage = document.getElementById("ceSuccessMessage");
const ceSuccessContinueBtn = document.getElementById("ceSuccessContinueBtn");

/* -------- State -------- */
let pendingEmail = ""; // the email currently being confirmed — locked once set

/* -------- Helpers -------- */
function showView(viewEl) {
  allViews.forEach((v) => (v.style.display = v === viewEl ? "block" : "none"));
  viewEl.classList.remove("fp-anim");
  void viewEl.offsetWidth;
  viewEl.classList.add("fp-anim");
}

function showError(box, message, { withContact = false } = {}) {
  box.innerHTML = "";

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
        email: registerEmailInput ? registerEmailInput.value.trim() : "",
        name: `${firstNameInput?.value || ""} ${lastNameInput?.value || ""}`.trim(),
        message: `Issue during registration: ${message}`,
      });
    });

    action.appendChild(btn);
    body.appendChild(action);
  }

  box.appendChild(body);
  box.classList.add("is-visible");
}
function hideError(box) {
  box.innerHTML = "";
  box.classList.remove("is-visible");
}

function showNotice(box, message, type) {
  box.textContent = message;
  box.classList.remove("auth-notice--error", "auth-notice--success");
  box.classList.add(type === "success" ? "auth-notice--success" : "auth-notice--error", "is-visible");
}
function hideNotice(box) {
  box.textContent = "";
  box.classList.remove("is-visible", "auth-notice--error", "auth-notice--success");
}

function getOtpValue(boxes) {
  return boxes.map((b) => b.value).join("");
}
function clearOtpBoxes(boxes) {
  boxes.forEach((b) => {
    b.value = "";
    b.classList.remove("is-filled");
  });
}
function wireOtpBoxes(boxes, onClear) {
  boxes.forEach((box, index) => {
    box.addEventListener("input", () => {
      onClear();
      box.value = box.value.replace(/\D/g, "").slice(0, 1);
      box.classList.toggle("is-filled", box.value.length > 0);
      if (box.value && index < boxes.length - 1) boxes[index + 1].focus();
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !box.value && index > 0) {
        boxes[index - 1].focus();
        boxes[index - 1].value = "";
        boxes[index - 1].classList.remove("is-filled");
      }
    });
    box.addEventListener("paste", (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "");
      if (!pasted) return;
      pasted
        .slice(0, boxes.length)
        .split("")
        .forEach((digit, i) => {
          boxes[i].value = digit;
          boxes[i].classList.add("is-filled");
        });
      boxes[Math.min(pasted.length, boxes.length - 1)].focus();
    });
  });
}
wireOtpBoxes(ceOtpBoxes, () => hideNotice(ceNotice));

/* -------- View: Confirm Email -------- */
function goToConfirmEmailView(email, prefillNotice) {
  pendingEmail = email;
  ceEmailDisplay.textContent = email;
  clearOtpBoxes(ceOtpBoxes);
  hideNotice(ceNotice);
  showView(confirmEmailView);
  if (prefillNotice) {
    showNotice(ceNotice, prefillNotice.message, prefillNotice.type);
  }
  ceOtpBoxes[0].focus();
}

/* -------- View: Edit Email -------- */
ceEditEmailBtn.addEventListener("click", () => {
  newEmailInput.value = "";
  hideError(eeError);
  showView(editEmailView);
  newEmailInput.focus();
});
eeReturnToConfirm.addEventListener("click", (e) => {
  e.preventDefault();
  goToConfirmEmailView(pendingEmail);
});
newEmailInput.addEventListener("input", () => hideError(eeError));

eeSubmitBtn.addEventListener("click", async () => {
  hideError(eeError);
  const newEmail = newEmailInput.value.trim();
  if (!newEmail) {
    showError(eeError, "Please enter your new email.");
    return;
  }

  eeSubmitBtn.disabled = true;
  eeSubmitBtnLabel.textContent = "Updating...";

  const { status, data } = await editEmailRequest(pendingEmail, newEmail);

  eeSubmitBtn.disabled = false;
  eeSubmitBtnLabel.textContent = "Update Email";

  if (status !== 200) {
    showError(eeError, extractErrorMessage(data, "Couldn't update your email. Please try again."), { withContact: true });
    return;
  }

  goToConfirmEmailView(newEmail, {
    message: data?.message || "Your email has been updated. A new code has been sent.",
    type: "success",
  });
});

/* -------- Resend OTP -------- */
ceResendBtn.addEventListener("click", async () => {
  hideNotice(ceNotice);
  ceResendBtn.disabled = true;

  const { status, data } = await resendOtpRequest(pendingEmail);

  ceResendBtn.disabled = false;

  if (status !== 200) {
    showNotice(ceNotice, extractErrorMessage(data, "Couldn't resend the code. Please try again."), "error");
    return;
  }
  showNotice(ceNotice, data?.message || "A new code has been sent to your email.", "success");
});

/* -------- Confirm Email -------- */
ceConfirmBtn.addEventListener("click", async () => {
  hideNotice(ceNotice);

  const otp = getOtpValue(ceOtpBoxes);
  if (otp.length !== 6) {
    showNotice(ceNotice, "Please enter the 6-digit code.", "error");
    return;
  }

  ceConfirmBtn.disabled = true;
  ceConfirmBtnLabel.textContent = "Confirming...";

  const { status, data } = await confirmEmailRequest(pendingEmail, otp);

  ceConfirmBtn.disabled = false;
  ceConfirmBtnLabel.textContent = "Confirm Email";

  if (status !== 200) {
    showNotice(ceNotice, extractErrorMessage(data, "Invalid or expired code. Please try again."), "error");
    return;
  }

  ceSuccessMessage.textContent = data?.message || "Your email has been confirmed.";
  ceSuccessModal.style.display = "flex";
});

ceSuccessContinueBtn.addEventListener("click", () => {
  window.location.href = "login.html";
});

/* -------- Register form -------- */
function updateRegisterSubmitState() {
  const filled =
    firstNameInput.value.trim() &&
    lastNameInput.value.trim() &&
    registerEmailInput.value.trim() &&
    registerPasswordInput.value &&
    registerConfirmPasswordInput.value &&
    agreeTermsInput.checked;
  registerSubmitBtn.disabled = !filled;
}
[firstNameInput, lastNameInput, registerEmailInput, registerPasswordInput, registerConfirmPasswordInput].forEach(
  (input) => {
    input.addEventListener("input", () => {
      updateRegisterSubmitState();
      hideError(registerError);
    });
  }
);
agreeTermsInput.addEventListener("change", updateRegisterSubmitState);
updateRegisterSubmitState();

toggleRegisterPassword.addEventListener("click", () => {
  registerPasswordInput.type = registerPasswordInput.type === "password" ? "text" : "password";
});
toggleRegisterConfirmPassword.addEventListener("click", () => {
  registerConfirmPasswordInput.type = registerConfirmPasswordInput.type === "password" ? "text" : "password";
});

document.addEventListener("click", (e) => {
  if (e.target.closest("#openTerms")) openLegalModal("terms");
  if (e.target.closest("#openPrivacy")) openLegalModal("privacy");
});

if (openTermsBtn) openTermsBtn.addEventListener("click", () => openLegalModal("terms"));
if (openPrivacyBtn) openPrivacyBtn.addEventListener("click", () => openLegalModal("privacy"));

googleSignupBtn.addEventListener("click", () => goToGoogleLogin());

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError(registerError);

  if (!registerForm.checkValidity() || !agreeTermsInput.checked) {
    showError(registerError, "Please fill in all fields and accept the Terms & Conditions.");
    return;
  }
  if (registerPasswordInput.value !== registerConfirmPasswordInput.value) {
    showError(registerError, "Passwords don't match.");
    return;
  }

  registerSubmitBtn.disabled = true;
  registerSubmitLabel.textContent = "Creating account...";

  const { status, data } = await registerRequest(
    firstNameInput.value.trim(),
    lastNameInput.value.trim(),
    registerEmailInput.value.trim(),
    registerPasswordInput.value
  );

  registerSubmitBtn.disabled = false;
  registerSubmitLabel.textContent = "Create Account";

  if (status !== 200) {
    showError(registerError, extractErrorMessage(data, "Couldn't create your account. Please try again."), { withContact: true });
    return;
  }

  goToConfirmEmailView(registerEmailInput.value.trim());
});

/* -------- Entry point: either show the register form, or jump straight to
   Confirm Email if login.html sent us here after a 403 response -------- */
(function init() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("view") === "confirm") {
    const email = params.get("email") || "";
    const notice = params.get("notice");
    showView(confirmEmailView);
    goToConfirmEmailView(email, notice ? { message: notice, type: "error" } : null);
    window.history.replaceState({}, "", window.location.pathname);
  } else {
    showView(registerView);
  }
})();
