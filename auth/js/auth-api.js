/**
 * auth/js/auth-api.js
 * ------------------------------------------------------
 * All network calls that belong to the auth section live here.
 * auth.js (UI logic) calls these functions — it never calls fetch directly.
 * ------------------------------------------------------
 */

import { BASE_URL, apiFetch } from "../../shared/js/api-core.js";

/**
 * POST /api/Account/login
 * @returns {ok, status, data}
 *   data on success -> { accessToken, accessTokenExpiration, refreshToken }
 *   data on failure -> { message: "..." } (shape assumed, adjust if API differs)
 */
export function loginRequest(email, password, rememberme) {
  return apiFetch("/api/Account/login", {
    method: "POST",
    body: { email, password, rememberme },
  });
}

/**
 * POST /api/Account/forgot-password
 */
export function forgotPasswordRequest(email) {
  return apiFetch("/api/Account/forgot-password", {
    method: "POST",
    body: { email },
  });
}

/**
 * POST /api/Account/verify-forgot-password
 * data.message carries the resetToken on success (per the API's shape).
 */
export function verifyForgotPasswordOtp(email, otp) {
  return apiFetch("/api/Account/verify-forgot-password", {
    method: "POST",
    body: { email, otp },
  });
}

/**
 * POST /api/Account/reset-password
 */
export function resetPasswordRequest(email, resetToken, newPassword) {
  return apiFetch("/api/Account/reset-password", {
    method: "POST",
    body: { email, resetToken, newPassword },
  });
}

/**
 * POST /api/Account/register
 */
export function registerRequest(firstName, lastName, email, password) {
  return apiFetch("/api/Account/register", {
    method: "POST",
    body: { firstName, lastName, email, password },
  });
}

/**
 * POST /api/Account/resend-otp
 */
export function resendOtpRequest(email) {
  return apiFetch("/api/Account/resend-otp", {
    method: "POST",
    body: { email },
  });
}

/**
 * POST /api/Account/confirm-email
 */
export function confirmEmailRequest(email, otp) {
  return apiFetch("/api/Account/confirm-email", {
    method: "POST",
    body: { email, otp },
  });
}

/**
 * PUT /api/Account/edit-email   (it is a PUT on the backend)
 */
export function editEmailRequest(currentemail, newemail) {
  return apiFetch("/api/Account/edit-email", {
    method: "PUT",
    body: { currentemail, newemail },
  });
}

/**
 * GET /api/Account/google-login
 * This endpoint takes no payload and is a redirect-style login,
 * so we navigate the browser to it directly instead of fetching it.
 */
export function goToGoogleLogin() {
  window.location.href = `${BASE_URL}/api/Account/google-login`;
}
