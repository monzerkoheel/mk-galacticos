/**
 * dashboard/js/website/website-editor.js
 * ------------------------------------------------------
 * Storefront Customizer logic for dashboard/pages/website.html
 * Enables Admin, Manager, Editor, and Owner to customize:
 * - Home Hero banner (Dark/Light images, link toggle, spotlight card, product link)
 * - Shop by collection 4-tile miniature interactive grid (with duplicate prevention)
 * - Fan Requests & Exclusive Drops promo banners
 * - Returns & Shipping / Refund banner
 * - Full Multilingual editing (English, Arabic, Spanish) with live language switching
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { toast, confirmDialog } from "../ui.js";
import { esc } from "../format.js";
import { apiFetch } from "../../../shared/js/api-core.js";
import { request } from "../dashboard-api.js";
import {
  getWebsiteConfig,
  saveWebsiteConfig,
  resetWebsiteConfig,
  resolveConfigImage,
  getLocalizedText,
  DEFAULT_WEBSITE_CONFIG,
} from "../../../shared/js/website-config.js";

const $ = (id) => document.getElementById(id);

let state = {
  config: null,
  collections: [],
  products: [],
  editLang: "en", // "en" | "ar" | "es"
  heroPreviewTheme: "dark",
  shipPreviewTheme: "dark",
};

/** Convert file input to base64 Data URL */
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function resolveHeroImg(img) {
  return resolveConfigImage(img || "hero-1.jpg", "home", "../../");
}

function resolveShippingImg(img) {
  return resolveConfigImage(img || "returns-box-dark.jpg", "shipping", "../../");
}

function resolvePromoImg(img, fallbackFile) {
  return resolveConfigImage(img || fallbackFile, "home", "../../");
}

function extractItems(res) {
  if (!res) return [];
  const d = res.data !== undefined ? res.data : res;
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") {
    if (Array.isArray(d.data)) return d.data;
    if (Array.isArray(d.items)) return d.items;
    if (Array.isArray(d.result)) return d.result;
    if (Array.isArray(d.products)) return d.products;
  }
  return [];
}

/* ==========================================================
   INITIALIZATION & DATA LOADING
   ========================================================== */
async function loadApiData() {
  try {
    const [colRes, prodRes] = await Promise.all([
      request("/api/Collections/all")
        .then((r) => (r?.ok ? r : apiFetch("/api/Collections")))
        .catch(() => apiFetch("/api/Collections")),
      request("/api/Products/all-products?PageSize=100")
        .then((r) => (r?.ok ? r : apiFetch("/api/Products/active-products?PageSize=100")))
        .catch(() => apiFetch("/api/Products/active-products?PageSize=100")),
    ]);

    const rawCols = extractItems(colRes);
    if (rawCols.length > 0) {
      state.collections = rawCols;
    } else {
      state.collections = [
        { id: "1", name: "Real Madrid Legends", description: "Authentic retro kits from golden eras", imageUrl: "assets/images/home/collection-a.png" },
        { id: "2", name: "Cristiano Ronaldo Editions", description: "Iconic #7 jerseys across club history", imageUrl: "assets/images/home/collection-b.png" },
        { id: "3", name: "International Teams", description: "World Cup & Continental national kits", imageUrl: "assets/images/home/collection-c.png" },
      ];
    }

    const rawProds = extractItems(prodRes);
    state.products = rawProds;
  } catch (err) {
    console.warn("Could not load API dependencies for website editor", err);
    state.collections = [
      { id: "1", name: "Real Madrid Legends", description: "Authentic retro kits from golden eras", imageUrl: "assets/images/home/collection-a.png" },
      { id: "2", name: "Cristiano Ronaldo Editions", description: "Iconic #7 jerseys across club history", imageUrl: "assets/images/home/collection-b.png" },
      { id: "3", name: "International Teams", description: "World Cup & Continental national kits", imageUrl: "assets/images/home/collection-c.png" },
    ];
  }
}

