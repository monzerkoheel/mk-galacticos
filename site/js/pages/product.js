/**
 * site/js/pages/product.js
 * ------------------------------------------------------
 * Interactive controller for Single Product Details page.
 * ------------------------------------------------------
 */

import { fetchProductById, fetchProducts, addProductReview, rateProduct } from "../site-api.js";
import { addCartItem } from "../core/api.js";
import { isSignedIn } from "../core/session.js";
import { formatMoney, esc } from "../core/utils.js";
import { t, getLang } from "../core/i18n.js";
import { route, productUrl, authUrl } from "../core/routes.js";
import { isInWishlist, loadWishlist, toggleWishlist } from "../core/wishlist.js";
import { icon } from "../components/icons.js";
import { toast } from "../components/toast.js";
import { getProductPrintConfig } from "../../../shared/js/product-print-settings.js";

const ALL_SIZES = ["S", "M", "L", "XL", "XXL"];
const SIZE_ENUM = { S: 0, M: 1, L: 2, XL: 3, XXL: 4 };
const GENDER_ENUM = { Men: 0, Women: 1 };

let product = null;
let selectedGender = "Men";
let selectedPrintType = "none"; // 'none' | 'player' | 'custom'
let selectedPlayerPrintId = null;
let selectedSize = null;
let quantity = 1;

function parseProductQuery() {
  const search = window.location.search.replace(/^\?/, "").trim();
  const params = new URLSearchParams(window.location.search);

  let id = params.get("id");
  let slug = params.get("slug");

  if (!slug && !id && search.length > 0) {
    const firstPart = search.split("&")[0];
    if (!firstPart.includes("=")) {
      if (!isNaN(Number(firstPart))) {
        id = firstPart;
      } else {
        slug = decodeURIComponent(firstPart);
      }
    }
  }

  return {
    id: id || null,
    slug: slug || null,
    guide: params.get("guide") || null,
  };
}

export async function initPage() {
  await loadWishlist();
  const query = parseProductQuery();
  const rawId = query.id;
  const rawSlug = query.slug;

  await loadProduct(rawId, rawSlug);
  renderProductDetails();
  await renderSuggested();
  setupInteractivity();

  const guideParam = query.guide;
  if (guideParam) {
    if (guideParam.toLowerCase() === "women") {
      selectedGender = "Women";
    } else if (guideParam.toLowerCase() === "men") {
      selectedGender = "Men";
    }
    renderGenderImages();
    renderSizesSelector();
    document.getElementById("sizeGuideBtn")?.click();
  }
}

async function loadProduct(rawId, rawSlug) {
  let targetId = rawId;
  let resolvedSlug = rawSlug;

  // If only slug is provided, or rawId is non-numeric (slug was passed as id)
  if (!targetId && rawSlug) {
    try {
      const activeRes = await fetchProducts({ pageSize: 100 });
      const items = activeRes?.data?.data || activeRes?.data || [];
      if (Array.isArray(items)) {
        const found = items.find((p) => String(p.slug || "").toLowerCase() === rawSlug.toLowerCase());
        if (found) {
          targetId = found.id;
          resolvedSlug = found.slug;
        }
      }
    } catch (_) {}
  } else if (rawId && isNaN(Number(rawId))) {
    try {
      const activeRes = await fetchProducts({ pageSize: 100 });
      const items = activeRes?.data?.data || activeRes?.data || [];
      if (Array.isArray(items)) {
        const found = items.find((p) => String(p.slug || "").toLowerCase() === rawId.toLowerCase());
        if (found) {
          targetId = found.id;
          resolvedSlug = found.slug;
        }
      }
    } catch (_) {}
  }

  if (targetId) {
    try {
      const res = await fetchProductById(targetId);
      if (res && res.ok && res.data && res.data.id) {
        product = res.data;

        // Determine initial available gender
        const avail = String(product.availableFor || "").toLowerCase();
        if (avail === "women" || product.availableFor === 1) {
          selectedGender = "Women";
        } else {
          selectedGender = "Men";
        }

        // If we don't have resolvedSlug yet, find it from the active products list
        if (!resolvedSlug) {
          try {
            const activeRes = await fetchProducts({ pageSize: 100 });
            const items = activeRes?.data?.data || activeRes?.data || [];
            if (Array.isArray(items)) {
              const found = items.find((p) => String(p.id) === String(targetId));
              if (found && found.slug) resolvedSlug = found.slug;
            }
          } catch (_) {}
        }

        // Beautify URL in browser address bar: clean ?<slug> with no "slug="
        if (resolvedSlug) {
          const expectedSearch = `?${encodeURIComponent(resolvedSlug)}`;
          if (window.location.search !== expectedSearch) {
            const cleanUrl = `${window.location.pathname}${expectedSearch}`;
            window.history.replaceState(null, "", cleanUrl);
          }
        }
        return;
      }
    } catch (e) {
      console.warn("Could not fetch product from API:", e);
    }
  }
  product = null;
}

