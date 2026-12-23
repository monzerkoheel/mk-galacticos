/**
 * dashboard/js/products/product-editor.js
 * ------------------------------------------------------
 * Page logic for dashboard/pages/product-edit.html — one page for:
 *   Add Product        product-edit.html
 *   Edit Product       product-edit.html?id=12
 *   Duplicate Product  product-edit.html?duplicate=12   (opens as a new product, prefilled)
 *
 * The form lives in `S.form` (see product-model.js). Inputs are bound with
 * data-bind="section.field"; structural actions (add row, remove image...)
 * use data-action="...". Saving:
 *   create -> ONE multipart POST
 *   edit   -> only the endpoints whose section really changed (PATCH x5)
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { icon, hydrateIcons } from "../icons.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { productCaps } from "../permissions.js";
import { toast } from "../ui.js";
import { esc, formatMoney, formatDateTime, parseUtc, humanize, currencySymbol } from "../format.js";
import {
  getProduct,
  getCollectionOptions,
  createProduct,
  editProductBasic,
  editProductDesign,
  editProductCollections,
  editProductPrints,
  editProductStock,
  unwrap,
  succeeded,
  messageOf,
  detailsOf,
} from "./products-api.js";
import { ENUMS } from "./products-config.js";
import { optimizeImage } from "../image-optimizer.js";
import { getProductPrintConfig, setProductPrintConfig } from "../../../shared/js/product-print-settings.js";
import {
  buildForm,
  emptyForm,
  duplicateForm,
  snapshot,
  validate,
  normalizeImages,
  diffBasic,
  diffDesign,
  diffCollections,
  diffPrints,
  diffStock,
  createFormData,
  designFormData,
  totalStock,
  stockStatus,
  savings,
} from "./product-model.js";
import { mountActivity } from "./product-activity.js";

const $ = (id) => document.getElementById(id);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const PRIMARY_LANGUAGE = ENUMS.language[0].value;

const params = new URLSearchParams(window.location.search);
const editId = params.get("id");
const duplicateId = params.get("duplicate");

/* ---------- state ---------- */
const S = {
  mode: editId ? "edit" : "create",
  id: editId,
  product: null, // ProductDto from the server (edit mode)
  form: emptyForm(),
  original: null, // snapshot per section, edit mode only
  tab: "basic",
  lang: PRIMARY_LANGUAGE,
  collectionOptions: [],
  dirty: false,
  saving: false,
  caps: productCaps(getUserInfo()?.userRole),
  perm: {},
};

/* ---------- tiny helpers ---------- */
const getPath = (path) => path.split(".").reduce((o, k) => o?.[k], S.form);
function setPath(path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const target = keys.reduce((o, k) => (o[k] = o[k] ?? {}), S.form);
  target[last] = value;
}
const idOf = (path) => `f-${path.replace(/[^a-z0-9]/gi, "-")}`;
const dis = (section) => (S.perm[section] ? "" : "disabled");
const anyEditable = () => Object.values(S.perm).some(Boolean);
const languages = () => {
  const known = ENUMS.language.map((l) => l.value);
  const extra = Object.keys(S.form.design.translations).filter((k) => !known.includes(k));
  return [...ENUMS.language, ...extra.map((value) => ({ value, label: humanize(value), code: value.slice(0, 2).toUpperCase() }))];
};
const nameOfProduct = (p) => {
  const t = (p.translations || []).find((x) => x.name);
  return t ? t.name : p.slug || p.sku || `#${p.id}`;
};

function computePermissions() {
  const c = S.caps;
  S.perm =
    S.mode === "create"
      ? { basic: c.create, design: c.create, collections: c.create, prints: c.create, stock: c.create }
      : { basic: c.editBasic, design: c.editDesign, collections: c.editCollections, prints: c.editPrints, stock: c.editStock };
}

/* ---------- field templates ---------- */
function field({ path, label, section, type = "text", required = false, placeholder = "", hint = "", step, min, prefix, span2 = false }) {
  const input = `<input class="input" id="${idOf(path)}" type="${type}" data-bind="${path}" value="${esc(getPath(path))}"
      placeholder="${esc(placeholder)}" ${step ? `step="${step}"` : ""} ${min !== undefined ? `min="${min}"` : ""} ${dis(section)} />`;
  return `
    <div class="field ${span2 ? "span-2" : ""}">
      <label for="${idOf(path)}">${esc(label)}${required ? ' <span class="req">*</span>' : ""}</label>
      ${prefix ? `<div class="input-with-prefix"><span>${esc(prefix)}</span>${input}</div>` : input}
      ${hint ? `<span class="hint">${esc(hint)}</span>` : ""}
    </div>`;
}