function populateProductSelect() {
  const sel = $("heroProductSelect");
  if (!sel) return;

  const currentId = state.config?.hero?.productId ? String(state.config.hero.productId) : "";
  let html = `<option value="">Default (All Products Page)</option>`;

  let foundCurrent = false;
  state.products.forEach((p) => {
    const id = String(p.id ?? p.Id ?? p.productId ?? p.ProductId ?? "");
    if (!id) return;
    const name = p.name || p.Name || p.title || p.Title || "Unnamed Product";
    const sku = (p.sku || p.Sku) ? `[${p.sku || p.Sku}] ` : "";
    const priceVal = p.salePrice ?? p.SalePrice ?? p.price ?? p.Price;
    const price = priceVal !== undefined ? ` (${priceVal} EGP)` : "";
    const selected = currentId && id === currentId;
    if (selected) foundCurrent = true;
    html += `<option value="${esc(id)}" ${selected ? "selected" : ""}>${esc(sku + name + price)}</option>`;
  });

  if (currentId && !foundCurrent) {
    html += `<option value="${esc(currentId)}" selected>Product #${esc(currentId)} (Currently Selected)</option>`;
  }

  sel.innerHTML = html;
  if (currentId) {
    sel.value = currentId;
  }
}

function populateCollectionPickers() {
  const slots = ["tileA", "tileB", "tileW", "tileC"];

  slots.forEach((slotKey) => {
    const sel = $(`slotSelect_${slotKey}`);
    if (!sel) return;

    const currentVal = getSlotDropdownValue(slotKey);

    let html = `
      <option value="random">🎲 Random Collection</option>
      <option value="women">👗 Women's Collection</option>
    `;

    if (state.collections.length > 0) {
      html += `<optgroup label="Store Collections">`;
      state.collections.forEach((c) => {
        const val = `col_${c.id}`;
        html += `<option value="${esc(val)}">${esc(c.name)}</option>`;
      });
      html += `</optgroup>`;
    }

    sel.innerHTML = html;
    sel.value = currentVal;
  });

  validateCollections();
  updateCollectionPreviews();
}

function getSlotDropdownValue(slotKey) {
  const slotData = state.config.collections[slotKey] || {};
  if (slotData.type === "women") return "women";
  if (slotData.type === "collection" && slotData.collectionId) {
    return `col_${slotData.collectionId}`;
  }
  return "random";
}

/* ==========================================================
   COLLECTIONS VALIDATION & DUPLICATE PREVENTION
   ========================================================== */
function validateCollections() {
  const slots = ["tileA", "tileB", "tileW", "tileC"];
  const chosenValues = [];
  let hasDuplicate = false;

  slots.forEach((slotKey) => {
    const sel = $(`slotSelect_${slotKey}`);
    const slotEl = document.querySelector(`[data-slot-key="${slotKey}"]`);
    if (!sel) return;

    const val = sel.value;

    if (val !== "random") {
      if (chosenValues.includes(val)) {
        hasDuplicate = true;
        slotEl?.style.setProperty("border-color", "var(--red)");
      } else {
        chosenValues.push(val);
        slotEl?.style.removeProperty("border-color");
      }
    } else {
      slotEl?.style.removeProperty("border-color");
    }
  });

  const alertBox = $("duplicateAlert");
  const saveBtn = $("saveBtn");

  if (hasDuplicate) {
    alertBox.hidden = false;
    if (saveBtn) saveBtn.disabled = true;
  } else {
    alertBox.hidden = true;
    if (saveBtn) saveBtn.disabled = false;
  }

  return !hasDuplicate;
}

function updateCollectionPreviews() {
  const slots = ["tileA", "tileB", "tileW", "tileC"];

  slots.forEach((slotKey) => {
    const sel = $(`slotSelect_${slotKey}`);
    const titleEl = $(`slotTitle_${slotKey}`);
    const textEl = $(`slotText_${slotKey}`);
    const imgEl = $(`slotImg_${slotKey}`);

    if (!sel || !titleEl || !imgEl) return;

    const val = sel.value;

    if (val === "women") {
      titleEl.textContent = "Women's Collection";
      textEl.textContent = "Tailored cuts for queens.";
      imgEl.src = resolveConfigImage("women-collection.png", "home", "../../");
      imgEl.hidden = false;
    } else if (val.startsWith("col_")) {
      const colId = val.replace("col_", "");
      const col = state.collections.find((c) => String(c.id) === String(colId));
      if (col) {
        titleEl.textContent = col.name;
        textEl.textContent = col.description || "Official club collection";
        const imgSrc = col.imageUrl
          ? (col.imageUrl.startsWith("http") ? col.imageUrl : `../../${col.imageUrl.replace(/^\//, "")}`)
          : "";
        if (imgSrc) {
          imgEl.src = imgSrc;
          imgEl.hidden = false;
        } else {
          imgEl.hidden = true;
        }
      }
    } else {
      titleEl.textContent = "Random Collection";
      textEl.textContent = "Dynamically selected from active store collections.";
      imgEl.hidden = true;
    }
  });
}