function renderProductDetails() {
  const layout = document.querySelector(".product-detail-layout");

  if (!product) {
    if (layout) {
      layout.innerHTML = `
        <div class="product-not-found" style="grid-column: 1 / -1; text-align: center; padding: 100px 20px;">
          <span class="icon" style="display: block; margin: 0 auto 16px; width: 64px; height: 64px; color: var(--gold);">${icon("shirt")}</span>
          <h2 style="color: #fff; font-size: 1.8rem; margin-bottom: 12px;">${t("catalog.noProductsFound") || "Product Not Found"}</h2>
          <p style="color: var(--text-dim); margin-bottom: 24px; font-size: 1rem; max-width: 480px; margin-left: auto; margin-right: auto;">${t("catalog.noProductsHint") || "The requested kit or item does not exist or is currently unavailable."}</p>
          <a href="${route("products")}" class="btn btn--primary">${t("catalog.allProducts") || "Browse All Products"}</a>
        </div>
      `;
    }
    const suggestedSec = document.querySelector(".suggested-section");
    if (suggestedSec) suggestedSec.style.display = "none";
    return;
  }

  // Title, Price, Description
  const titleEl = document.getElementById("productTitle");
  const priceEl = document.getElementById("productPrice");
  const descEl = document.getElementById("productDesc");
  const ratingEl = document.getElementById("productRatingRow");

  if (titleEl) titleEl.textContent = product.name;
  
  if (priceEl) {
    const price = Number(product.price) || 0;
    const sale = Number(product.salePrice) || 0;
    const onSale = sale > 0 && sale < price;
    if (onSale) {
      priceEl.innerHTML = `<span class="price-current">${formatMoney(sale)}</span> <span class="price-old" style="font-size: 1.15rem; color: var(--text-dim, #888); text-decoration: line-through; margin-inline-start: 12px; font-weight: 500;">${formatMoney(price)}</span>`;
    } else {
      priceEl.textContent = formatMoney(price);
    }
  }

  if (descEl) descEl.textContent = product.description || "";

  // Render 5 interactive stars with average rating (or all lit up if no ratings yet) + count
  renderRatingStars();

  // Sync wishlist button state
  const favBtn = document.getElementById("favProductBtn");
  if (favBtn && product) {
    favBtn.dataset.fav = product.id;
    const inWish = isInWishlist(product.id);
    favBtn.setAttribute("aria-pressed", String(inWish));
    favBtn.classList.toggle("is-active", inWish);
  }

  // 1. Render Gender Pills based on availableFor
  renderGenderSelector();

  // 2. Render Images based on current selectedGender
  renderGenderImages();

  // 3. Render Available Prints (None, Players, Custom)
  renderPrintsSelector();

  // 4. Render Sizes & Stock Availability based on selectedGender
  renderSizesSelector();
}

