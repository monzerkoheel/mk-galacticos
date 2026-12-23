/**
 * dashboard/js/fan-requests/fan-requests-api.js
 * ------------------------------------------------------
 * API communication for Fan Requests management.
 * All calls are authenticated via authFetch.
 * ------------------------------------------------------
 */

import { authFetch } from "../../../shared/js/api-core.js";

export async function fetchAllFanRequests(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  if (params.search) q.append("Search", params.search);
  if (params.status !== undefined && params.status !== "") q.append("Status", params.status);
  if (params.sort !== undefined) q.append("Sort", params.sort);

  return authFetch(`/api/FanRequests/all-requests?${q.toString()}`);
}

export async function fetchFanRequestDetails(id) {
  return authFetch(`/api/FanRequests/${id}`);
}

export async function changeFanRequestStatus(id, newStatus, rejectedReason = null) {
  return authFetch(`/api/FanRequests/${id}/status`, {
    method: "PATCH",
    body: {
      newStatus: Number(newStatus),
      rejectedReason,
    },
  });
}

export async function deleteFanRequest(id) {
  return authFetch(`/api/FanRequests/${id}`, {
    method: "DELETE",
  });
}

export async function fetchFanRequestAudit(id, page = 1, pageSize = 10) {
  return authFetch(`/api/FanRequests/${id}/audit-logs?pageIndex=${page}&pageSize=${pageSize}`);
}