/* ==========================================================
   MULTILINGUAL TEXT HELPER FUNCTIONS
   ========================================================== */
function getFieldVal(fieldObj) {
  if (!fieldObj) return "";
  if (typeof fieldObj === "string") return fieldObj;
  return fieldObj[state.editLang] ?? fieldObj.en ?? "";
}

function saveCurrentLanguageTexts() {
  const lang = state.editLang;

  // Hero
  state.config.hero.badge[lang] = $("heroBadge").value.trim();
  state.config.hero.name[lang] = $("heroName").value.trim();
  state.config.hero.number[lang] = $("heroNumber").value.trim();
  state.config.hero.subtitle[lang] = $("heroSubtitle").value.trim();
  state.config.hero.cta[lang] = $("heroCta").value.trim();

  // Promos
  state.config.promos.fan.title[lang] = $("promoFanTitle").value.trim();
  state.config.promos.fan.text[lang] = $("promoFanText").value.trim();
  state.config.promos.fan.cta[lang] = $("promoFanCta").value.trim();

  state.config.promos.drops.title[lang] = $("promoDropsTitle").value.trim();
  state.config.promos.drops.text[lang] = $("promoDropsText").value.trim();
  state.config.promos.drops.cta[lang] = $("promoDropsCta").value.trim();

  // Shipping
  state.config.shippingBanner.badge[lang] = $("shipBadge").value.trim();
  state.config.shippingBanner.title[lang] = $("shipTitle").value.trim();
  state.config.shippingBanner.subtitle[lang] = $("shipSubtitle").value.trim();
}

function populateTextsForLanguage() {
  const lang = state.editLang;
  const def = DEFAULT_WEBSITE_CONFIG;

  // Hero
  $("heroBadge").value = getFieldVal(state.config.hero.badge) || def.hero.badge[lang] || "";
  $("heroName").value = getFieldVal(state.config.hero.name) || def.hero.name[lang] || "";
  $("heroNumber").value = getFieldVal(state.config.hero.number) || def.hero.number[lang] || "";
  $("heroSubtitle").value = getFieldVal(state.config.hero.subtitle) || def.hero.subtitle[lang] || "";
  $("heroCta").value = getFieldVal(state.config.hero.cta) || def.hero.cta[lang] || "";

  // Promos
  $("promoFanTitle").value = getFieldVal(state.config.promos.fan.title) || def.promos.fan.title[lang] || "";
  $("promoFanText").value = getFieldVal(state.config.promos.fan.text) || def.promos.fan.text[lang] || "";
  $("promoFanCta").value = getFieldVal(state.config.promos.fan.cta) || def.promos.fan.cta[lang] || "";

  $("promoDropsTitle").value = getFieldVal(state.config.promos.drops.title) || def.promos.drops.title[lang] || "";
  $("promoDropsText").value = getFieldVal(state.config.promos.drops.text) || def.promos.drops.text[lang] || "";
  $("promoDropsCta").value = getFieldVal(state.config.promos.drops.cta) || def.promos.drops.cta[lang] || "";

  // Shipping
  $("shipBadge").value = getFieldVal(state.config.shippingBanner.badge) || def.shippingBanner.badge[lang] || "";
  $("shipTitle").value = getFieldVal(state.config.shippingBanner.title) || def.shippingBanner.title[lang] || "";
  $("shipSubtitle").value = getFieldVal(state.config.shippingBanner.subtitle) || def.shippingBanner.subtitle[lang] || "";

  // Set document editing direction attribute
  document.body.setAttribute("data-editing-lang", lang);

  updateHeroCardPreview();
  updatePromoPreviews();
  updateShippingCardPreview();
}

function bindLanguageSwitch() {
  document.querySelectorAll("[data-edit-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.editLang === state.editLang) return;

      // 1. Save inputs of current language first
      saveCurrentLanguageTexts();

      // 2. Switch active language
      state.editLang = btn.dataset.editLang;
      document.querySelectorAll("[data-edit-lang]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");

      // 3. Populate new language values
      populateTextsForLanguage();

      toast(`Now editing in ${btn.textContent.trim()}`, "info");
    });
  });
}