/** Render Gender Pills based on product.availableFor */
function renderGenderSelector() {
  const genderContainer = document.getElementById("genderContainer");
  const genderBlock = document.getElementById("genderOptionBlock");
  if (!genderContainer) return;

  const avail = String(product.availableFor || "").toLowerCase();
  const isMenOnly = avail === "men" || product.availableFor === 0;
  const isWomenOnly = avail === "women" || product.availableFor === 1;

  if (isMenOnly) {
    selectedGender = "Men";
    genderContainer.innerHTML = `<button type="button" class="gender-pill is-active" data-gender="Men">${t("product.men") || "Men"}</button>`;
  } else if (isWomenOnly) {
    selectedGender = "Women";
    genderContainer.innerHTML = `<button type="button" class="gender-pill is-active" data-gender="Women">${t("product.women") || "Women"}</button>`;
  } else {
    // Unisex or Both
    genderContainer.innerHTML = `
      <button type="button" class="gender-pill ${selectedGender === "Men" ? "is-active" : ""}" data-gender="Men">${t("product.men") || "Men"}</button>
      <button type="button" class="gender-pill ${selectedGender === "Women" ? "is-active" : ""}" data-gender="Women">${t("product.women") || "Women"}</button>
    `;
  }

  // Listeners for gender switch
  genderContainer.querySelectorAll(".gender-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const g = btn.dataset.gender;
      if (g === selectedGender) return;
      selectedGender = g;
      genderContainer.querySelectorAll(".gender-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      // Switch images to that gender
      renderGenderImages();
      // Switch stock availability to that gender
      renderSizesSelector();
      // Switch prints options based on gender
      renderPrintsSelector();
    });
  });
}

/** Render Images for currently selected gender */
function renderGenderImages() {
  const mainImg = document.getElementById("mainProductImage");
  const thumbsContainer = document.getElementById("thumbnailsContainer");

  let imgs = [];
  if (selectedGender === "Women") {
    if (Array.isArray(product.femaleImages) && product.femaleImages.length) {
      imgs = product.femaleImages.map((img) => img.imageUrl || img).filter(Boolean);
    }
  } else {
    if (Array.isArray(product.maleImages) && product.maleImages.length) {
      imgs = product.maleImages.map((img) => img.imageUrl || img).filter(Boolean);
    }
  }

  // If selected gender has no specific photos, fallback to the other or mainImageUrl
  if (!imgs.length) {
    const allImages = [...(product.maleImages || []), ...(product.femaleImages || [])];
    imgs = allImages.map((img) => img.imageUrl || img).filter(Boolean);
  }
  if (!imgs.length && product.mainImageUrl) {
    imgs = [product.mainImageUrl];
  }

  if (imgs.length && mainImg) {
    mainImg.src = imgs[0];
  }

  if (thumbsContainer) {
    if (imgs.length > 1) {
      thumbsContainer.innerHTML = imgs
        .map(
          (src, idx) => `
          <button type="button" class="thumb-btn ${idx === 0 ? "is-active" : ""}" data-idx="${idx}">
            <img src="${esc(src)}" alt="" loading="lazy" />
          </button>
        `
        )
        .join("");

      thumbsContainer.querySelectorAll(".thumb-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.idx);
          thumbsContainer.querySelectorAll(".thumb-btn").forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          if (mainImg) mainImg.src = imgs[idx];
        });
      });
    } else {
      thumbsContainer.innerHTML = "";
    }
  }
}

