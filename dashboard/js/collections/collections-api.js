/**
 * dashboard/js/collections/collections-api.js
 * ------------------------------------------------------
 * Every call to CollectionsController that the dashboard uses.
 * (Response helpers — unwrap/pageOf/succeeded/messageOf/detailsOf — are shared
 *  with the products section.)
 * ------------------------------------------------------
 */

import { request } from "../dashboard-api.js";

export { unwrap, pageOf, succeeded, messageOf, detailsOf } from "../products/products-api.js";

/** GET /api/Collections/all — EVERY collection, already sorted by DisplayOrder (no paging, no filters). */
export const getCollections = () => request("/api/Collections/all");

/** GET /api/Collections/{id} — details incl. all translations. */
export const getCollection = (id) => request(`/api/Collections/${id}`);

/** POST /api/Collections  (multipart) */
export const createCollection = (formData) => request("/api/Collections", { method: "POST", body: formData });

/** PUT /api/Collections/{id}  (multipart, only the fields that changed) */
export const editCollection = (id, formData) => request(`/api/Collections/${id}`, { method: "PUT", body: formData });

/** DELETE /api/Collections/{id} */
export const deleteCollection = (id) => request(`/api/Collections/${id}`, { method: "DELETE" });
