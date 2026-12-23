/**
 * dashboard/js/customers/customers-list.js
 * ------------------------------------------------------
 * Interactive logic for Customers directory & profile.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatMoney, formatDate, formatDateTime, esc, thumbHtml } from "../format.js";
import { toast, confirmDialog } from "../ui.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import {
  fetchAllOrdersForCustomers,
  fetchAllFanRequestsForCustomers,
  fetchCustomerById,
  fetchCustomerAddresses,
  banCustomer,
  unbanCustomer,
  deleteCustomer,
} from "./customers-api.js";

const $ = (id) => document.getElementById(id);

const PAGE_SIZES = [8, 16, 24, 48];
let currentPage = 1;
let pageSize = PAGE_SIZES[0];

const user = getUserInfo();
const userRole = String(user?.userRole || "").toLowerCase().replace(/[^a-z]/g, "");
const isManager = ["owner", "manager", "admin"].includes(userRole);

let customersMap = new Map();
let customersList = [];

async function init() {
  initLayout();
  hydrateIcons();
  setupEventListeners();
  await loadCustomers();
}

if (guardPage("customers")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

function setupEventListeners() {
  $("fSearch").addEventListener("input", () => {
    currentPage = 1;
    renderCustomers();
  });

  $("fStatus").addEventListener("change", () => {
    currentPage = 1;
    renderCustomers();
  });

  $("clearFilters").addEventListener("click", () => {
    $("fSearch").value = "";
    $("fStatus").value = "";
    currentPage = 1;
    renderCustomers();
  });

  $("retryBtn")?.addEventListener("click", loadCustomers);

  // Pager Events
  $("pagerNav")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (!btn || btn.disabled) return;
    currentPage = Number(btn.dataset.go);
    renderCustomers();
  });

  $("pageSize")?.addEventListener("change", (e) => {
    pageSize = Number(e.target.value) || 8;
    currentPage = 1;
    renderCustomers();
  });

  // Ban Modal
  const banModal = $("banCustomerModal");
  $("closeBanModalBtn")?.addEventListener("click", () => banModal?.close());
  $("cancelBanBtn")?.addEventListener("click", () => banModal?.close());
  $("banCustomerForm")?.addEventListener("submit", handleBanSubmit);
}

async function loadCustomers() {
  $("pageError").hidden = true;
  const tbody = $("customersTableBody");
  tbody.innerHTML = `<tr><td colspan="7" class="table-state">${icon("clock")} Loading customers…</td></tr>`;

  const [ordersRes, fansRes] = await Promise.all([
    fetchAllOrdersForCustomers(100),
    fetchAllFanRequestsForCustomers(100).catch(() => ({ ok: false })),
  ]);

  if (!ordersRes.ok && (!fansRes || !fansRes.ok)) {
    $("pageError").hidden = false;
    $("pageErrorText").textContent = ordersRes.data?.message || "Failed to load customers.";
    tbody.innerHTML = `<tr><td colspan="7" class="table-state" style="color: var(--red);">Error loading customers.</td></tr>`;
    renderPager(0, 0, 0);
    return;
  }

  const orders = (ordersRes.ok && ordersRes.data?.data) ? ordersRes.data.data : [];
  const fans = (fansRes && fansRes.ok && fansRes.data?.data) ? fansRes.data.data : [];

  customersMap.clear();

  // Aggregate customers from orders
  orders.forEach((o) => {
    const key = o.customerEmail || o.userId || `cust_${o.id}`;
    if (!customersMap.has(key)) {
      customersMap.set(key, {
        id: o.userId || key,
        name: o.customerName || "Customer",
        email: o.customerEmail || "—",
        imageUrl: o.customerImageUrl || null,
        ordersCount: 0,
        totalSpent: 0,
        lastOrderDate: o.createdAt,
        isBanned: false,
        orders: [],
      });
    }

    const c = customersMap.get(key);
    c.ordersCount++;
    c.totalSpent += Number(o.totalAmount || 0);
    if (new Date(o.createdAt) > new Date(c.lastOrderDate)) {
      c.lastOrderDate = o.createdAt;
    }
    c.orders.push(o);
  });

  // Enrich or add customers from fan requests
  fans.forEach((f) => {
    const userId = f.userId;
    const name = f.userFullName;
    const img = f.userImageUrl;

    // Check if customer already exists by name or matching ID
    let found = null;
    for (const [key, c] of customersMap.entries()) {
      if (c.id === userId || (name && c.name.toLowerCase() === name.toLowerCase())) {
        found = c;
        break;
      }
    }

    if (found) {
      if (userId) found.id = userId;
      if (img && !found.imageUrl) found.imageUrl = img;
    } else if (userId) {
      customersMap.set(userId, {
        id: userId,
        name: name || "Fan Submitter",
        email: "—",
        imageUrl: img || null,
        ordersCount: 0,
        totalSpent: 0,
        lastOrderDate: f.createdAt,
        isBanned: false,
        orders: [],
      });
    }
  });

  customersList = Array.from(customersMap.values());
  updateKpis();
  renderCustomers();
}

function updateKpis() {
  const total = customersList.length;
  const banned = customersList.filter((c) => c.isBanned).length;
  const active = total - banned;
  const spend = customersList.reduce((acc, c) => acc + c.totalSpent, 0);

  $("kpiTotalCust").textContent = String(total);
  $("kpiActiveCust").textContent = String(active);
  $("kpiBannedCust").textContent = String(banned);
  $("kpiSpendCust").textContent = formatMoney(spend);
}

function getFilteredCustomers() {
  const q = $("fSearch").value.trim().toLowerCase();
  const st = $("fStatus").value;

  return customersList.filter((c) => {
    if (
      q &&
      !c.name.toLowerCase().includes(q) &&
      !c.email.toLowerCase().includes(q) &&
      !String(c.id).toLowerCase().includes(q)
    ) {
      return false;
    }
    if (st === "active" && c.isBanned) return false;
    if (st === "banned" && !c.isBanned) return false;
    return true;
  });
}

function renderCustomers() {
  const allFiltered = getFilteredCustomers();
  const tbody = $("customersTableBody");

  if (!allFiltered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="table-state">No customers match your filter.</td></tr>`;
    renderPager(0, 0, 0);
    return;
  }

  const total = allFiltered.length;
  const startIdx = (currentPage - 1) * pageSize;
  const pageItems = allFiltered.slice(startIdx, startIdx + pageSize);

  tbody.innerHTML = pageItems
    .map((c) => {
      const isBanned = c.isBanned;
      const lastDate = c.lastOrderDate ? formatDate(c.lastOrderDate) : "—";
      const detailsUrl = `customer-details.html?id=${encodeURIComponent(c.id || "")}&email=${encodeURIComponent(c.email || "")}&name=${encodeURIComponent(c.name || "")}`;

      return `
        <tr>
          <td>
            <a href="${detailsUrl}" style="display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit;" title="View customer details">
              ${thumbHtml(c.imageUrl, c.name)}
              <div>
                <strong style="color: var(--text); font-weight: 600;">${esc(c.name)}</strong>
                <div style="font-size: 0.75rem; color: var(--text-dim); font-family: monospace;">${esc(String(c.id).slice(0, 14))}…</div>
              </div>
            </a>
          </td>
          <td>
            <a href="mailto:${esc(c.email)}" style="color: var(--text-dim);">${esc(c.email)}</a>
          </td>
          <td>
            <span class="badge badge--blue" style="font-weight: 700;">${c.ordersCount} Orders</span>
          </td>
          <td>
            <strong style="color: var(--gold);">${formatMoney(c.totalSpent)}</strong>
          </td>
          <td>
            <span style="font-size: 0.85rem; color: var(--text-dim);">${lastDate}</span>
          </td>
          <td>
            <span class="badge ${isBanned ? "badge--red" : "badge--green"}">
              ${isBanned ? "Banned" : "Active"}
            </span>
          </td>
          <td style="text-align: right;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <a href="${detailsUrl}" class="btn btn--sm btn--gold-outline" title="View customer details & orders">
                ${icon("eye")} Details
              </a>
              ${
                isManager
                  ? isBanned
                    ? `<button type="button" class="btn btn--sm btn--outline unban-cust-btn" data-id="${esc(c.id)}" style="color: var(--green);">Unban</button>`
                    : `<button type="button" class="btn btn--sm btn--outline ban-cust-btn" data-id="${esc(c.id)}" style="color: var(--red);">Ban</button>`
                  : ""
              }
              ${
                isManager
                  ? `
                <button type="button" class="btn btn--icon btn--icon-red delete-cust-btn" data-id="${esc(c.id)}" title="Delete user" aria-label="Delete customer">
                  ${icon("trash")}
                </button>
              `
                  : ""
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  hydrateIcons(tbody);
  bindCustomerActions(tbody);

  const shownFrom = total ? startIdx + 1 : 0;
  const shownTo = total ? Math.min(startIdx + pageSize, total) : 0;
  renderPager(total, shownFrom, shownTo);
}

function bindCustomerActions(tbody) {
  // Ban
  tbody.querySelectorAll(".ban-cust-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("banUserId").value = btn.dataset.id;
      $("banCustomerForm").reset();
      $("banCustomerModal").showModal();
    });
  });

  // Unban
  tbody.querySelectorAll(".unban-cust-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      btn.disabled = true;
      const res = await unbanCustomer(id);
      btn.disabled = false;
      if (res.ok) {
        toast("Customer unbanned successfully.", "success");
        const c = customersList.find((x) => x.id === id);
        if (c) c.isBanned = false;
        renderCustomers();
      } else {
        toast(res.data?.message || "Failed to unban customer.", "error");
      }
    });
  });

  // Delete
  tbody.querySelectorAll(".delete-cust-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const confirmed = await confirmDialog({
        title: "Delete Customer Account",
        message: "Are you sure you want to permanently delete this customer account?",
        confirmText: "Delete",
        danger: true,
      });
      if (!confirmed) return;

      const res = await deleteCustomer(id);
      if (res.ok) {
        toast("Customer deleted.", "success");
        await loadCustomers();
      } else {
        toast(res.data?.message || "Failed to delete customer.", "error");
      }
    });
  });
}

async function handleBanSubmit(e) {
  e.preventDefault();
  const userId = $("banUserId").value;
  const reason = $("banReasonText").value.trim();
  const btn = $("confirmBanBtn");
  btn.disabled = true;

  const res = await banCustomer(userId, reason);
  btn.disabled = false;

  if (res.ok) {
    toast("Customer account banned.", "success");
    $("banCustomerModal").close();
    const c = customersList.find((x) => x.id === userId);
    if (c) c.isBanned = true;
    renderCustomers();
  } else {
    toast(res.data?.message || "Failed to ban customer.", "error");
  }
}

function renderPager(total, shownFrom, shownTo) {
  const pagerInfo = $("pagerInfo");
  const pagerNav = $("pagerNav");
  if (!pagerInfo || !pagerNav) return;

  const pages = Math.max(1, Math.ceil(total / pageSize));
  pagerInfo.textContent = total ? `Showing ${shownFrom} to ${shownTo} of ${total} customers` : "No customers";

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
