/**
 * auth/js/forgot-password.js
 * ------------------------------------------------------
 * Drives the "Forgot password?" flow entirely inside login.html:
 * Request code -> Verify OTP (6 separate boxes) -> Set new password -> success popup.
 * The right side of the card swaps between #loginView and #forgotView;
 * the left brand panel never changes.
 * ------------------------------------------------------
 */

import {
  forgotPasswordRequest,
  verifyForgotPasswordOtp,
  resetPasswordRequest,
} from "./auth-api.js";
import { extractErrorMessage } from "../../shared/js/api-core.js";

/* -------- Elements -------- */
const loginView = document.getElementById("loginView");
const forgotView = document.getElementById("forgotView");

const timelineSteps = document.querySelectorAll(".fp-timeline__step");
const timelineLines = document.querySelectorAll(".fp-timeline__line");

const stepRequest = document.getElementById("fpStepRequest");
const stepOtp = document.getElementById("fpStepOtp");
const stepPassword = document.getElementById("fpStepPassword");
const allSteps = [stepRequest, stepOtp, stepPassword];

const forgotPasswordLink = document.getElementById("forgotPasswordLink");
const backToLoginFromRequest = document.getElementById("fpBackToLoginFromRequest");
const backToLoginFromOtp = document.getElementById("fpBackToLoginFromOtp");

const fpEmailInput = document.getElementById("fpEmail");
const fpRequestBtn = document.getElementById("fpRequestBtn");
const fpRequestBtnLabel = document.getElementById("fpRequestBtnLabel");
const fpRequestError = document.getElementById("fpRequestError");

const fpNeutralMsg = document.getElementById("fpNeutralMsg");
const otpBoxes = Array.from(document.querySelectorAll(".fp-otp-box"));
const fpOtpBtn = document.getElementById("fpOtpBtn");
const fpOtpBtnLabel = document.getElementById("fpOtpBtnLabel");
const fpOtpError = document.getElementById("fpOtpError");

const fpNewPasswordInput = document.getElementById("fpNewPassword");
const fpConfirmPasswordInput = document.getElementById("fpConfirmPassword");
const fpToggleNewPassword = document.getElementById("fpToggleNewPassword");
const fpToggleConfirmPassword = document.getElementById("fpToggleConfirmPassword");
const fpPasswordBtn = document.getElementById("fpPasswordBtn");
const fpPasswordBtnLabel = document.getElementById("fpPasswordBtnLabel");
const fpPasswordError = document.getElementById("fpPasswordError");

const fpSuccessModal = document.getElementById("fpSuccessModal");
const fpSuccessMessage = document.getElementById("fpSuccessMessage");
const fpSuccessContinueBtn = document.getElementById("fpSuccessContinueBtn");

/* -------- Flow state (kept in memory only, this is a single page) -------- */
let flowEmail = ""; // locked in once step 1 succeeds — never edited again
let resetToken = "";

/* -------- Small animation helper: replay the entrance animation on an element -------- */
function playEntrance(el) {
  el.classList.remove("fp-anim");
  void el.offsetWidth; // force reflow so the animation can restart
  el.classList.add("fp-anim");
}

/* -------- View helpers -------- */
function openForgotFlow() {
  loginView.style.display = "none";
  forgotView.style.display = "block";
  playEntrance(forgotView);
  goToStep("request");
}

function closeForgotFlow() {
  resetFlowState();
  forgotView.style.display = "none";
  loginView.style.display = "block";
  playEntrance(loginView);
}

function resetFlowState() {
  flowEmail = "";
  resetToken = "";
  fpEmailInput.value = "";
  clearOtpBoxes();
  fpNewPasswordInput.value = "";
  fpConfirmPasswordInput.value = "";
  hideError(fpRequestError);
  hideError(fpOtpError);
  hideError(fpPasswordError);
  fpNeutralMsg.style.display = "none";
}

function goToStep(stepName) {
  const order = ["request", "otp", "password"];
  const currentIndex = order.indexOf(stepName);

  allSteps.forEach((stepEl, idx) => {
    const isCurrent = idx === currentIndex;
    stepEl.style.display = isCurrent ? "block" : "none";
    if (isCurrent) playEntrance(stepEl);
  });

  timelineSteps.forEach((el) => {
    const idx = order.indexOf(el.dataset.step);
    el.classList.toggle("is-active", idx === currentIndex);
    el.classList.toggle("is-done", idx < currentIndex);
  });
  timelineLines.forEach((el, idx) => {
    el.classList.toggle("is-done", idx < currentIndex);
  });
}

function showError(box, message) {
  box.textContent = message;
  box.classList.add("is-visible");
}
function hideError(box) {
  box.textContent = "";
  box.classList.remove("is-visible");
}

/* -------- Open / close -------- */
forgotPasswordLink.addEventListener("click", (e) => {
  e.preventDefault();
  openForgotFlow();
});
backToLoginFromRequest.addEventListener("click", (e) => {
  e.preventDefault();
  closeForgotFlow();
});
backToLoginFromOtp.addEventListener("click", (e) => {
  e.preventDefault();
  closeForgotFlow();
});

