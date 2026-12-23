/**
 * dashboard/js/collections/collection-editor.js
 * ------------------------------------------------------
 * Page logic for dashboard/pages/collection-edit.html
 *   Add Collection   collection-edit.html
 *   Edit Collection  collection-edit.html?id=3
 * Create = one multipart POST. Edit = one multipart PUT with only what changed.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { icon, hydrateIcons } from "../icons.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { collectionCaps } from "../permissions.js";
import { toast } from "../ui.js";
import { esc, humanize, formatDateTime, parseUtc, resolveImageUrl, formatNumber } from "../format.js";
import { ENUMS } from "../products/products-config.js";
import {
  emptyForm,
  buildForm,
  existingLanguages,
  validate,
  createFormData,
  diffEdit,
  editFormData,
  clone,
} from "./collection-model.js";
import {
  getCollection,
  getCollections,
  createCollection,
  editCollection,
  unwrap,
  pageOf,
  succeeded,
  messageOf,
  detailsOf,
} from "./collections-api.js";
import { optimizeImage } from "../image-optimizer.js";

const $ = (id) => document.getElementById(id);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

const editId = new URLSearchParams(window.location.search).get("id");

const S = {
  mode: editId ? "edit" : "create",
  id: editId,
  dto: null,
  form: emptyForm(),
  original: null,
  existing: [], // languages that already exist in the database (edit mode)
  lang: ENUMS.language[0].value,
  previewUrl: "", // object URL of a newly chosen image
  dirty: false,
  saving: false,
  caps: collectionCaps(getUserInfo()?.userRole),
};

const canEdit = () => (S.mode === "create" ? S.caps.create : S.caps.edit);
const dis = () => (canEdit() ? "" : "disabled");
const getPath = (path) => path.split(".").reduce((o, k) => o?.[k], S.form);
function setPath(path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  keys.reduce((o, k) => (o[k] = o[k] ?? {}), S.form)[last] = value;
}
const languages = () => {
  const known = ENUMS.language.map((l) => l.value);
  const extra = Object.keys(S.form.translations).filter((k) => !known.includes(k));
  return [...ENUMS.language, ...extra.map((value) => ({ value, label: humanize(value) }))];
};
const nameForTitle = () => {
  const t = Object.values(S.form.translations).find((x) => x.name);
  return t ? t.name : S.form.slug || `#${S.id}`;
};

/* ==========================================================
   RENDERING
   ========================================================== */

function renderHeader() {
  const create = S.mode === "create";
  $("editorTitle").textContent = create ? "Add Collection" : "Edit Collection";
  $("editorSubtitle").textContent = create ? "Create a new collection to organize your products." : `Update “${nameForTitle()}” and its details.`;
  document.title = `${create ? "Add Collection" : "Edit Collection"} — MK Galácticos`;

  const buttons = [];
  if (create) buttons.push(`<a class="btn" href="collections.html">Cancel</a>`);
  if (canEdit()) {
    buttons.push(
      `<button type="button" class="btn btn--gold" id="saveBtn" data-action="save">${icon("check")}<span id="saveLabel">${create ? "Create Collection" : "Save Changes"}</span></button>`
    );
  }
  $("editorActions").innerHTML = buttons.join("");
}

function inputField({ path, label, type = "text", required = false, placeholder = "", hint = "", min, step }) {
  const id = `f-${path.replace(/[^a-z0-9]/gi, "-")}`;
  return `
    <div class="field">
      <label for="${id}">${esc(label)}${required ? ' <span class="req">*</span>' : ""}</label>
      <input class="input" id="${id}" type="${type}" data-bind="${path}" value="${esc(getPath(path))}"
        placeholder="${esc(placeholder)}" ${min !== undefined ? `min="${min}"` : ""} ${step ? `step="${step}"` : ""} ${dis()} />
      ${hint ? `<span class="hint">${esc(hint)}</span>` : ""}
    </div>`;
}