/* ==========================================================
   HERO BANNER BINDINGS & LIVE PREVIEW
   ========================================================== */
function bindHeroForm() {
  const c = state.config.hero;

  $("heroDarkInput").value = c.darkImage || "hero-1.jpg";
  $("heroLightInput").value = c.lightImage || "hero-1-light.jpg";
  $("heroSameImage").checked = Boolean(c.sameImage);
  toggleHeroLightField(Boolean(c.sameImage));

  updateHeroPreviews();

  // Inputs live feedback
  ["heroBadge", "heroName", "heroNumber", "heroSubtitle", "heroCta"].forEach((id) => {
    $(id).addEventListener("input", () => {
      saveCurrentLanguageTexts();
      updateHeroCardPreview();
    });
  });

  $("heroDarkInput").addEventListener("input", () => {
    if ($("heroSameImage").checked) {
      $("heroLightInput").value = $("heroDarkInput").value;
    }
    updateHeroPreviews();
  });

  $("heroLightInput").addEventListener("input", updateHeroPreviews);

  $("heroSameImage").addEventListener("change", (e) => {
    toggleHeroLightField(e.target.checked);
    if (e.target.checked) {
      $("heroLightInput").value = $("heroDarkInput").value;
    }
    updateHeroPreviews();
  });

  // File Uploads
  $("heroDarkFile").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    $("heroDarkInput").value = dataUrl;
    if ($("heroSameImage").checked) {
      $("heroLightInput").value = dataUrl;
    }
    updateHeroPreviews();
  });

  $("heroLightFile").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    $("heroLightInput").value = dataUrl;
    updateHeroPreviews();
  });

  // Preview theme toggle (Dark / Light)
  document.querySelectorAll("[data-preview-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-preview-theme]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      state.heroPreviewTheme = btn.dataset.previewTheme;
      updateHeroPreviews();
    });
  });
}

function toggleHeroLightField(isSame) {
  const lightField = $("heroLightField");
  if (!lightField) return;
  if (isSame) {
    lightField.style.opacity = "0.5";
    lightField.style.pointerEvents = "none";
  } else {
    lightField.style.opacity = "1";
    lightField.style.pointerEvents = "auto";
  }
}

function updateHeroCardPreview() {
  $("previewBadge").textContent = $("heroBadge").value || "NEW KIT";
  $("previewName").textContent = $("heroName").value || "Mbappé";
  $("previewNumber").textContent = $("heroNumber").value || "#10";
  $("previewSubtitle").textContent = $("heroSubtitle").value || "Real Madrid 2025/26";
  $("previewCta").textContent = ($("heroCta").value || "Shop Now") + " →";
}

function updateHeroPreviews() {
  const darkSrc = resolveHeroImg($("heroDarkInput").value);
  const lightSrc = resolveHeroImg($("heroLightInput").value) || darkSrc;

  $("heroDarkPreview").src = darkSrc;
  $("heroLightPreview").src = lightSrc;

  const replica = $("heroReplica");
  const isLight = state.heroPreviewTheme === "light";
  replica.setAttribute("data-preview-theme", state.heroPreviewTheme);
  replica.style.backgroundImage = `url('${isLight ? lightSrc : darkSrc}')`;

  updateHeroCardPreview();
}

/* ==========================================================
   PROMO BANNERS BINDINGS
   ========================================================== */
function bindPromosForm() {
  const p = state.config.promos;

  $("promoFanInput").value = p.fan.image || "fan-request.png";
  $("promoDropsInput").value = p.drops.image || "exclusive-drop.png";

  updatePromoPreviews();

  ["promoFanTitle", "promoFanText", "promoFanCta", "promoDropsTitle", "promoDropsText", "promoDropsCta"].forEach((id) => {
    $(id).addEventListener("input", () => {
      saveCurrentLanguageTexts();
      updatePromoPreviews();
    });
  });

  $("promoFanInput").addEventListener("input", updatePromoPreviews);
  $("promoDropsInput").addEventListener("input", updatePromoPreviews);

  $("promoFanFile").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $("promoFanInput").value = await readFileAsDataUrl(file);
    updatePromoPreviews();
  });

  $("promoDropsFile").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $("promoDropsInput").value = await readFileAsDataUrl(file);
    updatePromoPreviews();
  });
}

