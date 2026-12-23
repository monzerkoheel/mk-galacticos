/**
 * site/js/core/config.js
 * ------------------------------------------------------
 * Website-wide settings in one place.
 * ------------------------------------------------------
 */

/** Prices are shown in this currency (the API returns plain numbers). */
export const CURRENCY = "EGP";

export const HOME = {
  popularKitsCount: 4, // GET /api/Products/featured-products/{count}
  collectionTiles: 3, // random active collections shown next to the Women's tile
};

/** TODO: set when a newsletter endpoint exists. While null the form only validates and says "coming soon". */
export const NEWSLETTER_ENDPOINT = null;

/** TODO: real social profile links */
export const SOCIAL = {
  instagram: "#",
  facebook: "#",
  tiktok: "#",
  telegram: "#",
};

/** Hero banner: dark and light images live in assets/images/home/ ; text is in lang/*.js (home.hero).
 * Both images can be set to the same file or different files. */
export const HERO_BANNER = {
  darkImage: "hero-1.jpg",
  lightImage: "hero-1-light.jpg", // if null or same file, falls back to darkImage
  href: "pages/products.html",
};

export const HERO_SLIDES = [
  { image: HERO_BANNER.darkImage, href: HERO_BANNER.href }
];

/** Marketing numbers copied from the design mock — make sure they're true before launch. Labels are translated in lang/*.js. */
export const STAT_ICONS = ["users", "cube", "globe", "star"];

/** Contact info displayed in Contact Us modal.
 * Can be overridden via admin dashboard settings in localStorage (`mk_contact_info`). */
export const CONTACT_INFO = {
  phones: ["+20XXXXXXXXXX", "+20XXXXXXXXXX"],
  address: "Nasr City, Cairo, Egypt",
  delivery: "Worldwide Delivery",
  socials: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    tiktok: "https://tiktok.com",
    telegram: "https://t.me",
  },
};

export function getContactInfo() {
  try {
    const ws = localStorage.getItem("mk_website_settings");
    if (ws) {
      const parsed = JSON.parse(ws);
      return {
        ...CONTACT_INFO,
        phones: parsed.contact?.phones || CONTACT_INFO.phones,
        address: typeof parsed.contact?.address === "object" ? (parsed.contact.address.en || CONTACT_INFO.address) : (parsed.contact?.address || CONTACT_INFO.address),
        delivery: typeof parsed.contact?.delivery === "object" ? (parsed.contact.delivery.en || CONTACT_INFO.delivery) : (parsed.contact?.delivery || CONTACT_INFO.delivery),
        socials: { ...CONTACT_INFO.socials, ...(parsed.socials || {}) },
      };
    }
    const saved = localStorage.getItem("mk_contact_info");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...CONTACT_INFO,
        ...parsed,
        socials: { ...CONTACT_INFO.socials, ...(parsed.socials || {}) },
      };
    }
  } catch {}
  return CONTACT_INFO;
}
