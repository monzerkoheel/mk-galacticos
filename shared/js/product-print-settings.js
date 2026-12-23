/**
 * shared/js/product-print-settings.js
 * ------------------------------------------------------------------
 * Stores and retrieves product print customization flags, such as
 * whether the "None" (plain kit) option is displayed or hidden.
 *
 * Persisted in localStorage ("mk_product_print_settings").
 * ------------------------------------------------------------------
 */

const STORAGE_KEY = "mk_product_print_settings";

/**
 * Returns all configured print settings { [productIdOrSlug]: { allowNone: boolean } }
 * @returns {Record<string, { allowNone?: boolean }>}
 */
export function getAllProductPrintConfigs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

/**
 * Get the print config for a specific product by ID or Slug.
 * Defaults to { allowNone: true, allowFemalePrints: true }.
 *
 * @param {string|number} id
 * @param {string} [slug]
 * @returns {{ allowNone: boolean, allowFemalePrints: boolean }}
 */
export function getProductPrintConfig(id, slug) {
  const configs = getAllProductPrintConfigs();
  const byId = id != null ? configs[String(id)] : null;
  const bySlug = slug ? configs[String(slug)] : null;
  const found = byId || bySlug;

  return {
    allowNone: found && typeof found.allowNone === "boolean" ? found.allowNone : true,
    allowFemalePrints: found && typeof found.allowFemalePrints === "boolean" ? found.allowFemalePrints : true,
  };
}

/**
 * Save print config for a product. Stores under both id and slug if available.
 *
 * @param {string|number} id
 * @param {{ allowNone?: boolean, allowFemalePrints?: boolean, slug?: string }} config
 */
export function setProductPrintConfig(id, config = {}) {
  try {
    const configs = getAllProductPrintConfigs();
    const prev = (id != null ? configs[String(id)] : null) || (config.slug ? configs[String(config.slug)] : null) || {};
    const entry = {
      allowNone: config.allowNone !== undefined ? config.allowNone !== false : (prev.allowNone !== false),
      allowFemalePrints: config.allowFemalePrints !== undefined ? config.allowFemalePrints !== false : (prev.allowFemalePrints !== false),
      updatedAt: new Date().toISOString(),
    };

    if (id != null) {
      configs[String(id)] = entry;
    }
    if (config.slug) {
      configs[String(config.slug)] = entry;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
  } catch (err) {
    console.warn("[product-print-settings] Failed to save config to localStorage:", err);
  }
}
