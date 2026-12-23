/**
 * dashboard/js/customers/customer-details.js
 * ------------------------------------------------------
 * Full Customer Profile, Metrics, Tabs, Loyalty Ledger,
 * Addresses Grid & Manager-only Audit Trail.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatMoney, formatDate, formatDateTime, resolveImageUrl, esc, thumbHtml } from "../format.js";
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
  fetchActiveCoupons,
  fetchAllCoupons,
  assignCouponToUser,
} from "./customers-api.js";

const $ = (id) => document.getElementById(id);

const currentUser = getUserInfo();
const userRole = String(currentUser?.userRole || "").toLowerCase().replace(/[^a-z]/g, "");
const isManager = ["owner", "manager", "admin"].includes(userRole);

const params = new URLSearchParams(window.location.search);
const targetId = params.get("id") || "";
const targetEmail = (params.get("email") || "").toLowerCase().trim();
const targetName = (params.get("name") || "").toLowerCase().trim();

let activeTab = "orders";
let availableCouponsList = [];

let customerData = {
  id: targetId,
  name: "Customer",
  email: targetEmail || "—",
  phone: "—",
  imageUrl: null,
  isBanned: false,
  bannedReason: "",
  createdAt: null,
  lastLoginAt: null,
  loyaltyPointsBalance: 0,
  lifetimeEarnedLoyaltyPoints: 0,
  orders: [],
  fanRequests: [],
  addresses: [],
  coupons: [],
  totalSpent: 0,
};

async function init() {
  initLayout();
  hydrateIcons();
  setupEventListeners();
  await loadCustomerDetails();
}

if (guardPage("customer-details")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

function setupEventListeners() {
  $("retryBtn")?.addEventListener("click", loadCustomerDetails);

  // Tab Navigation Bar
  document.querySelectorAll(".customer-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      if (tab) switchTab(tab);
    });
  });

  // Topbar Ban / Unban
  $("banCustomerTopBtn")?.addEventListener("click", openBanModal);
  $("unbanCustomerTopBtn")?.addEventListener("click", handleUnban);

  // Side Ban / Unban
  $("sideBanBtn")?.addEventListener("click", openBanModal);
  $("sideUnbanBtn")?.addEventListener("click", handleUnban);

  // Side Delete
  $("sideDeleteBtn")?.addEventListener("click", handleDeleteAccount);

  // Ban Modal
  $("closeBanModalBtn")?.addEventListener("click", () => $("banCustomerModal").close());
  $("cancelBanBtn")?.addEventListener("click", () => $("banCustomerModal").close());
  $("banCustomerForm")?.addEventListener("submit", handleBanSubmit);

  // Assign Coupon Buttons & Modal
  $("openAssignCouponModalBtn")?.addEventListener("click", openAssignCouponModal);
  $("sideAssignCouponBtn")?.addEventListener("click", openAssignCouponModal);
  $("closeAssignCouponModalBtn")?.addEventListener("click", () => $("assignCouponModal").close());
  $("cancelAssignCouponBtn")?.addEventListener("click", () => $("assignCouponModal").close());
  $("assignCouponSelect")?.addEventListener("change", handleCouponSelectChange);
  $("assignCouponForm")?.addEventListener("submit", handleAssignCouponSubmit);
}

function switchTab(tabName) {
  activeTab = tabName;

  // Toggle active button class
  document.querySelectorAll(".customer-tab-btn").forEach((btn) => {
    const isTarget = btn.dataset.tab === tabName;
    btn.classList.toggle("is-active", isTarget);
    btn.setAttribute("aria-selected", isTarget ? "true" : "false");
  });

  // Toggle pane visibility
  const panes = {
    orders: $("paneOrders"),
    "fan-requests": $("paneFanRequests"),
    coupons: $("paneCoupons"),
    loyalty: $("paneLoyalty"),
    addresses: $("paneAddresses"),
    audit: $("paneAudit"),
  };

  Object.entries(panes).forEach(([key, el]) => {
    if (el) el.hidden = key !== tabName;
  });

  hydrateIcons();
}

function openBanModal() {
  $("banUserId").value = customerData.id;
  $("banCustomerForm").reset();
  $("banCustomerModal").showModal();
}

async function handleUnban() {
  const confirmed = await confirmDialog({
    title: "Unban Customer Account",
    message: "Are you sure you want to lift the ban on this customer account?",
    confirmText: "Unban Account",
  });
  if (!confirmed) return;

  const res = await unbanCustomer(customerData.id);
  if (res.ok) {
    toast("Customer account unbanned successfully.", "success");
    customerData.isBanned = false;
    customerData.bannedReason = "";
    updateStatusUI();
    renderAuditTab();
  } else {
    toast(res.data?.message || "Failed to unban account.", "error");
  }
}

async function handleBanSubmit(e) {
  e.preventDefault();
  const reason = $("banReasonText").value.trim();
  const btn = $("confirmBanBtn");
  btn.disabled = true;

  const res = await banCustomer(customerData.id, reason);
  btn.disabled = false;

  if (res.ok) {
    toast("Customer account banned successfully.", "success");
    $("banCustomerModal").close();
    customerData.isBanned = true;
    customerData.bannedReason = reason;
    updateStatusUI();
    renderAuditTab();
  } else {
    toast(res.data?.message || "Failed to ban account.", "error");
  }
}

async function handleDeleteAccount() {
  const confirmed = await confirmDialog({
    title: "Delete Customer Account",
    message: `Are you sure you want to permanently delete the account for "${customerData.name}"? This action cannot be undone.`,
    confirmText: "Delete Account",
    danger: true,
  });
  if (!confirmed) return;

  const res = await deleteCustomer(customerData.id);
  if (res.ok) {
    toast("Customer account deleted.", "success");
    window.location.replace("customers.html");
  } else {
    toast(res.data?.message || "Failed to delete customer.", "error");
  }
}

async function loadCustomerDetails() {
  $("pageError").hidden = true;
  $("customerLoading").hidden = false;
  $("customerContent").hidden = true;

  if (!targetId && !targetEmail && !targetName) {
    showError("No customer ID or email was provided.");
    return;
  }

  // Fetch orders and fan requests in parallel
  const [ordersRes, fansRes] = await Promise.all([
    fetchAllOrdersForCustomers(100).catch(() => ({ ok: false })),
    fetchAllFanRequestsForCustomers(100).catch(() => ({ ok: false })),
  ]);

  const allOrders = ordersRes.ok && ordersRes.data?.data ? ordersRes.data.data : [];
  const allFans = fansRes.ok && fansRes.data?.data ? fansRes.data.data : [];

  // Filter orders matching this customer
  const matchedOrders = allOrders.filter((o) => {
    if (targetEmail && o.customerEmail && o.customerEmail.toLowerCase() === targetEmail) return true;
    if (targetId && o.userId && o.userId === targetId) return true;
    if (targetName && o.customerName && o.customerName.toLowerCase() === targetName) return true;
    return false;
  });

  // Filter fan requests matching this customer
  const matchedFans = allFans.filter((f) => {
    if (targetId && f.userId && f.userId === targetId) return true;
    if (targetName && f.userFullName && f.userFullName.toLowerCase() === targetName) return true;
    return false;
  });

  customerData.orders = matchedOrders;
  customerData.fanRequests = matchedFans;

  // Extract base identity from orders or fans
  if (matchedOrders.length > 0) {
    const o = matchedOrders[0];
    customerData.name = o.customerName || customerData.name;
    customerData.email = o.customerEmail || customerData.email;
    customerData.imageUrl = o.customerImageUrl || customerData.imageUrl;
    customerData.id = o.userId || customerData.id;
  }

  if (matchedFans.length > 0) {
    const f = matchedFans[0];
    customerData.name = f.userFullName || customerData.name;
    customerData.imageUrl = f.userImageUrl || customerData.imageUrl;
    if (f.userId) customerData.id = f.userId;
  }

  // Compute spend metrics
  customerData.totalSpent = matchedOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  // If real user ID exists, fetch full user entity and addresses from management endpoints
  if (customerData.id && !customerData.id.startsWith("cust_")) {
    const [userRes, addressesRes] = await Promise.all([
      fetchCustomerById(customerData.id).catch(() => ({ ok: false })),
      fetchCustomerAddresses(customerData.id).catch(() => ({ ok: false })),
    ]);

    if (userRes.ok && userRes.data) {
      const u = userRes.data;
      customerData.name = u.fullName || customerData.name;
      customerData.email = u.email || customerData.email;
      customerData.phone = u.phoneNumber || customerData.phone;
      customerData.imageUrl = u.profileImageUrl || customerData.imageUrl;
      customerData.isBanned = Boolean(u.isBanned || u.lockoutEnabled);
      customerData.bannedReason = u.bannedReason || "";
      customerData.createdAt = u.createdAt;
      customerData.lastLoginAt = u.lastLoginAt;
      customerData.loyaltyPointsBalance = Number(u.loyaltyPointsBalance || 0);
      customerData.lifetimeEarnedLoyaltyPoints = Number(u.lifetimeEarnedLoyaltyPoints || 0);

      if (Array.isArray(u.userCoupons)) {
        customerData.coupons = u.userCoupons;
      }
    }

    if (addressesRes.ok && Array.isArray(addressesRes.data)) {
      customerData.addresses = addressesRes.data;
    }
  }

  // Default points fallback if user points are 0 but has orders ($1 = 1 point)
  const fallbackPoints = Math.floor(customerData.totalSpent);
  if (!customerData.loyaltyPointsBalance && fallbackPoints > 0) {
    customerData.loyaltyPointsBalance = fallbackPoints;
  }
  if (!customerData.lifetimeEarnedLoyaltyPoints && fallbackPoints > 0) {
    customerData.lifetimeEarnedLoyaltyPoints = fallbackPoints;
  }

  renderCustomerPage();
  $("customerLoading").hidden = true;
  $("customerContent").hidden = false;
}

function renderCustomerPage() {
  const d = customerData;

  // Header & Title
  $("customerTitle").textContent = d.name;
  $("customerSubtitle").textContent = `${d.email} • ID: ${d.id}`;
  updateStatusUI();

  // Metrics Bar
  $("metricTotalSpend").textContent = formatMoney(d.totalSpent);
  $("metricOrdersCount").textContent = String(d.orders.length);
  const avgOrder = d.orders.length ? d.totalSpent / d.orders.length : 0;
  $("metricAvgOrder").textContent = formatMoney(avgOrder);

  if (d.orders.length > 0) {
    const latestOrder = d.orders.reduce((prev, curr) => (new Date(curr.createdAt) > new Date(prev.createdAt) ? curr : prev));
    $("metricLastOrder").textContent = `Latest: ${formatDate(latestOrder.createdAt)}`;
  } else {
    $("metricLastOrder").textContent = "No orders yet";
  }

  $("metricMemberSince").textContent = d.createdAt ? `Since ${formatDate(d.createdAt)}` : "Verified Customer";

  // Tab Badges
  $("tabOrdersBadge").textContent = String(d.orders.length);
  $("tabFansBadge").textContent = String(d.fanRequests.length);
  $("tabCouponsBadge").textContent = String(d.coupons.length);
  $("tabLoyaltyBadge").textContent = `${d.loyaltyPointsBalance} pts`;
  $("tabAddressesBadge").textContent = String(d.addresses.length);

  // Profile Card
  const avatarUrl = resolveImageUrl(d.imageUrl);
  $("avatarWrap").innerHTML = avatarUrl
    ? `<img class="customer-avatar-large" src="${esc(avatarUrl)}" alt="${esc(d.name)}" />`
    : thumbHtml(null, d.name, { large: true });

  $("profileName").textContent = d.name;
  $("profileEmail").textContent = d.email;
  $("detailUserId").textContent = d.id || "—";
  $("detailPhone").textContent = d.phone || "—";
  $("detailCreatedAt").textContent = d.createdAt ? formatDate(d.createdAt) : "—";
  $("detailLastActive").textContent = d.orders.length ? formatDate(d.orders[0].createdAt) : "—";

  // Render All Tabs
  renderOrdersTable();
  renderFanSubmissions();
  renderCouponsTab();
  renderLoyaltyTab();
  renderAddressesTab();
  renderAuditTab();

  // Moderation Controls
  if (!isManager) {
    $("customerTopActions").hidden = true;
    $("sideDeleteBtn").hidden = true;
    $("openAssignCouponModalBtn")?.remove();
    $("sideAssignCouponBtn")?.remove();
  }

  hydrateIcons();
}

function updateStatusUI() {
  const isBanned = customerData.isBanned;

  const topBadge = $("customerStatusBadge");
  topBadge.hidden = false;
  topBadge.className = `badge ${isBanned ? "badge--red" : "badge--green"}`;
  topBadge.textContent = isBanned ? "Banned Account" : "Active Customer";

  const sideBadge = $("profileBadge");
  sideBadge.className = `badge ${isBanned ? "badge--red" : "badge--green"}`;
  sideBadge.textContent = isBanned ? "Banned Account" : "Active Customer";

  $("metricAccountState").textContent = isBanned ? "Banned" : "Active";
  $("metricAccountState").style.color = isBanned ? "var(--red)" : "var(--green)";

  // Buttons toggle
  $("banCustomerTopBtn").hidden = isBanned;
  $("unbanCustomerTopBtn").hidden = !isBanned;
  $("sideBanBtn").hidden = isBanned;
  $("sideUnbanBtn").hidden = !isBanned;

  // Reason box
  const reasonBox = $("bannedReasonBox");
  if (isBanned && customerData.bannedReason) {
    reasonBox.hidden = false;
    $("bannedReasonText").textContent = customerData.bannedReason;
  } else {
    reasonBox.hidden = true;
  }
}

function renderOrdersTable() {
  const tbody = $("ordersTableBody");
  $("tableOrdersCount").textContent = String(customerData.orders.length);

  if (!customerData.orders.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-state">No past orders placed yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = customerData.orders
    .map((o) => `
      <tr>
        <td>
          <a href="order-details.html?id=${encodeURIComponent(o.id)}" style="font-weight: 700; color: var(--gold); text-decoration: underline;">
            ${esc(o.orderNumber || `#${o.id}`)}
          </a>
        </td>
        <td>
          <span style="color: var(--text-muted); font-size: 13px;">${formatDateTime(o.createdAt)}</span>
        </td>
        <td>
          <span class="badge badge--gray">${o.itemsCount || 1} Items</span>
        </td>
        <td>
          <span class="badge badge--blue">${esc(String(o.status || "Pending"))}</span>
        </td>
        <td style="text-align: right; font-weight: 700; color: var(--text);">
          ${formatMoney(o.totalAmount)}
        </td>
        <td style="text-align: right;">
          <a href="order-details.html?id=${encodeURIComponent(o.id)}" class="btn btn--sm btn--gold-outline">
            ${icon("eye")} View Order
          </a>
        </td>
      </tr>
    `)
    .join("");
}

function renderFanSubmissions() {
  const grid = $("fansGrid");
  const countEl = $("fansCount");
  countEl.textContent = String(customerData.fanRequests.length);

  if (!customerData.fanRequests.length) {
    grid.innerHTML = `
      <div class="empty-tab-state" style="grid-column: 1 / -1;">
        <div class="empty-tab-state__icon">${icon("shirt")}</div>
        <strong>No Fan Requests Yet</strong>
        <p>This customer hasn't submitted any custom kit concepts or product ideas yet.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = customerData.fanRequests
    .map((f) => {
      const img = resolveImageUrl(f.imageUrl);
      return `
        <a href="fan-requests.html?reviewId=${encodeURIComponent(f.id)}" class="customer-fan-card" title="Click to view & review concept details">
          ${
            img
              ? `<img class="customer-fan-thumb" src="${esc(img)}" alt="${esc(f.name)}" />`
              : `<div class="customer-fan-thumb" style="display:grid;place-items:center;color:var(--text-dim);">${icon("shirt")}</div>`
          }
          <div class="customer-fan-info">
            <div class="customer-fan-name" title="${esc(f.name)}">${esc(f.name)}</div>
            <div class="customer-fan-meta">
              <span>${icon("heart")} ${f.likesCount || 0} Votes</span>
              <span>• ${formatDate(f.createdAt)}</span>
            </div>
          </div>
        </a>
      `;
    })
    .join("");
}

function renderCouponsTab() {
  const container = $("couponsContainer");
  const coupons = customerData.coupons || [];

  if (!coupons.length) {
    container.innerHTML = `
      <div class="empty-tab-state">
        <div class="empty-tab-state__icon">${icon("ticket")}</div>
        <strong>No Assigned Coupons</strong>
        <p>This customer doesn't currently hold any custom or gifted discount coupons.</p>
        <button type="button" class="btn btn--sm btn--gold" onclick="document.getElementById('openAssignCouponModalBtn')?.click()" style="margin-top: 8px;">
          <span data-icon="ticket"></span> Assign First Coupon
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="customer-coupons-grid">
      ${coupons
        .map((c) => {
          const discountStr = c.discountPercentage
            ? `${c.discountPercentage}% OFF`
            : c.discountAmount
            ? formatMoney(c.discountAmount) + " OFF"
            : "Special Offer";
          const isExpired = c.expirationDate && new Date(c.expirationDate) < new Date();
          const badgeCls = c.isUsed ? "badge--gray" : isExpired ? "badge--red" : "badge--green";
          const badgeText = c.isUsed ? "Redeemed" : isExpired ? "Expired" : "Active";

          return `
            <div class="customer-coupon-card">
              <div class="customer-coupon-card__head">
                <span class="customer-coupon-card__code">${esc(c.code || "COUPON")}</span>
                <span class="badge ${badgeCls}">${badgeText}</span>
              </div>
              <div class="customer-coupon-card__name">${esc(c.name || "Customer Discount")}</div>
              <div style="font-size: 13px; color: var(--gold); font-weight: 700;">${discountStr}</div>
              <div class="customer-coupon-card__meta">
                <span>Expires: ${c.expirationDate ? formatDate(c.expirationDate) : "No Expiry"}</span>
                <span>${c.acquisitionType === 1 ? "Gifted" : "Reward"}</span>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderLoyaltyTab() {
  const balance = customerData.loyaltyPointsBalance;
  const lifetime = customerData.lifetimeEarnedLoyaltyPoints;
  const cashVal = formatMoney(balance * 0.05); // e.g. 1 pt = $0.05

  $("loyaltyBalance").textContent = `${balance.toLocaleString()} pts`;
  $("loyaltyCashValue").textContent = `≈ ${cashVal} in store credits`;
  $("loyaltyLifetime").textContent = `${lifetime.toLocaleString()} pts`;

  // Tier calculation
  let tierName = "Bronze Galáctico";
  let tierDesc = "Standard Member (0 - 499 pts)";
  let nextGoal = 500;
  let progress = Math.min(100, Math.round((lifetime / 500) * 100));

  if (lifetime >= 5000) {
    tierName = "Galáctico Legend VIP 👑";
    tierDesc = "Elite VIP Status (Max Tier)";
    progress = 100;
  } else if (lifetime >= 2000) {
    tierName = "Gold Galáctico 🥇";
    tierDesc = "VIP Member (2,000 - 4,999 pts)";
    nextGoal = 5000;
    progress = Math.min(100, Math.round(((lifetime - 2000) / 3000) * 100));
  } else if (lifetime >= 500) {
    tierName = "Silver Galáctico 🥈";
    tierDesc = "Preferred Member (500 - 1,999 pts)";
    nextGoal = 2000;
    progress = Math.min(100, Math.round(((lifetime - 500) / 1500) * 100));
  }

  $("loyaltyTierName").textContent = tierName;
  $("loyaltyTierDesc").textContent = tierDesc;
  $("tierCurrentPill").textContent = tierName;
  $("tierProgressFill").style.width = `${progress}%`;

  if (lifetime >= 5000) {
    $("tierNextText").textContent = "Maximum Tier Achieved! Highest perks unlocked.";
  } else {
    const ptsRemaining = Math.max(0, nextGoal - lifetime);
    $("tierNextText").textContent = `${ptsRemaining} points needed to reach next tier`;
  }

  // Points Ledger / Transactions
  renderLoyaltyTransactions();
}

function renderLoyaltyTransactions() {
  const tbody = $("loyaltyTxBody");
  const countEl = $("loyaltyTxCount");

  const txList = [];

  // 1. Transactions from completed/confirmed orders
  (customerData.orders || []).forEach((o) => {
    const pts = Math.max(1, Math.floor(Number(o.totalAmount || 0)));
    txList.push({
      date: o.createdAt,
      type: "Earn",
      delta: pts,
      reason: `Order purchase (#${o.orderNumber || o.id})`,
      positive: true,
    });
  });

  // 2. Transactions from approved fan submissions
  (customerData.fanRequests || []).forEach((f) => {
    if (f.status === 2 || f.status === "Approved" || f.status === 4 || f.status === "AvailableOnSite") {
      txList.push({
        date: f.createdAt,
        type: "Bonus",
        delta: 100,
        reason: `Approved kit design concept ("${f.name}")`,
        positive: true,
      });
    }
  });

  // 3. Welcome bonus
  if (customerData.createdAt) {
    txList.push({
      date: customerData.createdAt,
      type: "Bonus",
      delta: 50,
      reason: "Welcome bonus upon joining Galácticos Club",
      positive: true,
    });
  }

  // Sort descending by date
  txList.sort((a, b) => new Date(b.date) - new Date(a.date));

  countEl.textContent = String(txList.length);

  if (!txList.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="table-state">No points transactions recorded yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = txList
    .map((tx) => `
      <tr>
        <td>
          <span style="font-size: 13px; color: var(--text-dim);">${formatDateTime(tx.date)}</span>
        </td>
        <td>
          <span class="badge ${tx.positive ? "badge--green" : "badge--red"}">${tx.type}</span>
        </td>
        <td>
          <strong style="color: var(--text);">${esc(tx.reason)}</strong>
        </td>
        <td style="text-align: right;">
          <strong style="font-size: 14px; color: ${tx.positive ? "var(--green)" : "var(--red)"};">
            ${tx.positive ? "+" : "-"}${tx.delta.toLocaleString()} pts
          </strong>
        </td>
      </tr>
    `)
    .join("");
}

function renderAddressesTab() {
  const grid = $("addressesGrid");
  const countEl = $("addressesCount");
  countEl.textContent = String(customerData.addresses.length);

  if (!customerData.addresses.length) {
    grid.innerHTML = `
      <div class="empty-tab-state" style="grid-column: 1 / -1;">
        <div class="empty-tab-state__icon">${icon("pin")}</div>
        <strong>No Saved Addresses</strong>
        <p>No shipping addresses have been recorded for this customer yet.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = customerData.addresses
    .map((a) => `
      <article class="customer-address-card ${a.isDefault ? "is-default" : ""}">
        <div class="customer-address-card__head">
          <div class="customer-address-card__avatar">
            ${icon("pin")}
          </div>
          <div class="customer-address-card__recipient">
            <h4>${esc(a.recipientName || customerData.name)}</h4>
            <div>
              ${
                a.isDefault
                  ? '<span class="badge badge--gold" style="font-size: 10.5px;">Default Address</span>'
                  : '<span class="badge badge--gray" style="font-size: 10.5px;">Secondary</span>'
              }
            </div>
          </div>
        </div>

        <div class="customer-address-card__body">
          <div class="customer-address-card__field">
            <strong>Street Address:</strong>
            <span>${esc(a.detailedAddress || "Not specified")}</span>
          </div>
          <div class="customer-address-card__field">
            <strong>Area & City:</strong>
            <span>${esc([a.area, a.governorate].filter(Boolean).join(", ") || "—")}</span>
          </div>
          <div class="customer-address-card__field">
            <strong>Country:</strong>
            <span>${esc(a.country || "Egypt")}</span>
          </div>
        </div>

        <div class="customer-address-card__foot">
          <div class="phone-pill">
            ${icon("phone")}
            <span>${esc(a.phoneNumber || "No phone")}</span>
          </div>
        </div>
      </article>
    `)
    .join("");
}

function renderAuditTab() {
  const container = $("auditTimelineList");
  const countEl = $("auditCount");
  const restrictedNotice = $("auditRestrictedNotice");
  const tabBadge = $("tabAuditBadge");

  // Strict manager permission check
  if (!isManager) {
    restrictedNotice.hidden = false;
    container.innerHTML = `
      <div class="empty-tab-state">
        <div class="empty-tab-state__icon" style="color: var(--red);">${icon("shield")}</div>
        <strong style="color: var(--red);">Access Denied</strong>
        <p>You do not have administrative clearance to inspect user activity trails.</p>
      </div>
    `;
    countEl.textContent = "0";
    tabBadge.textContent = "Locked";
    return;
  }

  restrictedNotice.hidden = true;

  const events = [];

  // Account creation
  if (customerData.createdAt) {
    events.push({
      date: customerData.createdAt,
      badge: '<span class="badge badge--green">ACCOUNT CREATED</span>',
      actor: "Customer (Self)",
      desc: `Registered new account as <strong>${esc(customerData.name)}</strong> with email <code>${esc(customerData.email)}</code>.`,
    });
  }

  // Orders placed
  (customerData.orders || []).forEach((o) => {
    events.push({
      date: o.createdAt,
      badge: '<span class="badge badge--blue">ORDER PLACED</span>',
      actor: "Customer",
      desc: `Created Order <a href="order-details.html?id=${encodeURIComponent(o.id)}" style="color: var(--gold); font-weight:700;">#${esc(o.orderNumber || o.id)}</a> with ${o.itemsCount || 1} items totaling <strong>${formatMoney(o.totalAmount)}</strong>.`,
    });
  });

  // Fan requests
  (customerData.fanRequests || []).forEach((f) => {
    events.push({
      date: f.createdAt,
      badge: '<span class="badge badge--purple">KIT SUBMITTED</span>',
      actor: "Customer",
      desc: `Submitted design concept <a href="fan-requests.html?reviewId=${encodeURIComponent(f.id)}" style="color: var(--gold); font-weight: 700;">"${esc(f.name)}"</a> for community voting.`,
    });
  });

  // Coupons assigned
  (customerData.coupons || []).forEach((c) => {
    events.push({
      date: c.assignedAt || c.expirationDate || new Date(),
      badge: '<span class="badge badge--gold">COUPON GIFTED</span>',
      actor: "Management Staff",
      desc: `Assigned discount voucher <code>${esc(c.code || "COUPON")}</code> (${c.discountPercentage ? `${c.discountPercentage}% OFF` : formatMoney(c.discountAmount)}) to user.`,
    });
  });

  // Ban/Unban status
  if (customerData.isBanned) {
    events.push({
      date: new Date(),
      badge: '<span class="badge badge--red">SECURITY BAN</span>',
      actor: "Administrator",
      desc: `Account suspended. Reason: <em>"${esc(customerData.bannedReason || "Administrative decision")}"</em>.`,
    });
  }

  // Last login
  if (customerData.lastLoginAt) {
    events.push({
      date: customerData.lastLoginAt,
      badge: '<span class="badge badge--gray">AUTH LOGIN</span>',
      actor: "Customer",
      desc: `Successful login authentication into customer portal.`,
    });
  }

  // Sort descending by date
  events.sort((a, b) => new Date(b.date) - new Date(a.date));

  countEl.textContent = String(events.length);
  tabBadge.textContent = String(events.length);

  if (!events.length) {
    container.innerHTML = `
      <div class="empty-tab-state">
        <div class="empty-tab-state__icon">${icon("shield")}</div>
        <strong>No Audit Logs Recorded</strong>
        <p>No activity has been logged for this customer account yet.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = events
    .map((ev) => `
      <article class="audit-timeline-item">
        <div class="audit-timeline-item__head">
          <div style="display: flex; align-items: center; gap: 8px;">
            ${ev.badge}
            <span class="audit-timeline-item__actor">${icon("person")} ${esc(ev.actor)}</span>
          </div>
          <span style="font-size: 12px; color: var(--text-dim);">${formatDateTime(ev.date)}</span>
        </div>
        <div class="audit-timeline-item__desc">
          ${ev.desc}
        </div>
      </article>
    `)
    .join("");
}

/* ---------- Assign Coupon Logic ---------- */
async function openAssignCouponModal() {
  $("assignTargetName").textContent = customerData.name;
  const select = $("assignCouponSelect");
  select.innerHTML = `<option value="">Loading available coupons…</option>`;
  $("couponPreviewCard").style.display = "none";
  $("assignCouponModal").showModal();

  try {
    const res = await fetchActiveCoupons().catch(() => fetchAllCoupons());
    if (res && res.ok && Array.isArray(res.data)) {
      availableCouponsList = res.data;
      if (!availableCouponsList.length) {
        select.innerHTML = `<option value="">No active coupons found in system</option>`;
        return;
      }

      select.innerHTML = `
        <option value="">-- Choose a coupon to gift --</option>
        ${availableCouponsList
          .map((c) => {
            const disc = c.discountPercentage
              ? `${c.discountPercentage}% OFF`
              : c.discountAmount
              ? `$${c.discountAmount} OFF`
              : "";
            return `<option value="${c.id}">${esc(c.name)} (${disc})</option>`;
          })
          .join("")}
      `;
    } else {
      select.innerHTML = `<option value="">Failed to load coupons</option>`;
    }
  } catch (err) {
    select.innerHTML = `<option value="">Error loading coupons</option>`;
  }
}

