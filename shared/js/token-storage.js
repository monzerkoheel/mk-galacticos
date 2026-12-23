/**
 * shared/js/token-storage.js
 * ------------------------------------------------------
 * One place that knows HOW/WHERE tokens are stored.
 * auth.js writes here after a successful login.
 * dashboard-api.js (and later, a refresh flow) reads from here.
 * ------------------------------------------------------
 */

const ACCESS_TOKEN_KEY = "mk_access_token";
const ACCESS_TOKEN_EXP_KEY = "mk_access_token_expiration";
const REFRESH_TOKEN_KEY = "mk_refresh_token";

export function saveTokens({ accessToken, accessTokenExpiration, refreshToken }) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(ACCESS_TOKEN_EXP_KEY, accessTokenExpiration);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getAccessTokenExpiration() {
  return localStorage.getItem(ACCESS_TOKEN_EXP_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function isLoggedIn() {
  return !!(getAccessToken() || getRefreshToken());
}

export function isAccessTokenExpired() {
  const expStr = getAccessTokenExpiration();
  if (!expStr) return false;
  const expDate = new Date(expStr).getTime();
  if (isNaN(expDate)) return false;
  // Consider expired if within 30 seconds of expiration
  return Date.now() >= expDate - 30000;
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(ACCESS_TOKEN_EXP_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}