function updatePromoPreviews() {
  // Fan
  $("fanPreviewTitle").textContent = $("promoFanTitle").value || "Fan Requests";
  $("fanPreviewText").textContent = $("promoFanText").value || "";
  $("fanPreviewCta").textContent = $("promoFanCta").value || "Request Now";
  $("fanPreviewImg").src = resolvePromoImg($("promoFanInput").value, "fan-request.png");

  // Drops
  $("dropsPreviewTitle").textContent = $("promoDropsTitle").value || "Exclusive Drops";
  $("dropsPreviewText").textContent = $("promoDropsText").value || "";
  $("dropsPreviewCta").textContent = $("promoDropsCta").value || "Discover Now";
  $("dropsPreviewImg").src = resolvePromoImg($("promoDropsInput").value, "exclusive-drop.png");
}

/* ==========================================================
   RETURNS & SHIPPING HERO BANNER BINDINGS
   ========================================================== */
function bindShippingForm() {
  const s = state.config.shippingBanner;

  $("shipDarkInput").value = s.darkImage || "returns-box-dark.jpg";
  $("shipLightInput").value = s.lightImage || "returns-box-light.jpg";
  $("shipSameImage").checked = Boolean(s.sameImage);
  toggleShipLightField(Boolean(s.sameImage));

  updateShippingPreviews();

  ["shipBadge", "shipTitle", "shipSubtitle"].forEach((id) => {
    $(id).addEventListener("input", () => {
      saveCurrentLanguageTexts();
      updateShippingCardPreview();
    });
  });

  $("shipDarkInput").addEventListener("input", () => {
    if ($("shipSameImage").checked) {
      $("shipLightInput").value = $("shipDarkInput").value;
    }
    updateShippingPreviews();
  });

  $("shipLightInput").addEventListener("input", updateShippingPreviews);

  $("shipSameImage").addEventListener("change", (e) => {
    toggleShipLightField(e.target.checked);
    if (e.target.checked) {
      $("shipLightInput").value = $("shipDarkInput").value;
    }
    updateShippingPreviews();
  });

  $("shipDarkFile").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    $("shipDarkInput").value = dataUrl;
    if ($("shipSameImage").checked) {
      $("shipLightInput").value = dataUrl;
    }
    updateShippingPreviews();
  });

  $("shipLightFile").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $("shipLightInput").value = await readFileAsDataUrl(file);
    updateShippingPreviews();
  });

  document.querySelectorAll("[data-ship-preview-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-ship-preview-theme]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      state.shipPreviewTheme = btn.dataset.shipPreviewTheme;
      updateShippingPreviews();
    });
  });
}

function toggleShipLightField(isSame) {
  const field = $("shipLightField");
  if (!field) return;
  if (isSame) {
    field.style.opacity = "0.5";
    field.style.pointerEvents = "none";
  } else {
    field.style.opacity = "1";
    field.style.pointerEvents = "auto";
  }
}

function updateShippingCardPreview() {
  $("shipPreviewBadge").textContent = $("shipBadge").value || "MK Galácticos Exclusive";
  $("shipPreviewTitle").textContent = $("shipTitle").value || "Returns & Shipping";
  $("shipPreviewSubtitle").textContent = $("shipSubtitle").value || "";
}

function updateShippingPreviews() {
  const darkSrc = resolveShippingImg($("shipDarkInput").value);
  const lightSrc = resolveShippingImg($("shipLightInput").value) || darkSrc;

  $("shipDarkPreview").src = darkSrc;
  $("shipLightPreview").src = lightSrc;

  const replica = $("shipReplica");
  const isLight = state.shipPreviewTheme === "light";
  replica.setAttribute("data-preview-theme", state.shipPreviewTheme);
  replica.style.backgroundImage = `url('${isLight ? lightSrc : darkSrc}')`;

  updateShippingCardPreview();
}

/* ==========================================================
   TABS SWITCHER & SAVE / RESET
   ========================================================== */
function bindTabs() {
  const selectTab = (tab) => {
    document.querySelectorAll(".ws-tab-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tab));
    $("panelHome").hidden = tab !== "home";
    $("panelShipping").hidden = tab !== "shipping";
  };

  document.querySelectorAll(".ws-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectTab(btn.dataset.tab);
      window.location.hash = btn.dataset.tab;
    });
  });

  if (window.location.hash === "#shipping") {
    selectTab("shipping");
  }
}

