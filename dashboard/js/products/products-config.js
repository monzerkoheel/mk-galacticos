/**
 * dashboard/js/products/products-config.js
 * ------------------------------------------------------
 * EVERYTHING about the products API that I had to ASSUME lives here, so
 * fixing it later is a one-file edit:
 *   - the members of your C# enums (what the dropdowns offer / send)
 *   - the query-string names of ProductSpecPrams / PaginationRequest
 *   - the endpoint that lists collections
 * Values are sent exactly as written in `value`. Enums should be sent as
 * names, which needs JsonStringEnumConverter on the backend.
 * ------------------------------------------------------
 */

import { humanize } from "../format.js";

/* ---------- Enum members (TODO: confirm against your C# enums) ---------- */
export const ENUMS = {
  // ProductType (only "Jersey" is known from the DTOs)
  productType: [{ value: "Jersey", label: "Jersey" }],

  // ProductAvailability  ("AvailableFor" / the Gender column)
  availability: [
    { value: "Men", label: "Men" },
    { value: "Women", label: "Women" },
    { value: "Unisex", label: "Unisex" },
  ],

  // Visibility  (the Status column / Product Status card)
  visibility: [
    { value: "Active", label: "Active", hint: "Visible to all customers" },
    { value: "Inactive", label: "Inactive", hint: "Hidden from the store" },
  ],

  // ProductSize
  size: ["S", "M", "L", "XL", "XXL"].map((s) => ({ value: s, label: s })),

  // ProductGender (images + stock rows)
  gender: [
    { value: "Men", label: "Men" },
    { value: "Women", label: "Women" },
  ],

  // Language (translations) — `code` is only used for the small tab badge
  language: [
    { value: "English", label: "English", code: "EN" },
    { value: "Arabic", label: "العربية", code: "AR" },
    { value: "Spanish", label: "Español", code: "ES" },
  ],

  // ProductPrintType (known from ProductsDto.cs)
  printType: [
    { value: "None", label: "None" },
    { value: "Custom", label: "Custom Name" },
    { value: "Players", label: "Player" },
  ],
};

/* ---------- Query-string names (TODO: confirm against ProductSpecPrams / PaginationRequest) ---------- */
export const QUERY = {
  search: "search",
  collectionId: "collectionId",
  availableFor: "availableFor",
  printType: "printType",
  status: "status",
  pageIndex: "pageIndex", // 1-based
  pageSize: "pageSize",
};

export const PAGE_SIZES = [8, 16, 24, 48];

/* ---------- Endpoints that are not in the files I received ---------- */
export const ENDPOINTS = {
  // TODO: replace with the real "list collections" endpoint of your CollectionsController
  collections: "/api/Collections/all",
};

/** The list endpoint doesn't return each product's own low-stock threshold, so the table uses this. */
export const LOW_STOCK_UI_THRESHOLD = 10;

/* ---------- Helpers ---------- */
export function optionLabel(list, value) {
  const hit = list.find((o) => String(o.value) === String(value));
  return hit ? hit.label : humanize(value);
}
