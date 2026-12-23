/**
 * dashboard/js/collections/collection-model.js
 * ------------------------------------------------------
 * The collection form model (no DOM):
 *   buildForm(dto) / emptyForm()   -> editable form
 *   validate(form, {mode, existing}) -> error messages
 *   createFormData(form)           -> POST body (CreateCollectionDto)
 *   diffEdit(original, form)       -> only what changed (EditCollectionDto) or null
 *   editFormData(diff)             -> PUT body
 *
 * Backend rules this follows (from CollectionService):
 *   - create needs the image + a name AND a description in EVERY language
 *   - edit can only change translations that already exist
 *   - edit with nothing to change is a 400, so we never send an empty edit
 * ------------------------------------------------------
 */

import { ENUMS } from "../products/products-config.js";

const str = (v) => (v === null || v === undefined ? "" : String(v));
export const clone = (v) => JSON.parse(JSON.stringify(v));
const toInt = (v) => (str(v).trim() === "" ? null : Number(v));

export function emptyForm(nextOrder = 1) {
  const translations = {};
  ENUMS.language.forEach(({ value }) => (translations[value] = { name: "", description: "" }));
  return { slug: "", status: "Inactive", displayOrder: String(nextOrder), translations, image: null, imageUrl: "" };
}

export function buildForm(dto) {
  const form = emptyForm(dto.displayOrder || 1);
  form.slug = str(dto.slug);
  form.status = str(dto.status);
  form.displayOrder = str(dto.displayOrder);
  form.imageUrl = str(dto.imageUrl);
  (dto.translations || []).forEach((t) => {
    form.translations[str(t.language)] = { name: str(t.name), description: str(t.description) };
  });
  return form;
}

/** Languages the collection already has in the database (edit mode only). */
export const existingLanguages = (dto) => (dto.translations || []).map((t) => str(t.language));

export function validate(form, { mode, existing = [] }) {
  const errors = [];

  if (!form.slug.trim()) errors.push("Slug is required.");
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) errors.push("Slug can only contain lowercase letters, numbers and dashes (e.g. real-madrid-legends).");

  const order = toInt(form.displayOrder);
  if (order === null || !Number.isInteger(order) || order < 1) errors.push("Display order must be a whole number (1 or more).");

  if (mode === "create" && !form.image) errors.push("A cover image is required.");

  Object.entries(form.translations).forEach(([lang, t]) => {
    if (mode === "edit" && !existing.includes(lang)) return; // can't be added by an edit
    if (!t.name.trim()) errors.push(`${lang}: the name is required.`);
    if (!t.description.trim()) errors.push(`${lang}: the description is required.`);
  });

  return errors;
}

/* ---------- POST ---------- */
export function createFormData(form) {
  const fd = new FormData();
  fd.append("Image", form.image);
  fd.append("Status", form.status);
  fd.append("DisplayOrder", String(toInt(form.displayOrder)));
  fd.append("Slug", form.slug.trim());
  Object.entries(form.translations).forEach(([language, t], i) => {
    fd.append(`Translations[${i}].Language`, language);
    fd.append(`Translations[${i}].Name`, t.name.trim());
    fd.append(`Translations[${i}].Description`, t.description.trim());
  });
  return fd;
}

/* ---------- PUT ---------- */
export function diffEdit(orig, cur, existing) {
  const out = { translations: [] };
  let changed = false;

  if (cur.slug.trim() !== orig.slug) (out.slug = cur.slug.trim()), (changed = true);
  if (cur.status !== orig.status) (out.status = cur.status), (changed = true);
  if (toInt(cur.displayOrder) !== toInt(orig.displayOrder)) (out.displayOrder = toInt(cur.displayOrder)), (changed = true);
  if (cur.image) (out.image = cur.image), (changed = true);

  Object.entries(cur.translations).forEach(([language, c]) => {
    if (!existing.includes(language)) return;
    const o = orig.translations[language];
    if (c.name === o.name && c.description === o.description) return;
    const t = { language };
    if (c.name !== o.name) t.name = c.name.trim();
    if (c.description !== o.description) t.description = c.description.trim();
    out.translations.push(t);
    changed = true;
  });

  return changed ? out : null;
}

export function editFormData(d) {
  const fd = new FormData();
  if (d.slug !== undefined) fd.append("Slug", d.slug);
  if (d.status !== undefined) fd.append("Status", d.status);
  if (d.displayOrder !== undefined) fd.append("DisplayOrder", String(d.displayOrder));
  if (d.image) fd.append("Image", d.image);
  d.translations.forEach((t, i) => {
    fd.append(`Translations[${i}].Language`, t.language);
    if (t.name !== undefined) fd.append(`Translations[${i}].Name`, t.name);
    if (t.description !== undefined) fd.append(`Translations[${i}].Description`, t.description);
  });
  return fd;
}

/** A body that only moves one collection to another position (the up/down arrows in the list). */
export function moveFormData(newOrder) {
  const fd = new FormData();
  fd.append("DisplayOrder", String(newOrder));
  return fd;
}
