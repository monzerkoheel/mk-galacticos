/**
 * site/js/site-api.js
 * ------------------------------------------------------
 * Unified API client for MK Galácticos Customer Portal.
 * All calls automatically use BASE_URL and active Accept-Language header.
 * ------------------------------------------------------
 */

import { apiFetch } from "../../shared/js/api-core.js";
import { getAccessToken } from "../../shared/js/token-storage.js";

/**
 * Authenticated fetch helper for customer actions
 */
export async function customerFetch(endpoint, options = {}) {
  const token = getAccessToken();
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return apiFetch(endpoint, { ...options, headers });
}

/* ==========================================================
   Products Catalog
   ========================================================== */
export async function fetchProducts(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  if (params.search) q.append("Search", params.search);

  if (params.collectionIds && params.collectionIds.length) {
    params.collectionIds.forEach(id => {
      if (id) q.append("CollectionIds", id);
    });
  } else if (params.collectionId) {
    q.append("CollectionIds", params.collectionId);
  }

  if (params.gender) {
    q.append("Gender", params.gender);
  }

  if (params.productSizes && params.productSizes.length) {
    params.productSizes.forEach(sz => {
      if (sz) q.append("ProductSizes", sz);
    });
  }

  if (params.minPrice != null && params.minPrice !== "") {
    q.append("MinPrice", params.minPrice);
  }
  if (params.maxPrice != null && params.maxPrice !== "") {
    q.append("MaxPrice", params.maxPrice);
  }

  if (params.sort === "price-asc") {
    q.append("Sort", "Price");
  } else if (params.sort === "price-desc") {
    q.append("DesSort", "Price");
  } else if (params.sort === "oldest") {
    q.append("Sort", "Id");
  } else {
    q.append("DesSort", "Id");
  }

  const query = q.toString() ? `?${q.toString()}` : "";
  return apiFetch(`/api/Products/active-products${query}`);
}

export async function fetchFeaturedProducts(count = 4) {
  return apiFetch(`/api/Products/featured-products/${count}`);
}

export async function fetchProductById(id) {
  return apiFetch(`/api/Products/active-product/${id}`);
}

export async function fetchProductReviews(productId) {
  return apiFetch(`/api/Products/reviews/${productId}`);
}

export async function rateProduct(productId, rating) {
  return customerFetch(`/api/Products/${productId}/rate`, {
    method: "POST",
    body: { rating },
  });
}

export async function addProductReview(payload) {
  if (payload.productId && payload.rating) {
    return rateProduct(payload.productId, payload.rating);
  }
  return customerFetch(`/api/Products/${payload.productId}/rate`, {
    method: "POST",
    body: payload,
  });
}

/* ==========================================================
   Collections
   ========================================================== */
export async function fetchCollections(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  if (params.search) q.append("Search", params.search);

  const query = q.toString() ? `?${q.toString()}` : "";
  return apiFetch(`/api/Collections${query}`);
}

export async function fetchCollectionById(id) {
  return apiFetch(`/api/Collections/${id}`);
}

export async function fetchWomenCollection(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  const query = q.toString() ? `?${q.toString()}` : "";
  return apiFetch(`/api/Collections/women${query}`);
}


/* ==========================================================
   Legend Cards
   ========================================================== */
export async function fetchLegendCards() {
  return apiFetch("/api/LegendCard/all");
}

export async function fetchLegendCardById(id) {
  return apiFetch(`/api/LegendCard/${id}`);
}

/* ==========================================================
   Fan Requests (Design Hub)
   ========================================================== */
export async function fetchFanRequests(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  if (params.search) q.append("Search", params.search);
  if (params.status) q.append("Status", params.status);
  if (params.sort) q.append("Sort", params.sort);

  const query = q.toString() ? `?${q.toString()}` : "";
  return customerFetch(`/api/FanRequests/public-requests${query}`);
}

export async function fetchMyFanRequests(params = {}) {
  const q = new URLSearchParams();
  if (params.pageIndex) q.append("PageIndex", params.pageIndex);
  if (params.pageSize) q.append("PageSize", params.pageSize);
  const query = q.toString() ? `?${q.toString()}` : "";
  return customerFetch(`/api/FanRequests/my-requests${query}`);
}

export async function submitFanDesign(formData) {
  return customerFetch("/api/FanRequests", {
    method: "POST",
    body: formData,
  });
}

export async function voteFanDesign(requestId) {
  return customerFetch(`/api/FanRequests/${requestId}/like`, {
    method: "POST",
  });
}

export async function unvoteFanDesign(requestId) {
  return customerFetch(`/api/FanRequests/${requestId}/like`, {
    method: "DELETE",
  });
}

/* ==========================================================
   Cart, Wishlist & Profile (UserInformation)
   ========================================================== */
export async function getSimpleUser() {
  return customerFetch("/api/UserInformation/simple-user");
}

export async function fetchCustomerProfile() {
  return customerFetch("/api/UserInformation/profile");
}

export async function fetchCustomerOrders(page = 1, pageSize = 10) {
  return customerFetch(`/api/UserInformation/user-orders?pageIndex=${page}&pageSize=${pageSize}`);
}

export async function fetchCustomerCart() {
  return customerFetch("/api/UserInformation/user-cart");
}

export async function fetchCustomerWishlist() {
  return customerFetch("/api/UserInformation/user-wish-list");
}

export async function fetchLoyaltyPoints(page = 1, pageSize = 10) {
  return customerFetch(`/api/UserInformation/user-loyalty-points-transactions?pageIndex=${page}&pageSize=${pageSize}`);
}

export async function fetchCustomerAddresses() {
  return customerFetch("/api/UserInformation/user-addresses");
}

/* ==========================================================
   Shipping, Payment & Checkout
   ========================================================== */
export async function fetchActiveShippingMethods() {
  return apiFetch("/api/ShippingMethod/all-active");
}

export async function fetchAvailablePaymentMethods() {
  return apiFetch("/api/PaymentMethods");
}

export async function placeOrder(orderPayload) {
  return customerFetch("/api/Order", {
    method: "POST",
    body: orderPayload,
  });
}

/* ==========================================================
   Support & Inquiries
   ========================================================== */
export async function sendSupportMessage(dto) {
  return apiFetch("/api/SupportMessages", {
    method: "POST",
    body: dto,
  });
}