/** Render Available Prints: None, Players, Custom */
function renderPrintsSelector() {
  const printsWrap = document.getElementById("printsContainer");
  const customFields = document.getElementById("customPrintFields");
  const printsBlock = document.getElementById("printsOptionBlock") || printsWrap?.closest(".option-block");
  if (!printsWrap) return;

  const playerPrints = Array.isArray(product.availablePrints) ? product.availablePrints : [];
  const hasCustom = Boolean(product.isCustomPrintAvailable);
  const printConfig = getProductPrintConfig(product.id, product.slug);
  const allowNone = printConfig.allowNone !== false || (!playerPrints.length && !hasCustom);

  const isUnisex = String(product.availableFor || "").toLowerCase() === "unisex" || product.availableFor === 2;
  const isWomenSelected = selectedGender === "Women";
  const printsDisabledForFemale = isUnisex && isWomenSelected && printConfig.allowFemalePrints === false;

  // Ensure prints block is always visible
  if (printsBlock) printsBlock.style.display = "";

  // If prints are disabled for women on this unisex kit, keep prints section visible with "None" only
  if (printsDisabledForFemale) {
    if (customFields) customFields.style.display = "none";
    selectedPrintType = "none";
    selectedPlayerPrintId = null;

    printsWrap.innerHTML = `
      <button type="button" class="print-pill is-active" data-type="none">
        ${t("product.printNone") || "None"}
      </button>
    `;
    return;
  }

  // If None is disabled, ensure selectedPrintType defaults to a valid available print option
  if (!allowNone && selectedPrintType === "none") {
    if (playerPrints.length > 0) {
      selectedPrintType = "player";
      selectedPlayerPrintId = playerPrints[0].id;
    } else if (hasCustom) {
      selectedPrintType = "custom";
      selectedPlayerPrintId = null;
    }
  }

  let html = "";
  if (allowNone) {
    html += `
      <button type="button" class="print-pill ${selectedPrintType === "none" ? "is-active" : ""}" data-type="none">
        ${t("product.printNone") || "None"}
      </button>
    `;
  }

  // Player prints
  playerPrints.forEach((pr) => {
    const active = selectedPrintType === "player" && selectedPlayerPrintId === pr.id;
    html += `
      <button type="button" class="print-pill ${active ? "is-active" : ""}" data-type="player" data-id="${pr.id}">
        ${esc(pr.name)} #${esc(pr.number)}
      </button>
    `;
  });

  // Custom print
  if (hasCustom) {
    const active = selectedPrintType === "custom";
    html += `
      <button type="button" class="print-pill ${active ? "is-active" : ""}" data-type="custom">
        ${t("product.customPrint") || "Custom Print"}
      </button>
    `;
  }

  printsWrap.innerHTML = html;

  // Sync custom input visibility
  if (customFields) {
    customFields.style.display = selectedPrintType === "custom" ? "flex" : "none";
  }

  // Click handler
  printsWrap.querySelectorAll(".print-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      printsWrap.querySelectorAll(".print-pill").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");

      const type = btn.dataset.type;
      selectedPrintType = type;

      if (type === "player") {
        selectedPlayerPrintId = Number(btn.dataset.id);
      } else {
        selectedPlayerPrintId = null;
      }

      if (customFields) {
        customFields.style.display = type === "custom" ? "flex" : "none";
      }
    });
  });
}

/** Render Sizes in fixed order (S, M, L, XL, XXL) with stock validation for selectedGender */
function renderSizesSelector() {
  const sizeWrap = document.getElementById("sizeContainer");
  const addToCartBtn = document.getElementById("addToCartBtn");
  const addToCartText = document.getElementById("addToCartBtnText");
  if (!sizeWrap) return;

  const stockList = Array.isArray(product.stock) ? product.stock : [];

  // Helper to check quantity for a size and current selectedGender
  const getQty = (sz) => {
    const row = stockList.find((s) => {
      const matchSize = String(s.size).toUpperCase() === sz;
      const typeStr = String(s.stockType || "").toLowerCase();
      const matchGender = !s.stockType || typeStr === selectedGender.toLowerCase() || (selectedGender === "Men" && s.stockType === 0) || (selectedGender === "Women" && s.stockType === 1);
      return matchSize && matchGender;
    });
    return row ? Number(row.stockQuantity) || 0 : 0;
  };

  const sizeAvailability = ALL_SIZES.map((sz) => ({
    size: sz,
    quantity: getQty(sz),
  }));

  const availableSizes = sizeAvailability.filter((s) => s.quantity > 0).map((s) => s.size);

  // If current selectedSize is unavailable in this gender, switch to first available
  if (!availableSizes.includes(selectedSize)) {
    selectedSize = availableSizes.length > 0 ? availableSizes[0] : null;
  }

  // Render pills
  sizeWrap.innerHTML = sizeAvailability
    .map((item) => {
      const isAvail = item.quantity > 0;
      const isSelected = item.size === selectedSize;
      return `
        <button type="button" 
          class="size-pill ${isSelected ? "is-active" : ""} ${!isAvail ? "is-disabled" : ""}" 
          data-size="${item.size}"
          ${!isAvail ? 'disabled aria-disabled="true"' : ""}
          title="${isAvail ? `${item.quantity} in stock` : (t("product.outOfStock") || "Out of Stock")}">
          ${item.size}
        </button>
      `;
    })
    .join("");

  // Update Add to Cart Button state
  if (availableSizes.length === 0) {
    if (addToCartBtn) addToCartBtn.disabled = true;
    if (addToCartText) addToCartText.textContent = t("product.outOfStock") || "Out of Stock";
  } else {
    if (addToCartBtn) addToCartBtn.disabled = false;
    if (addToCartText) addToCartText.textContent = t("product.addToCart") || "ADD TO CART";
  }

  // Pill click handlers
  sizeWrap.querySelectorAll(".size-pill:not(.is-disabled)").forEach((btn) => {
    btn.addEventListener("click", () => {
      sizeWrap.querySelectorAll(".size-pill").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      selectedSize = btn.dataset.size;
    });
  });
}

