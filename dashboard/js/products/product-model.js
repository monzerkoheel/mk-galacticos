/**
 * dashboard/js/products/product-model.js
 * ------------------------------------------------------
 * The editor's data model — no DOM in here, so it's easy to reason about.
 *   buildForm(productDto)   ProductDto  -> editable form object
 *   emptyForm()             blank form for "Add Product"
 *   validate(form)          list of human error messages
 *   diff*(original, form)   what changed, in the exact shape each PATCH endpoint wants
 *   createFormData(form)    multipart body for POST /api/Products
 *   designFormData(diff)    multipart body for PATCH /api/Products/{id}/design
 *
 * The API splits editing into 5 endpoints, so the form is split the same way:
 *   basic · design · collections · prints · stock
 * ------------------------------------------------------
 */

import { ENUMS } from "./products-config.js";
import { getProductPrintConfig } from "../../../shared/js/product-print-settings.js";

const str = (v) => (v === null || v === undefined ? "" : String(v));
const clone = (v) => JSON.parse(JSON.stringify(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- images: keep order + exactly one "main" per gender ---------- */
export function normalizeImages(images) {
  const out = [];
  ENUMS.gender.forEach(({ value }) => {
    const group = images.filter((i) => String(i.gender) === String(value));
    const firstMain = group.findIndex((i) => i.isMain);
    const mainIndex = firstMain >= 0 ? firstMain : 0; // no main yet -> the first image becomes it
    group.forEach((img, idx) => out.push({ ...img, isMain: idx === mainIndex, displayOrder: idx + 1 }));
  });
  // images with a gender we don't know about stay as they are
  images.filter((i) => !ENUMS.gender.some((g) => String(g.value) === String(i.gender))).forEach((i) => out.push(i));
  return out;
}

/* ---------- build ---------- */
export function emptyForm() {
  const translations = {};
  ENUMS.language.forEach(({ value }) => (translations[value] = { name: "", description: "" }));
  return {
    allowNonePrint: true,
    allowFemalePrints: true,
    basic: {
      sku: "",
      productType: ENUMS.productType[0].value,
      availableFor: ENUMS.availability[0].value,
      visibility: "Inactive",
      price: "",
      salePrice: "",
      lowStockThreshold: "10",
      isCustomPrintAvailable: false,
    },
    design: { slug: "", isFeatured: false, isNewArrival: true, translations, images: [] },
    collections: [],
    prints: [],
    stock: [],
  };
}

export function buildForm(p) {
  const form = emptyForm();

  form.basic = {
    sku: str(p.sku),
    productType: str(p.productType),
    availableFor: str(p.availableFor),
    visibility: str(p.visibility),
    price: str(p.price),
    salePrice: str(p.salePrice),
    lowStockThreshold: str(p.lowStockThreshold),
    isCustomPrintAvailable: Boolean(p.isCustomPrintAvailable),
  };

  (p.translations || []).forEach((t) => {
    form.design.translations[str(t.language)] = { name: str(t.name), description: str(t.description) };
  });

  const images = [...(p.maleImages || []), ...(p.femaleImages || [])]
    .map((i) => ({ id: i.id, url: i.imageUrl, file: null, gender: str(i.gender), isMain: Boolean(i.isMain), displayOrder: i.displayOrder }))
    .sort((a, b) => a.displayOrder - b.displayOrder);

  form.design = {
    ...form.design,
    slug: str(p.slug),
    isFeatured: Boolean(p.isFeatured),
    isNewArrival: Boolean(p.isNewArrival),
    images: normalizeImages(images),
  };

  form.collections = (p.productCollections || []).map((c) => c.collectionId);
  form.prints = (p.prints || []).map((x) => ({ id: x.id, name: str(x.name), number: str(x.number) }));
  form.stock = (p.stocks || []).map((s) => ({ id: s.id, size: str(s.size), stockType: str(s.stockType), quantity: str(s.stockQuantity) }));
  
  const printConfig = getProductPrintConfig(p.id, p.slug);
  form.allowNonePrint = printConfig.allowNone !== false;
  form.allowFemalePrints = printConfig.allowFemalePrints !== false;
  return form;
}

/** A copy of an existing product as the starting point of a NEW one (images can't be copied). */
export function duplicateForm(p) {
  const form = buildForm(p);
  form.basic.sku = "";
  form.basic.visibility = "Inactive";
  form.design.slug = "";
  form.design.images = [];
  form.prints = form.prints.map((x) => ({ name: x.name, number: x.number }));
  form.stock = form.stock.map((s) => ({ size: s.size, stockType: s.stockType, quantity: s.quantity }));
  return form;
}

export const snapshot = (section) => clone(section);

/* ---------- numbers ---------- */
const toNumber = (v) => (str(v).trim() === "" ? null : Number(v));

/* ---------- validation ---------- */
export function validate(form, { mode }) {
  const errors = [];
  const b = form.basic;
  const d = form.design;

  if (!d.slug.trim()) errors.push("Slug is required.");
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug.trim())) errors.push("Slug can only contain lowercase letters, numbers and dashes (e.g. real-madrid-home-24-25).");
  if (!b.sku.trim()) errors.push("SKU is required.");

  const price = toNumber(b.price);
  if (price === null || !(price > 0)) errors.push("Price must be greater than 0.");
  const rawSale = toNumber(b.salePrice);
  const sale = rawSale === 0 ? null : rawSale; // 0 or empty means no sale price
  if (sale !== null && (!(sale > 0) || (price !== null && sale >= price))) errors.push("Sale price must be greater than 0 and lower than the price.");
  const threshold = toNumber(b.lowStockThreshold);
  if (threshold === null || !Number.isInteger(threshold) || threshold < 0) errors.push("Low stock threshold must be a whole number (0 or more).");

  let filledLanguages = 0;
  Object.entries(d.translations).forEach(([lang, t]) => {
    const hasName = t.name.trim() !== "";
    const hasDesc = t.description.trim() !== "";
    if (hasName && hasDesc) filledLanguages++;
    else if (hasName || hasDesc) errors.push(`${lang}: fill in both the name and the description (or leave both empty).`);
  });
  if (filledLanguages === 0) errors.push("Add a name and a description in at least one language.");

  const seen = new Set();
  form.stock.forEach((s, i) => {
    const q = toNumber(s.quantity);
    if (q === null || !Number.isInteger(q) || q < 0) errors.push(`Stock row ${i + 1}: quantity must be a whole number (0 or more).`);
    const key = `${s.size}|${s.stockType}`;
    if (seen.has(key)) errors.push(`Stock row ${i + 1}: ${s.size} (${s.stockType}) is listed twice.`);
    seen.add(key);
  });

  form.prints.forEach((p, i) => {
    const n = toNumber(p.number);
    if (!p.name.trim()) errors.push(`Print ${i + 1}: the name is required.`);
    if (n === null || !Number.isInteger(n) || n < 0) errors.push(`Print ${i + 1}: the number must be a whole number.`);
  });

  const hasPlayerPrints = (form.prints || []).some((p) => p.name && p.name.trim());
  const hasCustomPrint = Boolean(form.basic?.isCustomPrintAvailable);
  if (form.allowNonePrint === false && !hasPlayerPrints && !hasCustomPrint) {
    errors.push("Cannot disable 'None' option when no player prints or custom print are available.");
  }

  return errors;
}

