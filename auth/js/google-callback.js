/**
 * auth/js/google-callback.js
 * ------------------------------------------------------
 * This page is the target of the backend's Redirect() after
 * /api/Account/google-response finishes. The backend puts the
 * tokens as query params on the URL; this file's only job is to
 * read them, store them the same way auth.js does, and move on.
 * ------------------------------------------------------
 */

import { saveTokens } from "../../shared/js/token-storage.js";
import { clearUserInfo } from "../../shared/js/user-storage.js";

const params = new URLSearchParams(window.location.search);

const errorMessage = params.get("error");
if (errorMessage) {
  // Backend redirected here (or to login.html) with ?error=... when Google auth failed
  window.location.href = `login.html?error=${encodeURIComponent(errorMessage)}`;
} else {
  const accessToken = params.get("accessToken");
  const refreshToken = params.get("refreshToken");
  const accessTokenExpiration = params.get("expiration");

  if (accessToken && refreshToken) {
    clearUserInfo();
    try { sessionStorage.removeItem("mk_site_user"); } catch (_) {}
    saveTokens({ accessToken, accessTokenExpiration, refreshToken });
    window.location.href = "../site/index.html";
  } else {
    // Tokens missing/malformed — send the user back to login with a clear message
    window.location.href = "login.html?error=" + encodeURIComponent("Google sign-in didn't complete. Please try again.");
  }
}
