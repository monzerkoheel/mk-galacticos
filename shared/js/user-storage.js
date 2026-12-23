/**
 * shared/js/user-storage.js
 * ------------------------------------------------------
 * Holds the basic user info returned by GET /api/UserInformation/simple-user
 * (userName, userRole, userImage). Saved once the site confirms the logged-in
 * person has a staff role (not "Customer"), and read by the dashboard.
 * ------------------------------------------------------
 */

const USER_INFO_KEY = "mk_user_info";

export function saveUserInfo({ userName, userRole, userImage }) {
  localStorage.setItem(USER_INFO_KEY, JSON.stringify({ userName, userRole, userImage }));
}

export function getUserInfo() {
  try {
    return JSON.parse(localStorage.getItem(USER_INFO_KEY));
  } catch (_) {
    return null;
  }
}

export function clearUserInfo() {
  localStorage.removeItem(USER_INFO_KEY);
}
