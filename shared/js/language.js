/**
 * shared/js/language.js
 * ------------------------------------------------------
 * Single source of truth for "which language does the API talk back in".
 * This does NOT translate the UI — it only controls the Accept-Language
 * header sent with every request, so error/response messages come back
 * in the chosen language. api-core.js reads from here automatically.
 * ------------------------------------------------------
 */

const LANG_KEY = "mk_lang";
const DEFAULT_LANG = "en";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "es", label: "Español" },
];

/**
 * Messages that never come from the backend (e.g. the request failed
 * before reaching the server at all), so we translate them ourselves.
 */
export const CLIENT_MESSAGES = {
  networkError: {
    en: "Can't reach the server. Please check your connection.",
    ar: "تعذر الوصول إلى السيرفر. من فضلك تحقق من اتصالك بالإنترنت.",
    es: "No se pudo conectar con el servidor. Comprueba tu conexión.",
  },
  sessionExpired: {
    en: "Your session has expired. Please login again.",
    ar: "انتهت صلاحية جلستك. من فضلك سجّل الدخول مرة أخرى.",
    es: "Tu sesión ha caducado. Por favor, inicia sesión de nuevo.",
  },
};

export function getClientMessage(key) {
  const lang = getLanguage();
  return CLIENT_MESSAGES[key]?.[lang] || CLIENT_MESSAGES[key]?.en || "";
}

export function getLanguage() {
  return localStorage.getItem(LANG_KEY) || DEFAULT_LANG;
}

export function setLanguage(code) {
  const isSupported = SUPPORTED_LANGUAGES.some((l) => l.code === code);
  localStorage.setItem(LANG_KEY, isSupported ? code : DEFAULT_LANG);
}
