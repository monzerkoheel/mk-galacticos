import {
  getWebsiteSettings,
  saveWebsiteSettings,
  resetWebsiteSettings,
} from "../../../shared/js/website-config.js";
/**
 * dashboard/js/settings/settings-page.js
 * ------------------------------------------------------
 * Interactive logic for Store Settings (Shipping, Payment, Admin Security, Preferences).
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatMoney, formatDate, resolveImageUrl, esc } from "../format.js";
import { toast, confirmDialog } from "../ui.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { canAccessSettingsTab, firstAllowedSettingsTab } from "../permissions.js";
import {
  fetchAllShippingMethods,
  fetchShippingMethodById,
  createShippingMethod,
  updateShippingMethod,
  deleteShippingMethod,
  fetchShippingMethodAudit,
  fetchAllPaymentMethods,
  fetchPaymentMethodById,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod,
  fetchPaymentMethodAudit,
  fetchUserProfile,
  updateUserProfile,
  changeUserPassword,
} from "./settings-api.js";

const $ = (id) => document.getElementById(id);

let currentTab = "website";
let shippingList = [];
let paymentList = [];
let paymentSelectedFile = null;
let websiteSettingsData = null;
let websiteActiveLang = "en";
let websiteSettingsInitialized = false;

async function switchToTab(tabKey) {
  const user = getUserInfo() || {};
  const userRole = user.userRole || user.role || "";
  let targetKey = tabKey;
  if (!canAccessSettingsTab(userRole, targetKey)) {
    targetKey = firstAllowedSettingsTab(userRole);
  }

  const tabs = document.querySelectorAll(".settings-tab-btn");
  tabs.forEach((t) => {
    const isActive = t.dataset.tab === targetKey;
    t.classList.toggle("is-active", isActive);
    t.setAttribute("aria-selected", String(isActive));
  });

  currentTab = targetKey;
  $("panelShipping").hidden = currentTab !== "shipping";
  $("panelPayment").hidden = currentTab !== "payment";
  $("panelSecurity").hidden = currentTab !== "security";
  $("panelStore").hidden = currentTab !== "store";
  $("panelWebsite").hidden = currentTab !== "website";

  const actionBtn = $("settingsHeaderAction");
  if (currentTab === "shipping") {
    actionBtn.hidden = false;
    $("actionBtnText").textContent = "Add Shipping Method";
    if (!shippingList.length) await loadShippingMethods();
  } else if (currentTab === "payment") {
    actionBtn.hidden = false;
    $("actionBtnText").textContent = "Add Payment Gateway";
    if (!paymentList.length) await loadPaymentMethods();
  } else if (currentTab === "security") {
    actionBtn.hidden = true;
    await loadAdminProfile();
  } else if (currentTab === "website") {
    actionBtn.hidden = true;
    initWebsiteSettingsPanel();
  } else {
    actionBtn.hidden = true;
  }
}

async function init() {
  try {
    initLayout();
    hydrateIcons();
    setupTabs();
    setupModals();
    setupProfileAndSecurity();

    const user = getUserInfo() || {};
    const userRole = user.userRole || user.role || "";
    const requestedTab = new URLSearchParams(window.location.search).get("tab") || sessionStorage.getItem("open_tab") || "";
    const initialTab = canAccessSettingsTab(userRole, requestedTab) ? requestedTab : firstAllowedSettingsTab(userRole);
    await switchToTab(initialTab);
  } catch (err) {
    console.error("Settings init error:", err);
    $("pageError").hidden = false;
    $("pageErrorText").textContent = err.message || "Failed to initialize settings.";
  }
}

if (guardPage("settings")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

/* ==========================================================
   Tab Navigation
   ========================================================== */
function setupTabs() {
  const user = getUserInfo() || {};
  const userRole = user.userRole || user.role || "";

  const tabs = document.querySelectorAll(".settings-tab-btn");
  tabs.forEach((tab) => {
    const tabKey = tab.dataset.tab;
    const allowed = canAccessSettingsTab(userRole, tabKey);
    if (!allowed) {
      tab.style.display = "none";
      tab.setAttribute("hidden", "true");
    } else {
      tab.removeAttribute("hidden");
      tab.style.display = "";
    }

    tab.addEventListener("click", async () => {
      if (!canAccessSettingsTab(userRole, tab.dataset.tab)) return;
      await switchToTab(tab.dataset.tab);
    });
  });

  $("actionBtnTab").addEventListener("click", () => {
    if (currentTab === "shipping") {
      openAddShippingModal();
    } else if (currentTab === "payment") {
      openAddPaymentModal();
    }
  });

  $("retryBtn")?.addEventListener("click", () => {
    if (currentTab === "shipping") loadShippingMethods();
    else if (currentTab === "payment") loadPaymentMethods();
    else if (currentTab === "security") loadAdminProfile();
  });
}

  const urlTab = new URLSearchParams(window.location.search).get("tab") || sessionStorage.getItem("open_tab");
  if (urlTab) {
    sessionStorage.removeItem("open_tab");
    const targetBtn = document.querySelector(`.settings-tab-btn[data-tab="${urlTab}"]`);
    if (targetBtn) {
      setTimeout(() => targetBtn.click(), 50);
    }
  }

