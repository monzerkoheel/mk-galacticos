/**
 * dashboard/js/users-roles/users-roles-list.js
 * ------------------------------------------------------
 * Interactive logic for Staff Users & Roles management.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatDate, formatDateTime, esc, thumbHtml } from "../format.js";
import { toast, confirmDialog } from "../ui.js";
import {
  fetchManagementUsers,
  fetchRoles,
  createManagementUser,
  changeUserRole,
  changeUserState,
  deleteManagementUser,
} from "./users-roles-api.js";

const $ = (id) => document.getElementById(id);

let currentPage = 1;
const PAGE_SIZE = 10;
let totalCount = 0;
let staffList = [];
let availableRoles = [];

function roleBadgeClass(role) {
  const r = String(role || "").toLowerCase().replace(/[^a-z]/g, "");
  if (r.includes("owner")) return "role-badge--owner";
  if (r.includes("manager")) return "role-badge--manager";
  if (r.includes("admin")) return "role-badge--admin";
  if (r.includes("editor")) return "role-badge--editor";
  if (r.includes("support")) return "role-badge--customersupport";
  return "badge--gray";
}

async function init() {
  initLayout();
  hydrateIcons();
  setupEventListeners();
  await Promise.all([loadRoles(), loadStaff()]);
}

if (guardPage("users-roles")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

function setupEventListeners() {
  // Filters
  $("fSearch").addEventListener("input", debounce(() => {
    currentPage = 1;
    loadStaff();
  }, 350));

  $("fRole").addEventListener("change", () => {
    currentPage = 1;
    loadStaff();
  });

  $("fStatus").addEventListener("change", () => {
    currentPage = 1;
    loadStaff();
  });

  $("clearFilters").addEventListener("click", () => {
    $("fSearch").value = "";
    $("fRole").value = "";
    $("fStatus").value = "";
    currentPage = 1;
    loadStaff();
  });

  $("retryBtn")?.addEventListener("click", loadStaff);

  // Pagination
  $("prevStaffBtn").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      loadStaff();
    }
  });

  $("nextStaffBtn").addEventListener("click", () => {
    if (currentPage * PAGE_SIZE < totalCount) {
      currentPage++;
      loadStaff();
    }
  });

  // Add Modal
  const addModal = $("addStaffModal");
  $("openAddUserBtn").addEventListener("click", () => {
    $("addStaffForm").reset();
    addModal.showModal();
  });
  $("closeAddStaffModalBtn").addEventListener("click", () => addModal.close());
  $("cancelAddStaffBtn").addEventListener("click", () => addModal.close());
  $("addStaffForm").addEventListener("submit", handleAddStaffSubmit);

  // Change Role Modal
  const roleModal = $("changeRoleModal");
  $("closeRoleModalBtn").addEventListener("click", () => roleModal.close());
  $("cancelRoleBtn").addEventListener("click", () => roleModal.close());
  $("changeRoleForm").addEventListener("submit", handleChangeRoleSubmit);
}

function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

async function loadRoles() {
  const res = await fetchRoles();
  if (res.ok && Array.isArray(res.data)) {
    availableRoles = res.data;
    const addSelect = $("addStaffRole");
    const changeSelect = $("newRoleSelect");

    const optionsHtml = availableRoles.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join("");
    if (addSelect) addSelect.innerHTML = optionsHtml;
    if (changeSelect) changeSelect.innerHTML = optionsHtml;
  }
}

async function loadStaff() {
  $("pageError").hidden = true;
  const tbody = $("staffTableBody");
  tbody.innerHTML = `<tr><td colspan="6" class="table-state">${icon("clock")} Loading staff directory…</td></tr>`;

  const search = $("fSearch").value.trim();
  const role = $("fRole").value;
  const status = $("fStatus").value;

  const res = await fetchManagementUsers({
    pageIndex: currentPage,
    pageSize: PAGE_SIZE,
    search: search || undefined,
    role: role || undefined,
    status: status !== "" ? status : undefined,
  });

  if (!res.ok) {
    $("pageError").hidden = false;
    $("pageErrorText").textContent = res.data?.message || "Failed to load staff users.";
    tbody.innerHTML = `<tr><td colspan="6" class="table-state" style="color: var(--red);">Error loading staff.</td></tr>`;
    return;
  }

  const result = res.data || {};
  staffList = result.data || [];
  totalCount = result.totalCount || staffList.length;

  updateKpis();
  renderStaff();
  updatePagination();
}

function updateKpis() {
  $("kpiStaffTotal").textContent = String(totalCount);
  const managers = staffList.filter((u) => u.role === "Owner" || u.role === "Manager" || u.role === "Admin").length;
  const editors = staffList.filter((u) => u.role === "Editor").length;
  const support = staffList.filter((u) => u.role === "Customer Support").length;

  $("kpiStaffManagers").textContent = String(managers);
  $("kpiStaffEditors").textContent = String(editors);
  $("kpiStaffSupport").textContent = String(support);
}

function renderStaff() {
  const tbody = $("staffTableBody");
  if (!staffList.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-state">No staff members found.</td></tr>`;
    return;
  }

  tbody.innerHTML = staffList
    .map((u) => {
      const isActive = Number(u.status) === 1 || String(u.status).toLowerCase() === "active";
      const isOwner = String(u.role).toLowerCase() === "owner";
      const lastLogin = u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Never";

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 10px;">
              ${thumbHtml(u.imageUrl, u.fullName)}
              <div>
                <strong style="color: var(--text);">${esc(u.fullName || "Staff Member")}</strong>
                <div style="font-size: 0.75rem; color: var(--text-dim);">Joined ${formatDate(u.createdAt)}</div>
              </div>
            </div>
          </td>
          <td>
            <div><a href="mailto:${esc(u.email)}" style="color: var(--text-dim);">${esc(u.email)}</a></div>
            ${u.phoneNumber ? `<div style="font-size: 0.8rem; color: var(--text-dim); margin-top: 2px;">${esc(u.phoneNumber)}</div>` : ""}
          </td>
          <td>
            <span class="role-badge ${roleBadgeClass(u.role)}">
              ${isOwner ? icon("star") : ""} ${esc(u.role)}
            </span>
          </td>
          <td>
            <span class="badge ${isActive ? "badge--green" : "badge--gray"}">
              ${isActive ? "Active" : "Inactive"}
            </span>
          </td>
          <td>
            <span style="font-size: 0.85rem; color: var(--text-dim);">${esc(lastLogin)}</span>
          </td>
          <td style="text-align: right;">
            ${
              isOwner
                ? `<span style="font-size: 0.75rem; color: var(--gold); font-weight: 700;">Owner (Immune)</span>`
                : `
                <div style="display: inline-flex; align-items: center; gap: 6px;">
                  <button type="button" class="btn btn--sm btn--outline change-role-btn" data-id="${u.id}" data-name="${esc(u.fullName)}" data-role="${esc(u.role)}" title="Change staff permissions">
                    Role
                  </button>
                  <button type="button" class="btn btn--sm btn--outline toggle-staff-btn" data-id="${u.id}" data-current="${isActive ? 1 : 0}">
                    ${isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button type="button" class="icon-btn delete-staff-btn" data-id="${u.id}" title="Delete account" style="color: var(--red);">
                    ${icon("trash")}
                  </button>
                </div>
              `
            }
          </td>
        </tr>
      `;
    })
    .join("");

  hydrateIcons(tbody);
  bindStaffActions(tbody);
}

function bindStaffActions(tbody) {
  // Change Role
  tbody.querySelectorAll(".change-role-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("changeRoleUserId").value = btn.dataset.id;
      $("changeRoleUserName").textContent = btn.dataset.name;
      $("newRoleSelect").value = btn.dataset.role;
      $("changeRoleModal").showModal();
    });
  });

  // Toggle State
  tbody.querySelectorAll(".toggle-staff-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const current = Number(btn.dataset.current);
      const nextState = current === 1 ? 0 : 1;
      btn.disabled = true;

      const res = await changeUserState(id, nextState);
      btn.disabled = false;
      if (res.ok) {
        toast(`Account ${nextState === 1 ? "activated" : "deactivated"}.`, "success");
        await loadStaff();
      } else {
        toast(res.data?.message || "Failed to update user state.", "error");
      }
    });
  });

  // Delete
  tbody.querySelectorAll(".delete-staff-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const confirmed = await confirmDialog({
        title: "Delete Staff Member",
        message: "Are you sure you want to delete this staff account?",
        confirmText: "Delete",
        danger: true,
      });
      if (!confirmed) return;

      const res = await deleteManagementUser(id);
      if (res.ok) {
        toast("Staff user deleted.", "success");
        await loadStaff();
      } else {
        toast(res.data?.message || "Failed to delete user.", "error");
      }
    });
  });
}

async function handleAddStaffSubmit(e) {
  e.preventDefault();
  const saveBtn = $("saveAddStaffBtn");
  saveBtn.disabled = true;

  const payload = {
    fullName: $("addStaffName").value.trim(),
    email: $("addStaffEmail").value.trim(),
    password: $("addStaffPassword").value,
    phoneNumber: $("addStaffPhone").value.trim() || null,
    role: $("addStaffRole").value,
  };

  const res = await createManagementUser(payload);
  saveBtn.disabled = false;

  if (res.ok) {
    toast("Staff account created successfully!", "success");
    $("addStaffModal").close();
    await loadStaff();
  } else {
    toast(res.data?.message || "Failed to create account.", "error");
  }
}

async function handleChangeRoleSubmit(e) {
  e.preventDefault();
  const id = $("changeRoleUserId").value;
  const newRole = $("newRoleSelect").value;
  const saveBtn = $("saveRoleBtn");
  saveBtn.disabled = true;

  const res = await changeUserRole(id, newRole);
  saveBtn.disabled = false;

  if (res.ok) {
    toast("User role updated successfully!", "success");
    $("changeRoleModal").close();
    await loadStaff();
  } else {
    toast(res.data?.message || "Failed to update role.", "error");
  }
}

function updatePagination() {
  const wrap = $("staffPaginationWrap");
  if (totalCount <= PAGE_SIZE) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  const start = (currentPage - 1) * PAGE_SIZE + 1;
  const end = Math.min(currentPage * PAGE_SIZE, totalCount);
  $("staffPageInfo").textContent = `Showing ${start} to ${end} of ${totalCount} staff members`;
  $("prevStaffBtn").disabled = currentPage === 1;
  $("nextStaffBtn").disabled = end >= totalCount;
}