function renderMain() {
  const langs = languages();
  if (!langs.some((l) => l.value === S.lang)) S.lang = langs[0].value;
  const t = S.form.translations[S.lang] || { name: "", description: "" };
  // In edit mode a language the collection doesn't have yet can't be added (the API only edits existing ones)
  const langLocked = S.mode === "edit" && !S.existing.includes(S.lang);

  $("mainPanel").innerHTML = `
    <section class="card panel">
      <div class="panel__head"><h2>General Information</h2></div>
      <div class="form-grid">
        ${inputField({ path: "slug", label: "Slug", required: true, placeholder: "real-madrid-legends", hint: "Used in the collection URL. Lowercase letters, numbers and dashes." })}
        ${inputField({ path: "displayOrder", label: "Display Order", type: "number", required: true, min: 1, step: 1, hint: "Lower numbers appear first. The other collections shift automatically." })}
      </div>
    </section>

    <section class="card panel">
      <div class="panel__head"><h2>Name &amp; Description</h2></div>
      <p class="panel__sub">${S.mode === "create" ? "Every language needs a name and a description." : "Update the text for each language."}</p>
      <div class="lang-tabs">${langs
        .map((l) => {
          const tr = S.form.translations[l.value] || { name: "", description: "" };
          const filled = tr.name.trim() && tr.description.trim();
          return `<button type="button" class="lang-tab ${l.value === S.lang ? "is-active" : ""}" data-action="lang" data-lang="${esc(l.value)}">
            <span class="dot ${filled ? "" : "is-empty"}" data-dot="${esc(l.value)}"></span>${esc(l.label)}</button>`;
        })
        .join("")}</div>
      ${
        langLocked
          ? `<div class="empty-box">This collection has no ${esc(S.lang)} text yet, and the API can't add a new language when editing.</div>`
          : `<div class="stack">
              <div class="field"><label for="tName">Collection Name</label>
                <input class="input" id="tName" data-bind="translations.${esc(S.lang)}.name" value="${esc(t.name)}" placeholder="e.g. Real Madrid Legends" ${dis()} /></div>
              <div class="field"><label for="tDesc">Description</label>
                <textarea class="textarea" id="tDesc" data-bind="translations.${esc(S.lang)}.description" placeholder="A short description shown with the collection" ${dis()}>${esc(t.description)}</textarea></div>
            </div>`
      }
    </section>`;
}

function coverPreview() {
  const src = S.previewUrl || resolveImageUrl(S.form.imageUrl);
  return `<div class="cover-preview">${
    src
      ? `<img src="${esc(src)}" alt="Cover image preview" />`
      : `<div class="cover-preview__empty">${icon("image")}<span>No image yet</span></div>`
  }</div>`;
}

function renderSide() {
  const current = String(S.form.status);
  const options = ENUMS.visibility.some((o) => o.value === current) || !current ? ENUMS.visibility : [...ENUMS.visibility, { value: current, label: humanize(current), hint: "" }];

  const info =
    S.mode === "edit" && S.dto
      ? `<section class="card panel">
          <div class="panel__head"><h2>Details</h2></div>
          <dl class="kv">
            <div><dt>Products</dt><dd><a class="link-num" href="products.html?collectionId=${encodeURIComponent(S.id)}">${esc(formatNumber(S.dto.productsCount ?? 0))}</a></dd></div>
            <div><dt>Created</dt><dd>${esc(S.dto.createdAt ? formatDateTime(parseUtc(S.dto.createdAt)) : "—")}</dd></div>
            <div><dt>Updated</dt><dd>${esc(S.dto.updatedAt ? formatDateTime(parseUtc(S.dto.updatedAt)) : "—")}</dd></div>
          </dl>
        </section>`
      : "";

  $("sidePanel").innerHTML = `
    <section class="card panel">
      <div class="panel__head"><h2>Cover Image</h2></div>
      ${coverPreview()}
      ${
        canEdit()
          ? `<label class="drop" style="margin-top:12px">${icon("upload")}<strong>${S.form.imageUrl || S.previewUrl ? "Change image" : "Choose an image"}</strong>
              <span class="hint">PNG, JPG or WEBP up to 5MB. Cut-out photos (transparent background) work best.</span>
              <input type="file" accept="${IMAGE_TYPES.join(",")}" data-cover /></label>`
          : ""
      }
      ${S.mode === "create" ? `<span class="hint" style="display:block;margin-top:8px">The cover image is required.</span>` : ""}
    </section>

    <section class="card panel">
      <div class="panel__head"><h2>Status</h2></div>
      <div class="radio-cards">
        ${options
          .map(
            (o) => `<label class="radio-card">
              <input type="radio" name="status" value="${esc(o.value)}" data-bind="status" ${String(o.value) === current ? "checked" : ""} ${dis()} />
              <span><strong>${esc(o.label)}</strong><small>${esc(o.hint || "")}</small></span>
            </label>`
          )
          .join("")}
      </div>
    </section>
    ${info}`;
}

function renderAll() {
  renderHeader();
  renderMain();
  renderSide();
}

function refreshDots() {
  document.querySelectorAll("[data-dot]").forEach((dot) => {
    const t = S.form.translations[dot.dataset.dot] || { name: "", description: "" };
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

async function chooseImage(file) {
  if (!file) return;
  if (!IMAGE_TYPES.includes(file.type)) return showNotice("error", "That file can't be used", [`${file.name}: only PNG, JPG or WEBP images are allowed.`]);
  if (file.size > MAX_IMAGE_BYTES) return showNotice("error", "That file can't be used", [`${file.name}: larger than 5MB.`]);

  const optimized = await optimizeImage(file, { maxWidth: 1200, maxHeight: 800 });
  if (S.previewUrl) URL.revokeObjectURL(S.previewUrl);
  S.previewUrl = URL.createObjectURL(optimized);
  S.form.image = optimized;
  S.dirty = true;
  hideNotice();
  renderSide();
}

function bindEvents() {
  const page = $("page");

  const onClick = (e) => {
    const el = e.target.closest("[data-action]");
    if (!el || el.disabled) return;
    if (el.dataset.action === "lang") {
      S.lang = el.dataset.lang;
      renderMain();
    } else if (el.dataset.action === "save") save();
  };
  page.addEventListener("click", onClick);
  $("editorActions").addEventListener("click", onClick);

  const onField = (e) => {
    const t = e.target;
    if (t.matches("[data-bind]")) {
      if (t.type === "radio" && !t.checked) return;
      setPath(t.dataset.bind, t.type === "checkbox" ? t.checked : t.value);
      S.dirty = true;
      refreshDots();
    } else if (t.matches("[data-cover]") && e.type === "change") {
      chooseImage(t.files[0]);
    }
  };
  page.addEventListener("input", onField);
  page.addEventListener("change", onField);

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
  if ($("saveBtn")) $("saveBtn").disabled = on;
  if ($("saveLabel")) $("saveLabel").textContent = on ? "Saving…" : S.mode === "create" ? "Create Collection" : "Save Changes";
}

async function saveCreate() {
  const result = await createCollection(createFormData(S.form));
  if (!succeeded(result)) {
    showNotice("error", messageOf(result, "Couldn't create the collection."), detailsOf(result));
    return;
  }
  S.dirty = false;
  toast("Collection created.");
  setTimeout(() => (window.location.href = "collections.html"), 700);
}

async function saveEdit() {
  const diff = diffEdit(S.original, S.form, S.existing);
  if (!diff) {
    toast("No changes to save.");
    return;
  }

  const result = await editCollection(S.id, editFormData(diff));
  if (!succeeded(result)) {
    showNotice("error", messageOf(result, "Couldn't save the collection."), detailsOf(result));
    return;
  }

  // Re-read it so the page shows what is really saved.
  const fresh = await getCollection(S.id);
  if (fresh.status !== 200) {
    S.dirty = false;
    showNotice("error", "Your changes were saved, but the page couldn't refresh. Please reload it before editing again.");
    return;
  }
  if (S.previewUrl) URL.revokeObjectURL(S.previewUrl);
  S.previewUrl = "";
  loadDto(unwrap(fresh.data));
  S.dirty = false;
  hideNotice();
  renderAll();
  toast("Collection saved.");
}

async function save() {
  if (S.saving) return;
  hideNotice();

  const errors = validate(S.form, { mode: S.mode, existing: S.existing });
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

function loadDto(dto) {
  S.dto = dto;
  S.form = buildForm(dto);
  S.original = clone(S.form);
  S.existing = existingLanguages(dto);
}

async function start() {
  initLayout();
  bindEvents();

  if (S.mode === "create" && !S.caps.create) {
    window.location.replace("collections.html");
    return;
  }
  if (S.mode === "edit" && !(S.caps.details && S.caps.edit)) {
    window.location.replace("collections.html");
    return;
  }

  if (S.mode === "edit") {
    const result = await getCollection(editId);
    $("page").classList.remove("is-loading");
    if (result.status !== 200 || !unwrap(result.data)) {
      $("editorTitle").textContent = "Collection";
      $("editorSubtitle").textContent = "";
      showNotice("error", messageOf(result, "Couldn't load this collection."));
      $("mainPanel").innerHTML = `<div class="card panel"><a class="btn" href="collections.html">${icon("arrowLeft")}Back to Collections</a></div>`;
      hydrateIcons();
      return;
    }
    loadDto(unwrap(result.data));
  } else {
    // a sensible default: put the new collection last
    const list = await getCollections();
    const count = list.status === 200 ? pageOf(list.data).items.length : 0;
    S.form = emptyForm(count + 1);
    $("page").classList.remove("is-loading");
  }

  renderAll();
}

/* kept at the very end so every const above exists first */
if (guardPage("collections")) start();