/* ---------- diffs (edit mode) ---------- */

/** PATCH /api/Products/{id}  — only the fields that changed. */
export function diffBasic(orig, cur) {
  const out = {};
  if (cur.sku.trim() !== orig.sku) out.sku = cur.sku.trim();
  if (cur.productType !== orig.productType) out.productType = cur.productType;
  if (cur.availableFor !== orig.availableFor) out.availableFor = cur.availableFor;
  if (cur.visibility !== orig.visibility) out.visibility = cur.visibility;
  if (toNumber(cur.price) !== toNumber(orig.price)) out.price = toNumber(cur.price);
  // Omitted = "unchanged" (the API's default is -1). An explicit null removes the sale price.
  const curSale = toNumber(cur.salePrice) === 0 ? null : toNumber(cur.salePrice);
  const origSale = toNumber(orig.salePrice) === 0 ? null : toNumber(orig.salePrice);
  if (curSale !== origSale) out.salePrice = curSale;
  if (toNumber(cur.lowStockThreshold) !== toNumber(orig.lowStockThreshold)) out.lowStockThreshold = toNumber(cur.lowStockThreshold);
  if (cur.isCustomPrintAvailable !== orig.isCustomPrintAvailable) out.isCustomPrintAvailable = cur.isCustomPrintAvailable;

  if (Object.keys(out).length > 0) {
    // Guard against backend AutoMapper zeroing nullable value types (Price, LowStockThreshold, IsCustomPrintAvailable) when omitted
    if (out.price === undefined && toNumber(cur.price) !== null) {
      out.price = toNumber(cur.price);
    }
    if (out.lowStockThreshold === undefined && toNumber(cur.lowStockThreshold) !== null) {
      out.lowStockThreshold = toNumber(cur.lowStockThreshold);
    }
    if (out.isCustomPrintAvailable === undefined) {
      out.isCustomPrintAvailable = cur.isCustomPrintAvailable;
    }
    return out;
  }
  return null;
}