/** Render 5 Interactive Rating Stars with Average or Full fallback + Count */
function renderRatingStars() {
  const ratingEl = document.getElementById("productRatingRow");
  if (!ratingEl || !product) return;

  const storageKey = `mk_rating_${product.id}`;
  const userStoredRating = Number(localStorage.getItem(storageKey)) || null;

  let avg = Number(product.averageRating) || 0;
  let count = Number(product.ratingCount) || 0;

  // If user rated locally, reflect it
  if (userStoredRating && count === 0) {
    avg = userStoredRating;
    count = 1;
  }

  // User requirement:
  // 1) 5 stars lit with the product average rating
  // 2) If no ratings yet, all 5 stars lit up
  // 3) If there are ratings, small count next to/below stars
  const hasRating = count > 0 || avg > 0;
  const displayRating = hasRating ? avg : 5; // All 5 lit if no ratings yet!

  function getStarClass(i, ratingVal) {
    if (ratingVal >= i) return "is-filled";
    if (ratingVal >= i - 0.5) return "is-half";
    return "";
  }

  ratingEl.innerHTML = `
    <div class="product-stars-interactive" id="productStarsInteractive" role="radiogroup" aria-label="Product rating">
      ${[1, 2, 3, 4, 5].map((i) => `
        <button type="button" class="star-btn ${getStarClass(i, displayRating)}" data-star-val="${i}" aria-label="${i} stars" title="${i} / 5">★</button>
      `).join("")}
    </div>
    ${hasRating && count > 0 ? `<span class="product-rating-count-small">(${count})</span>` : ""}
  `;

  // Attach hover and click rating interactions
  const starsContainer = document.getElementById("productStarsInteractive");
  if (!starsContainer) return;
  const starBtns = starsContainer.querySelectorAll(".star-btn");

  starBtns.forEach((btn) => {
    const val = Number(btn.dataset.starVal);

    // Hover effect: light up stars up to hovered one
    btn.addEventListener("mouseenter", () => {
      starsContainer.classList.add("is-hovering");
      starBtns.forEach((s) => {
        const sVal = Number(s.dataset.starVal);
        s.classList.toggle("hover-active", sVal <= val);
      });
    });

    // Click: submit customer rating
    btn.addEventListener("click", async () => {
      const isAr = getLang() === "ar";

      if (!isSignedIn()) {
        toast(
          isAr
            ? "يرجى تسجيل الدخول أولاً لتقييم المنتج."
            : "Please sign in first to rate this product.",
          "warning"
        );
        return;
      }

      try {
        btn.disabled = true;
        const res = await rateProduct(product.id, val);

        if (res && (res.ok || res.status === 200)) {
          // Save rating locally
          localStorage.setItem(storageKey, String(val));

          // Calculate new local avg and count
          const newCount = count > 0 ? (userStoredRating ? count : count + 1) : 1;
          const newAvg = count > 0
            ? Math.round((((avg * count) + val) / newCount) * 10) / 10
            : val;

          product.averageRating = newAvg;
          product.ratingCount = newCount;

          renderRatingStars();

          const successMsg = res.data?.message || (isAr
            ? `تم تسجيل تقييمك بنجاح (${val}/5)!`
            : `Thank you for rating (${val}/5)! Your feedback has been recorded.`);
          toast(successMsg, "success");
        } else {
          const errMsg = res?.data?.message || res?.data?.Message || (isAr
            ? "تعذر إرسال التقييم."
            : "Could not submit rating.");
          toast(errMsg, "error");
        }
      } catch (err) {
        console.error("Rate product error:", err);
        toast(isAr ? "حدث خطأ أثناء إرسال التقييم" : "Network error while rating", "error");
      } finally {
        btn.disabled = false;
      }
    });
  });

  starsContainer.addEventListener("mouseleave", () => {
    starsContainer.classList.remove("is-hovering");
    starBtns.forEach((s) => s.classList.remove("hover-active"));
  });
}

