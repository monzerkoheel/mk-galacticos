/**
 * dashboard/js/legend-cards/legend-cards-api.js
 * ------------------------------------------------------
 * API communication for Legend Cards management.
 * All calls are authenticated via authFetch.
 * ------------------------------------------------------
 */

import { authFetch } from "../../../shared/js/api-core.js";

export async function fetchLegendCards() {
  return authFetch("/api/LegendCard/all");
}

export async function fetchActiveLegendCards() {
  return authFetch("/api/LegendCard/all-active");
}

export async function fetchLegendCardById(cardId) {
  return authFetch(`/api/LegendCard/${cardId}`);
}

export async function createLegendCard(formData) {
  return authFetch("/api/LegendCard", {
    method: "POST",
    body: formData,
  });
}

export async function updateLegendCard(cardId, formData) {
  return authFetch(`/api/LegendCard/${cardId}`, {
    method: "PATCH",
    body: formData,
  });
}

export async function deleteLegendCard(cardId) {
  return authFetch(`/api/LegendCard/${cardId}`, {
    method: "DELETE",
  });
}

export async function fetchLegendCardAudit(cardId, pageIndex = 1, pageSize = 10) {
  return authFetch(`/api/LegendCard/${cardId}/audit-logs?pageIndex=${pageIndex}&pageSize=${pageSize}`);
}