/** PATCH /api/Products/{id}/design */
export function diffDesign(orig, cur) {
  const out = { translations: [], images: [], newImages: [], deletedImageIds: [] };
  let changed = false;

  if (cur.slug.trim() !== orig.slug) (out.slug = cur.slug.trim()), (changed = true);
  if (cur.isFeatured !== orig.isFeatured) (out.isFeatured = cur.isFeatured), (changed = true);
  if (cur.isNewArrival !== orig.isNewArrival) (out.isNewArrival = cur.isNewArrival), (changed = true);

  Object.entries(cur.translations).forEach(([language, c]) => {
    const o = orig.translations[language] || { name: "", description: "" };
    if (c.name === o.name && c.description === o.description) return;
    if (!c.name.trim() && !c.description.trim() && !o.name && !o.description) return;
    const t = { language };
    if (c.name !== o.name) t.name = c.name.trim();
    if (c.description !== o.description) t.description = c.description.trim();
    out.translations.push(t);
    changed = true;
  });

  const images = normalizeImages(cur.images);
  images.forEach((img) => {
    if (img.file) {
      out.newImages.push({ file: img.file, isMain: img.isMain, gender: img.gender, displayOrder: img.displayOrder });
      changed = true;
    } else {
      const o = orig.images.find((x) => x.id === img.id);
      if (!o || o.isMain !== img.isMain || o.displayOrder !== img.displayOrder) {
        out.images.push({ id: img.id, isMain: img.isMain, displayOrder: img.displayOrder });
        changed = true;
      }
    }
  });
  orig.images.forEach((o) => {
    if (!cur.images.some((i) => i.id === o.id)) {
      out.deletedImageIds.push(o.id);
      changed = true;
    }
  });

  return changed ? out : null;
}

/** PATCH /api/Products/{id}/collections */
export function diffCollections(orig, cur) {
  const addedCollectionsIds = cur.filter((id) => !orig.includes(id));
  const deletedCollectionsIds = orig.filter((id) => !cur.includes(id));
  return addedCollectionsIds.length || deletedCollectionsIds.length ? { addedCollectionsIds, deletedCollectionsIds } : null;
}

/** PATCH /api/Products/{id}/prints  (an edited print = delete the old one + add the new one) */
export function diffPrints(orig, cur) {
  const deletedPrintsIds = [];
  const addedPrints = [];

  orig.forEach((o) => {
    const now = cur.find((c) => c.id === o.id);
    if (!now) deletedPrintsIds.push(o.id);
    else if (now.name.trim() !== o.name || toNumber(now.number) !== toNumber(o.number)) {
      deletedPrintsIds.push(o.id);
      addedPrints.push({ name: now.name.trim(), number: toNumber(now.number) });
    }
  });
  cur.filter((c) => c.id === undefined || c.id === null).forEach((c) => addedPrints.push({ name: c.name.trim(), number: toNumber(c.number) }));

  return deletedPrintsIds.length || addedPrints.length ? { deletedPrintsIds, addedPrints } : null;
}

/** PATCH /api/Products/{id}/stock  (a changed size/type = delete + add; a changed quantity = restock) */
export function diffStock(orig, cur) {
  const deletedStockIds = [];
  const restockStock = [];
  const addedStocks = [];
  const asAdded = (s) => ({ size: s.size, stockQuantity: toNumber(s.quantity), stockType: s.stockType });

  orig.forEach((o) => {
    const now = cur.find((c) => c.id === o.id);
    if (!now) deletedStockIds.push(o.id);
    else if (now.size !== o.size || now.stockType !== o.stockType) {
      deletedStockIds.push(o.id);
      addedStocks.push(asAdded(now));
    } else if (toNumber(now.quantity) !== toNumber(o.quantity)) {
      restockStock.push({ id: o.id, stockQuantity: toNumber(now.quantity) });
    }
  });
  cur.filter((c) => c.id === undefined || c.id === null).forEach((c) => addedStocks.push(asAdded(c)));

  return deletedStockIds.length || restockStock.length || addedStocks.length ? { deletedStockIds, restockStock, addedStocks } : null;
}