/* ==========================================================
   Modals & Language Tabs Setup
   ========================================================== */
function setupModals() {
  // Shipping Modal
  const shipModal = $("shippingModal");
  $("closeShippingModalBtn").addEventListener("click", () => shipModal.close());
  $("cancelShippingBtn").addEventListener("click", () => shipModal.close());
  $("shippingForm").addEventListener("submit", handleShippingSubmit);

  // Shipping language tab switching
  setupLangTabs("shippingLangTabs", "shipping-lang-pane");

  // Payment Modal
  const payModal = $("paymentModal");
  $("closePaymentModalBtn").addEventListener("click", () => payModal.close());
  $("cancelPaymentBtn").addEventListener("click", () => payModal.close());
  $("paymentForm").addEventListener("submit", handlePaymentSubmit);

  // Payment language tab switching
  setupLangTabs("paymentLangTabs", "payment-lang-pane");

  // Payment file dropzone
  const payDropzone = $("paymentDropzone");
  const payFileInput = $("paymentFileInput");
  payDropzone.addEventListener("click", () => payFileInput.click());
  payFileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handlePaymentFile(e.target.files[0]);
    }
  });

  // Audit Modal
  const auditModal = $("settingsAuditModal");
  $("closeSettingsAuditModalBtn").addEventListener("click", () => auditModal.close());
  $("closeSettingsAuditBtn").addEventListener("click", () => auditModal.close());
}

function setupLangTabs(containerId, paneClass) {
  const container = $(containerId);
  if (!container) return;
  const buttons = container.querySelectorAll(".lang-tab-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const targetLang = btn.dataset.lang;
      document.querySelectorAll(`.${paneClass}`).forEach((pane) => {
        pane.hidden = !pane.id.endsWith(`_${targetLang}`);
      });
    });
  });
}

function resetLangTabs(containerId, paneClass) {
  const container = $(containerId);
  if (!container) return;
  const buttons = container.querySelectorAll(".lang-tab-btn");
  buttons.forEach((b, idx) => {
    b.classList.toggle("is-active", idx === 0);
  });
  document.querySelectorAll(`.${paneClass}`).forEach((pane) => {
    pane.hidden = !pane.id.endsWith("_en");
  });
}

function handlePaymentFile(file) {
  if (!file.type.startsWith("image/")) {
    toast("Please select a valid image file for the gateway icon.", "error");
    return;
  }
  paymentSelectedFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    $("paymentPreview").src = e.target.result;
    $("paymentPreview").hidden = false;
    $("paymentDropPrompt").hidden = true;
  };
  reader.readAsDataURL(file);
}

/* ==========================================================
   Shipping Methods
   ========================================================== */

async function loadShippingMethods() {
  $("pageError").hidden = true;
  const tbody = $("shippingTableBody");
  tbody.innerHTML = `<tr><td colspan="5" class="table-state">${icon("clock")} Loading shipping methods…</td></tr>`;

  try {
    const res = await fetchAllShippingMethods();
    if (!res.ok) {
      tbody.innerHTML = `<tr><td colspan="5" class="table-state" style="color: var(--red);">${esc(res.data?.message || "Failed to load shipping methods.")}</td></tr>`;
      return;
    }

    shippingList = res.data || [];
    renderShippingMethods();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-state" style="color: var(--red);">${esc(err.message || "Failed to load shipping methods.")}</td></tr>`;
  }
}