function selectField({ path, label, options, section, required = false }) {
  const current = String(getPath(path) ?? "");
  // if the server sent a value my enum list doesn't know, still show it (never silently change it)
  const list = current === "" || options.some((o) => String(o.value) === current) ? options : [...options, { value: current, label: humanize(current) }];
  return `
    <div class="field">
      <label for="${idOf(path)}">${esc(label)}${required ? ' <span class="req">*</span>' : ""}</label>
      <select class="input" id="${idOf(path)}" data-bind="${path}" ${dis(section)}>
        ${list.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === current ? "selected" : ""}>${esc(o.label)}</option>`).join("")}
      </select>
    </div>`;
}

function switchField({ path, title, hint, section }) {
  return `
    <label class="switch">
      <input type="checkbox" data-bind="${path}" ${getPath(path) ? "checked" : ""} ${dis(section)} />
      <span class="switch__track"></span>
      <span class="switch__text"><strong>${esc(title)}</strong>${hint ? `<small>${esc(hint)}</small>` : ""}</span>
    </label>`;
}

/* ==========================================================
   TAB PANELS
   ========================================================== */

function collectionName(id) {
  const fromOptions = S.collectionOptions.find((o) => String(o.id) === String(id));
  if (fromOptions) return fromOptions.name;
  const fromProduct = (S.product?.productCollections || []).find((c) => String(c.collectionId) === String(id));
  return fromProduct ? fromProduct.name : `Collection #${id}`;
}

