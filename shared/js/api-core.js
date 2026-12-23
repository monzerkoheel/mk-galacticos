/**
 * shared/js/api-core.js
 * ------------------------------------------------------
 * Single source of truth for talking to the backend.
 * Every other JS file (auth-api.js, site api.js, dashboard-api.js)
 * imports BASE_URL / apiFetch from here instead of hardcoding urls.
 *
 * NOTE: BASE_URL is a plain variable on purpose — it WILL change
 * once the real API is deployed. Only this one line needs editing.
 * ------------------------------------------------------
 */

export const BASE_URL = "https://localhost:7228"; // TODO: replace with real baseUrl

import { getLanguage, getClientMessage } from "./language.js";
import { getAccessToken, getRefreshToken, isAccessTokenExpired, saveTokens, clearTokens } from "./token-storage.js";

/**
 * Thin wrapper around fetch that:
 *  - prefixes every call with BASE_URL
 *  - sets JSON headers automatically when a body is passed
 *  - always returns { ok, status, data } so callers never need try/catch
 *    just to read a status code.
 *
 * @param {string} endpoint - e.g. "/api/Account/login"
 * @param {object} [options]
 * @param {"GET"|"POST"|"PUT"|"DELETE"} [options.method="GET"]
 * @param {object} [options.body] - will be JSON.stringify'd
 * @param {object} [options.headers] - extra headers (e.g. Authorization)
 */
export async function apiFetch(endpoint, options = {}) {
  const { method = "GET", body, headers = {}, lang } = options;

  const finalHeaders = { ...headers };
  finalHeaders["Accept-Language"] = lang || getLanguage();
  let finalBody;

  if (body !== undefined) {
    if (body instanceof FormData) {
      finalBody = body; // multipart: the browser sets Content-Type + boundary itself
    } else {
      finalHeaders["Content-Type"] = "application/json";
      finalBody = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: finalHeaders,
      body: finalBody,
    });
  } catch (networkErr) {
    // Network failure (server down, CORS, no internet, etc.)
    return {
      ok: false,
      status: 0,
      data: { message: getClientMessage("networkError") },
    };
  }

  let data = null;
  try {
    data = await response.json();
  } catch (_) {
    // some endpoints may return no body (e.g. 204) — that's fine
  }

  return { ok: response.ok, status: response.status, data };
}

/**
 * Our fixed rule across the whole app: any status other than 200
 * shows this message to the user in red. Backend response bodies
 * have been inconsistent about casing (message vs Message), so we
 * check every variant here once instead of repeating it everywhere.
 */
export function extractErrorMessage(data, fallback) {
  return (
    data?.message ||
    data?.Message ||
    data?.title ||
    data?.Title ||
    fallback
  );
}

/* ==========================================================
   Authenticated requests + automatic refresh-token handling.
   Any page that needs to call a protected endpoint (site,
   dashboard) should use authFetch() instead of apiFetch().
   ========================================================== */

// NOTE: this assumes the project is served from the domain root
// (e.g. Live Server pointed at the project folder). If it's ever
// deployed under a subpath, update this one constant.
const LOGIN_PAGE_PATH = "/auth/login.html";

let refreshPromise = null; // de-dupes concurrent refresh attempts across parallel requests

function redirectToLoginExpired() {
  clearTokens();
  const message = getClientMessage("sessionExpired");
  window.location.href = `${LOGIN_PAGE_PATH}?error=${encodeURIComponent(message)}`;
}

/**
 * POST /api/Account/refresh-token
 * Returns true if a new access token was obtained and saved,
 * false if the refresh failed.
 *
 * @param {boolean} [quiet=false] - if true, doesn't redirect to login (for public site)
 */
export function refreshAccessToken(quiet = false) {
  if (refreshPromise) return refreshPromise; // a refresh is already in flight — reuse it

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      if (!quiet) redirectToLoginExpired();
      return false;
    }

    const { ok, status, data } = await apiFetch("/api/Account/refresh-token", {
      method: "POST",
      body: { refreshToken },
    });

    if (!ok || status !== 200 || !data?.accessToken) {
      // Only wipe session if the refresh token is genuinely invalid or expired (400 / 401).
      // Do NOT log the user out on network glitches or server restarts (status === 0).
      if (status === 400 || status === 401) {
        if (!quiet) redirectToLoginExpired();
        else clearTokens();
      }
      return false;
    }

    saveTokens({
      accessToken: data.accessToken,
      accessTokenExpiration: data.accessTokenExpiration,
      refreshToken: data.refreshToken,
    });
    return true;
  })();

  return refreshPromise.finally(() => {
    refreshPromise = null;
  });
}

/**
 * Same as apiFetch, but:
 *  - attaches "Authorization: Bearer <accessToken>" automatically
 *  - proactively refreshes if token is expired or about to expire
 *  - on a 401, checks if a peer call refreshed the token or refreshes once
 *  - if the refresh itself fails, the user is redirected to login
 */
export async function authFetch(endpoint, options = {}) {
  // Proactive check: refresh before sending if token is already expired
  if (isAccessTokenExpired()) {
    await refreshAccessToken(false);
  }

  const withAuthHeaders = (opts) => ({
    ...opts,
    headers: { ...(opts.headers || {}), Authorization: `Bearer ${getAccessToken()}` },
  });

  const tokenBefore = getAccessToken();
  let result = await apiFetch(endpoint, withAuthHeaders(options));

  if (result.status === 401) {
    const tokenAfter = getAccessToken();
    if (tokenAfter && tokenAfter !== tokenBefore) {
      result = await apiFetch(endpoint, withAuthHeaders(options));
      if (result.status !== 401) return result;
    }

    const refreshed = await refreshAccessToken(false);
    if (!refreshed) return result; // already redirecting to login
    result = await apiFetch(endpoint, withAuthHeaders(options));
  }

  return result;
}
