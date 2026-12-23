/**
 * dashboard/js/guard.js
 * ------------------------------------------------------
 * Call guardPage("<page key>") first thing in every dashboard page script:
 *     if (guardPage("products")) start();
 *  - not signed in / a plain "Customer"  -> back to the public site
 *  - signed in but this role can't open this page -> the first page they CAN open
 * (The API enforces roles too — this just avoids landing on a dead page.)
 * ------------------------------------------------------
 */

import { getAccessToken, getRefreshToken } from "../../shared/js/token-storage.js";
import { getUserInfo, saveUserInfo, clearUserInfo } from "../../shared/js/user-storage.js";
import { authFetch } from "../../shared/js/api-core.js";
import { camelizeKeys } from "../../shared/js/case.js";
import { canAccessPage, firstAllowedPage, pageHref } from "./permissions.js";

export const SITE_HOME = new URL("../../site/index.html", import.meta.url).href;

function extractRole(user) {
  if (!user || !user.userRole) return "";
  return Array.isArray(user.userRole) ? String(user.userRole[0] || "") : String(user.userRole);
}

export function guardPage(pageKey) {
  const user = getUserInfo();
  const role = extractRole(user);
  const signedIn = Boolean(getAccessToken() && role && role.trim().toLowerCase() !== "customer");

  if (!signedIn) {
    document.documentElement.style.display = "none";
    window.location.replace(SITE_HOME);
    return false;
  }
  if (!canAccessPage(role, pageKey)) {
    document.documentElement.style.display = "none";
    const fallback = firstAllowedPage(role);
    window.location.replace(fallback ? pageHref(fallback) : SITE_HOME);
    return false;
  }
  document.documentElement.classList.remove("guard-checking");
  document.documentElement.style.visibility = "";
  return true;
}

/**
 * Async guard for dashboard entry: if tokens exist but mk_user_info was missing or access token needed refresh,
 * hydrate user info from /api/UserInformation/simple-user before running guardPage().
 */
export async function ensureGuardPage(pageKey) {
  const existing = getUserInfo();
  const hasToken = Boolean(getAccessToken());
  if (!hasToken || !extractRole(existing)) {
    if (getAccessToken() || getRefreshToken()) {
      try {
        const res = await authFetch("/api/UserInformation/simple-user", { lang: "en" });
        const payload = camelizeKeys(res?.data);
        if (res?.status === 200 && payload?.userRole) {
          const user = {
            userName: payload.userName,
            userRole: payload.userRole,
            userImage: payload.userImage,
          };
          const role = extractRole(user);
          if (role && role.trim().toLowerCase() !== "customer") {
            saveUserInfo(user);
          } else {
            clearUserInfo();
          }
        }
      } catch (_) {}
    }
  }
  return guardPage(pageKey);
}
