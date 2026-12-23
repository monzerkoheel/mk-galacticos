/**
 * dashboard/js/products/products-api.js
 * ------------------------------------------------------
 * Every call to ProductsController (+ the collections list) in one place.
 * Also turns the API's wrapper objects into plain data:
 *   unwrap(data)  -> the useful payload (handles { data: ... } style wrappers)
 *   pageOf(data)  -> { items, total, page, pageSize } for any paged/list answer
 * ------------------------------------------------------
 */

import { request } from "../dashboard-api.js";
import { extractErrorMessage } from "../../../shared/js/api-core.js";
import { QUERY } from "./products-config.js";

/* ---------- response helpers ---------- */

function tryParseJson(value) {
  if (typeof value !== "string") return value;
  const t = value.trim();
  if (t.startsWith("{") || t.startsWith("[")) {
    try {
      return JSON.parse(t);
    } catch (_) {
      /* not json */
    }
  }
  return value;
}

/** { isSuccess, message, data: X } -> X   (also copes with X arriving as a JSON string in `message`). */
export function unwrap(data) {
  if (data === null || data === undefined || Array.isArray(data) || typeof data !== "object") return data;
  if (
    data.totalCount !== undefined ||
    data.totalPages !== undefined ||
    data.totalItems !== undefined ||
    data.totalRecords !== undefined
  ) {
    return data;
  }
  for (const key of ["data", "result", "value", "payload"]) {
    if (data[key] !== undefined && data[key] !== null) return unwrap(tryParseJson(data[key]));
  }
  const fromMessage = tryParseJson(data.message);
  if (fromMessage && typeof fromMessage === "object") return unwrap(fromMessage);
  return data;
}

const firstDefined = (obj, keys) => keys.map((k) => obj?.[k]).find((v) => v !== undefined && v !== null);

/** Normalises "an array" or "a page object" into { items, total, page, pageSize }. */
export function pageOf(data) {
  const payload = unwrap(data);
  if (Array.isArray(payload)) return { items: payload, total: payload.length, page: 1, pageSize: payload.length };
  if (!payload || typeof payload !== "object") return { items: [], total: 0, page: 1, pageSize: 0 };

  let items = firstDefined(payload, ["items", "data", "products", "results", "list", "records"]);
  if (!Array.isArray(items)) items = Object.values(payload).find(Array.isArray) || [];

  const total = firstDefined(payload, ["totalCount", "total", "totalItems", "count", "totalRecords"]);
  return {
    items,
    total: Number.isFinite(Number(total)) ? Number(total) : items.length,
    page: Number(firstDefined(payload, ["pageIndex", "pageNumber", "page", "currentPage"])) || 1,
    pageSize: Number(firstDefined(payload, ["pageSize", "size"])) || items.length,
  };
}

function toQuery(params) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  });
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** A write worked when the status is 200 and the OperationResultModel (if any) says isSuccess. */
export function succeeded(result) {
  return result.status === 200 && result.data?.isSuccess !== false;
}

/** The message to show the person when something failed. */
export function messageOf(result, fallback) {
  return extractErrorMessage(result.data, fallback);
}

/**
 * The detail lines behind a 400: ASP.NET's validation errors
 * ({ errors: { "AvailableFor": ["The value 'Male' is not valid."] } }) or a plain list.
 */
export function detailsOf(result) {
  const errors = result.data?.errors;
  if (Array.isArray(errors)) return errors.map(String);
  if (errors && typeof errors === "object") {
    return Object.entries(errors).flatMap(([field, msgs]) => [].concat(msgs).map((m) => `${field.replace(/^\$\./, "")}: ${m}`));
  }
  return [];
}

/* ---------- list / read ---------- */

/** GET /api/Products/all-products */
export function getProducts({ search, collectionId, gender, printType, status, stockFilter, page = 1, pageSize = 8 } = {}) {
  return request(
    `/api/Products/all-products${toQuery({
      [QUERY.search]: search,
      [QUERY.collectionId]: collectionId,
      [QUERY.gender ?? "gender"]: gender,
      [QUERY.printType]: printType,
      [QUERY.status]: status,
      [QUERY.stockFilter ?? "stockFilter"]: stockFilter,
      [QUERY.pageIndex]: page,
      [QUERY.pageSize]: pageSize,
    })}`
  );
}

/** GET /api/Products/products-statistics */
export const getProductsStatistics = () => request("/api/Products/products-statistics");

/** GET /api/Products/{id} */
export const getProduct = (id) => request(`/api/Products/${id}`);

const paged = (id, tail, page, pageSize) =>
  request(`/api/Products/${id}/${tail}${toQuery({ [QUERY.pageIndex]: page, [QUERY.pageSize]: pageSize })}`);

export const getProductOrders = (id, page = 1, pageSize = 10) => paged(id, "orders", page, pageSize);
export const getProductRatings = (id, page = 1, pageSize = 10) => paged(id, "ratings", page, pageSize);
export const getProductAuditLogs = (id, page = 1, pageSize = 10) => paged(id, "audit-logs", page, pageSize);

/** Collections for the filter + the product's collection picker. Normalised to [{ id, name }]. */
export async function getCollectionOptions() {
  const result = await request("/api/Collections/all"); // Owner / Manager / Admin / Editor / Customer Support
  if (result.status !== 200) return { ...result, options: [] };
  const { items } = pageOf(result.data);
  const options = items
    .map((c) => ({ id: c.id ?? c.collectionId, name: c.name ?? c.title ?? c.collectionName }))
    .filter((c) => c.id !== undefined && c.name);
  return { ...result, options };
}

/* ---------- write ---------- */

/** POST /api/Products  (multipart) */
export const createProduct = (formData) => request("/api/Products", { method: "POST", body: formData });

/** PATCH /api/Products/{id}  — basic fields */
export const editProductBasic = (id, body) => request(`/api/Products/${id}`, { method: "PATCH", body });

/** PATCH /api/Products/{id}/design  (multipart) — slug, flags, translations, images */
export const editProductDesign = (id, formData) => request(`/api/Products/${id}/design`, { method: "PATCH", body: formData });

export const editProductCollections = (id, body) => request(`/api/Products/${id}/collections`, { method: "PATCH", body });
export const editProductPrints = (id, body) => request(`/api/Products/${id}/prints`, { method: "PATCH", body });
export const editProductStock = (id, body) => request(`/api/Products/${id}/stock`, { method: "PATCH", body });

/** DELETE /api/Products/{id} */
export const deleteProduct = (id) => request(`/api/Products/${id}`, { method: "DELETE" });
