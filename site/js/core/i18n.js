/**
 * site/js/core/i18n.js
 * ------------------------------------------------------
 * Languages: English, Arabic (right-to-left), Spanish.
 *   t("home.popular.title")            -> the text in the current language
 *   <h2 data-i18n="home.popular.title">  -> translated automatically
 *   data-i18n-placeholder / -aria-label / -title  work the same way
 * The chosen language is stored by shared/js/language.js (the same key the
 * login pages use) and is ALSO what api-core.js sends as Accept-Language,
 * so product names, collection names and API messages follow the language too.
 * Changing the language reloads the page so that API data is fetched again.
 * ------------------------------------------------------
 */

import { getLanguage, setLanguage, SUPPORTED_LANGUAGES } from "../../../shared/js/language.js";

let dict = {};
let fallback = {};

export { SUPPORTED_LANGUAGES };
export const getLang = getLanguage;
export const isRtl = () => getLanguage() === "ar";

const LOCALES = { en: "en-US", ar: "ar-EG-u-nu-latn", es: "es-ES" }; // Arabic keeps Latin digits
export const getLocale = () => LOCALES[getLanguage()] || "en-US";

const lookup = (obj, key) => key.split(".").reduce((o, k) => (o === undefined || o === null ? undefined : o[k]), obj);

/** Text (or the raw array/object, e.g. t("home.hero")) for a key. Falls back to English, then to the key. */
export function t(key, vars) {
  let value = lookup(dict, key);
  if (value === undefined) value = lookup(fallback, key);
  if (value === undefined) return key;
  if (typeof value === "string" && vars) value = value.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
  return value;
}

export function translateDom(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder)));
  root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel)));
  root.querySelectorAll("[data-i18n-title]").forEach((el) => el.setAttribute("title", t(el.dataset.i18nTitle)));
}

export async function initI18n() {
  const lang = getLanguage();
  const load = async (code) => (await import(`../../lang/${code}.js`)).default;

  fallback = await load("en");
  dict = lang === "en" ? fallback : await load(lang).catch(() => fallback);

  const root = document.documentElement;
  root.lang = lang;
  root.dir = isRtl() ? "rtl" : "ltr";
  translateDom(document);
  root.classList.remove("i18n-pending");
}

export function changeLanguage(code) {
  setLanguage(code);
  window.location.reload();
}
