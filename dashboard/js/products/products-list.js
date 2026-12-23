/**
 * dashboard/js/products/products-list.js
 * ------------------------------------------------------
 * Page logic for dashboard/pages/products.html
 *   GET /api/Products/all-products       -> the table (filters + paging)
 *   GET /api/Products/products-statistics -> the 4 cards
 *   DELETE /api/Products/{id}             -> delete button
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { icon } from "../icons.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { productCaps } from "../permissions.js";
import { toast, confirmDialog, debounce } from "../ui.js";
import { esc, formatMoney, formatNumber, thumbHtml, humanize } from "../format.js";
import {
  getProducts,
  getProductsStatistics,
  getCollectionOptions,
  deleteProduct,
  unwrap,
  pageOf,
  succeeded,
  messageOf,
} from "./products-api.js";
import { ENUMS, PAGE_SIZES, LOW_STOCK_UI_THRESHOLD, optionLabel } from "./products-config.js";

const $ = (id) => document.getElementById(id);

// Stock-based statuses shown in the Status filter next to Active / Inactive.
// (Sent as ProductSpecPrams.StockFilter. TODO: confirm the enum member names — LowStock / OutOfStock are my guess.)
const STOCK_STATUSES = ENUMS.stockFilter || [
  { value: "LowStock", label: "Low Stock" },
  { value: "OutOfStock", label: "Out of Stock" },
];
const DOT_COLORS = ["#e8b83a", "#ff5a5f", "#5aa9ff", "#3ddc84", "#a78bfa", "#ffa94d", "#2dd4bf", "#f472b6"];

function colorFor(text) {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return DOT_COLORS[h % DOT_COLORS.length];
}

function start() {
  initLayout();

  const caps = productCaps(getUserInfo()?.userRole);
  const canEditSomething = caps.editBasic || caps.editDesign || caps.editCollections;

  const state = {
    page: 1,
    pageSize: PAGE_SIZES[0],
    filters: { search: "", collectionId: "", gender: "", printType: "", status: "", stockFilter: "" },
  };

  /* ---------- Add Product button ---------- */
  if (caps.create) {
    $("pageAction").innerHTML = `<a class="btn btn--gold" href="product-edit.html">${icon("plus")}<span>Add Product</span></a>`;
  }

  /* ---------- filter dropdowns ---------- */
  const fill = (select, options) =>
    options.forEach((o) => select.insertAdjacentHTML("beforeend", `<option value="${esc(o.value)}">${esc(o.label)}</option>`));
  fill($("fAvailability"), ENUMS.availability);
  fill($("fPrint"), ENUMS.printType);
  fill($("fStatus"), [
    ...ENUMS.visibility.map((o) => ({ value: `status:${o.value}`, label: o.label })),
    ...STOCK_STATUSES.map((o) => ({ value: `stock:${o.value}`, label: o.label })),
  ]);

  // e.g. products.html?stockFilter=LowStock  (the dashboard's "Low Stock Products > View All" link)
  const wanted = new URLSearchParams(window.location.search).get("stockFilter");
  if (wanted && STOCK_STATUSES.some((o) => o.value === wanted)) {
    state.filters.stockFilter = wanted;
    $("fStatus").value = `stock:${wanted}`;
  }
  $("pageSize").innerHTML = PAGE_SIZES.map((n) => `<option value="${n}">${n} per page</option>`).join("");

  // e.g. products.html?collectionId=12  (the Products link in the collections list)
  const wantedCollection = new URLSearchParams(window.location.search).get("collectionId");
  if (wantedCollection) state.filters.collectionId = wantedCollection;

  getCollectionOptions().then(({ options }) => {
    if (!options.length) {
      $("fCollection").disabled = true;
      $("fCollection").title = "Couldn't load the collections list";
      return;
    }
    fill($("fCollection"), options.map((c) => ({ value: c.id, label: c.name })));
    if (wantedCollection) $("fCollection").value = wantedCollection;
  });

  /* ---------- statistics ---------- */
  async function loadStats() {
    const result = await getProductsStatistics();
    if (result.status !== 200) return;
    const s = unwrap(result.data) || {};
    const total = Number(s.totalProducts) || 0;
    const pct = (n) => (total > 0 ? `${((Number(n) / total) * 100).toFixed(1)}% of total` : "—");

    ["totalProducts", "activeProducts", "outOfStockProducts", "lowStockProducts"].forEach((key) => {
      const card = document.querySelector(`[data-stat="${key}"]`);
      card.querySelector(".kpi__value").textContent = formatNumber(s[key]);
      card.querySelector(".kpi__delta").textContent = key === "totalProducts" ? "100% of total" : pct(s[key]);
    });
  }

  /* ---------- table ---------- */
  function statusBadge(p) {
    const stock = Number(p.stock) || 0;
    if (String(p.status) !== "Active") {
      return `<span class="badge badge--gray">${esc(humanize(p.status))}</span>`;
    }
    if (stock <= 0) return `<span class="badge badge--red">Out of Stock</span>`;
    if (stock <= LOW_STOCK_UI_THRESHOLD) return `<span class="badge badge--orange">Low Stock</span>`;
    return `<span class="badge badge--green">Active</span>`;
  }

  function rowHtml(p) {
    const stock = Number(p.stock) || 0;
    const stockCls = stock <= 0 ? "is-red" : stock <= LOW_STOCK_UI_THRESHOLD ? "is-orange" : "is-green";

    const collections = (p.collections || []).filter(Boolean);
    const collectionsHtml = collections.length
      ? collections
          .slice(0, 2)
          .map((c) => `<div><span class="dot" style="background:${colorFor(c)}"></span>${esc(c)}</div>`)
          .join("") + (collections.length > 2 ? `<span class="hint">+${collections.length - 2} more</span>` : "")
      : `<span class="hint">—</span>`;

    const prints = (p.prints || []).filter(Boolean);
    const printHtml =
      `<span>${esc(optionLabel(ENUMS.printType, p.printType))}</span>` +
      (prints.length
        ? `<span class="chips">${prints
            .slice(0, 2)
            .map((x) => `<span class="chip">${esc(x)}</span>`)
            .join("")}${prints.length > 2 ? `<span class="chip chip--muted">+${prints.length - 2}</span>` : ""}</span>`
        : `<span class="hint">—</span>`);

    const sku = String(p.sku || "");
    const actions = [
      `<a class="btn btn--icon ${canEditSomething ? "btn--icon-gold" : ""}" href="product-edit.html?id=${encodeURIComponent(p.id)}"
          title="${canEditSomething ? "Edit" : "View"}" aria-label="${canEditSomething ? "Edit" : "View"} ${esc(p.name)}">${icon(canEditSomething ? "pencil" : "eye")}</a>`,
      caps.create
        ? `<a class="btn btn--icon" href="product-edit.html?duplicate=${encodeURIComponent(p.id)}" title="Duplicate" aria-label="Duplicate ${esc(p.name)}">${icon("copy")}</a>`
        : "",
      caps.delete
        ? `<button type="button" class="btn btn--icon btn--icon-red" data-delete="${esc(p.id)}" data-name="${esc(p.name)}" title="Delete" aria-label="Delete ${esc(p.name)}">${icon("trash")}</button>`
        : "",
    ].join("");

    return `
      <tr>
        <td>
          <div class="prod">
            ${thumbHtml(p.mainImageUrl, p.name, { square: true })}
            <div>
              <span class="prod__name">${esc(p.name)}</span>
              <span class="prod__sku">ID: #${esc(sku)}</span>
            </div>
          </div>
        </td>
        <td><div class="cell-stack">${collectionsHtml}</div></td>
        <td><span class="gender-cell">${icon("person")}${esc(optionLabel(ENUMS.availability, p.gender))}</span></td>
        <td><div class="cell-stack">${printHtml}</div></td>
        <td class="num">${esc(formatMoney(p.price))}</td>
        <td class="num"><span class="stock-num ${stockCls}">${esc(formatNumber(stock))}</span></td>
        <td>${statusBadge(p)}</td>
        <td><div class="row-actions">${actions}</div></td>
      </tr>`;
  }

  function renderPager(total, shownFrom, shownTo) {
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    $("pagerInfo").textContent = total ? `Showing ${shownFrom} to ${shownTo} of ${formatNumber(total)} products` : "No products";

    const numbers = new Set([1, pages, state.page - 1, state.page, state.page + 1]);
    const list = [...numbers].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

    let html = `<button type="button" class="pager__btn" data-go="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""} aria-label="Previous page">${icon("chevronLeft")}</button>`;
    list.forEach((n, i) => {
      if (i > 0 && n - list[i - 1] > 1) html += `<span class="pager__gap">…</span>`;
      html += `<button type="button" class="pager__btn ${n === state.page ? "is-active" : ""}" data-go="${n}">${n}</button>`;
    });
    html += `<button type="button" class="pager__btn" data-go="${state.page + 1}" ${state.page >= pages ? "disabled" : ""} aria-label="Next page">${icon("chevronRight")}</button>`;
    $("pagerNav").innerHTML = html;
  }

  async function loadProducts() {
    $("pageError").hidden = true;
    $("productsBody").innerHTML = `<tr><td colspan="8"><div class="table-state">Loading products…</div></td></tr>`;

    const result = await getProducts({ ...state.filters, page: state.page, pageSize: state.pageSize });

    if (result.status !== 200) {
      $("productsBody").innerHTML = "";
      $("pagerInfo").textContent = "";
      $("pagerNav").innerHTML = "";
      $("pageErrorText").textContent = messageOf(result, "Couldn't load the products. Please try again.");
      $("pageError").hidden = false;
      return;
    }

    let { items, total } = pageOf(result.data);

    // If the API answered with everything (no paging), page it here instead.
    if (items.length > state.pageSize && total === items.length) {
      const from = (state.page - 1) * state.pageSize;
      items = items.slice(from, from + state.pageSize);
    }

    $("productsBody").innerHTML = items.length
      ? items.map(rowHtml).join("")
      : `<tr><td colspan="8"><div class="table-state">No products match your filters.</div></td></tr>`;

    const from = items.length ? (state.page - 1) * state.pageSize + 1 : 0;
    renderPager(total, from, from + items.length - 1);
  }

  /* ---------- events ---------- */
  const resetAndLoad = () => {
    state.page = 1;
    loadProducts();
  };

  $("fSearch").addEventListener(
    "input",
    debounce((e) => {
      state.filters.search = e.target.value.trim();
      resetAndLoad();
    }, 400)
  );
  [
    ["fCollection", "collectionId"],
    ["fAvailability", "gender"],
    ["fPrint", "printType"],
  ].forEach(([id, key]) =>
    $(id).addEventListener("change", (e) => {
      state.filters[key] = e.target.value;
      resetAndLoad();
    })
  );

  // The Status dropdown holds visibility ("status:Active") and stock ("stock:LowStock") options
  $("fStatus").addEventListener("change", (e) => {
    const [kind, value = ""] = e.target.value.split(":");
    state.filters.status = kind === "status" ? value : "";
    state.filters.stockFilter = kind === "stock" ? value : "";
    resetAndLoad();
  });

  $("clearFilters").addEventListener("click", () => {
    state.filters = { search: "", collectionId: "", gender: "", printType: "", status: "", stockFilter: "" };
    if (window.history.replaceState) window.history.replaceState({}, "", window.location.pathname);
    $("fSearch").value = "";
    ["fCollection", "fAvailability", "fPrint", "fStatus"].forEach((id) => ($(id).value = ""));
    resetAndLoad();
  });

  $("pageSize").addEventListener("change", (e) => {
    state.pageSize = Number(e.target.value);
    resetAndLoad();
  });

  $("pagerNav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.go);
    loadProducts();
  });

  $("productsBody").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete]");
    if (!btn) return;

    const ok = await confirmDialog({
      title: "Delete product?",
      message: `“${btn.dataset.name}” will be permanently removed. This can't be undone.`,
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;

    btn.disabled = true;
    const result = await deleteProduct(btn.dataset.delete);
    if (!succeeded(result)) {
      btn.disabled = false;
      toast(messageOf(result, "Couldn't delete the product."), "error");
      return;
    }
    toast("Product deleted.");
    loadStats();
    loadProducts();
  });

  $("retryBtn").addEventListener("click", () => {
    loadStats();
    loadProducts();
  });

  loadStats();
  loadProducts();
}

/* kept at the very end so every const above exists first */
if (guardPage("products")) start();
