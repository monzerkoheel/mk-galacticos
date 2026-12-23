/**
 * site/js/core/api.js
 * ------------------------------------------------------
 * Every API call the public website makes.
 *  - Public calls use apiFetch: it adds Accept-Language from the chosen
 *    language, so names / descriptions / messages come back translated.
 *  - Calls that need the person to be signed in use softAuthFetch: it adds
 *    the token and, on a 401, quietly tries the refresh token ONCE. If that
 *    fails it just signs the visitor out locally — it never throws them to
 *    the login page by itself (a public page must stay public).
 * ------------------------------------------------------
 */

import { apiFetch, refreshAccessToken } from "../../../shared/js/api-core.js";
import { getAccessToken, getRefreshToken, isAccessTokenExpired, clearTokens } from "../../../shared/js/token-storage.js";
import { camelizeKeys } from "../../../shared/js/case.js";

const clean = (result) => ({ ...result, data: camelizeKeys(result.data) });

/* ---------- public ---------- */
export const publicFetch = async (endpoint, options) => clean(await apiFetch(endpoint, options));

/** GET /api/Products/featured-products/{count} -> [{ id, name, mainImageUrl, price, salePrice, ... }] */
export const getFeaturedProducts = (count) => publicFetch(`/api/Products/featured-products/${count}`);

/** GET /api/Collections -> active collections [{ id, slug, imageUrl, name, description }] */
export const getActiveCollections = () => publicFetch("/api/Collections");

/** GET /api/PaymentMethods -> IReadOnlyList<PaymentMethodDto> */
export const getAvailablePaymentMethods = () => publicFetch("/api/PaymentMethods");

