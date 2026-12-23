/**
 * dashboard/js/settings/settings-api.js
 * ------------------------------------------------------
 * API communication for Store Settings, Shipping Methods,
 * and Payment Methods.
 * ------------------------------------------------------
 */

import { authFetch } from "../../../shared/js/api-core.js";

/* ---------- Shipping Methods ---------- */
export async function fetchAllShippingMethods() {
  return authFetch("/api/ShippingMethod/all");
}

export async function fetchActiveShippingMethods() {
  return authFetch("/api/ShippingMethod/all-active");
}

export async function fetchShippingMethodById(id) {
  return authFetch(`/api/ShippingMethod/${id}`);
}

export async function createShippingMethod(payload) {
  return authFetch("/api/ShippingMethod", {
    method: "POST",
    body: payload,
  });
}

export async function updateShippingMethod(id, payload) {
  return authFetch(`/api/ShippingMethod/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function deleteShippingMethod(id) {
  return authFetch(`/api/ShippingMethod/${id}`, {
    method: "DELETE",
  });
}

export async function fetchShippingMethodAudit(id, page = 1, pageSize = 10) {
  return authFetch(`/api/ShippingMethod/${id}/audit-logs?pageIndex=${page}&pageSize=${pageSize}`);
}

/* ---------- Payment Methods ---------- */
export async function fetchAllPaymentMethods() {
  return authFetch("/api/PaymentMethods/all");
}

export async function fetchAvailablePaymentMethods() {
  return authFetch("/api/PaymentMethods");
}

export async function fetchPaymentMethodById(id) {
  return authFetch(`/api/PaymentMethods/${id}`);
}

export async function createPaymentMethod(formData) {
  return authFetch("/api/PaymentMethods", {
    method: "POST",
    body: formData,
  });
}

export async function updatePaymentMethod(id, formData) {
  return authFetch(`/api/PaymentMethods/${id}`, {
    method: "PATCH",
    body: formData,
  });
}

export async function deletePaymentMethod(id) {
  return authFetch(`/api/PaymentMethods/${id}`, {
    method: "DELETE",
  });
}

export async function fetchPaymentMethodAudit(id, page = 1, pageSize = 10) {
  return authFetch(`/api/PaymentMethods/${id}/audit-logs?pageIndex=${page}&pageSize=${pageSize}`);
}

/* ---------- Admin Profile & Security ---------- */
export async function fetchUserProfile() {
  return authFetch("/api/UserInformation/profile");
}

export async function updateUserProfile(payload) {
  return authFetch("/api/UserInformation/edit-profile", {
    method: "PUT",
    body: payload,
  });
}

export async function changeUserPassword(payload) {
  return authFetch("/api/Account/change-password", {
    method: "PUT",
    body: payload,
  });
}

