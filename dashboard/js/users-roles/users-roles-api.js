/**
 * dashboard/js/users-roles/users-roles-api.js
 * ------------------------------------------------------
 * API communication for Staff Users & Role management.
 * All calls are authenticated via authFetch.
 * ------------------------------------------------------
 */

import { authFetch } from "../../../shared/js/api-core.js";

export async function fetchManagementUsers(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  if (params.search) q.append("Search", params.search);
  if (params.role) q.append("Role", params.role);
  if (params.status !== undefined && params.status !== "") q.append("Status", params.status);

  return authFetch(`/api/management/User/management-users?${q.toString()}`);
}

export async function fetchRoles() {
  return authFetch("/api/management/User/roles");
}

export async function createManagementUser(payload) {
  return authFetch("/api/management/User/create-management-user", {
    method: "POST",
    body: payload,
  });
}

export async function changeUserRole(userId, newRole) {
  return authFetch("/api/management/User/change-user-role", {
    method: "PUT",
    body: { userId, newRole },
  });
}

export async function changeUserState(userId, userNewState) {
  return authFetch("/api/management/User/change-user-state", {
    method: "PUT",
    body: { userId, userNewState: Number(userNewState) },
  });
}

export async function deleteManagementUser(userId) {
  return authFetch(`/api/management/User/delete-user/${userId}`, {
    method: "DELETE",
  });
}