/** POST /api/SupportMessages -> OperationResultModel { isSuccess, message } */
export const sendSupportMessage = (data) =>
  publicFetch("/api/SupportMessages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

/* ---------- signed-in ---------- */
export async function softAuthFetch(endpoint, options = {}) {
  // 1. Proactive check: if token is expired or expiring within 30s, refresh quietly first
  if (isAccessTokenExpired()) {
    await refreshAccessToken(true);
  }

  const withToken = () => ({
    ...options,
    headers: { ...(options.headers || {}), Authorization: `Bearer ${getAccessToken()}` },
  });

  const tokenBefore = getAccessToken();
  let result = await apiFetch(endpoint, withToken());

  // 2. Reactive check: on 401, check if peer request already refreshed token, or refresh now
  if (result.status === 401) {
    const tokenAfter = getAccessToken();
    if (tokenAfter && tokenAfter !== tokenBefore) {
      result = await apiFetch(endpoint, withToken());
      if (result.status !== 401) return clean(result);
    }

    const refreshed = await refreshAccessToken(true);
    if (refreshed) {
      result = await apiFetch(endpoint, withToken());
    }
  }

  return clean(result);
}

/** GET /api/UserInformation/simple-user -> { userName, userRole, userImage } */
export const getSimpleUser = () => softAuthFetch("/api/UserInformation/simple-user");

/** GET /api/UserInformation/user-cart -> IReadOnlyList<CartItemDto> */
export const fetchCart = () => softAuthFetch("/api/UserInformation/user-cart");

/** POST /api/Products/cart-item */
export const addCartItem = (payload) => softAuthFetch("/api/Products/cart-item", { method: "POST", body: payload });

/** PUT /api/Products/cart-item/{id}/quantity */
export const updateCartItemQuantity = (id, quantity) =>
  softAuthFetch(`/api/Products/cart-item/${id}/quantity`, { method: "PUT", body: { quantity } });

/** DELETE /api/Products/cart-item/{id} */
export const removeCartItem = (id) => softAuthFetch(`/api/Products/cart-item/${id}`, { method: "DELETE" });

/** GET /api/UserInformation/user-coupons -> PaginationModel<UserCouponDto> */
export const fetchUserCoupons = (params = {}) => {
  const q = new URLSearchParams();
  if (params.isUsed !== undefined && params.isUsed !== null) q.append("IsUsed", params.isUsed);
  if (params.isExpired !== undefined && params.isExpired !== null) q.append("IsExpired", params.isExpired);
  if (params.couponType !== undefined && params.couponType !== null && params.couponType !== "") {
    q.append("CouponType", params.couponType);
  }
  if (params.sortBy) q.append("SortBy", params.sortBy);
  if (params.sortDescending !== undefined) q.append("SortDescending", params.sortDescending);
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  const query = q.toString() ? `?${q.toString()}` : "";
  return softAuthFetch(`/api/UserInformation/user-coupons${query}`);
};

export const fetchActiveCoupons = () => publicFetch("/api/Coupon/active-coupons");

export const redeemCouponById = (couponId) =>
  softAuthFetch(`/api/Coupon/${encodeURIComponent(couponId)}/assign-user-coupon`, { method: "POST" });

/** POST/DELETE /api/Products/wish-list/{id} */
export const addToWishlist = (id) => softAuthFetch(`/api/Products/wish-list/${id}`, { method: "POST" });
export const removeFromWishlist = (id) => softAuthFetch(`/api/Products/wish-list/${id}`, { method: "DELETE" });
export const fetchWishlist = () => softAuthFetch("/api/UserInformation/user-wish-list");

/** Checkout & Addresses */
export const fetchUserAddresses = () => softAuthFetch("/api/UserInformation/user-addresses");
export const createUserAddress = (payload) =>
  softAuthFetch("/api/UserInformation/create-address", { method: "POST", body: payload });
export const fetchCountries = () => publicFetch("/api/UserInformation/countries");
export const fetchCountryGovernorates = (countryId) =>
  publicFetch(`/api/UserInformation/country-governorates/${countryId}`);
export const fetchShippingMethods = () => publicFetch("/api/ShippingMethod/all-active");
export const fetchLegendCards = () => publicFetch("/api/LegendCard/all-active");
export const checkoutOrder = (payload) =>
  softAuthFetch("/api/Order/checkout", { method: "POST", body: payload });

export const fetchOrderById = (orderId) =>
  softAuthFetch(`/api/Order/${encodeURIComponent(orderId)}`);

export const fetchUserOrders = ({ page = 1, pageSize = 20 } = {}) =>
  softAuthFetch(`/api/UserInformation/user-orders?PageIndex=${page}&PageSize=${pageSize}`);

export const cancelOrder = (orderId) =>
  softAuthFetch(`/api/Order/${encodeURIComponent(orderId)}/cancel`, { method: "POST" });

export const requestOrderInvoice = (orderId) =>
  softAuthFetch(`/api/Order/${encodeURIComponent(orderId)}/invoice`);

/** Account & Profile */
export const fetchUserProfile = () => softAuthFetch("/api/UserInformation/profile");

export const editUserProfile = (payload) =>
  softAuthFetch("/api/UserInformation/edit-profile", { method: "PUT", body: payload });

export const uploadUserImage = (formData) =>
  softAuthFetch("/api/UserInformation/upload-user-image", { method: "PUT", body: formData });

export const deleteUserImage = () =>
  softAuthFetch("/api/UserInformation/delete-user-image", { method: "DELETE" });

export const editUserAddress = (payload) =>
  softAuthFetch("/api/UserInformation/edit-address", { method: "PUT", body: payload });

export const deleteUserAddress = (addressId) =>
  softAuthFetch(`/api/UserInformation/delete-address/${encodeURIComponent(addressId)}`, { method: "DELETE" });

export const fetchUserLoyaltyTransactions = ({ page = 1, pageSize = 10, type = "" } = {}) => {
  const q = new URLSearchParams({ PageIndex: page, PageSize: pageSize });
  if (type) q.append("Type", type);
  return softAuthFetch(`/api/UserInformation/user-loyalty-points-transactions?${q.toString()}`);
};

export const fetchMyFanRequests = ({ page = 1, pageSize = 5 } = {}) =>
  softAuthFetch(`/api/FanRequests/my-requests?PageIndex=${page}&PageSize=${pageSize}`);

export const changePasswordRequest = (payload) =>
  softAuthFetch("/api/Account/change-password", { method: "PUT", body: payload });

export const deleteAccountRequest = (payload) =>
  softAuthFetch("/api/Account/delete-account", { method: "DELETE", body: payload });

/** POST /api/Account/logout (best effort; the caller clears local data either way) */
export const logoutRequest = () => softAuthFetch("/api/Account/logout", { method: "POST" });