function renderShippingMethods() {
  const tbody = $("shippingTableBody");
  if (!shippingList.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="table-state">No shipping methods configured yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = shippingList
    .map((m) => {
      // Backend Visibility: Active = 0, Inactive = 1
      const isActive = m.status === 0 || String(m.status).toLowerCase() === "active";
      return `
        <tr>
          <td>
            <strong>${esc(m.name)}</strong>
          </td>
          <td>
            <span style="color: var(--gold); font-weight: 700;">${formatMoney(m.price)}</span>
          </td>
          <td>
            ${esc(m.estimatedDeliveryDays || 0)} Days
          </td>
          <td>
            <span class="badge ${isActive ? "badge--green" : "badge--gray"}">
              ${isActive ? "Active" : "Inactive"}
            </span>
          </td>
          <td style="text-align: right;">
            <div style="display: inline-flex; align-items: center; gap: 6px;">
              <button type="button" class="btn btn--sm btn--outline toggle-shipping-btn" data-id="${m.id}" data-current="${isActive ? 0 : 1}">
                ${isActive ? "Disable" : "Enable"}
              </button>
              <button type="button" class="icon-btn edit-shipping-btn" data-id="${m.id}" title="Edit shipping method">
                ${icon("pencil")}
              </button>
              <button type="button" class="icon-btn audit-shipping-btn" data-id="${m.id}" title="Audit history">
                ${icon("clock")}
              </button>
              <button type="button" class="icon-btn delete-shipping-btn" data-id="${m.id}" title="Delete method" style="color: var(--red);">
                ${icon("trash")}
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  hydrateIcons(tbody);
  bindShippingActions(tbody);
}

function bindShippingActions(tbody) {
  // Toggle Status
  tbody.querySelectorAll(".toggle-shipping-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const current = Number(btn.dataset.current);
      // If currently Active (0) -> next is Inactive (1); if currently Inactive (1) -> next is Active (0)
      const next = current === 0 ? 1 : 0;
      btn.disabled = true;

      const res = await updateShippingMethod(id, { status: next });
      btn.disabled = false;
      if (res.ok) {
        toast("Shipping status updated.", "success");
        await loadShippingMethods();
      } else {
        toast(res.data?.message || "Failed to update shipping status.", "error");
      }
    });
  });

  // Edit
  tbody.querySelectorAll(".edit-shipping-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.id);
      btn.disabled = true;

      const res = await fetchShippingMethodById(id);
      btn.disabled = false;

      if (!res.ok) {
        toast(res.data?.message || "Failed to load method details.", "error");
        return;
      }

      const m = res.data;
      $("shippingModalTitle").textContent = "Edit Shipping Method";
      $("shippingMethodId").value = m.id;
      $("shippingPrice").value = m.price;
      $("shippingDays").value = m.estimatedDeliveryDays || 3;

      const isActive = m.status === 0 || String(m.status).toLowerCase() === "active";
      $("shippingStatus").value = isActive ? "0" : "1";

      const translations = m.translations || [];
      const en = translations.find((t) => t.language === 0 || t.language === "English")?.name || m.name || "";
      const ar = translations.find((t) => t.language === 1 || t.language === "Arabic")?.name || "";
      const es = translations.find((t) => t.language === 2 || t.language === "Spanish")?.name || "";

      $("shippingNameEn").value = en;
      $("shippingNameAr").value = ar;
      $("shippingNameEs").value = es;

      resetLangTabs("shippingLangTabs", "shipping-lang-pane");
      $("shippingModal").showModal();
    });
  });

  // Audit Logs
  tbody.querySelectorAll(".audit-shipping-btn").forEach((btn) => {
    btn.addEventListener("click", () => openAuditModal("Shipping Method", () => fetchShippingMethodAudit(btn.dataset.id)));
  });

  // Delete
  tbody.querySelectorAll(".delete-shipping-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const confirmed = await confirmDialog({
        title: "Delete Shipping Method",
        message: "Are you sure you want to delete this shipping option?",
        confirmText: "Delete",
        danger: true,
      });
      if (!confirmed) return;

      const res = await deleteShippingMethod(id);
      if (res.ok) {
        toast("Shipping method deleted.", "success");
        await loadShippingMethods();
      } else {
        toast(res.data?.message || "Failed to delete shipping method.", "error");
      }
    });
  });
}

function openAddShippingModal() {
  $("shippingModalTitle").textContent = "Add Shipping Method";
  $("shippingMethodId").value = "";
  $("shippingForm").reset();
  $("shippingStatus").value = "0"; // Default: Active
  resetLangTabs("shippingLangTabs", "shipping-lang-pane");
  $("shippingModal").showModal();
}

async function handleShippingSubmit(e) {
  e.preventDefault();
  const id = $("shippingMethodId").value;
  const isEdit = Boolean(id);
  const saveBtn = $("saveShippingBtn");
  saveBtn.disabled = true;

  const en = $("shippingNameEn").value.trim();
  const ar = $("shippingNameAr").value.trim() || en;
  const es = $("shippingNameEs").value.trim() || en;

  const payload = {
    price: Number($("shippingPrice").value),
    estimatedDeliveryDays: Number($("shippingDays").value),
    status: Number($("shippingStatus").value),
    translations: [
      { language: 0, name: en },
      { language: 1, name: ar },
      { language: 2, name: es },
    ],
  };

  const res = isEdit ? await updateShippingMethod(id, payload) : await createShippingMethod(payload);
  saveBtn.disabled = false;

  if (res.ok) {
    toast(isEdit ? "Shipping method updated." : "Shipping method created.", "success");
    $("shippingModal").close();
    await loadShippingMethods();
  } else {
    toast(res.data?.message || "Failed to save shipping method.", "error");
  }
}

/* ==========================================================
   Payment Methods
   ========================================================== */

async function loadPaymentMethods() {
  $("paymentLoading").hidden = false;
  $("paymentGrid").hidden = true;
  $("paymentEmpty").hidden = true;

  try {
    const res = await fetchAllPaymentMethods();
    $("paymentLoading").hidden = true;

    if (!res.ok) {
      toast(res.data?.message || "Failed to load payment methods.", "error");
      return;
    }

    paymentList = res.data || [];
    renderPaymentMethods();
  } catch (err) {
    $("paymentLoading").hidden = true;
    toast(err.message || "Failed to load payment methods.", "error");
  }
}

function renderPaymentMethods() {
  const grid = $("paymentGrid");
  if (!paymentList.length) {
    grid.hidden = true;
    $("paymentEmpty").hidden = false;
    return;
  }

  $("paymentEmpty").hidden = true;
  grid.hidden = false;

  grid.innerHTML = paymentList
    .map((m) => {
      // PaymentMethodStatus: Available = 0, CommingSoon = 1, Inactive = 2
      const isAvailable = m.status === 0 || String(m.status).toLowerCase() === "available";
      const isComingSoon = m.status === 1 || String(m.status).toLowerCase() === "commingsoon";
      const badgeClass = isAvailable ? "badge--green" : isComingSoon ? "badge--gold" : "badge--gray";
      const statusLabel = isAvailable ? "Available" : isComingSoon ? "Coming Soon" : "Inactive";
      const iconUrl = resolveImageUrl(m.iconImageUrl);

      return `
        <article class="payment-card" data-id="${m.id}">
          <div class="payment-card__header">
            <div class="payment-card__identity">
              <div class="payment-card__icon">
                ${iconUrl ? `<img src="${esc(iconUrl)}" alt="${esc(m.name)}" />` : icon("dollar")}
              </div>
              <div>
                <h3 class="payment-card__title">${esc(m.name)}</h3>
                <span class="badge ${badgeClass}" style="margin-top: 4px;">
                  ${statusLabel}
                </span>
              </div>
            </div>
          </div>

          <div class="payment-card__actions">
            <button type="button" class="btn btn--sm btn--outline toggle-payment-btn" data-id="${m.id}" data-current="${isAvailable ? 0 : 2}">
              ${isAvailable ? "Deactivate" : "Activate"}
            </button>
            <div style="display: flex; gap: 6px;">
              <button type="button" class="icon-btn edit-payment-btn" data-id="${m.id}" title="Edit gateway">
                ${icon("pencil")}
              </button>
              <button type="button" class="icon-btn audit-payment-btn" data-id="${m.id}" title="Audit history">
                ${icon("clock")}
              </button>
              <button type="button" class="icon-btn delete-payment-btn" data-id="${m.id}" title="Delete gateway" style="color: var(--red);">
                ${icon("trash")}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  hydrateIcons(grid);
  bindPaymentActions(grid);
}

function bindPaymentActions(grid) {
  // Toggle Status
  grid.querySelectorAll(".toggle-payment-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const current = Number(btn.dataset.current);
      // Toggle between 0 (Available) and 2 (Inactive)
      const next = current === 0 ? 2 : 0;
      btn.disabled = true;

      const fd = new FormData();
      fd.append("Status", String(next));

      const res = await updatePaymentMethod(id, fd);
      btn.disabled = false;
      if (res.ok) {
        toast("Payment gateway status updated.", "success");
        await loadPaymentMethods();
      } else {
        toast(res.data?.message || "Failed to update payment status.", "error");
      }
    });
  });

  // Edit
  grid.querySelectorAll(".edit-payment-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.id);
      btn.disabled = true;

      const res = await fetchPaymentMethodById(id);
      btn.disabled = false;

      if (!res.ok) {
        toast(res.data?.message || "Failed to load gateway details.", "error");
        return;
      }

      const m = res.data;
      $("paymentModalTitle").textContent = "Edit Payment Gateway";
      $("paymentMethodId").value = m.id;

      // Status mapping
      const st = String(m.status).toLowerCase();
      let statusVal = "0";
      if (st === "1" || st === "commingsoon") statusVal = "1";
      else if (st === "2" || st === "inactive") statusVal = "2";
      $("paymentStatus").value = statusVal;

      const translations = m.translations || [];
      const en = translations.find((t) => t.language === 0 || t.language === "English")?.name || m.name || "";
      const ar = translations.find((t) => t.language === 1 || t.language === "Arabic")?.name || "";
      const es = translations.find((t) => t.language === 2 || t.language === "Spanish")?.name || "";

      $("paymentNameEn").value = en;
      $("paymentNameAr").value = ar;
      $("paymentNameEs").value = es;

      $("paymentImgReq").hidden = true;
      const imgUrl = resolveImageUrl(m.iconImageUrl);
      $("paymentPreview").src = imgUrl || "";
      $("paymentPreview").hidden = !imgUrl;
      $("paymentDropPrompt").hidden = Boolean(imgUrl);
      paymentSelectedFile = null;

      resetLangTabs("paymentLangTabs", "payment-lang-pane");
      $("paymentModal").showModal();
    });
  });

  // Audit Logs
  grid.querySelectorAll(".audit-payment-btn").forEach((btn) => {
    btn.addEventListener("click", () => openAuditModal("Payment Method", () => fetchPaymentMethodAudit(btn.dataset.id)));
  });

  // Delete
  grid.querySelectorAll(".delete-payment-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const confirmed = await confirmDialog({
        title: "Delete Payment Gateway",
        message: "Are you sure you want to delete this payment method?",
        confirmText: "Delete",
        danger: true,
      });
      if (!confirmed) return;

      const res = await deletePaymentMethod(id);
      if (res.ok) {
        toast("Payment gateway deleted.", "success");
        await loadPaymentMethods();
      } else {
        toast(res.data?.message || "Failed to delete payment gateway.", "error");
      }
    });
  });
}