function collectionsPicker() {
  const selected = S.form.collections;
  const available = S.collectionOptions.filter((o) => !selected.some((id) => String(id) === String(o.id)));
  return `
    <div class="field span-2">
      <label>Collections</label>
      <div class="chips">
        ${selected.length ? selected.map((id) => `<span class="chip">${esc(collectionName(id))}${S.perm.collections ? `<button type="button" data-action="remove-collection" data-id="${esc(id)}" aria-label="Remove">${icon("x")}</button>` : ""}</span>`).join("") : `<span class="hint">No collections yet.</span>`}
      </div>
      ${
        S.perm.collections
          ? S.collectionOptions.length
            ? `<select class="input" data-collection-add><option value="">Add to a collection…</option>${available.map((o) => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join("")}</select>`
            : `<span class="hint">The collections list couldn't be loaded, so collections can't be changed right now.</span>`
          : ""
      }
    </div>`;
}

function panelBasic() {
  return `
    <section class="card panel">
      <div class="panel__head"><h2>Basic Information</h2></div>
      <div class="form-grid">
        ${field({ path: `design.translations.${PRIMARY_LANGUAGE}.name`, label: `Product Name (${PRIMARY_LANGUAGE})`, section: "design", hint: "Other languages are in the Description tab.", span2: true })}
        ${field({ path: "design.slug", label: "Slug", section: "design", required: true, placeholder: "real-madrid-home-24-25", hint: "Used in the product URL. Lowercase letters, numbers and dashes." })}
        ${field({ path: "basic.sku", label: "SKU", section: "basic", required: true, placeholder: "RM-HOME-24-25" })}
        ${selectField({ path: "basic.productType", label: "Product Type", options: ENUMS.productType, section: "basic" })}
        ${selectField({ path: "basic.availableFor", label: "Gender / Availability", options: ENUMS.availability, section: "basic", required: true })}
        ${collectionsPicker()}
      </div>
    </section>

    <section class="card panel">
      <div class="panel__head"><h2>Display Options</h2></div>
      <div class="stack">
        ${switchField({ path: "design.isFeatured", title: "Featured Product", hint: "Show this product on the homepage", section: "design" })}
        ${switchField({ path: "design.isNewArrival", title: "New Arrival", hint: "Mark as new arrival", section: "design" })}
        ${switchField({ path: "basic.isCustomPrintAvailable", title: "Custom Print Available", hint: "Customers can add their own name & number", section: "basic" })}
      </div>
    </section>`;
}

function stockRows() {
  if (!S.form.stock.length) return `<div class="empty-box">No sizes yet. Add the first one.</div>`;
  const sizes = ENUMS.size;
  return `<div class="rows">${S.form.stock
    .map((s, i) => {
      const sizeList = sizes.some((o) => o.value === s.size) ? sizes : [...sizes, { value: s.size, label: s.size }];
      const typeList = ENUMS.gender.some((o) => o.value === s.stockType) ? ENUMS.gender : [...ENUMS.gender, { value: s.stockType, label: humanize(s.stockType) }];
      return `
      <div class="row-edit row-edit--stock">
        <div class="field"><label>Size</label>
          <select class="input" data-list="stock" data-i="${i}" data-field="size" ${dis("stock")}>${sizeList.map((o) => `<option value="${esc(o.value)}" ${o.value === s.size ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select></div>
        <div class="field"><label>For</label>
          <select class="input" data-list="stock" data-i="${i}" data-field="stockType" ${dis("stock")}>${typeList.map((o) => `<option value="${esc(o.value)}" ${o.value === s.stockType ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select></div>
        <div class="field"><label>Quantity</label>
          <input class="input" type="number" min="0" step="1" data-list="stock" data-i="${i}" data-field="quantity" value="${esc(s.quantity)}" ${dis("stock")} /></div>
        ${S.perm.stock ? `<button type="button" class="btn btn--icon btn--icon-red" data-action="stock-del" data-i="${i}" aria-label="Remove size">${icon("trash")}</button>` : "<span></span>"}
      </div>`;
    })
    .join("")}</div>`;
}

function printRows() {
  if (!S.form.prints.length) return `<div class="empty-box">No player prints yet.</div>`;
  return `<div class="rows">${S.form.prints
    .map(
      (p, i) => `
      <div class="row-edit row-edit--print">
        <div class="field"><label>Player name</label>
          <input class="input" data-list="prints" data-i="${i}" data-field="name" value="${esc(p.name)}" placeholder="Bellingham" ${dis("prints")} /></div>
        <div class="field"><label>Number</label>
          <input class="input" type="number" min="0" step="1" data-list="prints" data-i="${i}" data-field="number" value="${esc(p.number)}" placeholder="5" ${dis("prints")} /></div>
        ${S.perm.prints ? `<button type="button" class="btn btn--icon btn--icon-red" data-action="print-del" data-i="${i}" aria-label="Remove print">${icon("trash")}</button>` : "<span></span>"}
      </div>`
    )
    .join("")}</div>`;
}

function panelVariants() {
  return `
    <section class="card panel">
      <div class="section-title">
        <div><h2 style="font-size:16px;font-weight:600">Sizes &amp; Stock</h2><p class="panel__sub" style="margin:4px 0 0">One row per size (and for men / women).</p></div>
        ${S.perm.stock ? `<button type="button" class="btn btn--sm btn--gold-outline" data-action="stock-add">${icon("plus")}Add size</button>` : ""}
      </div>
      <div id="stockRows">${stockRows()}</div>
      <div class="total-line"><span>Total stock</span><strong id="stockTotal">${totalStock(S.form.stock)}</strong></div>
    </section>

    <section class="card panel">
      <div class="section-title">
        <div><h2 style="font-size:16px;font-weight:600">Player Prints</h2><p class="panel__sub" style="margin:4px 0 0">Ready-made name &amp; number options.</p></div>
        ${S.perm.prints ? `<button type="button" class="btn btn--sm btn--gold-outline" data-action="print-add">${icon("plus")}Add print</button>` : ""}
      </div>
      <div id="printRows">${printRows()}</div>
      <div style="margin-top:16px; display:flex; flex-direction:column; gap:12px;">
        ${switchField({ path: "allowNonePrint", title: 'Allow "None" (Plain Kit) Option', hint: 'Customers can purchase this kit plain without any player or custom print', section: "prints" })}
        ${
          String(S.form.basic.availableFor).toLowerCase() === "unisex" || String(S.form.basic.availableFor) === "2"
            ? switchField({
                path: "allowFemalePrints",
                title: "Allow Prints for Women / Females",
                hint: "Display player prints and custom print options when Women is selected on this unisex kit",
                section: "prints",
              })
            : ""
        }
        ${switchField({ path: "basic.isCustomPrintAvailable", title: "Custom Print Available", hint: "Customers can add their own name & number", section: "basic" })}
      </div>
    </section>`;
}

function shot(img, group, position) {
  const index = S.form.design.images.indexOf(img);
  const editable = S.perm.design;
  return `
    <div class="shot ${img.isMain ? "is-main" : ""}">
      <div class="shot__img">${img.url ? `<img src="${esc(img.url)}" alt="" />` : icon("image")}</div>
      ${img.isMain ? `<span class="shot__badge">Main</span>` : ""}
      ${img.file ? `<span class="shot__new">New</span>` : ""}
      ${
        editable
          ? `<div class="shot__bar">
              <button type="button" class="btn" data-action="img-main" data-i="${index}" title="Set as main" aria-label="Set as main">${icon("star")}</button>
              <button type="button" class="btn" data-action="img-move" data-i="${index}" data-dir="-1" title="Move earlier" aria-label="Move earlier" ${position === 0 ? "disabled" : ""}>${icon("chevronLeft")}</button>
              <button type="button" class="btn" data-action="img-move" data-i="${index}" data-dir="1" title="Move later" aria-label="Move later" ${position === group.length - 1 ? "disabled" : ""}>${icon("chevronRight")}</button>
              <button type="button" class="btn btn--icon-red" data-action="img-del" data-i="${index}" title="Remove" aria-label="Remove">${icon("trash")}</button>
            </div>`
          : ""
      }
    </div>`;
}

function panelMedia() {
  return ENUMS.gender
    .map((g) => {
      const group = S.form.design.images.filter((i) => String(i.gender) === String(g.value));
      return `
      <section class="card panel">
        <div class="panel__head"><h2>${esc(g.label)} images</h2><span class="hint">${group.length} image${group.length === 1 ? "" : "s"}</span></div>
        ${group.length ? `<div class="gallery">${group.map((img, pos) => shot(img, group, pos)).join("")}</div>` : `<div class="empty-box">No images for ${esc(g.label.toLowerCase())} yet.</div>`}
        ${
          S.perm.design
            ? `<label class="drop" style="margin-top:12px">${icon("upload")}<strong>Add images</strong><span class="hint">PNG, JPG or WEBP up to 5MB each</span>
                <input type="file" accept="${IMAGE_TYPES.join(",")}" multiple data-add-images="${esc(g.value)}" /></label>`
            : ""
        }
      </section>`;
    })
    .join("");
}

function panelDescription() {
  const langs = languages();
  if (!langs.some((l) => l.value === S.lang)) S.lang = langs[0].value;
  const t = S.form.design.translations[S.lang] || { name: "", description: "" };
  return `
    <section class="card panel">
      <div class="panel__head"><h2>Name &amp; Description</h2></div>
      <p class="panel__sub">Fill in at least one language. For each language you use, both the name and the description are needed.</p>
      <div class="lang-tabs" id="langTabs">${langs
        .map((l) => {
          const tr = S.form.design.translations[l.value] || { name: "", description: "" };
          const filled = tr.name.trim() && tr.description.trim();
          return `<button type="button" class="lang-tab ${l.value === S.lang ? "is-active" : ""}" data-action="lang" data-lang="${esc(l.value)}">
            <span class="dot ${filled ? "" : "is-empty"}" data-dot="${esc(l.value)}"></span>${esc(l.label)}</button>`;
        })
        .join("")}</div>
      <div class="stack">
        <div class="field"><label for="tName">Product Name</label>
          <input class="input" id="tName" data-bind="design.translations.${esc(S.lang)}.name" value="${esc(t.name)}" ${dis("design")} /></div>
        <div class="field"><label for="tDesc">Description</label>
          <textarea class="textarea" id="tDesc" style="min-height:220px" data-bind="design.translations.${esc(S.lang)}.description" ${dis("design")}>${esc(t.description)}</textarea></div>
      </div>
    </section>`;
}

function panelActivity() {
  return `<section class="card panel"><div id="activityHost"></div></section>`;
}

/* ==========================================================
   SIDE CARDS
   ========================================================== */

function sideStatus() {
  const current = String(S.form.basic.visibility);
  const list = ENUMS.visibility.some((o) => o.value === current) || !current ? ENUMS.visibility : [...ENUMS.visibility, { value: current, label: humanize(current), hint: "" }];
  return `
    <section class="card panel">
      <div class="panel__head"><h2>Product Status</h2></div>
      <div class="radio-cards">
        ${list
          .map(
            (o) => `<label class="radio-card">
              <input type="radio" name="visibility" value="${esc(o.value)}" data-bind="basic.visibility" ${String(o.value) === current ? "checked" : ""} ${dis("basic")} />
              <span><strong>${esc(o.label)}</strong><small>${esc(o.hint || "")}</small></span>
            </label>`
          )
          .join("")}
      </div>
    </section>`;
}

function sidePricing() {
  return `
    <section class="card panel">
      <div class="panel__head"><h2>Pricing</h2></div>
      <div class="stack">
        ${field({ path: "basic.price", label: "Price", section: "basic", type: "number", required: true, step: "0.01", min: 0, prefix: currencySymbol, placeholder: "0.00" })}
        ${field({ path: "basic.salePrice", label: "Sale Price", section: "basic", type: "number", step: "0.01", min: 0, prefix: currencySymbol, placeholder: "Optional", hint: "Leave empty for no discount." })}
        <span class="save-hint" id="savingsText" hidden></span>
      </div>
    </section>`;
}

function sideInventory() {
  return `
    <section class="card panel">
      <div class="panel__head"><h2>Inventory</h2></div>
      <div class="stack">
        ${field({ path: "basic.lowStockThreshold", label: "Low Stock Threshold", section: "basic", type: "number", step: "1", min: 0, required: true })}
        <div class="field"><span class="label">Total stock</span><strong id="sideTotal">${totalStock(S.form.stock)}</strong></div>
        <div class="field"><span class="label">Stock status</span><span id="stockStatus"></span></div>
      </div>
    </section>`;
}

function sideOrganization() {
  const p = S.product;
  if (S.mode !== "edit" || !p) return "";
  const when = (v) => (v ? formatDateTime(parseUtc(v)) : "—");
  return `
    <section class="card panel">
      <div class="panel__head"><h2>Organization</h2></div>
      <dl class="kv">
        <div><dt>Created</dt><dd>${esc(when(p.createdAt))}</dd></div>
        <div><dt>Updated</dt><dd>${esc(when(p.updatedAt))}</dd></div>
        <div><dt>Rating</dt><dd>${esc(Number(p.averageRating || 0).toFixed(1))} (${esc(p.ratingCount ?? 0)})</dd></div>
        <div><dt>Total orders</dt><dd>${esc(p.totalOrdersCount ?? 0)}</dd></div>
        <div><dt>In wishlists</dt><dd>${esc(p.wishlistItemsCount ?? 0)}</dd></div>
        <div><dt>In carts</dt><dd>${esc(p.cartItemsCount ?? 0)}</dd></div>
        <div><dt>Waiting for restock</dt><dd>${esc(p.waitingReStockNotificationsCount ?? 0)}</dd></div>
      </dl>
    </section>`;
}

/* ==========================================================
   RENDERING
   ========================================================== */

function visibleTabs() {
  const tabs = [
    { key: "basic", label: "Basic Information" },
    { key: "variants", label: "Variants & Options" },
    { key: "media", label: "Media" },
    { key: "description", label: "Description" },
  ];
  if (S.mode === "edit" && (S.caps.viewOrders || S.caps.viewRatings || S.caps.viewAudit)) tabs.push({ key: "activity", label: "Activity" });
  return tabs;
}

function renderTabs() {
  $("tabs").innerHTML = visibleTabs()
    .map((t) => `<button type="button" role="tab" class="tab ${t.key === S.tab ? "is-active" : ""}" data-action="tab" data-tab="${t.key}">${esc(t.label)}</button>`)
    .join("");
}

function renderPanel() {
  const panels = { basic: panelBasic, variants: panelVariants, media: panelMedia, description: panelDescription, activity: panelActivity };
  $("tabPanel").innerHTML = (panels[S.tab] || panelBasic)();
  if (S.tab === "activity") mountActivity($("activityHost"), { productId: S.id, caps: S.caps });
  refreshDerived();
}

function renderSide() {
  $("sidePanel").innerHTML = sideStatus() + sidePricing() + sideInventory() + sideOrganization();
  refreshDerived();
}

function renderHeader() {
  const create = S.mode === "create";
  $("editorTitle").textContent = create ? "Add Product" : "Edit Product";
  $("editorSubtitle").textContent = create
    ? "Fill in the details to add a new product to your store."
    : `Update “${nameOfProduct(S.product)}” and manage all its details.`;
  document.title = `${create ? "Add Product" : "Edit Product"} — MK Galácticos`;

  const buttons = [];
  if (!create && S.caps.create) {
    buttons.push(`<a class="btn" href="product-edit.html?duplicate=${encodeURIComponent(S.id)}">${icon("copy")}<span>Duplicate</span></a>`);
  }
  if (create) buttons.push(`<a class="btn" href="products.html">Cancel</a>`);
  if (anyEditable()) {
    buttons.push(`<button type="button" class="btn btn--gold" id="saveBtn" data-action="save">${icon("check")}<span id="saveLabel">${create ? "Create Product" : "Save Changes"}</span></button>`);
  }
  $("editorActions").innerHTML = buttons.join("");
}

function renderAll() {
  renderHeader();
  renderTabs();
  renderPanel();
  renderSide();
}

/** Updates the small computed bits (savings, totals, stock badge, language dots) without re-rendering inputs. */
function refreshDerived() {
  const b = S.form.basic;

  const sv = savings(b.price, b.salePrice);
  const sEl = $("savingsText");
  if (sEl) {
    sEl.hidden = !sv;
    if (sv) sEl.textContent = `Customers save ${formatMoney(sv.amount)} (${sv.percent}%)`;
  }

  const total = totalStock(S.form.stock);
  ["stockTotal", "sideTotal"].forEach((id) => $(id) && ($(id).textContent = String(total)));

  const st = stockStatus(total, b.lowStockThreshold);
  if ($("stockStatus")) $("stockStatus").innerHTML = `<span class="badge ${st.cls}">${st.label}</span>`;

  document.querySelectorAll("[data-dot]").forEach((dot) => {
    const t = S.form.design.translations[dot.dataset.dot] || { name: "", description: "" };
    dot.classList.toggle("is-empty", !(t.name.trim() && t.description.trim()));
  });
}

/* ---------- notices ---------- */
function showNotice(type, title, lines = []) {
  const box = $("editorNotice");
  box.className = `notice notice--${type}`;
  box.innerHTML = `${icon(type === "error" ? "alert" : "check")}<div><strong>${esc(title)}</strong>${lines.length ? `<ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}</div>`;
  box.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}
const hideNotice = () => ($("editorNotice").hidden = true);

/* ==========================================================
   EVENTS
   ========================================================== */

function markDirty() {
  S.dirty = true;
}

function onBind(target) {
  const path = target.dataset.bind;
  let value;
  if (target.type === "checkbox") value = target.checked;
  else if (target.type === "radio") {
    if (!target.checked) return;
    value = target.value;
  } else value = target.value;

  // Validation: cannot disable "None" (plain kit) option if no prints are available
  if (path === "allowNonePrint" && !value) {
    const hasPlayerPrints = (S.form.prints || []).some((p) => p.name && p.name.trim());
    const hasCustomPrint = Boolean(S.form.basic?.isCustomPrintAvailable);
    if (!hasPlayerPrints && !hasCustomPrint) {
      target.checked = true;
      S.form.allowNonePrint = true;
      showNotice("error", "Cannot remove 'None' option", [
        "This product currently has no player prints and custom print is disabled.",
        "Customers must have at least one purchase option. Add player prints or enable custom print first.",
      ]);
      return;
    }
  }

  // If custom print is disabled while allowNonePrint is off, check if player prints exist
  if (path === "basic.isCustomPrintAvailable" && !value) {
    const hasPlayerPrints = (S.form.prints || []).some((p) => p.name && p.name.trim());
    if (!hasPlayerPrints && S.form.allowNonePrint === false) {
      S.form.allowNonePrint = true;
      toast('Re-enabled "None" print option because no other prints are available.');
      renderPanel();
    }
  }

  setPath(path, value);
  markDirty();
  refreshDerived();
}

function onListInput(target) {
  const list = S.form[target.dataset.list];
  const row = list[Number(target.dataset.i)];
  if (!row) return;
  row[target.dataset.field] = target.value;
  markDirty();
  refreshDerived();
}

async function addImages(gender, fileList) {
  const problems = [];
  const files = [...fileList];
  for (const rawFile of files) {
    if (!IMAGE_TYPES.includes(rawFile.type)) {
      problems.push(`${rawFile.name}: only PNG, JPG or WEBP images are allowed.`);
      continue;
    }
    if (rawFile.size > MAX_IMAGE_BYTES) {
      problems.push(`${rawFile.name}: larger than 5MB.`);
      continue;
    }
    const file = await optimizeImage(rawFile, { maxWidth: 1200, maxHeight: 1500 });
    S.form.design.images.push({ id: null, url: URL.createObjectURL(file), file, gender, isMain: false, displayOrder: 0 });
  }
  S.form.design.images = normalizeImages(S.form.design.images);
  markDirty();
  renderPanel();
  if (problems.length) showNotice("error", "Some images were skipped", problems);
}

function moveImage(index, dir) {
  const images = S.form.design.images;
  const gender = images[index].gender;
  const inGroup = images.map((img, i) => (String(img.gender) === String(gender) ? i : -1)).filter((i) => i >= 0);
  const pos = inGroup.indexOf(index);
  const swapWith = inGroup[pos + dir];
  if (swapWith === undefined) return;
  [images[index], images[swapWith]] = [images[swapWith], images[index]];
  S.form.design.images = normalizeImages(images);
}

function handleAction(el) {
  const i = Number(el.dataset.i);
  switch (el.dataset.action) {
    case "tab":
      S.tab = el.dataset.tab;
      renderTabs();
      renderPanel();
      return;
    case "lang":
      S.lang = el.dataset.lang;
      renderPanel();
      return;
    case "save":
      save();
      return;
    case "stock-add": {
      const type = S.form.stock[S.form.stock.length - 1]?.stockType || ENUMS.gender[0].value;
      const taken = S.form.stock.filter((s) => s.stockType === type).map((s) => s.size);
      const size = ENUMS.size.find((o) => !taken.includes(o.value))?.value || ENUMS.size[0].value;
      S.form.stock.push({ size, stockType: type, quantity: "0" });
      break;
    }
    case "stock-del":
      S.form.stock.splice(i, 1);
      break;
    case "print-add":
      S.form.prints.push({ name: "", number: "" });
      break;
    case "print-del": {
      S.form.prints.splice(i, 1);
      const remainingPlayerPrints = S.form.prints.some((p) => p.name && p.name.trim());
      const hasCustom = Boolean(S.form.basic?.isCustomPrintAvailable);
      if (!remainingPlayerPrints && !hasCustom && S.form.allowNonePrint === false) {
        S.form.allowNonePrint = true;
        toast('Re-enabled "None" print option because no other prints remain.');
      }
      break;
    }
    case "remove-collection":
      S.form.collections = S.form.collections.filter((id) => String(id) !== el.dataset.id);
      break;
    case "img-main": {
      const img = S.form.design.images[i];
      S.form.design.images.forEach((x) => String(x.gender) === String(img.gender) && (x.isMain = false));
      img.isMain = true;
      break;
    }
    case "img-move":
      moveImage(i, Number(el.dataset.dir));
      break;
    case "img-del": {
      const [gone] = S.form.design.images.splice(i, 1);
      if (gone.file && gone.url) URL.revokeObjectURL(gone.url);
      S.form.design.images = normalizeImages(S.form.design.images);
      break;
    }
    default:
      return;
  }
  markDirty();
  renderPanel();
  renderSide();
}

function bindEvents() {
  const page = $("page");

  page.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (el && !el.disabled) handleAction(el);
  });
  $("editorActions").addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (el && !el.disabled) handleAction(el);
  });

  const onFieldEvent = (e) => {
    const t = e.target;
    if (t.matches("[data-bind]")) onBind(t);
    else if (t.matches("[data-list]")) onListInput(t);
    else if (t.matches("[data-collection-add]") && e.type === "change" && t.value) {
      const opt = S.collectionOptions.find((o) => String(o.id) === t.value);
      S.form.collections.push(opt ? opt.id : t.value);
      markDirty();
      renderPanel();
    } else if (t.matches("[data-add-images]") && e.type === "change") {
      addImages(t.dataset.addImages, t.files);
    }
  };
  page.addEventListener("input", onFieldEvent);
  page.addEventListener("change", onFieldEvent);

  window.addEventListener("beforeunload", (e) => {
    if (S.dirty && !S.saving) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
}

/* ==========================================================
   SAVING
   ========================================================== */

function setSaving(on) {
  S.saving = on;
  const btn = $("saveBtn");
  if (btn) btn.disabled = on;
  if ($("saveLabel")) $("saveLabel").textContent = on ? "Saving…" : S.mode === "create" ? "Create Product" : "Save Changes";
}

async function saveCreate() {
  const result = await createProduct(createFormData(S.form));
  if (!succeeded(result)) {
    showNotice("error", messageOf(result, "Couldn't create the product."), detailsOf(result));
    return;
  }
  const newId = result.data?.id;
  setProductPrintConfig(newId || S.form.design.slug, {
    allowNone: S.form.allowNonePrint,
    allowFemalePrints: S.form.allowFemalePrints,
    slug: S.form.design.slug,
  });
  S.dirty = false;
  toast("Product created.");
  setTimeout(() => (window.location.href = "products.html"), 700);
}

async function saveEdit() {
  const { form, original: o, perm, id } = S;
  const jobs = [];

  const printConfigChanged =
    S.form.allowNonePrint !== S.original?.allowNonePrint ||
    S.form.allowFemalePrints !== S.original?.allowFemalePrints;

  if (printConfigChanged) {
    setProductPrintConfig(id, {
      allowNone: S.form.allowNonePrint,
      allowFemalePrints: S.form.allowFemalePrints,
      slug: S.form.design.slug,
    });
    if (S.original) {
      S.original.allowNonePrint = S.form.allowNonePrint;
      S.original.allowFemalePrints = S.form.allowFemalePrints;
    }
  }

  const add = (key, label, body, run) => body && jobs.push({ key, label, run: () => run(body) });
  if (perm.basic) add("basic", "Basic information", diffBasic(o.basic, form.basic), (b) => editProductBasic(id, b));
  if (perm.design) add("design", "Design (slug, names, images)", diffDesign(o.design, form.design), (d) => editProductDesign(id, designFormData(d)));
  if (perm.collections) add("collections", "Collections", diffCollections(o.collections, form.collections), (b) => editProductCollections(id, b));
  if (perm.prints) add("prints", "Player prints", diffPrints(o.prints, form.prints), (b) => editProductPrints(id, b));
  if (perm.stock) add("stock", "Sizes & stock", diffStock(o.stock, form.stock), (b) => editProductStock(id, b));

  if (!jobs.length) {
    if (printConfigChanged) {
      S.dirty = false;
      toast("Product print settings saved.");
      return;
    }
    toast("No changes to save.");
    return;
  }

  const done = [];
  const failed = [];
  for (const job of jobs) {
    const result = await job.run();
    if (succeeded(result)) done.push(job.key);
    else failed.push([`${job.label}: ${messageOf(result, "couldn't be saved.")}`, ...detailsOf(result)].join(" — "));
  }

  // Re-read the product so what's on screen is what's really saved.
  const fresh = await getProduct(id);
  if (fresh.status === 200) {
    S.product = unwrap(fresh.data);
    const freshForm = buildForm(S.product);
    done.forEach((key) => {
      if (key === "design") S.form.design.images.forEach((img) => img.file && img.url && URL.revokeObjectURL(img.url));
      S.form[key] = freshForm[key];
      S.original[key] = snapshot(freshForm[key]);
    });
  }

  renderAll();
  if (fresh.status !== 200 && done.length) {
    showNotice("error", "Your changes were saved, but the page couldn't refresh. Please reload it before editing again.");
    return;
  }
  if (failed.length) {
    showNotice("error", `${done.length ? "Some changes were saved, but " : ""}${failed.length} could not be saved:`, failed);
  } else {
    S.dirty = false;
    hideNotice();
    toast("Product saved.");
  }
}

async function save() {
  if (S.saving) return;
  hideNotice();

  const errors = validate(S.form, { mode: S.mode });
  if (errors.length) {
    showNotice("error", "Please fix the following before saving:", errors);
    return;
  }

  setSaving(true);
  try {
    await (S.mode === "create" ? saveCreate() : saveEdit());
  } finally {
    setSaving(false);
  }
}

/* ==========================================================
   LOADING
   ========================================================== */

async function start() {
  initLayout();
  computePermissions();
  bindEvents();

  if (S.mode === "create" && !S.caps.create) {
    window.location.replace("products.html");
    return;
  }

  const collectionsPromise = getCollectionOptions().then(({ options }) => (S.collectionOptions = options));
  const sourceId = editId || duplicateId;

  if (sourceId) {
    const result = await getProduct(sourceId);
    if (result.status !== 200 || !unwrap(result.data)) {
      $("page").classList.remove("is-loading");
      $("editorTitle").textContent = "Product";
      $("editorSubtitle").textContent = "";
      showNotice("error", messageOf(result, "Couldn't load this product."));
      $("tabs").innerHTML = "";
      $("tabPanel").innerHTML = `<div class="card panel"><a class="btn" href="products.html">${icon("arrowLeft")}Back to Products</a></div>`;
      hydrateIcons();
      return;
    }
    const dto = unwrap(result.data);

    if (editId) {
      S.product = dto;
      S.form = buildForm(dto);
      S.original = {
        allowNonePrint: S.form.allowNonePrint,
        allowFemalePrints: S.form.allowFemalePrints,
        basic: snapshot(S.form.basic),
        design: snapshot(S.form.design),
        collections: snapshot(S.form.collections),
        prints: snapshot(S.form.prints),
        stock: snapshot(S.form.stock),
      };
    } else {
      S.form = duplicateForm(dto);
      S.mode = "create";
      computePermissions();
    }
  }

  await collectionsPromise;
  $("page").classList.remove("is-loading");
  renderAll();

  if (duplicateId && S.mode === "create") {
    showNotice("info", "Duplicating a product", ["Add a new SKU, slug and images, then create it. Sizes, prints and descriptions were copied."]);
    window.scrollTo({ top: 0 });
  }
}

/* kept at the very end so every const above exists first */
if (guardPage("products")) start();
