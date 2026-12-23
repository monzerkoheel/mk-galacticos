/**
 * site/js/core/theme.js
 * ------------------------------------------------------
 * Dark / light mode. boot.js has already put the saved theme on <html>
 * before the page painted; this file handles the toggle + remembering it.
 * (Default is dark. To follow the visitor's OS instead, change the default in
 *  boot.js to: matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
 * ------------------------------------------------------
 */

const KEY = "mk_theme";

export const getTheme = () => (document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");

export function setTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(KEY, next);
  } catch (_) {
    /* storage blocked: the choice just won't be remembered */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", next === "light" ? "#f7f0e6" : "#08080a");
}

export const toggleTheme = () => setTheme(getTheme() === "light" ? "dark" : "light");