/* -------- Clear an error as soon as the person starts fixing their input -------- */
fpEmailInput.addEventListener("input", () => hideError(fpRequestError));
fpNewPasswordInput.addEventListener("input", () => hideError(fpPasswordError));
fpConfirmPasswordInput.addEventListener("input", () => hideError(fpPasswordError));

/* -------- Step 1: request the code -------- */
fpRequestBtn.addEventListener("click", async () => {
  hideError(fpRequestError);

  const email = fpEmailInput.value.trim();
  if (!email) {
    showError(fpRequestError, "Please enter your email.");
    return;
  }

  fpRequestBtn.disabled = true;
  fpRequestBtnLabel.textContent = "Sending...";

  const { status, data } = await forgotPasswordRequest(email);

  fpRequestBtn.disabled = false;
  fpRequestBtnLabel.textContent = "Send Reset Link";

  if (status !== 200) {
    showError(fpRequestError, extractErrorMessage(data, "Something went wrong. Please try again."));
    return;
  }

  // lock the email in for the rest of the flow — it must not change
  flowEmail = email;

  if (data?.message) {
    fpNeutralMsg.textContent = data.message;
    fpNeutralMsg.style.display = "block";
  } else {
    fpNeutralMsg.style.display = "none";
  }

  goToStep("otp");
  otpBoxes[0].focus();
});

/* -------- OTP boxes: auto-advance, backspace, paste -------- */
function getOtpValue() {
  return otpBoxes.map((box) => box.value).join("");
}
function clearOtpBoxes() {
  otpBoxes.forEach((box) => {
    box.value = "";
    box.classList.remove("is-filled");
  });
}

otpBoxes.forEach((box, index) => {
  box.addEventListener("input", () => {
    hideError(fpOtpError);
    box.value = box.value.replace(/\D/g, "").slice(0, 1);
    box.classList.toggle("is-filled", box.value.length > 0);
    if (box.value && index < otpBoxes.length - 1) {
      otpBoxes[index + 1].focus();
    }
  });

  box.addEventListener("keydown", (e) => {
    if (e.key === "Backspace" && !box.value && index > 0) {
      otpBoxes[index - 1].focus();
      otpBoxes[index - 1].value = "";
      otpBoxes[index - 1].classList.remove("is-filled");
    }
  });

  box.addEventListener("paste", (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "");
    if (!pasted) return;
    pasted
      .slice(0, otpBoxes.length)
      .split("")
      .forEach((digit, i) => {
        otpBoxes[i].value = digit;
        otpBoxes[i].classList.add("is-filled");
      });
    const nextEmptyIndex = Math.min(pasted.length, otpBoxes.length - 1);
    otpBoxes[nextEmptyIndex].focus();
  });
});

/* -------- Step 2: verify the OTP -------- */
fpOtpBtn.addEventListener("click", async () => {
  hideError(fpOtpError);

  const otp = getOtpValue();
  if (otp.length !== 6) {
    showError(fpOtpError, "Please enter the 6-digit code.");
    return;
  }

  fpOtpBtn.disabled = true;
  fpOtpBtnLabel.textContent = "Verifying...";

  const { status, data } = await verifyForgotPasswordOtp(flowEmail, otp);

  fpOtpBtn.disabled = false;
  fpOtpBtnLabel.textContent = "Verify Code";

  if (status !== 200) {
    showError(fpOtpError, extractErrorMessage(data, "Invalid or expired code. Please try again."));
    return;
  }

  // per the API, the resetToken travels in the "message" field on success
  resetToken = data?.message || data?.Message || "";
  goToStep("password");
});

/* -------- Password visibility toggles -------- */
fpToggleNewPassword.addEventListener("click", () => {
  fpNewPasswordInput.type = fpNewPasswordInput.type === "password" ? "text" : "password";
});
fpToggleConfirmPassword.addEventListener("click", () => {
  fpConfirmPasswordInput.type = fpConfirmPasswordInput.type === "password" ? "text" : "password";
});

/* -------- Step 3: set the new password -------- */
fpPasswordBtn.addEventListener("click", async () => {
  hideError(fpPasswordError);

  const newPassword = fpNewPasswordInput.value;
  const confirmPassword = fpConfirmPasswordInput.value;

  if (!newPassword || !confirmPassword) {
    showError(fpPasswordError, "Please fill in both fields.");
    return;
  }
  if (newPassword.length < 6) {
    showError(fpPasswordError, "Password must be at least 6 characters.");
    return;
  }
  if (newPassword !== confirmPassword) {
    showError(fpPasswordError, "Passwords don't match.");
    return;
  }

  fpPasswordBtn.disabled = true;
  fpPasswordBtnLabel.textContent = "Resetting...";

  const { status, data } = await resetPasswordRequest(flowEmail, resetToken, newPassword);

  fpPasswordBtn.disabled = false;
  fpPasswordBtnLabel.textContent = "Reset Password";

  if (status !== 200) {
    showError(fpPasswordError, extractErrorMessage(data, "Couldn't reset your password. Please try again."));
    return;
  }

  fpSuccessMessage.textContent = data?.message || "Your password has been reset successfully.";
  fpSuccessModal.style.display = "flex";
});

/* -------- Success popup -------- */
fpSuccessContinueBtn.addEventListener("click", () => {
  fpSuccessModal.style.display = "none";
  closeForgotFlow();
});
