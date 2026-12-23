/**
 * dashboard/js/coupons/coupons-api.js
 * ------------------------------------------------------
 * API communication for Coupon management.
 * All calls authenticated via authFetch.
 * ------------------------------------------------------
 */

import { authFetch } from "../../../shared/js/api-core.js";

export async function fetchAllCoupons() {
  return authFetch("/api/Coupon/all-coupons");
}

export async function fetchActiveCoupons() {
  return authFetch("/api/Coupon/active-coupons");
}

export async function fetchCouponDetails(couponId) {
  return authFetch(`/api/Coupon/${couponId}`);
}

export async function createCoupon(payload) {
  return authFetch("/api/Coupon/create-coupon", {
    method: "POST",
    body: payload,
  });
}

export async function updateCoupon(couponId, payload) {
  return authFetch(`/api/Coupon/${couponId}`, {
    method: "PUT",
    body: payload,
  });
}

export async function deleteCoupon(couponId) {
  return authFetch(`/api/Coupon/${couponId}`, {
    method: "DELETE",
  });
}

export async function assignCouponToUser(couponId, userId) {
  return authFetch(`/api/Coupon/${couponId}/assign-to-user/${userId}`, {
    method: "POST",
  });
}