function openAddPaymentModal() {
  $("paymentModalTitle").textContent = "Add Payment Gateway";
  $("paymentMethodId").value = "";
  $("paymentForm").reset();
  $("paymentStatus").value = "0"; // Available
  $("paymentImgReq").hidden = false;
  $("paymentPreview").hidden = true;
  $("paymentDropPrompt").hidden = false;
  paymentSelectedFile = null;
  resetLangTabs("paymentLangTabs", "payment-lang-pane");
  $("paymentModal").showModal();
}

async function handlePaymentSubmit(e) {
  e.preventDefault();
  const id = $("paymentMethodId").value;
  const isEdit = Boolean(id);

  if (!isEdit && !paymentSelectedFile) {
    toast("Please select an icon image for the payment method.", "error");
    return;
  }

  const saveBtn = $("savePaymentBtn");
  saveBtn.disabled = true;

  const en = $("paymentNameEn").value.trim();
  const ar = $("paymentNameAr").value.trim() || en;
  const es = $("paymentNameEs").value.trim() || en;

  const fd = new FormData();
  fd.append("Status", $("paymentStatus").value);
  if (paymentSelectedFile) {
    fd.append("IconImage", paymentSelectedFile);
  }

  // Translations
  fd.append("Translations[0].Language", "0");
  fd.append("Translations[0].Name", en);
  fd.append("Translations[1].Language", "1");
  fd.append("Translations[1].Name", ar);
  fd.append("Translations[2].Language", "2");
  fd.append("Translations[2].Name", es);

  const res = isEdit ? await updatePaymentMethod(id, fd) : await createPaymentMethod(fd);
  saveBtn.disabled = false;

  if (res.ok) {
    toast(isEdit ? "Payment method updated." : "Payment method created.", "success");
    $("paymentModal").close();
    await loadPaymentMethods();
  } else {
    toast(res.data?.message || "Failed to save payment method.", "error");
  }
}

