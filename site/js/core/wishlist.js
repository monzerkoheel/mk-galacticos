/**
 * site/js/core/wishlist.js
 * ------------------------------------------------------
 * Manages client-side wishlist state and synchronization:
 *   - LocalStorage + memory caching for instant UI updates on refresh
 *   - Syncs with GET /api/UserInformation/user-wish-list
 *   - Handles POST/DELETE with duplicate resilience (self-healing)
 * ------------------------------------------------------
 */

import { fetchWishlist, addToWishlist, removeFromWishlist } from "./api.js";
import { isSignedIn } from "./session.js";
import { toast } from "../components/toast.js";
import { t } from "./i18n.js";
import { authUrl } from "./routes.js";

const STORAGE_KEY = "mk_wishlist_ids";

// In-memory Set of product IDs currently favorited
let wishlistIds = new Set();

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return new Set(arr.map(Number));
      }
    }
  } catch (_) {}
  return new Set();
}

function writeStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...wishlistIds]));
  } catch (_) {}
}

// Initial hydration from local storage
wishlistIds = readStorage();

/** Check synchronously if a product is in the user's wishlist */
export const isWishlisted = (id) => isInWishlist(id);
export function isInWishlist(productId) {
  if (!productId || !isSignedIn()) return false;
  return wishlistIds.has(Number(productId));
}

/** Update all matching heart buttons in the document */
export function syncWishlistDom(productId, isFavorited) {
  const idStr = String(productId);
  const buttons = document.querySelectorAll(`[data-fav="${idStr}"]`);
  const label = t(isFavorited ? "common.removeFromWishlist" : "common.addToWishlist");
  buttons.forEach((btn) => {
    btn.setAttribute("aria-pressed", isFavorited ? "true" : "false");
    btn.setAttribute("aria-label", label);
    btn.title = label;
  });
}

/**
 * Fetch the latest wishlist from the server if signed in.
 * Updates local cache and syncs any product cards currently in DOM.
 */
export async function loadWishlist() {
  if (!isSignedIn()) {
    wishlistIds.clear();
    writeStorage();
    return wishlistIds;
  }

  try {
    const { status, data } = await fetchWishlist();
    if (status === 200) {
      const list = Array.isArray(data) ? data : (data?.results || data?.data || []);
      if (Array.isArray(list)) {
        wishlistIds = new Set(list.map((item) => Number(item.id || item.productId)));
        writeStorage();
        wishlistIds.forEach((id) => syncWishlistDom(id, true));
      }
    }
  } catch (_) {
    // Keep local cache on network hiccup
  }
  return wishlistIds;
}

/**
 * Toggle wishlist item state.
 * Handles duplicate add gracefully (if backend already has it, syncs to active).
 */
export async function toggleWishlist(productId, triggerBtn) {
  if (!isSignedIn()) {
    window.location.href = authUrl("login.html");
    return;
  }

  const id = Number(productId);
  if (!id) return;

  const wasOn = isInWishlist(id);

  if (triggerBtn) triggerBtn.disabled = true;

  try {
    if (wasOn) {
      // User wants to remove
      const result = await removeFromWishlist(id);
      if (result.status === 401) {
        window.location.href = authUrl("login.html");
        return;
      }

      const msg = (result.data?.message || result.data?.Message || "").toLowerCase();
      // 200 OK or 400 with "not found" / "not in wishlist" means it is no longer in wishlist
      if (result.status === 200 || msg.includes("not") || msg.includes("notfound")) {
        wishlistIds.delete(id);
        writeStorage();
        syncWishlistDom(id, false);
        toast(t("common.removeFromWishlist"), "info");
      } else {
        toast(result.data?.message || result.data?.Message || t("common.loadError"), "error");
      }
    } else {
      // User wants to add
      const result = await addToWishlist(id);
      if (result.status === 401) {
        window.location.href = authUrl("login.html");
        return;
      }

      const rawMsg = result.data?.message || result.data?.Message || "";
      const msg = rawMsg.toLowerCase();
      const isAlready = result.status === 400 && (rawMsg.includes("Exit") || msg.includes("already") || msg.includes("exist"));

      if (result.status === 200 || isAlready) {
        wishlistIds.add(id);
        writeStorage();
        syncWishlistDom(id, true);
        toast(t("common.addToWishlist"), "success");
      } else {
        toast(rawMsg || t("common.loadError"), "error");
      }
    }
  } catch (err) {
    toast(t("common.loadError"), "error");
  } finally {
    if (triggerBtn) triggerBtn.disabled = false;
  }
}
