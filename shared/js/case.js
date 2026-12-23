/**
 * shared/js/case.js
 * Turns "Name" / "SKU" / "UserId" style keys into "name" / "sku" / "userId"
 * (the same rule System.Text.Json uses), so the frontend works whichever
 * casing the API happens to send.
 */

function camelKey(key) {
  let i = 0;
  while (i < key.length && key[i] !== key[i].toLowerCase()) i++; // leading capitals
  if (i === 0) return key;
  if (i === key.length) return key.toLowerCase();
  if (i === 1) return key[0].toLowerCase() + key.slice(1);
  return key.slice(0, i - 1).toLowerCase() + key.slice(i - 1);
}

export function camelizeKeys(value) {
  if (Array.isArray(value)) return value.map(camelizeKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [camelKey(k), camelizeKeys(v)]));
  }
  return value;
}
