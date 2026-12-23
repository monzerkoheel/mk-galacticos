/**
 * site/js/core/routes.js
 * ------------------------------------------------------
 * Every link of the website, built from the project root, so it works
 * from ANY page depth (site/index.html, site/pages/x.html ...).
 * To rename/move a page, change it HERE only.
 * ------------------------------------------------------
 */

const SITE_ROOT = new URL("../../", import.meta.url); // .../site/
const PROJECT_ROOT = new URL("../../../", import.meta.url); // the folder that holds site/, auth/, dashboard/, assets/

export const siteUrl = (path = "") => new URL(path, SITE_ROOT).href;
export const assetUrl = (path) => new URL(`assets/${path}`, PROJECT_ROOT).href;
export const authUrl = (page) => new URL(`auth/${page}`, PROJECT_ROOT).href;
export const dashboardUrl = (page = "index.html") => new URL(`dashboard/${page}`, PROJECT_ROOT).href;

export const ROUTES = {
  home: "index.html",
  portal: "pages/portal.html",
  products: "pages/products.html",
  newArrivals: "pages/products.html?filter=new",
  bestSellers: "pages/products.html?filter=best",
  sale: "pages/products.html?filter=sale",
  collections: "pages/collections.html",
  legendCards: "pages/legend-cards.html",
  women: "pages/collection.html?women=1",
  fanRequests: "pages/fan-requests.html",
  wishlist: "pages/wishlist.html",
  cart: "pages/cart.html",
  checkout: "pages/checkout.html",
  account: "pages/account.html",
  loyalty: "pages/loyalty.html",
  coupons: "pages/coupons.html",
  orders: "pages/orders.html",
  shipping: "pages/shipping.html#shipping",
  returns: "pages/shipping.html#returns",
  faq: "pages/faq.html",
  contact: "pages/contact.html",
  about: "pages/about.html",
  story: "pages/story.html",
  careers: "pages/careers.html",
  press: "pages/press.html",
  terms: "pages/terms.html",
  privacy: "pages/privacy.html",
  refund: "pages/shipping.html#refunds",
};

export const route = (key) => siteUrl(ROUTES[key]);
export const productUrl = (idOrSlug, optSlug) => {
  if (optSlug) {
    return siteUrl(`pages/product.html?${encodeURIComponent(optSlug)}`);
  }
  if (idOrSlug && typeof idOrSlug === "object") {
    const slug = idOrSlug.slug;
    const id = idOrSlug.id ?? idOrSlug.productId;
    if (slug) return siteUrl(`pages/product.html?${encodeURIComponent(slug)}`);
    return siteUrl(`pages/product.html?${encodeURIComponent(id)}`);
  }
  return siteUrl(`pages/product.html?${encodeURIComponent(idOrSlug)}`);
};

export const collectionUrl = (idOrSlug, optSlug) => {
  if (optSlug) {
    return siteUrl(`pages/collection.html?${encodeURIComponent(optSlug)}`);
  }
  if (idOrSlug && typeof idOrSlug === "object") {
    const slug = idOrSlug.slug;
    const id = idOrSlug.id ?? idOrSlug.collectionId;
    if (slug) return siteUrl(`pages/collection.html?${encodeURIComponent(slug)}`);
    return siteUrl(`pages/collection.html?${encodeURIComponent(id)}`);
  }
  return siteUrl(`pages/collection.html?${encodeURIComponent(idOrSlug)}`);
};
export const searchUrl = (q) => siteUrl(`pages/products.html?search=${encodeURIComponent(q)}`);