function bindSlotPickers() {
  document.querySelectorAll(".slot-picker").forEach((sel) => {
    sel.addEventListener("change", () => {
      validateCollections();
      updateCollectionPreviews();
    });
  });
}

function collectFormData() {
  saveCurrentLanguageTexts();

  const heroSame = $("heroSameImage").checked;
  const shipSame = $("shipSameImage").checked;

  const getSlotConfig = (slotKey) => {
    const val = $(`slotSelect_${slotKey}`).value;
    if (val === "women") return { type: "women", collectionId: "" };
    if (val.startsWith("col_")) return { type: "collection", collectionId: val.replace("col_", "") };
    return { type: "random", collectionId: "" };
  };

  return {
    hero: {
      darkImage: $("heroDarkInput").value.trim() || "hero-1.jpg",
      lightImage: heroSame
        ? ($("heroDarkInput").value.trim() || "hero-1.jpg")
        : ($("heroLightInput").value.trim() || "hero-1-light.jpg"),
      sameImage: heroSame,
      badge: state.config.hero.badge,
      name: state.config.hero.name,
      number: state.config.hero.number,
      subtitle: state.config.hero.subtitle,
      cta: state.config.hero.cta,
      productId: $("heroProductSelect").value,
      href: $("heroProductSelect").value
        ? `pages/product.html?id=${encodeURIComponent($("heroProductSelect").value)}`
        : "pages/products.html",
    },
    collections: {
      tileA: getSlotConfig("tileA"),
      tileB: getSlotConfig("tileB"),
      tileW: getSlotConfig("tileW"),
      tileC: getSlotConfig("tileC"),
    },
    promos: {
      fan: {
        title: state.config.promos.fan.title,
        text: state.config.promos.fan.text,
        cta: state.config.promos.fan.cta,
        image: $("promoFanInput").value.trim() || "fan-request.png",
      },
      drops: {
        title: state.config.promos.drops.title,
        text: state.config.promos.drops.text,
        cta: state.config.promos.drops.cta,
        image: $("promoDropsInput").value.trim() || "exclusive-drop.png",
      },
    },
    shippingBanner: {
      darkImage: $("shipDarkInput").value.trim() || "returns-box-dark.jpg",
      lightImage: shipSame
        ? ($("shipDarkInput").value.trim() || "returns-box-dark.jpg")
        : ($("shipLightInput").value.trim() || "returns-box-light.jpg"),
      sameImage: shipSame,
      badge: state.config.shippingBanner.badge,
      title: state.config.shippingBanner.title,
      subtitle: state.config.shippingBanner.subtitle,
    },
  };
}

function bindActions() {
  // Save Changes
  $("saveBtn").addEventListener("click", () => {
    if (!validateCollections()) {
      toast("Please resolve duplicate collections before saving.", "error");
      return;
    }

    const newConfig = collectFormData();
    const ok = saveWebsiteConfig(newConfig);
    if (ok) {
      state.config = newConfig;
      toast("Storefront customization saved successfully!", "success");
    } else {
      toast("Failed to save changes. Please try again.", "error");
    }
  });
}

/* ==========================================================
   START
   ========================================================== */
async function start() {
  initLayout();

  state.config = getWebsiteConfig();

  const params = new URLSearchParams(window.location.search);
  const qLang = params.get("editLang");
  if (["en", "ar", "es"].includes(qLang)) {
    state.editLang = qLang;
  }

  // Bind initial UI immediately from local config
  bindTabs();
  bindLanguageSwitch();
  if (state.editLang !== "en") {
    document.querySelectorAll("[data-edit-lang]").forEach((b) => b.classList.toggle("is-active", b.dataset.editLang === state.editLang));
  }
  bindHeroForm();
  populateTextsForLanguage();
  populateProductSelect();
  populateCollectionPickers();
  bindSlotPickers();
  bindPromosForm();
  bindShippingForm();
  bindActions();

  // Load API data asynchronously and refresh options when ready
  loadApiData().then(() => {
    populateProductSelect();
    populateCollectionPickers();
  });
}

if (guardPage("website")) {
  start();
}