async function renderSuggested() {
  const container = document.getElementById("suggestedProductsGrid");
  const section = document.querySelector(".suggested-section");
  if (!container) return;

  try {
    const res = await fetchProducts({ pageSize: 6 });
    let items = [];
    const payload = res?.data;
    if (Array.isArray(payload)) items = payload;
    else if (Array.isArray(payload?.data)) items = payload.data;
    else if (Array.isArray(payload?.items)) items = payload.items;

    if (product?.id) {
      items = items.filter((p) => p.id !== product.id);
    }
    items = items.slice(0, 4);

    if (!items.length) {
      if (section) section.style.display = "none";
      return;
    }

    if (section) section.style.display = "";
    container.innerHTML = items
      .map(
        (p) => `
      <article class="suggested-card">
        <a href="${esc(productUrl(p.slug || p.id))}" class="suggested-card__thumb">
          <img src="${esc(p.mainImageUrl || p.imageUrl || (p.maleImages?.[0]?.imageUrl) || (p.femaleImages?.[0]?.imageUrl) || '')}" alt="${esc(p.name)}" loading="lazy" />
        </a>
        <div class="suggested-card__info">
          <a href="${esc(productUrl(p.slug || p.id))}" class="suggested-card__title">${esc(p.name)}</a>
          <div class="suggested-card__meta">${esc(p.collectionName || "")}</div>
          <div class="suggested-card__price">${formatMoney(p.salePrice || p.price)}</div>
        </div>
      </article>
    `
      )
      .join("");
  } catch {
    if (section) section.style.display = "none";
  }
}

