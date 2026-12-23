/**
 * dashboard/js/customers/customers-api.js
 * ------------------------------------------------------
 * API communication for Customer management.
 * All calls are authenticated via authFetch.
 * ------------------------------------------------------
 */

import { authFetch } from "../../../shared/js/api-core.js";

export async function fetchAllOrdersForCustomers(pageSize = 100) {
  return authFetch(`/api/Order/all-orders?PageSize=${pageSize}&PageIndex=1`);
}

export async function fetchAllFanRequestsForCustomers(pageSize = 100) {
  return authFetch(`/api/FanRequests/all-requests?PageSize=${pageSize}&PageIndex=1`);
}

export async function fetchCustomerById(userId) {
  return authFetch(`/api/management/User/${userId}`);
}

export async function fetchCustomerAddresses(userId) {
  return authFetch(`/api/management/User/user-addresses/${userId}`);
}

export async function banCustomer(userId, reason) {
  return authFetch(`/api/management/User/ban/${userId}`, {
    method: "PUT",
    body: { reason },
  });
}

export async function unbanCustomer(userId) {
  return authFetch(`/api/management/User/unban/${userId}`, {
    method: "PUT",
  });
}

export async function changeCustomerState(userId, newState) {
  return authFetch("/api/management/User/change-user-state", {
    method: "PUT",
    body: {
      userId,
      userNewState: Number(newState),
    },
  });
}

export async function deleteCustomer(userId) {
  return authFetch(`/api/management/User/delete-user/${userId}`, {
    method: "DELETE",
  });
}

export async function fetchAllCoupons() {
  return authFetch("/api/Coupon/all-coupons");
}

export async function fetchActiveCoupons() {
  return authFetch("/api/Coupon/active-coupons");
}

export async function assignCouponToUser(couponId, userId) {
  return authFetch(`/api/Coupon/${couponId}/assign-to-user/${userId}`, {
    method: "POST",
  });
}