/* ==========================================================
   Admin Profile & Security
   ========================================================== */

function setupProfileAndSecurity() {
  // Profile Form
  $("adminProfileForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("saveProfileBtn");
    btn.disabled = true;

    const payload = {
      fullName: $("profName").value.trim(),
      phoneNumber: $("profPhone").value.trim() || null,
    };

    const res = await updateUserProfile(payload);
    btn.disabled = false;

    if (res.ok) {
      toast("Profile updated successfully.", "success");
    } else {
      toast(res.data?.message || "Failed to update profile.", "error");
    }
  });

  // Change Password Form
  $("changePasswordForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cur = $("currentPassword").value;
    const pwd = $("newPassword").value;
    const cfm = $("confirmPassword").value;

    if (pwd !== cfm) {
      toast("New password and confirm password do not match.", "error");
      return;
    }

    const btn = $("changePasswordBtn");
    btn.disabled = true;

    const res = await changeUserPassword({
      currentPassword: cur,
      newPassword: pwd,
    });
    btn.disabled = false;

    if (res.ok) {
      toast("Password changed successfully!", "success");
      $("changePasswordForm").reset();
    } else {
      toast(res.data?.message || "Failed to change password.", "error");
    }
  });
}

async function loadAdminProfile() {
  try {
    const res = await fetchUserProfile();
    if (res.ok && res.data) {
      const u = res.data;
      $("profName").value = u.fullName || u.userName || "";
      $("profEmail").value = u.email || "";
      $("profPhone").value = u.phoneNumber || "";
    }
  } catch (_) {}
}

/* ==========================================================
   Audit Modal Helper
   ========================================================== */

