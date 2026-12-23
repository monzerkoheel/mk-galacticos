/**
 * dashboard/js/orders/orders-api.js
 * ------------------------------------------------------
 * Every call to OrderController that the dashboard uses:
 *   - GetAllOrdersAsync      GET /api/Order/all-orders
 *   - GetOrderDetailsAsync   GET /api/Order/{orderId}/details
 *   - ChangeOrderStateAsync  PUT /api/Order/{orderId}/change-state
 *   - CancelOrderAsync       POST /api/Order/{orderId}/cancel
 *   - SendOrderInvoiceToUserAsync GET /api/Order/{orderId}/invoice
 *   - GetOrderAuditLogsAsync GET /api/Order/{orderId}/audit-logs
 * ------------------------------------------------------
 */

import { request } from "../dashboard-api.js";

export { unwrap, pageOf, succeeded, messageOf, detailsOf } from "../products/products-api.js";

/**
 * GET /api/Order/all-orders
 * @param {object} params
 * @param {string} [params.status] - "Pending" | "Processing" | "Shipped" | "Delivered" | "Cancelled" | "NotReceived" | "ReFunded"
 * @param {string} [params.search] - OrderNumber or customer
 * @param {boolean} [params.sortByPrice]
 * @param {boolean} [params.sortByPriceDes]
 * @param {number} [params.pageIndex=1]
 * @param {number} [params.pageSize=10]
 */
export function getOrders({ status, search, sortByPrice, sortByPriceDes, pageIndex = 1, pageSize = 10 } = {}) {
  const qs = new URLSearchParams();
  if (status) qs.set("Status", status);
  if (search) qs.set("Search", search);
  if (sortByPrice === true || sortByPrice === "true") qs.set("SortByPrice", "true");
  if (sortByPriceDes === true || sortByPriceDes === "true") qs.set("SortByPriceDes", "true");
  qs.set("PageIndex", String(pageIndex));
  qs.set("PageSize", String(pageSize));
  return request(`/api/Order/all-orders?${qs.toString()}`);
}

/** GET /api/Order/{orderId}/details */
export const getOrderDetails = (orderId) => request(`/api/Order/${encodeURIComponent(orderId)}/details`);

/** PUT /api/Order/{orderId}/change-state */
export const changeOrderState = (orderId, newStatus) =>
  request(`/api/Order/${encodeURIComponent(orderId)}/change-state`, {
    method: "PUT",
    body: { newStatus },
  });

/** POST /api/Order/{orderId}/cancel */
export const cancelOrder = (orderId) =>
  request(`/api/Order/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
  });

/** GET /api/Order/{orderId}/invoice (triggers invoice generation / dispatch) */
export const sendOrderInvoice = (orderId) => request(`/api/Order/${encodeURIComponent(orderId)}/invoice`);

/** GET /api/Order/{orderId}/audit-logs */
export function getOrderAuditLogs(orderId, { pageIndex = 1, pageSize = 10 } = {}) {
  const qs = new URLSearchParams({ PageIndex: String(pageIndex), PageSize: String(pageSize) });
  return request(`/api/Order/${encodeURIComponent(orderId)}/audit-logs?${qs.toString()}`);
}

/** GET /api/LegendCard/all */
export const getAllLegendCards = () => request("/api/LegendCard/all");

/** GET /api/LegendCard/{cardId} */
export const getLegendCardById = (cardId) => request(`/api/LegendCard/${encodeURIComponent(cardId)}`);

/** GET /api/ShippingMethod/all-active */
export const getActiveShippingMethods = () => request("/api/ShippingMethod/all-active");

/** GET /api/PaymentMethods */
export const getAvailablePaymentMethods = () => request("/api/PaymentMethods");
