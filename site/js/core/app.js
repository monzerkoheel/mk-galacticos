/**
 * site/js/core/app.js
 * ------------------------------------------------------
 * Every page starts with:   await initApp({ active: "home" })
 * It loads the language, mounts the header + footer, then finds out
 * (in the background) who is signed in.
 * ------------------------------------------------------
 */

import { initI18n, translateDom } from "./i18n.js";
import { mountHeader } from "../components/header.js";
import { mountFooter } from "../components/footer.js";
import { isSignedIn, loadUser } from "./session.js";
import { loadWishlist } from "./wishlist.js";
import { initContactModalListeners } from "../components/contact-modal.js";
import { initTermsModalListeners } from "../components/terms-modal.js";
import { initPrivacyModalListeners } from "../components/privacy-modal.js";
import { initAboutModalListeners } from "../components/about-modal.js";
import { initStoryModalListeners } from "../components/story-modal.js";

export async function initApp({ active = "" } = {}) {
  // Restore saved theme before anything renders
  try {
    const savedTheme = localStorage.getItem("mk_theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
  } catch (_) {}

  await initI18n();

  const header = mountHeader(document.getElementById("siteHeader"), { active });
  mountFooter(document.getElementById("siteFooter"));
  initContactModalListeners();
  initTermsModalListeners();
  initPrivacyModalListeners();
  initAboutModalListeners();
  initStoryModalListeners();
  translateDom();

  if (isSignedIn()) {
    loadWishlist().catch(() => {});
    loadUser()
      .then((user) => header.setUser(user))
      .catch(() => {});
  }
  return { header };
}