/* ---------- multipart bodies ---------- */
const bool = (v) => (v ? "true" : "false");

/** POST /api/Products */
export function createFormData(form) {
  const fd = new FormData();
  const { basic: b, design: d } = form;

  fd.append("Slug", d.slug.trim());
  fd.append("SKU", b.sku.trim());
  fd.append("ProductType", b.productType);
  fd.append("AvailableFor", b.availableFor);
  fd.append("Price", String(toNumber(b.price)));
  if (toNumber(b.salePrice) !== null && toNumber(b.salePrice) > 0) fd.append("SalePrice", String(toNumber(b.salePrice)));
  fd.append("LowStockThreshold", String(toNumber(b.lowStockThreshold)));
  fd.append("Visibility", b.visibility);
  fd.append("IsFeatured", bool(d.isFeatured));
  fd.append("IsNewArrival", bool(d.isNewArrival));
  fd.append("IsCustomPrintAvailable", bool(b.isCustomPrintAvailable));

  form.collections.forEach((id, i) => fd.append(`ProductCollections[${i}].CollectionId`, String(id)));

  normalizeImages(d.images).forEach((img, i) => {
    fd.append(`Images[${i}].Image`, img.file);
    fd.append(`Images[${i}].IsMain`, bool(img.isMain));
    fd.append(`Images[${i}].Gender`, img.gender);
    fd.append(`Images[${i}].DisplayOrder`, String(img.displayOrder));
  });

  form.stock.forEach((s, i) => {
    fd.append(`Stocks[${i}].Size`, s.size);
    fd.append(`Stocks[${i}].StockQuantity`, String(toNumber(s.quantity)));
    fd.append(`Stocks[${i}].StockType`, s.stockType);
  });

  form.prints.forEach((p, i) => {
    fd.append(`Prints[${i}].Name`, p.name.trim());
    fd.append(`Prints[${i}].Number`, String(toNumber(p.number)));
  });

  Object.entries(d.translations)
    .filter(([, t]) => t.name.trim() && t.description.trim())
    .forEach(([language, t], i) => {
      fd.append(`Translations[${i}].Language`, language);
      fd.append(`Translations[${i}].Name`, t.name.trim());
      fd.append(`Translations[${i}].Description`, t.description.trim());
    });

  return fd;
}

/** PATCH /api/Products/{id}/design  (body = the result of diffDesign) */
export function designFormData(d) {
  const fd = new FormData();
  if (d.slug !== undefined) fd.append("Slug", d.slug);
  if (d.isFeatured !== undefined) fd.append("IsFeatured", bool(d.isFeatured));
  if (d.isNewArrival !== undefined) fd.append("IsNewArrival", bool(d.isNewArrival));

  d.translations.forEach((t, i) => {
    fd.append(`Translations[${i}].Language`, t.language);
    if (t.name !== undefined) fd.append(`Translations[${i}].Name`, t.name);
    if (t.description !== undefined) fd.append(`Translations[${i}].Description`, t.description);
  });
  d.images.forEach((img, i) => {
    fd.append(`Images[${i}].Id`, String(img.id));
    fd.append(`Images[${i}].IsMain`, bool(img.isMain));
    fd.append(`Images[${i}].DisplayOrder`, String(img.displayOrder));
  });
  d.newImages.forEach((img, i) => {
    fd.append(`NewImages[${i}].Image`, img.file);
    fd.append(`NewImages[${i}].IsMain`, bool(img.isMain));
    fd.append(`NewImages[${i}].Gender`, img.gender);
    fd.append(`NewImages[${i}].DisplayOrder`, String(img.displayOrder));
  });
  d.deletedImageIds.forEach((id, i) => fd.append(`DeletedImageIds[${i}]`, String(id)));
  return fd;
}

/* ---------- small derived values the UI shows ---------- */
export function totalStock(stock) {
  return stock.reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
}

export function stockStatus(total, threshold) {
  if (total <= 0) return { label: "Out of Stock", cls: "badge--red" };
  if (total <= (Number(threshold) || 0)) return { label: "Low Stock", cls: "badge--orange" };
  return { label: "In Stock", cls: "badge--green" };
}

export function savings(priceValue, saleValue) {
  const price = toNumber(priceValue);
  const sale = toNumber(saleValue);
  if (price === null || sale === null || !(sale > 0) || sale >= price) return null;
  return { amount: price - sale, percent: Math.round(((price - sale) / price) * 100) };
}
