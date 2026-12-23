/**
 * dashboard/js/notifications/notifications-api.js
 * ------------------------------------------------------
 * API communication for Notifications & Customer Support Messages.
 * All calls authenticated via authFetch.
 * ------------------------------------------------------
 */

import { authFetch } from "../../../shared/js/api-core.js";

export async function fetchSupportMessages(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  if (params.search) q.append("Search", params.search);
  if (params.isHandled !== undefined && params.isHandled !== "") q.append("IsHandled", params.isHandled);

  return authFetch(`/api/SupportMessages?${q.toString()}`);
}

export async function fetchSupportMessageById(id) {
  return authFetch(`/api/SupportMessages/${id}`);
}

export async function toggleMessageHandled(id, isHandled) {
  return authFetch(`/api/SupportMessages/${id}/handled`, {
    method: "PATCH",
    body: { isHandled },
  });
}

export async function replyToSupportMessage(id, reply) {
  return authFetch(`/api/SupportMessages/${id}/reply`, {
    method: "POST",
    body: { reply },
  });
}