function setupInteractivity() {
  // Quantity buttons
  const qtyInput = document.getElementById("qtyInput");
  document.getElementById("qtyMinusBtn")?.addEventListener("click", () => {
    if (quantity > 1) {
      quantity--;
      if (qtyInput) qtyInput.value = quantity;
    }
  });

  document.getElementById("qtyPlusBtn")?.addEventListener("click", () => {
    quantity++;
    if (qtyInput) qtyInput.value = quantity;
  });

  // Wishlist Toggle
  const favBtn = document.getElementById("favProductBtn");
  favBtn?.addEventListener("click", async () => {
    if (!product) return;
    await toggleWishlist(product.id, favBtn);
    const inWish = isInWishlist(product.id);
    favBtn.setAttribute("aria-pressed", String(inWish));
    favBtn.classList.toggle("is-active", inWish);
  });

  // Add To Cart
  document.getElementById("addToCartBtn")?.addEventListener("click", async () => {
    if (!product) return;

    if (!isSignedIn()) {
      toast(t("product.signInRequired") || "Please sign in to add items to your cart", "warning");
      setTimeout(() => {
        window.location.href = authUrl("login.html");
      }, 1200);
      return;
    }

    if (!selectedSize) {
      toast("Please select an available size", "warning");
      return;
    }

    const printConfig = getProductPrintConfig(product.id, product.slug);
    const isUnisex = String(product.availableFor || "").toLowerCase() === "unisex" || product.availableFor === 2;
    const isWomenSelected = selectedGender === "Women";
    const printsDisabledForFemale = isUnisex && isWomenSelected && printConfig.allowFemalePrints === false;

    const allowNone = printConfig.allowNone !== false || (!product.availablePrints?.length && !product.isCustomPrintAvailable);
    if (!printsDisabledForFemale && !allowNone && selectedPrintType === "none") {
      toast("Please select a player print or custom print for this edition", "warning");
      return;
    }

    const customNameInput = document.getElementById("customPrintName");
    const customNumInput = document.getElementById("customPrintNumber");
    let customName = null;
    let customNum = null;

    if (selectedPrintType === "custom") {
      customName = customNameInput?.value?.trim() || null;
      const parsedNum = parseInt(customNumInput?.value?.trim(), 10);
      customNum = !isNaN(parsedNum) ? parsedNum : null;

      if (!customName && customNum === null) {
        toast("Please provide custom print name or number", "warning");
        return;
      }
    }

    const payload = {
      productId: product.id,
      gender: GENDER_ENUM[selectedGender] ?? 0,
      size: SIZE_ENUM[selectedSize] ?? 1,
      isCustomPrint: printsDisabledForFemale ? false : selectedPrintType === "custom",
      productPrintId: printsDisabledForFemale ? null : (selectedPrintType === "player" ? selectedPlayerPrintId : null),
      customPrintName: printsDisabledForFemale ? null : customName,
      customPrintNumber: printsDisabledForFemale ? null : customNum,
      quantity: quantity,
    };

    const addBtn = document.getElementById("addToCartBtn");
    try {
      if (addBtn) addBtn.disabled = true;
      const res = await addCartItem(payload);
      if (res && (res.ok || res.status === 200 || res.status === 204)) {
        toast(t("cart.addedSuccess") || `Added ${quantity}x "${product.name}" to cart!`, "success");
        window.dispatchEvent(new CustomEvent("mk_cart_updated"));
      } else {
        const msg = res?.data?.message || res?.data?.Message || "Could not add item to cart.";
        toast(msg, "error");
      }
    } catch (err) {
      console.error("Add to cart error:", err);
      toast("Network error. Please try again.", "error");
    } finally {
      if (addBtn) addBtn.disabled = false;
    }
  });

  setupSizeGuideModal();
}

/** Setup Size Guide Modal behavior */
function setupSizeGuideModal() {
  const modal = document.getElementById("sizeGuideModal");
  const openBtn = document.getElementById("sizeGuideBtn");
  const closeBtn = document.getElementById("closeSizeGuideBtn");
  const modalImg = document.getElementById("sizeGuideModalImg");
  const menTab = document.getElementById("sizeGuideTabMen");
  const womenTab = document.getElementById("sizeGuideTabWomen");

  if (!modal || !openBtn) return;

  function updateGuideImage(gender) {
    const isWomen = gender === "Women";
    if (modalImg) {
      modalImg.src = isWomen
        ? "../../assets/images/size-guide-women.jpg"
        : "../../assets/images/size-guide-men.jpg";
      modalImg.alt = isWomen ? "Women's Crop Top Size Guide" : "Men's T-Shirt Size Guide";
    }
    if (menTab) menTab.classList.toggle("is-active", !isWomen);
    if (womenTab) womenTab.classList.toggle("is-active", isWomen);
  }

  function openModal() {
    const avail = (product?.availableForStr || "").toLowerCase();
    const isMenOnly = avail === "men" || product?.availableFor === 0;
    const isWomenOnly = avail === "women" || product?.availableFor === 1;

    if (menTab) menTab.style.display = isWomenOnly ? "none" : "inline-block";
    if (womenTab) womenTab.style.display = isMenOnly ? "none" : "inline-block";

    updateGuideImage(selectedGender);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  openBtn.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", closeModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });

  menTab?.addEventListener("click", () => updateGuideImage("Men"));
  womenTab?.addEventListener("click", () => updateGuideImage("Women"));
}
