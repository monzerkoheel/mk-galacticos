/**
 * dashboard/js/collections/collections-list.js
 * ------------------------------------------------------
 * Page logic for dashboard/pages/collections.html
 *   GET    /api/Collections/all    -> ALL collections, sorted by DisplayOrder
 *   PUT    /api/Collections/{id}   -> the up/down arrows (DisplayOrder only)
 *   DELETE /api/Collections/{id}   -> delete button
 * That endpoint isn't paged or filterable, so search / status filter / sorting /
 * paging all happen here in the browser.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { icon } from "../icons.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { collectionCaps } from "../permissions.js";
import { toast, confirmDialog } from "../ui.js";
import { esc, formatNumber, humanize } from "../format.js";
import { ENUMS, PAGE_SIZES } from "../products/products-config.js";
import { coverHtml } from "./cover.js";
import { moveFormData } from "./collection-model.js";
import {
  getCollections,
  editCollection,
  deleteCollection,
  pageOf,
  succeeded,
  messageOf,
} from "./collections-api.js";

const $ = (id) => document.getElementById(id);

function start() {
  initLayout();

  const caps = collectionCaps(getUserInfo()?.userRole);

  const state = {
    all: [], // every collection, in DisplayOrder
    search: "",
    status: "",
    sort: { key: null, dir: "asc" }, // key: order | name | products | status
    page: 1,
    pageSize: PAGE_SIZES[0],
    busy: false,
  };

  if (caps.create) {
    $("pageAction").innerHTML = `<a class="btn btn--gold" href="collection-edit.html">${icon("plus")}<span>Add Collection</span></a>`;
  }

  ENUMS.visibility.forEach((o) => $("fStatus").insertAdjacentHTML("beforeend", `<option value="${esc(o.value)}">${esc(o.label)}</option>`));
  $("pageSize").innerHTML = PAGE_SIZES.map((n) => `<option value="${n}">${n} per page</option>`).join("");

  /* ---------- derived data ---------- */
  const isActive = (c) => String(c.status) === "Active";

  function filtered() {
    const q = state.search.toLowerCase();
    let rows = state.all.map((c, i) => ({ ...c, position: i + 1 }));
    if (q) rows = rows.filter((c) => String(c.name).toLowerCase().includes(q) || String(c.slug).toLowerCase().includes(q));
    if (state.status) rows = rows.filter((c) => String(c.status) === state.status);

    const { key, dir } = state.sort;
    if (key) {
      const get = { order: (c) => c.position, name: (c) => String(c.name).toLowerCase(), products: (c) => Number(c.productsCount) || 0, status: (c) => String(c.status) }[key];
      rows.sort((a, b) => (get(a) > get(b) ? 1 : get(a) < get(b) ? -1 : 0) * (dir === "asc" ? 1 : -1));
    }
    return rows;
  }

  /* ---------- rendering ---------- */
  function renderStats() {
    const total = state.all.length;
    const active = state.all.filter(isActive).length;
    const empty = state.all.filter((c) => !Number(c.productsCount)).length;
    const pct = (n) => (total ? `${((n / total) * 100).toFixed(1)}% of total` : "—");

    const set = (key, value, sub) => {
      const card = document.querySelector(`[data-stat="${key}"]`);
      card.querySelector(".kpi__value").textContent = formatNumber(value);
      card.querySelector(".kpi__delta").textContent = sub;
    };
    set("total", total, "All collections");
    set("active", active, pct(active));
    set("inactive", total - active, pct(total - active));
    set("empty", empty, "Nothing in them yet");
  }

  function statusBadge(status) {
    return String(status) === "Active"
      ? `<span class="badge badge--green">Active</span>`
      : `<span class="badge badge--gray">${esc(humanize(status))}</span>`;
  }

  function rowHtml(c, canMove) {
    const first = c.position === 1;
    const last = c.position === state.all.length;
    const arrows = canMove
      ? `<span class="order-arrows">
           <button type="button" data-move="${esc(c.id)}" data-to="${c.position - 1}" ${first ? "disabled" : ""} aria-label="Move up" title="Move up">${icon("arrowUp")}</button>
           <button type="button" data-move="${esc(c.id)}" data-to="${c.position + 1}" ${last ? "disabled" : ""} aria-label="Move down" title="Move down">${icon("arrowDown")}</button>
         </span>`
      : "";

    const actions = [
      caps.details && caps.edit
        ? `<a class="btn btn--icon btn--icon-gold" href="collection-edit.html?id=${encodeURIComponent(c.id)}" title="Edit" aria-label="Edit ${esc(c.name)}">${icon("pencil")}</a>`
        : "",
      caps.delete
        ? `<button type="button" class="btn btn--icon btn--icon-red" data-delete="${esc(c.id)}" data-name="${esc(c.name)}" data-count="${esc(c.productsCount)}" title="Delete" aria-label="Delete ${esc(c.name)}">${icon("trash")}</button>`
        : "",
    ].join("");

    return `
      <tr>
        <td><span class="order-cell">${c.position}${arrows}</span></td>
        <td>
          <div class="col-name">
            ${coverHtml(c.imageUrl, c.name)}
            <div><strong>${esc(c.name)}</strong><small>/${esc(c.slug)}</small></div>
          </div>
        </td>
        <td class="col-cell-products">
          <a class="products-badge ${Number(c.productsCount) === 0 ? "products-badge--empty" : ""}" 
             href="products.html?collectionId=${encodeURIComponent(c.id)}" 
             title="${Number(c.productsCount) === 0 ? "No products in this collection" : "View " + c.productsCount + " products"}">
            <span class="products-badge__count">${esc(formatNumber(c.productsCount))}</span>
            <span class="products-badge__label">${Number(c.productsCount) === 1 ? "product" : "products"}</span>
          </a>
        </td>
        <td>${statusBadge(c.status)}</td>
        <td><div class="row-actions">${actions || `<span class="hint">—</span>`}</div></td>
      </tr>`;
  }

  function renderPager(total, from, to) {
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    $("pagerInfo").textContent = total ? `Showing ${from} to ${to} of ${formatNumber(total)} collections` : "No collections";

    const list = [...new Set([1, pages, state.page - 1, state.page, state.page + 1])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
    let html = `<button type="button" class="pager__btn" data-go="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""} aria-label="Previous page">${icon("chevronLeft")}</button>`;
    list.forEach((n, i) => {
      if (i > 0 && n - list[i - 1] > 1) html += `<span class="pager__gap">…</span>`;
      html += `<button type="button" class="pager__btn ${n === state.page ? "is-active" : ""}" data-go="${n}">${n}</button>`;
    });
    html += `<button type="button" class="pager__btn" data-go="${state.page + 1}" ${state.page >= pages ? "disabled" : ""} aria-label="Next page">${icon("chevronRight")}</button>`;
    $("pagerNav").innerHTML = html;
  }

  function renderTable() {
    const rows = filtered();
    const pages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    if (state.page > pages) state.page = pages;

    const from = (state.page - 1) * state.pageSize;
    const slice = rows.slice(from, from + state.pageSize);

    // The arrows only make sense when the list is shown in its real order, unfiltered.
    const canMove = caps.edit && caps.details && !state.search && !state.status && !state.sort.key;

    $("collectionsBody").innerHTML = slice.length
      ? slice.map((c) => rowHtml(c, canMove)).join("")
      : `<tr><td colspan="5"><div class="table-state">${state.all.length ? "No collections match your filters." : "No collections yet."}</div></td></tr>`;

    document.querySelectorAll("[data-sort]").forEach((btn) => {
      const active = state.sort.key === btn.dataset.sort;
      btn.classList.toggle("is-active", active);
      btn.querySelector(".sort-ind").textContent = active ? (state.sort.dir === "asc" ? "▲" : "▼") : "↕";
    });

    renderPager(rows.length, slice.length ? from + 1 : 0, from + slice.length);
  }

  /* ---------- loading ---------- */
  async function load() {
    $("pageError").hidden = true;
    $("collectionsBody").innerHTML = `<tr><td colspan="5"><div class="table-state">Loading collections…</div></td></tr>`;

    const result = await getCollections();
    if (result.status !== 200) {
      $("collectionsBody").innerHTML = "";
      $("pagerInfo").textContent = "";
      $("pagerNav").innerHTML = "";
      $("pageErrorText").textContent = messageOf(result, "Couldn't load the collections. Please try again.");
      $("pageError").hidden = false;
      return;
    }
    state.all = pageOf(result.data).items;
    renderStats();
    renderTable();
  }

  /* ---------- events ---------- */
  const rerender = () => {
    state.page = 1;
    renderTable();
  };

  $("fSearch").addEventListener("input", (e) => {
    state.search = e.target.value.trim();
    rerender();
  });
  $("fStatus").addEventListener("change", (e) => {
    state.status = e.target.value;
    rerender();
  });
  $("clearFilters").addEventListener("click", () => {
    state.search = "";
    state.status = "";
    state.sort = { key: null, dir: "asc" };
    $("fSearch").value = "";
    $("fStatus").value = "";
    rerender();
  });
  $("pageSize").addEventListener("change", (e) => {
    state.pageSize = Number(e.target.value);
    rerender();
  });
  $("pagerNav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.go);
    renderTable();
  });

  // click a header: ascending -> descending -> back to the real order
  document.querySelector("thead").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sort]");
    if (!btn) return;
    const key = btn.dataset.sort;
    if (state.sort.key !== key) state.sort = { key, dir: "asc" };
    else if (state.sort.dir === "asc") state.sort.dir = "desc";
    else state.sort = { key: null, dir: "asc" };
    rerender();
  });

  $("collectionsBody").addEventListener("click", async (e) => {
    const moveBtn = e.target.closest("[data-move]");
    if (moveBtn && !state.busy) {
      state.busy = true;
      document.querySelectorAll("[data-move]").forEach((b) => (b.disabled = true));
      const result = await editCollection(moveBtn.dataset.move, moveFormData(Number(moveBtn.dataset.to)));
      state.busy = false;
      if (!succeeded(result)) {
        toast(messageOf(result, "Couldn't change the order."), "error");
      }
      await load();
      return;
    }

    const delBtn = e.target.closest("[data-delete]");
    if (delBtn) {
      const count = Number(delBtn.dataset.count) || 0;
      const ok = await confirmDialog({
        title: "Delete collection?",
        message: `“${delBtn.dataset.name}” will be permanently removed.${count ? ` It currently has ${count} product${count === 1 ? "" : "s"}.` : ""} This can't be undone.`,
        confirmText: "Delete",
        danger: true,
      });
      if (!ok) return;

      delBtn.disabled = true;
      const result = await deleteCollection(delBtn.dataset.delete);
      if (!succeeded(result)) {
        delBtn.disabled = false;
        toast(messageOf(result, "Couldn't delete the collection."), "error");
        return;
      }
      toast("Collection deleted.");
      load();
    }
  });

  $("retryBtn").addEventListener("click", load);

  load();
}

/* kept at the very end so every const above exists first */
if (guardPage("collections")) start();
