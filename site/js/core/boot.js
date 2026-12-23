/*
 * site/js/core/boot.js  — a CLASSIC script, loaded in <head> before anything paints.
 * It only sets <html lang dir data-theme> from what the visitor chose last time,
 * so there is no flash of the wrong theme / wrong direction.
 * (The real logic lives in theme.js and i18n.js — keep the storage keys in sync.)
 */
(function () {
  var root = document.documentElement;
  var theme = "dark"; // default look of the brand. To follow the visitor's system instead, see the note in theme.js
  var lang = "en";
  try {
    var params = new URLSearchParams(window.location.search);
    var qTheme = params.get("theme");
    if (qTheme === "light" || qTheme === "dark") {
      theme = qTheme;
      localStorage.setItem("mk_theme", theme);
    } else {
      var savedTheme = localStorage.getItem("mk_theme");
      if (savedTheme === "light" || savedTheme === "dark") theme = savedTheme;
    }
    var qLang = params.get("lang");
    if (["en", "ar", "es"].indexOf(qLang) !== -1) {
      lang = qLang;
      localStorage.setItem("mk_lang", lang);
    } else {
      lang = localStorage.getItem("mk_lang") || "en";
    }
  } catch (e) {}
  if (["en", "ar", "es"].indexOf(lang) === -1) lang = "en";

  root.setAttribute("data-theme", theme);
  root.setAttribute("lang", lang);
  root.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  root.classList.add("i18n-pending");
  // safety net: never leave the page hidden if something fails to load
  setTimeout(function () { root.classList.remove("i18n-pending"); }, 2500);
})();
