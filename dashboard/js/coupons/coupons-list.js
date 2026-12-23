/**
 * dashboard/js/coupons/coupons-list.js
 * ------------------------------------------------------
 * Refactored, Clean & Elegant Coupon Management.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatMoney, formatDate, formatDateTime, esc } from "../format.js";
import { toast, confirmDialog } from "../ui.js";
import {
  fetchAllCoupons,
  fetchCouponDetails,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  assignCouponToUser,
} from "./coupons-api.js";

const $ = (id) => document.getElementById(id);

let allCoupons = [];
let currentPage = 1;
let pageSize = 8; // Multiples of 8
let currentEditingCoupon = null;

function isCouponActive(val) {
  if (val === 0 || val === "0") return true;
  if (typeof val === "string" && val.toLowerCase() === "active") return true;
  return false;
}

function isCouponPercentage(val) {
  if (val === 0 || val === "0") return true;
  if (typeof val === "string" && val.toLowerCase().includes("percent")) return true;
  return false;
}

function parseLang(l) {
  if (l === 0 || l === "0" || String(l).toLowerCase() === "english") return 0;
  if (l === 1 || l === "1" || String(l).toLowerCase() === "arabic") return 1;
  if (l === 2 || l === "2" || String(l).toLowerCase() === "spanish") return 2;
  return -1;
}

async function init() {
  initLayout();
  hydrateIcons();
  setupEventListeners();
  checkUrlParams();
  await loadCoupons();
}

function checkUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const action = (params.get("action") || params.get("do") || "").toLowerCase();
  const create = params.get("create");

  if (action === "create" || action === "new" || action === "add" || create === "1" || create === "true") {
    const addModal = $("addCouponModal");
    if (addModal) {
      $("addCouponForm").reset();
      resetLangTabs();
      $("addCouponType").value = "0";
      $("addCouponValLabel").innerHTML = `Discount Percentage (%) <span style="color: var(--red); font-weight: 700;">*</span>`;
      $("addCouponVal").placeholder = "20";
      $("addCouponVal").setAttribute("max", "100");
      $("addVisibility").value = "0"; // Active / Public
      addModal.showModal();

      // Clean the URL without causing a reload
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }
}

if (guardPage("coupons")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

function setupEventListeners() {
  // Filters
  $("fSearch").addEventListener("input", () => {
    currentPage = 1;
    renderCoupons();
  });

  $("fType").addEventListener("change", () => {
    currentPage = 1;
    renderCoupons();
  });

  $("fVisibility").addEventListener("change", () => {
    currentPage = 1;
    renderCoupons();
  });

  $("clearFilters").addEventListener("click", () => {
    $("fSearch").value = "";
    $("fType").value = "";
    $("fVisibility").value = "";
    currentPage = 1;
    renderCoupons();
  });

  $("retryBtn")?.addEventListener("click", loadCoupons);

  // Pager Events
  $("pagerNav")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (!btn || btn.disabled) return;
    currentPage = Number(btn.dataset.go);
    renderCoupons();
  });

  $("pageSize")?.addEventListener("change", (e) => {
    pageSize = Number(e.target.value) || 8;
    currentPage = 1;
    renderCoupons();
  });

  // Add Modal
  const addModal = $("addCouponModal");
  $("openAddCouponBtn").addEventListener("click", () => {
    $("addCouponForm").reset();
    resetLangTabs();
    addModal.showModal();
  });
  $("closeAddCouponModalBtn").addEventListener("click", () => addModal.close());
  $("cancelAddCouponBtn").addEventListener("click", () => addModal.close());
  $("addCouponForm").addEventListener("submit", handleAddSubmit);

  // Type change in Add Form
  $("addCouponType").addEventListener("change", (e) => {
    const isFixed = e.target.value === "1";
    $("addCouponValLabel").innerHTML = isFixed
      ? `Discount Amount ($) <span style="color: var(--red); font-weight: 700;">*</span>`
      : `Discount Percentage (%) <span style="color: var(--red); font-weight: 700;">*</span>`;
    $("addCouponVal").placeholder = isFixed ? "50.00" : "20";
    if (isFixed) {
      $("addCouponVal").removeAttribute("max");
    } else {
      $("addCouponVal").setAttribute("max", "100");
    }
  });

  // Language Tabs in Add Modal
  document.querySelectorAll("#addCouponModal .lang-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#addCouponModal .lang-tab-btn").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const lang = btn.dataset.lang;
      document.querySelectorAll("#addCouponModal .lang-pane").forEach((p) => (p.hidden = true));
      const targetPane = $(`pane_${lang}`);
      if (targetPane) targetPane.hidden = false;
    });
  });

  // Language Tabs in Edit Modal
  document.querySelectorAll("#editCouponModal .edit-lang-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#editCouponModal .edit-lang-tab-btn").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const lang = btn.dataset.lang;
      document.querySelectorAll("#editCouponModal .edit-lang-pane").forEach((p) => (p.hidden = true));
      const targetPane = $(`edit_pane_${lang}`);
      if (targetPane) targetPane.hidden = false;
    });
  });

  // Edit Modal
  const editModal = $("editCouponModal");
  $("closeEditCouponModalBtn").addEventListener("click", () => editModal.close());
  $("cancelEditCouponBtn").addEventListener("click", () => editModal.close());
  $("editCouponForm").addEventListener("submit", handleEditSubmit);

  // Edit Type change
  $("editCouponType").addEventListener("change", (e) => {
    const isFixed = e.target.value === "1";
    $("editCouponValLabel").textContent = isFixed ? "Discount Amount ($)" : "Discount Percentage (%)";
  });

  // Assign Modal
  const assignModal = $("assignCouponModal");
  $("closeAssignCouponModalBtn").addEventListener("click", () => assignModal.close());
  $("cancelAssignCouponBtn").addEventListener("click", () => assignModal.close());
  $("assignCouponForm").addEventListener("submit", handleAssignSubmit);

  // Details Modal
  const detailsModal = $("couponDetailsModal");
  $("closeCouponDetailsModalBtn").addEventListener("click", () => detailsModal.close());
  $("closeCouponDetailsBtn").addEventListener("click", () => detailsModal.close());
}

function resetLangTabs() {
  document.querySelectorAll(".lang-tab-btn").forEach((b, i) => {
    b.classList.toggle("is-active", i === 0);
  });
  document.querySelectorAll(".lang-pane").forEach((p, i) => {
    p.hidden = i !== 0;
  });
}

async function loadCoupons() {
  $("pageError").hidden = true;
  const tbody = $("couponsTableBody");
  tbody.innerHTML = `<tr><td colspan="5" class="table-state">${icon("clock")} Loading coupons…</td></tr>`;

  const res = await fetchAllCoupons();
  if (!res.ok) {
    $("pageError").hidden = false;
    $("pageErrorText").textContent = res.data?.message || "Failed to load coupons.";
    tbody.innerHTML = `<tr><td colspan="5" class="table-state" style="color: var(--red);">Error loading coupons.</td></tr>`;
    renderPager(0, 0, 0);
    return;
  }

  allCoupons = res.data || [];
  updateKpis();
  renderCoupons();
}

function updateKpis() {
  const total = allCoupons.length;
  const active = allCoupons.filter((c) => isCouponActive(c.userVisibility)).length;
  const percent = allCoupons.filter((c) => isCouponPercentage(c.couponType)).length;
  const fixed = total - percent;

  $("kpiTotal").textContent = String(total);
  $("kpiActive").textContent = String(active);
  $("kpiPercent").textContent = String(percent);
  $("kpiFixed").textContent = String(fixed);
}

function getFilteredCoupons() {
  const q = $("fSearch").value.trim().toLowerCase();
  const typeF = $("fType").value;
  const visF = $("fVisibility").value;

  return allCoupons.filter((c) => {
    if (q && !String(c.name || "").toLowerCase().includes(q) && !String(c.description || "").toLowerCase().includes(q)) {
      return false;
    }
    if (typeF !== "") {
      const isPercent = isCouponPercentage(c.couponType);
      if (typeF === "0" && !isPercent) return false;
      if (typeF === "1" && isPercent) return false;
    }
    if (visF !== "") {
      const isActive = isCouponActive(c.userVisibility);
      if (visF === "0" && !isActive) return false;
      if (visF === "1" && isActive) return false;
    }
    return true;
  });
}

function renderCoupons() {
  const filtered = getFilteredCoupons();
  const tbody = $("couponsTableBody");

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-state">No coupons match your filter.</td></tr>`;
    renderPager(0, 0, 0);
    return;
  }

  const total = filtered.length;
  const startIdx = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + pageSize);

  tbody.innerHTML = pageItems
    .map((c) => {
      const isPercent = isCouponPercentage(c.couponType);
      const isActive = isCouponActive(c.userVisibility);

      const discountBadge = isPercent
        ? `${Number(c.discountPercentage || 0)}% OFF`
        : `${formatMoney(c.discountAmount || 0)} OFF`;

      return `
        <tr>
          <td>
            <div class="coupon-title-cell">
              <div class="coupon-avatar">${icon("ticket")}</div>
              <div>
                <a href="javascript:void(0)" class="coupon-name-link view-coupon-btn" data-id="${c.id}" title="Click to view details & audit">
                  ${esc(c.name)}
                </a>
                <div class="coupon-subtext">ID #${c.id} • ${isActive ? "Public" : "Private / Direct"}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="coupon-discount-badge">
              ${icon("ticket")} ${discountBadge}
            </span>
          </td>
          <td>
            <span class="coupon-type-badge ${isPercent ? "coupon-type-badge--percent" : "coupon-type-badge--fixed"}">
              ${isPercent ? "Percentage" : "Fixed Amount"}
            </span>
          </td>
          <td>
            <span class="badge ${isActive ? "badge--green" : "badge--gray"}">
              ${isActive ? "Active" : "Inactive"}
            </span>
          </td>
          <td style="text-align: right;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <button type="button" class="btn btn--sm btn--gold-outline view-coupon-btn" data-id="${c.id}" title="View details, rules & history">
                ${icon("eye")} Details
              </button>
              <button type="button" class="btn btn--icon edit-coupon-btn" data-id="${c.id}" title="Edit coupon" aria-label="Edit coupon">
                ${icon("pencil")}
              </button>
              <button type="button" class="btn btn--icon btn--icon-red delete-coupon-btn" data-id="${c.id}" title="Delete coupon" aria-label="Delete coupon">
                ${icon("trash")}
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  hydrateIcons(tbody);
  bindCouponActions(tbody);

  const shownFrom = total ? startIdx + 1 : 0;
  const shownTo = total ? Math.min(startIdx + pageSize, total) : 0;
  renderPager(total, shownFrom, shownTo);
}

function bindCouponActions(tbody) {
  // View Details
  tbody.querySelectorAll(".view-coupon-btn").forEach((btn) => {
    btn.addEventListener("click", () => openCouponDetails(btn.dataset.id));
  });

  // Edit Coupon
  tbody.querySelectorAll(".edit-coupon-btn").forEach((btn) => {
    btn.addEventListener("click", () => openEditCouponModal(Number(btn.dataset.id)));
  });

  // Delete
  tbody.querySelectorAll(".delete-coupon-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleDeleteCoupon(btn.dataset.id));
  });
}

async function handleToggleCoupon(id, currentlyActive) {
  const nextVal = currentlyActive ? 1 : 0; // 0 = Active, 1 = Inactive
  const actionText = currentlyActive ? "deactivated" : "activated";

  const res = await updateCoupon(id, { userVisibility: nextVal });
  if (res.ok) {
    toast(`Coupon ${actionText} successfully.`, "success");
    await loadCoupons();
  } else {
    toast(res.data?.message || `Failed to update coupon status.`, "error");
  }
}

async function openCouponDetails(id) {
  const modal = $("couponDetailsModal");
  const body = $("couponDetailsBody");
  body.innerHTML = `<div class="table-state">${icon("clock")} Loading coupon details…</div>`;
  modal.showModal();

  const res = await fetchCouponDetails(id);
  if (!res.ok) {
    body.innerHTML = `<div class="table-state" style="color: var(--red);">${esc(res.data?.message || "Failed to load coupon details.")}</div>`;
    return;
  }

  const d = res.data;
  const isPercent = isCouponPercentage(d.couponType);
  const isActive = isCouponActive(d.userVisibility);

  const discountStr = isPercent
    ? `${Number(d.discountPercentage || 0)}% OFF`
    : `${formatMoney(d.discountAmount || 0)} OFF`;

  const primaryTrans = (d.translations || []).find((t) => parseLang(t.language) === 0) || d.translations?.[0] || {};
  const couponName = primaryTrans.name || `Coupon #${d.id}`;
  const couponDesc = primaryTrans.description || "No description provided.";

  const transList = (d.translations || [])
    .map((t) => {
      const langNames = ["English (Primary)", "العربية (Arabic)", "Español (Spanish)"];
      const lIdx = parseLang(t.language);
      const lName = lIdx >= 0 ? langNames[lIdx] : `Language ${t.language}`;
      return `
      <div style="padding: 10px 14px; background: rgba(255,255,255,0.03); border: 1px solid var(--border); border-radius: 8px; margin-bottom: 8px;">
        <div style="font-size: 0.75rem; color: var(--gold); font-weight: 700; text-transform: uppercase;">${esc(lName)}</div>
        <div style="font-weight: 700; font-size: 14px; color: var(--text); margin-top: 2px;">${esc(t.name)}</div>
        <div style="font-size: 13px; color: var(--text-dim); margin-top: 4px;">${esc(t.description || "—")}</div>
      </div>`;
    })
    .join("");

  const logsList = (d.auditLogs || [])
    .map((l) => {
      const dt = formatDateTime(l.createdAt);
      return `
      <div class="coupon-audit-item">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span class="badge badge--gold">${esc(l.action || "Update")}</span>
          <span style="font-size: 12px; color: var(--text-dim);">${dt}</span>
        </div>
        <div style="font-size: 13px; color: var(--text); margin-top: 4px;">
          ${esc(l.description || "Coupon parameters updated.")}
        </div>
        <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">
          By: <strong>${esc(l.userId || "System Staff")}</strong>
        </div>
      </div>`;
    })
    .join("");

  body.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 18px;">
      <!-- Hero Highlight -->
      <div class="coupon-details-hero">
        <div class="coupon-details-hero__top">
          <div>
            <h3 style="margin: 0; font-size: 1.25rem; color: var(--text); font-weight: 700;">${esc(couponName)}</h3>
            <p style="margin: 6px 0 0; color: var(--text-dim); font-size: 13.5px; line-height: 1.45;">${esc(couponDesc)}</p>
          </div>
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px;">
            <span class="coupon-details-hero__val">${discountStr}</span>
            <div style="display: flex; gap: 6px;">
              <span class="coupon-type-badge ${isPercent ? "coupon-type-badge--percent" : "coupon-type-badge--fixed"}">
                ${isPercent ? "Percentage" : "Fixed Amount"}
              </span>
              <span class="badge ${isActive ? "badge--green" : "badge--gray"}">
                ${isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </div>

        <!-- Quick Actions Inside Details -->
        <div class="coupon-modal-actions">
          <button type="button" class="btn btn--sm btn--gold modal-assign-btn" data-id="${d.id}">
            <span data-icon="ticket"></span> Assign to Customer
          </button>
          <button type="button" class="btn btn--sm ${isActive ? "btn--outline" : "btn--gold"} modal-toggle-btn" data-id="${d.id}" data-active="${isActive ? "1" : "0"}">
            ${isActive ? "Deactivate Coupon" : "Activate Coupon"}
          </button>
          <button type="button" class="btn btn--sm btn--outline modal-edit-btn" data-id="${d.id}">
            <span data-icon="pencil"></span> Edit Details
          </button>
        </div>
      </div>

      <!-- Thresholds & Usage Rules Grid -->
      <section>
        <h4 style="margin: 0 0 10px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gold);">
          ${icon("ticket")} Rules & Thresholds
        </h4>
        <div class="coupon-rules-grid">
          <div class="coupon-rule-card">
            <span class="coupon-rule-card__label">Minimum Order Requirement</span>
            <strong class="coupon-rule-card__val">${Number(d.minimumOrderAmount) > 0 ? formatMoney(d.minimumOrderAmount) : "No Minimum Spend"}</strong>
          </div>
          <div class="coupon-rule-card">
            <span class="coupon-rule-card__label">Maximum Discount Cap</span>
            <strong class="coupon-rule-card__val">${Number(d.maximumDiscountAmount) > 0 ? formatMoney(d.maximumDiscountAmount) : "No Maximum Cap"}</strong>
          </div>
          <div class="coupon-rule-card">
            <span class="coupon-rule-card__label">Required Loyalty Points</span>
            <strong class="coupon-rule-card__val">${Number(d.requiredPoints) > 0 ? `${d.requiredPoints} Points` : "0 (Free Promotion)"}</strong>
          </div>
          <div class="coupon-rule-card">
            <span class="coupon-rule-card__label">Visibility Mode</span>
            <strong class="coupon-rule-card__val">${isActive ? "Public Store Promotion" : "Private Direct Gift"}</strong>
          </div>
        </div>
      </section>

      <!-- Multilingual Translations -->
      <section>
        <h4 style="margin: 0 0 10px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gold);">
          ${icon("globe")} Multilingual Translations
        </h4>
        ${transList || '<p style="color: var(--text-dim); font-size: 13px;">No translations registered.</p>'}
      </section>

      <!-- Activity & Audit History -->
      <section>
        <h4 style="margin: 0 0 10px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gold);">
          ${icon("clock")} Audit & Change History
        </h4>
        ${logsList || '<p style="color: var(--text-dim); font-size: 13px;">No previous modifications recorded.</p>'}
      </section>
    </div>
  `;

  hydrateIcons(body);

  // Bind Actions Inside Modal
  body.querySelector(".modal-assign-btn")?.addEventListener("click", () => {
    modal.close();
    $("assignCouponId").value = d.id;
    $("assignCouponForm").reset();
    $("assignCouponModal").showModal();
  });

  body.querySelector(".modal-edit-btn")?.addEventListener("click", () => {
    modal.close();
    openEditCouponModal(d.id);
  });

  body.querySelector(".modal-toggle-btn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const currentlyActive = btn.dataset.active === "1";
    const nextVal = currentlyActive ? 1 : 0; // 0 = Active, 1 = Inactive
    btn.disabled = true;

    const res = await updateCoupon(d.id, { userVisibility: nextVal });
    btn.disabled = false;
    if (res.ok) {
      toast(`Coupon ${currentlyActive ? "deactivated" : "activated"} successfully.`, "success");
      await loadCoupons();
      openCouponDetails(d.id);
    } else {
      toast(res.data?.message || "Failed to update coupon status.", "error");
    }
  });
}

async function openEditCouponModal(id) {
  let c = allCoupons.find((x) => x.id === id);
  if (!c) return;

  // Fetch full details to retrieve multilingual translations and rules
  const res = await fetchCouponDetails(id);
  if (res.ok && res.data) {
    c = res.data;
  }
  currentEditingCoupon = c;

  $("editCouponId").value = c.id;

  // Reset Edit Language Tabs to English
  document.querySelectorAll("#editCouponModal .edit-lang-tab-btn").forEach((b, i) => {
    b.classList.toggle("is-active", i === 0);
  });
  document.querySelectorAll("#editCouponModal .edit-lang-pane").forEach((p, i) => {
    p.hidden = i !== 0;
  });

  // Find translations
  const trans = c.translations || [];
  const transEn = trans.find((t) => parseLang(t.language) === 0) || {};
  const transAr = trans.find((t) => parseLang(t.language) === 1) || {};
  const transEs = trans.find((t) => parseLang(t.language) === 2) || {};

  $("editNameEn").value = transEn.name || c.name || "";
  $("editDescEn").value = transEn.description || c.description || "";
  $("editNameAr").value = transAr.name || "";
  $("editDescAr").value = transAr.description || "";
  $("editNameEs").value = transEs.name || "";
  $("editDescEs").value = transEs.description || "";

  const isPercent = isCouponPercentage(c.couponType);
  $("editCouponType").value = isPercent ? "0" : "1";
  $("editCouponValLabel").textContent = isPercent ? "Discount Percentage (%)" : "Discount Amount ($)";
  $("editCouponVal").value = isPercent ? (c.discountPercentage ?? "") : (c.discountAmount ?? "");
  $("editMinOrder").value = c.minimumOrderAmount ?? "";
  $("editMaxDiscount").value = c.maximumDiscountAmount ?? "";
  $("editRequiredPoints").value = c.requiredPoints ?? "";

  const isActive = isCouponActive(c.userVisibility);
  $("editVisibility").value = isActive ? "0" : "1";

  $("editCouponModal").showModal();
}

async function handleDeleteCoupon(id) {
  const confirmed = await confirmDialog({
    title: "Delete Coupon",
    message: "Are you sure you want to permanently delete this coupon? This cannot be undone.",
    confirmText: "Delete Coupon",
    danger: true,
  });
  if (!confirmed) return;

  const res = await deleteCoupon(id);
  if (res.ok) {
    toast("Coupon deleted successfully.", "success");
    await loadCoupons();
  } else {
    toast(res.data?.message || "Failed to delete coupon.", "error");
  }
}

async function handleAddSubmit(e) {
  e.preventDefault();
  const saveBtn = $("saveAddCouponBtn");
  saveBtn.disabled = true;

  const isPercent = $("addCouponType").value === "0";
  const val = Number($("addCouponVal").value);

  // Translations
  const nameEn = $("addNameEn").value.trim();
  const descEn = $("addDescEn").value.trim();
  const nameAr = $("addNameAr").value.trim() || nameEn;
  const descAr = $("addDescAr").value.trim() || descEn;
  const nameEs = $("addNameEs").value.trim() || nameEn;
  const descEs = $("addDescEs").value.trim() || descEn;

  const minOrderVal = Number($("addMinOrder").value);
  const maxDiscountVal = Number($("addMaxDiscount").value);
  const reqPointsVal = Number($("addRequiredPoints").value);

  const payload = {
    couponType: isPercent ? 0 : 1,
    discountPercentage: isPercent ? val : null,
    discountAmount: !isPercent ? val : null,
    minimumOrderAmount: minOrderVal > 0 ? minOrderVal : null,
    maximumDiscountAmount: maxDiscountVal > 0 ? maxDiscountVal : null,
    requiredPoints: reqPointsVal > 0 ? reqPointsVal : null,
    userVisibility: Number($("addVisibility").value), // 0 = Active, 1 = Inactive
    translations: [
      { language: 0, name: nameEn, description: descEn },
      { language: 1, name: nameAr, description: descAr },
      { language: 2, name: nameEs, description: descEs },
    ],
  };

  const res = await createCoupon(payload);
  saveBtn.disabled = false;

  if (res.ok) {
    toast("Coupon created successfully!", "success");
    $("addCouponModal").close();
    await loadCoupons();
  } else {
    toast(res.data?.message || "Failed to create coupon.", "error");
  }
}

async function handleEditSubmit(e) {
  e.preventDefault();
  const id = $("editCouponId").value;
  const saveBtn = $("saveEditCouponBtn");
  saveBtn.disabled = true;

  const isPercent = $("editCouponType").value === "0";
  const val = Number($("editCouponVal").value);

  const nameEn = $("editNameEn").value.trim();
  const descEn = $("editDescEn").value.trim();
  const nameAr = $("editNameAr").value.trim();
  const descAr = $("editDescAr").value.trim();
  const nameEs = $("editNameEs").value.trim();
  const descEs = $("editDescEs").value.trim();

  // Match translations that exist in backend coupon
  const existingTrans = currentEditingCoupon?.translations || [];
  const existingLangSet = new Set(existingTrans.map((t) => parseLang(t.language)));

  const translationsPayload = [];
  if (existingLangSet.has(0) || existingLangSet.size === 0) {
    translationsPayload.push({ language: 0, name: nameEn, description: descEn });
  }
  if (existingLangSet.has(1)) {
    translationsPayload.push({
      language: 1,
      name: nameAr || nameEn,
      description: descAr || descEn,
    });
  }
  if (existingLangSet.has(2)) {
    translationsPayload.push({
      language: 2,
      name: nameEs || nameEn,
      description: descEs || descEn,
    });
  }

  const editMinOrderVal = Number($("editMinOrder").value);
  const editMaxDiscountVal = Number($("editMaxDiscount").value);
  const editReqPointsVal = Number($("editRequiredPoints").value);

  const payload = {
    couponType: isPercent ? 0 : 1,
    discountPercentage: isPercent ? val : null,
    discountAmount: !isPercent ? val : null,
    minimumOrderAmount: editMinOrderVal > 0 ? editMinOrderVal : null,
    maximumDiscountAmount: editMaxDiscountVal > 0 ? editMaxDiscountVal : null,
    requiredPoints: editReqPointsVal > 0 ? editReqPointsVal : null,
    userVisibility: Number($("editVisibility").value), // 0 = Active, 1 = Inactive
    translations: translationsPayload.length ? translationsPayload : undefined,
  };

  const res = await updateCoupon(id, payload);
  saveBtn.disabled = false;

  if (res.ok) {
    toast("Coupon updated successfully!", "success");
    $("editCouponModal").close();
    await loadCoupons();
  } else {
    toast(res.data?.message || "Failed to update coupon.", "error");
  }
}

async function handleAssignSubmit(e) {
  e.preventDefault();
  const couponId = $("assignCouponId").value;
  const userId = $("assignUserId").value.trim();
  const btn = $("confirmAssignCouponBtn");
  btn.disabled = true;

  const res = await assignCouponToUser(couponId, userId);
  btn.disabled = false;

  if (res.ok) {
    toast("Coupon assigned to customer successfully!", "success");
    $("assignCouponModal").close();
  } else {
    toast(res.data?.message || "Failed to assign coupon to user.", "error");
  }
}

function renderPager(total, shownFrom, shownTo) {
  const pagerInfo = $("pagerInfo");
  const pagerNav = $("pagerNav");
  if (!pagerInfo || !pagerNav) return;

  const pages = Math.max(1, Math.ceil(total / pageSize));
  pagerInfo.textContent = total ? `Showing ${shownFrom} to ${shownTo} of ${total} coupons` : "No coupons";

  const numbers = new Set([1, pages, currentPage - 1, currentPage, currentPage + 1]);
  const list = [...numbers].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  let html = `<button type="button" class="pager__btn" data-go="${currentPage - 1}" ${
    currentPage <= 1 ? "disabled" : ""
  } aria-label="Previous page">${icon("chevronLeft")}</button>`;

  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1] > 1) html += `<span class="pager__gap">…</span>`;
    html += `<button type="button" class="pager__btn ${n === currentPage ? "is-active" : ""}" data-go="${n}">${n}</button>`;
  });

  html += `<button type="button" class="pager__btn" data-go="${currentPage + 1}" ${
    currentPage >= pages ? "disabled" : ""
  } aria-label="Next page">${icon("chevronRight")}</button>`;

  pagerNav.innerHTML = html;
  hydrateIcons(pagerNav);
}