async function openAuditModal(entityName, fetchFn) {
  const modal = $("settingsAuditModal");
  const body = $("settingsAuditModalBody");
  body.innerHTML = `<div class="table-state">${icon("clock")} Loading activity history…</div>`;
  modal.showModal();

  const res = await fetchFn();
  if (!res.ok) {
    body.innerHTML = `<div class="table-state" style="color: var(--red);">${esc(res.data?.message || "Failed to load audit logs.")}</div>`;
    return;
  }

  const logs = res.data?.data || [];
  if (!logs.length) {
    body.innerHTML = `<div class="table-state">No audit logs recorded for this ${esc(entityName)} yet.</div>`;
    return;
  }

  body.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 12px;">
      ${logs
        .map((l) => {
          const dt = formatDate(l.createdAt);
          return `
          <div style="padding: 12px; border: 1px solid var(--border); border-radius: 8px; background: rgba(255,255,255,0.02);">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <strong style="color: var(--gold);">${esc(l.action || "Update")}</strong>
              <span style="font-size: 0.8rem; color: var(--text-dim);">${dt}</span>
            </div>
            <div style="font-size: 0.85rem; color: var(--text-dim);">By: ${esc(l.userFullName || l.userId || "System")}</div>
            ${l.description ? `<div style="font-size: 0.85rem; margin-top: 4px;">${esc(l.description)}</div>` : ""}
          </div>`;
        })
        .join("")}
    </div>
  `;
}


/* ==========================================================
   Tab 5: Website Settings Editor (Policies, Social & Contact)
   ========================================================== */

function initWebsiteSettingsPanel() {
  hydrateIcons();
  if (!websiteSettingsInitialized) {
    websiteSettingsInitialized = true;
    setupWebsiteSettingsEvents();
  }
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  if (urlLang && ["en", "ar", "es"].includes(urlLang)) {
    websiteActiveLang = urlLang;
    const langBtns = document.querySelectorAll("#websiteLangTabs .lang-tab-btn");
    langBtns.forEach((b) => {
      b.classList.toggle("is-active", b.dataset.lang === websiteActiveLang);
    });
    document.querySelectorAll(".activeLangBadge").forEach((badge) => {
      badge.textContent = websiteActiveLang.toUpperCase();
    });
  }
  websiteSettingsData = getWebsiteSettings();
  populateWebsiteSettingsInputs();
}

function setupWebsiteSettingsEvents() {
  const langBtns = document.querySelectorAll("#websiteLangTabs .lang-tab-btn");
  langBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const newLang = btn.dataset.lang;
      if (newLang === websiteActiveLang) return;

      syncWebsiteLanguageFromInputs();

      websiteActiveLang = newLang;
      langBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");

      document.querySelectorAll(".activeLangBadge").forEach((badge) => {
        badge.textContent = websiteActiveLang.toUpperCase();
      });

      populateWebsiteSettingsInputs();
    });
  });

  const handleSave = () => {
    syncWebsiteLanguageFromInputs();
    const ok = saveWebsiteSettings(websiteSettingsData);
    if (ok) {
      toast("Website settings saved successfully!", "success");
    } else {
      toast("Failed to save website settings.", "error");
    }
  };

  $("saveWebsiteSettingsBtn")?.addEventListener("click", handleSave);

  const handleReset = async () => {
    const ok = await confirmDialog({
      title: "Reset Website Settings?",
      message: "This will restore all website information, social media links, Contact Us details, and legal policies (Terms, Privacy, Refund) in all three languages to their default values.",
      confirmText: "Reset Defaults",
      danger: true,
    });
    if (!ok) return;

    resetWebsiteSettings();
    websiteSettingsData = getWebsiteSettings();
    populateWebsiteSettingsInputs();
    toast("Website settings restored to default values!", "info");
  };

  $("resetWebsiteSettingsBtn")?.addEventListener("click", handleReset);
  setupSectionNavigation();
}

function syncWebsiteLanguageFromInputs() {
  if (!websiteSettingsData) return;
  const lang = websiteActiveLang;

  // Social Links
  websiteSettingsData.socials = {
    instagram: $("web_social_instagram")?.value.trim() || "",
    facebook: $("web_social_facebook")?.value.trim() || "",
    tiktok: $("web_social_tiktok")?.value.trim() || "",
    telegram: $("web_social_telegram")?.value.trim() || "",
  };

  // Contacts
  const phone1 = $("web_contact_phone1")?.value.trim() || "";
  const phone2 = $("web_contact_phone2")?.value.trim() || "";
  websiteSettingsData.contact.phones = [phone1, phone2].filter(Boolean);
  websiteSettingsData.contact.email = $("web_contact_email")?.value.trim() || "";

  if (typeof websiteSettingsData.contact.address !== "object") {
    websiteSettingsData.contact.address = { en: websiteSettingsData.contact.address, ar: "", es: "" };
  }
  websiteSettingsData.contact.address[lang] = $("web_contact_address")?.value.trim() || "";

  if (typeof websiteSettingsData.contact.delivery !== "object") {
    websiteSettingsData.contact.delivery = { en: websiteSettingsData.contact.delivery, ar: "", es: "" };
  }
  websiteSettingsData.contact.delivery[lang] = $("web_contact_delivery")?.value.trim() || "";

  // Terms & Conditions
  if (!websiteSettingsData.terms) websiteSettingsData.terms = {};
  if (!websiteSettingsData.terms.title) websiteSettingsData.terms.title = {};
  websiteSettingsData.terms.title[lang] = $("web_terms_title")?.value.trim() || "";

  if (!websiteSettingsData.terms.lastUpdated) websiteSettingsData.terms.lastUpdated = {};
  websiteSettingsData.terms.lastUpdated[lang] = $("web_terms_updated")?.value.trim() || "";

  if (!Array.isArray(websiteSettingsData.terms.sections)) {
    websiteSettingsData.terms.sections = [];
  }
  for (let i = 0; i < 5; i++) {
    const sNum = i + 1;
    if (!websiteSettingsData.terms.sections[i]) {
      websiteSettingsData.terms.sections[i] = { icon: "shield", title: {}, text: {} };
    }
    const sec = websiteSettingsData.terms.sections[i];
    if (typeof sec.title !== "object") sec.title = { en: sec.title || "" };
    if (typeof sec.text !== "object") sec.text = { en: sec.text || "" };

    sec.title[lang] = $(`web_terms_s${sNum}_title`)?.value.trim() || "";
    sec.text[lang] = $(`web_terms_s${sNum}_text`)?.value.trim() || "";
  }

  // Privacy Policy
  if (!websiteSettingsData.privacy) websiteSettingsData.privacy = {};
  if (!websiteSettingsData.privacy.title) websiteSettingsData.privacy.title = {};
  websiteSettingsData.privacy.title[lang] = $("web_privacy_title")?.value.trim() || "";

  if (!websiteSettingsData.privacy.lastUpdated) websiteSettingsData.privacy.lastUpdated = {};
  websiteSettingsData.privacy.lastUpdated[lang] = $("web_privacy_updated")?.value.trim() || "";

  if (!Array.isArray(websiteSettingsData.privacy.sections)) {
    websiteSettingsData.privacy.sections = [];
  }
  for (let i = 0; i < 5; i++) {
    const sNum = i + 1;
    if (!websiteSettingsData.privacy.sections[i]) {
      websiteSettingsData.privacy.sections[i] = { icon: "lock", title: {}, text: {} };
    }
    const sec = websiteSettingsData.privacy.sections[i];
    if (typeof sec.title !== "object") sec.title = { en: sec.title || "" };
    if (typeof sec.text !== "object") sec.text = { en: sec.text || "" };

    sec.title[lang] = $(`web_privacy_s${sNum}_title`)?.value.trim() || "";
    sec.text[lang] = $(`web_privacy_s${sNum}_text`)?.value.trim() || "";
  }

  // Refund Policy
  if (!websiteSettingsData.refund) websiteSettingsData.refund = {};
  const setRefundLang = (fieldKey, inputId) => {
    if (!websiteSettingsData.refund[fieldKey] || typeof websiteSettingsData.refund[fieldKey] !== "object") {
      websiteSettingsData.refund[fieldKey] = { en: websiteSettingsData.refund[fieldKey] || "" };
    }
    websiteSettingsData.refund[fieldKey][lang] = $(inputId)?.value.trim() || "";
  };

  setRefundLang("title", "web_refund_title");
  setRefundLang("overview", "web_refund_overview");
  setRefundLang("refusalTitle", "web_refund_refusal_title");
  setRefundLang("refusalText", "web_refund_refusal_text");
  setRefundLang("guaranteeTitle", "web_refund_guarantee_title");
  setRefundLang("guaranteeText", "web_refund_guarantee_text");
  setRefundLang("customPrintTitle", "web_refund_custom_title");
  setRefundLang("customPrintText", "web_refund_custom_text");
}

function populateWebsiteSettingsInputs() {
  if (!websiteSettingsData) return;
  const lang = websiteActiveLang;
  const isRtl = lang === "ar";

  const textInputs = document.querySelectorAll("#panelWebsite input[type='text'], #panelWebsite textarea");
  textInputs.forEach((el) => {
    if (!el.id.startsWith("web_social_") && !el.id.includes("email") && !el.id.includes("phone")) {
      el.dir = isRtl ? "rtl" : "ltr";
    }
  });

  // Social Links
  const socials = websiteSettingsData.socials || {};
  if ($("web_social_instagram")) $("web_social_instagram").value = socials.instagram || "";
  if ($("web_social_facebook")) $("web_social_facebook").value = socials.facebook || "";
  if ($("web_social_tiktok")) $("web_social_tiktok").value = socials.tiktok || "";
  if ($("web_social_telegram")) $("web_social_telegram").value = socials.telegram || "";

  // Contact
  const contact = websiteSettingsData.contact || {};
  const phones = contact.phones || [];
  if ($("web_contact_phone1")) $("web_contact_phone1").value = phones[0] || "";
  if ($("web_contact_phone2")) $("web_contact_phone2").value = phones[1] || "";
  if ($("web_contact_email")) $("web_contact_email").value = contact.email || "";

  const addr = contact.address || {};
  if ($("web_contact_address")) {
    $("web_contact_address").value = (typeof addr === "object" ? addr[lang] || addr.en : addr) || "";
  }

  const delivery = contact.delivery || {};
  if ($("web_contact_delivery")) {
    $("web_contact_delivery").value = (typeof delivery === "object" ? delivery[lang] || delivery.en : delivery) || "";
  }

  // Terms
  const terms = websiteSettingsData.terms || {};
  if ($("web_terms_title")) $("web_terms_title").value = (terms.title && terms.title[lang]) || terms.title?.en || "";
  if ($("web_terms_updated")) $("web_terms_updated").value = (terms.lastUpdated && terms.lastUpdated[lang]) || terms.lastUpdated?.en || "";

  const termsSecs = terms.sections || [];
  for (let i = 0; i < 5; i++) {
    const sNum = i + 1;
    const sec = termsSecs[i] || {};
    const tTitle = typeof sec.title === "object" ? sec.title[lang] || sec.title.en : sec.title || "";
    const tText = typeof sec.text === "object" ? sec.text[lang] || sec.text.en : sec.text || "";

    if ($(`web_terms_s${sNum}_title`)) $(`web_terms_s${sNum}_title`).value = tTitle;
    if ($(`web_terms_s${sNum}_text`)) $(`web_terms_s${sNum}_text`).value = tText;
  }

  // Privacy
  const privacy = websiteSettingsData.privacy || {};
  if ($("web_privacy_title")) $("web_privacy_title").value = (privacy.title && privacy.title[lang]) || privacy.title?.en || "";
  if ($("web_privacy_updated")) $("web_privacy_updated").value = (privacy.lastUpdated && privacy.lastUpdated[lang]) || privacy.lastUpdated?.en || "";

  const privSecs = privacy.sections || [];
  for (let i = 0; i < 5; i++) {
    const sNum = i + 1;
    const sec = privSecs[i] || {};
    const pTitle = typeof sec.title === "object" ? sec.title[lang] || sec.title.en : sec.title || "";
    const pText = typeof sec.text === "object" ? sec.text[lang] || sec.text.en : sec.text || "";

    if ($(`web_privacy_s${sNum}_title`)) $(`web_privacy_s${sNum}_title`).value = pTitle;
    if ($(`web_privacy_s${sNum}_text`)) $(`web_privacy_s${sNum}_text`).value = pText;
  }

  // Refund
  const refund = websiteSettingsData.refund || {};
  const getRefundVal = (field) => {
    const val = refund[field];
    return (typeof val === "object" ? val[lang] || val.en : val) || "";
  };

  if ($("web_refund_title")) $("web_refund_title").value = getRefundVal("title");
  if ($("web_refund_overview")) $("web_refund_overview").value = getRefundVal("overview");
  if ($("web_refund_refusal_title")) $("web_refund_refusal_title").value = getRefundVal("refusalTitle");
  if ($("web_refund_refusal_text")) $("web_refund_refusal_text").value = getRefundVal("refusalText");
  if ($("web_refund_guarantee_title")) $("web_refund_guarantee_title").value = getRefundVal("guaranteeTitle");
  if ($("web_refund_guarantee_text")) $("web_refund_guarantee_text").value = getRefundVal("guaranteeText");
  if ($("web_refund_custom_title")) $("web_refund_custom_title").value = getRefundVal("customPrintTitle");
  if ($("web_refund_custom_text")) $("web_refund_custom_text").value = getRefundVal("customPrintText");
}

function setupSectionNavigation() {
  const navBtns = document.querySelectorAll(".section-nav-btn");
  if (!navBtns.length) return;

  navBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        navBtns.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");

        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        targetEl.classList.add("is-section-highlighted");
        setTimeout(() => {
          targetEl.classList.remove("is-section-highlighted");
        }, 1200);
      }
    });
  });

  if ("IntersectionObserver" in window) {
    const sectionIds = ["webSectionSocial", "webSectionContact", "webSectionTerms", "webSectionPrivacy", "webSectionRefund"];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navBtns.forEach((b) => {
              b.classList.toggle("is-active", b.dataset.target === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }
}