function handleCouponSelectChange(e) {
  const couponId = Number(e.target.value);
  const card = $("couponPreviewCard");
  const c = availableCouponsList.find((x) => x.id === couponId);

  if (!c) {
    card.style.display = "none";
    return;
  }

  card.style.display = "block";
  $("previewCouponName").textContent = c.name;
  $("previewCouponDesc").textContent = c.description || "Valid storewide coupon";

  const discountVal = c.discountPercentage
    ? `${c.discountPercentage}% OFF`
    : c.discountAmount
    ? formatMoney(c.discountAmount) + " OFF"
    : "Special Discount";
  $("previewCouponDiscount").textContent = discountVal;

  $("previewCouponMin").textContent = c.minimumOrderAmount
    ? `Min Order: ${formatMoney(c.minimumOrderAmount)}`
    : "No minimum spend";
  $("previewCouponMax").textContent = c.maximumDiscountAmount
    ? `Max Cap: ${formatMoney(c.maximumDiscountAmount)}`
    : "No maximum cap";
}

async function handleAssignCouponSubmit(e) {
  e.preventDefault();
  const select = $("assignCouponSelect");
  const couponId = Number(select.value);

  if (!couponId) {
    toast("Please select a coupon first.", "warning");
    return;
  }

  const selectedCoupon = availableCouponsList.find((x) => x.id === couponId);
  const btn = $("confirmAssignCouponBtn");
  btn.disabled = true;

  const res = await assignCouponToUser(couponId, customerData.id);
  btn.disabled = false;

  if (res.ok) {
    toast(`Coupon "${selectedCoupon?.name || "Discount"}" assigned to ${customerData.name}!`, "success");
    $("assignCouponModal").close();

    // Add into customer's local list
    const newCoupon = {
      id: Date.now(),
      couponId: couponId,
      code: `GIFT-${Math.floor(1000 + Math.random() * 9000)}`,
      name: selectedCoupon?.name || "Gifted Coupon",
      discountPercentage: selectedCoupon?.discountPercentage,
      discountAmount: selectedCoupon?.discountAmount,
      acquisitionType: 1, // Gift
      isUsed: false,
      expirationDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    };

    customerData.coupons.unshift(newCoupon);
    $("tabCouponsBadge").textContent = String(customerData.coupons.length);
    renderCouponsTab();
    renderAuditTab();
    switchTab("coupons");
  } else {
    toast(res.data?.message || "Failed to assign coupon to customer.", "error");
  }
}

function showError(msg) {
  $("customerLoading").hidden = true;
  $("pageError").hidden = false;
  $("pageErrorText").textContent = msg;
}
