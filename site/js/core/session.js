/**
 * site/js/core/session.js
 * ------------------------------------------------------
 * "Who is looking at the site?" — signed in or not, and who.
 * Staff (any role except Customer) also get their info saved for the
 * dashboard, so the "Dashboard" link in the user menu just works.
 * ------------------------------------------------------
 */

import { getAccessToken, getRefreshToken, clearTokens } from "../../../shared/js/token-storage.js";
import { saveUserInfo, clearUserInfo } from "../../../shared/js/user-storage.js";
import { getSimpleUser, logoutRequest } from "./api.js";

const CACHE_KEY = "mk_site_user";

export const isSignedIn = () => Boolean(getAccessToken() || getRefreshToken());

export const isStaff = (user) => {
  if (!user || !user.userRole) return false;
  const role = user.userRole;
  if (Array.isArray(role)) {
    return role.some((r) => typeof r === "string" && r.trim().toLowerCase() !== "customer");
  }
  return typeof role === "string" && role.trim().toLowerCase() !== "customer";
};

function readCache() {
  try {
    return JSON.parse(sessionStorage.getItem(CACHE_KEY));
  } catch (_) {
    return null;
  }
}

/** The signed-in person, or null. Cached per browser tab so every page doesn't re-ask. */
export async function loadUser({ fresh = false } = {}) {
  if (!isSignedIn()) {
    sessionStorage.removeItem(CACHE_KEY);
    return null;
  }
  const cached = readCache();
  if (cached && !fresh) {
    if (isStaff(cached)) saveUserInfo(cached);
    else clearUserInfo();
    return cached;
  }

  const { status, data } = await getSimpleUser();
  if (status !== 200 || !data) {
    if (!isSignedIn()) clearUserInfo(); // tokens were dropped by a failed refresh
    return null;
  }

  const user = { userName: data.userName, userRole: data.userRole, userImage: data.userImage };
  sessionStorage.setItem(CACHE_KEY, JSON.stringify(user));
  if (isStaff(user)) saveUserInfo(user);
  else clearUserInfo();
  return user;
}

export async function signOut() {
  await logoutRequest();
  clearTokens();
  clearUserInfo();
  sessionStorage.removeItem(CACHE_KEY);
  try { localStorage.removeItem("mk_wishlist_ids"); } catch (_) {}
  window.location.reload();
}
