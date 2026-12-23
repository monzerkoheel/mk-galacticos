/**
 * dashboard/js/fan-requests/fan-requests-list.js
 * ------------------------------------------------------
 * Interactive logic for Fan Requests & Kit Submissions.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatDate, formatDateTime, parseUtc, resolveImageUrl, esc, thumbHtml, humanize } from "../format.js";
import { toast, confirmDialog } from "../ui.js";
import { getUserInfo } from "../../../shared/js/user-storage.js";
import { fanRequestCaps } from "../permissions.js";
import {
  fetchAllFanRequests,
  fetchFanRequestDetails,
  changeFanRequestStatus,
  deleteFanRequest,
  fetchFanRequestAudit,
} from "./fan-requests-api.js";

const $ = (id) => document.getElementById(id);

const PAGE_SIZES = [8, 16, 24, 48];
let currentPage = 1;
let pageSize = PAGE_SIZES[0]; // Multiples of 8
let totalCount = 0;
let requestsList = [];

// Determine current user permissions
const user = getUserInfo();
const userRole = user?.userRole || "";
const caps = fanRequestCaps(userRole);

export function normalizeStatus(val) {
  if (val === undefined || val === null) return -1;
  if (typeof val === "number" && !isNaN(val)) return val;
  const s = String(val).trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const map = {
    "processing": 0,
    "0": 0,
    "pending": 1,
    "1": 1,
    "approved": 2,
    "2": 2,
    "comingsoon": 3,
    "3": 3,
    "availableonsite": 4,
    "available": 4,
    "4": 4,
    "rejected": 5,
    "5": 5,
    "rejectedbyai": 6,
    "6": 6,
  };
  return map[s] !== undefined ? map[s] : -1;
}

const STATUS_MAP = {
  0: { label: "Processing", cls: "badge--blue" },
  1: { label: "Pending", cls: "badge--blue" },
  2: { label: "Approved", cls: "badge--purple" },
  3: { label: "Coming Soon", cls: "badge--gold" },
  4: { label: "Available On Site", cls: "badge--green" },
  5: { label: "Rejected", cls: "badge--red" },
  6: { label: "Rejected By AI", cls: "badge--red" },
};

function getStatusView(val) {
  const norm = normalizeStatus(val);
  return STATUS_MAP[norm] || { label: humanize(String(val || "Unknown")), cls: "badge--gray" };
}

async function init() {
  initLayout();
  hydrateIcons();
  applyInitialUrlParams();
  setupEventListeners();
  await loadRequests();
  checkAutoOpenModal();
}

if (guardPage("fan-requests")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

function applyInitialUrlParams() {
  const urlParams = new URLSearchParams(window.location.search);
  const statusParam = urlParams.get("status");
  if (statusParam) {
    const norm = normalizeStatus(statusParam);
    if (norm >= 0) {
      const statusSelect = $("fStatus");
      if (statusSelect) {
        statusSelect.value = String(norm);
      }
    }
  }
}

function checkAutoOpenModal() {
  const urlParams = new URLSearchParams(window.location.search);
  const targetId = urlParams.get("reviewId") || urlParams.get("id");
  if (targetId) {
    openDetailsModal(targetId);
  }
}

function setupEventListeners() {
  // Filters
  $("fSearch").addEventListener(
    "input",
    debounce(() => {
      currentPage = 1;
      loadRequests();
    }, 350)
  );

  $("fStatus").addEventListener("change", () => {
    currentPage = 1;
    loadRequests();
  });

  $("fSort").addEventListener("change", () => {
    currentPage = 1;
    loadRequests();
  });

  $("clearFilters").addEventListener("click", () => {
    $("fSearch").value = "";
    $("fStatus").value = "";
    $("fSort").value = "0";
    currentPage = 1;
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch (_) {}
    loadRequests();
  });

  $("retryBtn")?.addEventListener("click", loadRequests);

  // Pager Events
  $("pagerNav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-go]");
    if (!btn || btn.disabled) return;
    currentPage = Number(btn.dataset.go);
    loadRequests();
  });

  $("pageSize").addEventListener("change", (e) => {
    pageSize = Number(e.target.value) || 8;
    currentPage = 1;
    loadRequests();
  });

  // Details Modal
  const detailsModal = $("fanDetailsModal");
  $("closeFanDetailsModalBtn").addEventListener("click", () => detailsModal.close());
  $("closeFanDetailsBtn").addEventListener("click", () => detailsModal.close());
  detailsModal.addEventListener("close", () => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("reviewId") || url.searchParams.has("id")) {
        url.searchParams.delete("reviewId");
        url.searchParams.delete("id");
        window.history.replaceState(null, "", url.toString());
      }
    } catch (_) {}
  });

  // Reject Modal
  const rejectModal = $("rejectReasonModal");
  $("closeRejectModalBtn").addEventListener("click", () => rejectModal.close());
  $("cancelRejectBtn").addEventListener("click", () => rejectModal.close());
  $("rejectReasonForm").addEventListener("submit", handleRejectSubmit);
}

function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

async function loadRequests() {
  $("pageError").hidden = true;
  const tbody = $("fanTableBody");
  tbody.innerHTML = `<tr><td colspan="6" class="table-state">${icon("clock")} Loading submissions…</td></tr>`;

  const search = $("fSearch").value.trim();
  const status = $("fStatus").value;
  const sort = $("fSort").value;

  const res = await fetchAllFanRequests({
    pageIndex: currentPage,
    pageSize: pageSize,
    search: search || undefined,
    status: status !== "" ? status : undefined,
    sort,
  });

  if (!res.ok) {
    $("pageError").hidden = false;
    $("pageErrorText").textContent = res.data?.message || "Failed to load fan requests.";
    tbody.innerHTML = `<tr><td colspan="6" class="table-state" style="color: var(--red);">Error loading submissions.</td></tr>`;
    renderPager(0, 0, 0);
    return;
  }

  const result = res.data || {};
  requestsList = result.data || [];
  totalCount = result.totalCount ?? requestsList.length;

  updateKpis();
  renderRequests();

  const shownFrom = requestsList.length ? (currentPage - 1) * pageSize + 1 : 0;
  const shownTo = requestsList.length ? shownFrom + requestsList.length - 1 : 0;
  renderPager(totalCount, shownFrom, shownTo);
}

function updateKpis() {
  $("statTotalRequests").textContent = String(totalCount);
  const pending = requestsList.filter((r) => {
    const s = normalizeStatus(r.status);
    return s === 1 || s === 0;
  }).length;

  const approved = requestsList.filter((r) => {
    const s = normalizeStatus(r.status);
    return s === 2 || s === 3;
  }).length;

  const available = requestsList.filter((r) => {
    const s = normalizeStatus(r.status);
    return s === 4;
  }).length;

  $("statPendingRequests").textContent = String(pending);
  $("statApprovedRequests").textContent = String(approved);
  $("statAvailableRequests").textContent = String(available);
}

function renderRequests() {
  const tbody = $("fanTableBody");
  if (!requestsList.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-state">No fan submissions found.</td></tr>`;
    return;
  }

  tbody.innerHTML = requestsList
    .map((r) => {
      const imgUrl = resolveImageUrl(r.imageUrl);
      const st = getStatusView(r.status);
      const user = r.userFullName || "Fan Submitter";
      const date = formatDate(r.createdAt);

      return `
        <tr>
          <td>
            ${
              imgUrl
                ? `<img class="fan-thumb" src="${esc(imgUrl)}" alt="${esc(r.name)}" loading="lazy" />`
                : `<div class="fan-thumb" style="display: flex; align-items: center; justify-content: center; font-size: 0.75rem;">${icon("shirt")}</div>`
            }
          </td>
          <td>
            <div style="font-weight: 700; color: var(--text);">${esc(r.name)}</div>
            <div style="font-size: 0.8rem; color: var(--text-dim); margin-top: 2px;">ID #${esc(r.id)} • Submitted ${date}</div>
          </td>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              ${thumbHtml(r.userImageUrl, user)}
              <span style="font-size: 0.9rem; font-weight: 500; color: var(--text);">${esc(user)}</span>
            </div>
          </td>
          <td>
            <span class="fan-likes-badge">
              ${icon("heart")} ${r.likesCount || 0}
            </span>
          </td>
          <td>
            <span class="badge ${st.cls}">${st.label}</span>
          </td>
          <td style="text-align: right;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <button type="button" class="btn btn--sm view-fan-btn" data-id="${r.id}" title="Review details">
                ${icon("eye")} Review
              </button>
              ${
                caps.delete
                  ? `
                <button type="button" class="btn btn--icon btn--icon-red delete-fan-btn" data-id="${r.id}" title="Delete submission" aria-label="Delete submission">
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
  bindRequestActions(tbody);
}

function bindRequestActions(container) {
  // Review Details
  container.querySelectorAll(".view-fan-btn").forEach((btn) => {
    btn.addEventListener("click", () => openDetailsModal(btn.dataset.id));
  });

  // Delete
  container.querySelectorAll(".delete-fan-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const confirmed = await confirmDialog({
        title: "Delete Fan Request",
        message: "Are you sure you want to permanently delete this submission?",
        confirmText: "Delete",
        danger: true,
      });
      if (!confirmed) return;

      const res = await deleteFanRequest(btn.dataset.id);
      if (res.ok) {
        toast("Submission deleted.", "success");
        await loadRequests();
      } else {
        toast(res.data?.message || "Failed to delete submission.", "error");
      }
    });
  });
}

function renderDecisionBoxHtml(d) {
  if (!caps.changeStatus) return "";
  const s = normalizeStatus(d.status);

  let buttonsHtml = "";
  if (s === 1 || s === 0) {
    // Pending / Processing: Approved (Green) and Reject (Red)
    buttonsHtml = `
      <button type="button" class="btn--decision-approve modal-action-approve" data-id="${d.id}">
        ${icon("check")} Approved
      </button>
      <button type="button" class="btn--decision-reject modal-action-reject" data-id="${d.id}">
        ${icon("x")} Reject
      </button>
    `;
  } else if (s === 2) {
    // Approved
    buttonsHtml = `
      <button type="button" class="btn--decision-coming modal-action-coming" data-id="${d.id}">
        ${icon("clock")} Coming Soon
      </button>
      <button type="button" class="btn--decision-reject modal-action-reject" data-id="${d.id}">
        ${icon("x")} Reject
      </button>
    `;
  } else if (s === 3) {
    // Coming soon
    buttonsHtml = `
      <button type="button" class="btn--decision-live modal-action-live" data-id="${d.id}">
        ${icon("shirt")} Launch on Site
      </button>
    `;
  } else if (s === 5 || s === 6) {
    // Rejected
    buttonsHtml = `
      <button type="button" class="btn--decision-approve modal-action-approve" data-id="${d.id}">
        ${icon("check")} Re-open & Approve
      </button>
    `;
  }

  if (!buttonsHtml) return "";

  return `
    <div class="fan-decision-box">
      <div class="fan-info-label">${icon("check")} Management Decision & Status</div>
      <div class="fan-decision-actions">
        ${buttonsHtml}
      </div>
    </div>
  `;
}

async function openDetailsModal(id) {
  const modal = $("fanDetailsModal");
  const body = $("fanDetailsModalBody");
  const foot = $("fanDetailsModalFoot");

  body.innerHTML = `<div class="table-state">${icon("clock")} Loading details…</div>`;
  foot.innerHTML = `<button type="button" class="btn btn--outline" id="closeFanDetailsBtn">Close</button>`;
  $("closeFanDetailsBtn").addEventListener("click", () => modal.close());

  modal.showModal();

  const detailsRes = await fetchFanRequestDetails(id);

  if (!detailsRes.ok) {
    body.innerHTML = `<div class="table-state" style="color: var(--red);">${esc(detailsRes.data?.message || "Failed to load concept details.")}</div>`;
    return;
  }

  const d = detailsRes.data;
  const imgUrl = resolveImageUrl(d.imageUrl);
  const st = getStatusView(d.status);
  const user = d.userFullName || "Fan Submitter";
  const date = formatDate(d.createdAt);

  body.innerHTML = `
    <div class="fan-modal-grid">
      <!-- Left Column: Kit Image, Key Stats & Decision Box -->
      <div>
        <div class="fan-preview-card">
          ${
            imgUrl
              ? `<img src="${esc(imgUrl)}" alt="${esc(d.name)}" />`
              : `<div style="height: 180px; display: grid; place-items: center; color: var(--text-dim);">${icon("shirt")} No Image</div>`
          }
        </div>
        <div style="display: flex; gap: 8px; justify-content: center; margin-top: 12px;">
          <span class="badge ${st.cls}">${st.label}</span>
          <span class="fan-likes-badge">${icon("heart")} ${d.likesCount || 0} Votes</span>
        </div>

        <!-- Decision Box placed directly under image, status & votes -->
        ${renderDecisionBoxHtml(d)}
      </div>

      <!-- Right Column: Submission Details -->
      <div class="fan-info-stack">
        <!-- Title & Submission Date -->
        <div class="fan-info-card">
          <div class="fan-info-label">${icon("shirt")} Concept Name</div>
          <div style="font-size: 16px; font-weight: 700; color: var(--text);">${esc(d.name)}</div>
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">Submission ID #${esc(d.id)} • ${date}</div>
        </div>

        <!-- Submitter Info -->
        <div class="fan-info-card">
          <div class="fan-info-label">${icon("user")} Submitted By</div>
          <div class="fan-submitter-profile">
            ${thumbHtml(d.userImageUrl, user)}
            <div class="fan-submitter-meta">
              <span class="name">${esc(user)}</span>
              <span class="id">${esc(d.userId || "Registered Fan")}</span>
            </div>
          </div>
        </div>

        <!-- Concept Description -->
        <div class="fan-info-card">
          <div class="fan-info-label">${icon("folder")} Concept Description</div>
          <div class="fan-desc-box">${esc(d.description || "No concept description provided by submitter.")}</div>
        </div>

        <!-- Rejection Reason if applicable -->
        ${
          d.rejectedReason
            ? `
          <div class="fan-rejection-box">
            <strong>Rejection Reason:</strong>
            <p>${esc(d.rejectedReason)}</p>
          </div>
        `
            : ""
        }
      </div>
    </div>

    <!-- Optional Collapsible Activity & Lifecycle History Section -->
    <div class="fan-activity-section">
      <button type="button" class="fan-activity-toggle" id="fanActivityToggle" aria-expanded="false">
        <span class="fan-activity-toggle-title">
          ${icon("clock")} Activity & Lifecycle History
        </span>
        <span class="fan-activity-toggle-icon">${icon("chevronDown")}</span>
      </button>
      <div class="fan-activity-collapse" id="fanActivityCollapse" hidden>
        <div id="fanActivityContent">
          <div class="table-state" style="padding: 14px 0;">${icon("clock")} Loading activity history…</div>
        </div>
      </div>
    </div>
  `;

  // Render modal footer with Close button
  renderModalFooterActions(foot, modal);

  // Bind decision actions inside the modal decision box
  bindModalDecisionEvents(d, modal, body);

  // Setup collapsible activity toggle with lazy fetch & permissions check
  setupActivityAccordion(id, body);

  hydrateIcons(body);
  hydrateIcons(foot);
}

function renderModalFooterActions(foot, modal) {
  foot.innerHTML = `
    <button type="button" class="btn btn--outline" id="closeFanDetailsBtn">Close</button>
  `;
  $("closeFanDetailsBtn").addEventListener("click", () => modal.close());
}

function bindModalDecisionEvents(d, modal, body) {
  const onApprove = async (btn) => {
    btn.disabled = true;
    const res = await changeFanRequestStatus(d.id, 2);
    btn.disabled = false;
    if (res.ok) {
      toast("Fan request approved for production!", "success");
      modal.close();
      await loadRequests();
    } else {
      toast(res.data?.message || "Failed to approve request.", "error");
    }
  };

  const onReject = () => {
    modal.close();
    $("rejectRequestId").value = d.id;
    $("rejectReasonForm").reset();
    $("rejectReasonModal").showModal();
  };

  const onComing = async (btn) => {
    btn.disabled = true;
    const res = await changeFanRequestStatus(d.id, 3);
    btn.disabled = false;
    if (res.ok) {
      toast("Marked as Coming Soon!", "success");
      modal.close();
      await loadRequests();
    } else {
      toast(res.data?.message || "Failed to update status.", "error");
    }
  };

  const onLive = async (btn) => {
    btn.disabled = true;
    const res = await changeFanRequestStatus(d.id, 4);
    btn.disabled = false;
    if (res.ok) {
      toast("Concept is now available on site for purchase!", "success");
      modal.close();
      await loadRequests();
    } else {
      toast(res.data?.message || "Failed to update status.", "error");
    }
  };

  // Bind buttons in decision box
  body.querySelectorAll(".modal-action-approve").forEach((b) => b.addEventListener("click", () => onApprove(b)));
  body.querySelectorAll(".modal-action-reject").forEach((b) => b.addEventListener("click", onReject));
  body.querySelectorAll(".modal-action-coming").forEach((b) => b.addEventListener("click", () => onComing(b)));
  body.querySelectorAll(".modal-action-live").forEach((b) => b.addEventListener("click", () => onLive(b)));
}

function renderAuditLogDiff(l) {
  try {
    const nv = typeof l.newValues === "string" ? JSON.parse(l.newValues) : (l.newValues || null);
    const ov = typeof l.oldValues === "string" ? JSON.parse(l.oldValues) : (l.oldValues || null);
    const action = String(l.action || "").toLowerCase();

    if (action === "create") {
      const initialName = nv?.Name || nv?.name || "";
      return `
        <div class="fan-audit-diff">
          <div>Concept submitted by fan${initialName ? `: <strong style="color:var(--text);">${esc(initialName)}</strong>` : ""}.</div>
        </div>
      `;
    }

    const IGNORED = ["updatedat", "id", "createdat", "userid", "entityid", "ipaddress"];
    const allKeys = Array.from(new Set([...Object.keys(ov || {}), ...Object.keys(nv || {})]))
      .filter((k) => !IGNORED.includes(k.toLowerCase()));

    if (allKeys.length) {
      const diffRows = allKeys.map((k) => {
        let oldVal = ov?.[k] !== undefined && ov?.[k] !== null && ov?.[k] !== "" ? ov[k] : "—";
        let newVal = nv?.[k] !== undefined && nv?.[k] !== null && nv?.[k] !== "" ? nv[k] : "—";

        // Translate Status enum
        if (k.toLowerCase() === "status") {
          oldVal = getStatusView(oldVal).label;
          newVal = getStatusView(newVal).label;
        }

        return `
          <div class="fan-audit-diff-row">
            <span class="diff-field">${esc(humanize(k))}:</span>
            <span class="diff-old">${esc(String(oldVal))}</span>
            <span class="diff-arrow">&rarr;</span>
            <span class="diff-new">${esc(String(newVal))}</span>
          </div>
        `;
      }).join("");

      return `<div class="fan-audit-diff">${diffRows}</div>`;
    }

    if (l.description) {
      return `<div class="fan-audit-diff"><div>${esc(l.description)}</div></div>`;
    }

    return `<div class="fan-audit-diff"><div style="color:var(--text-muted);">Status and metadata updated.</div></div>`;
  } catch (_) {
    if (l.description) {
      return `<div class="fan-audit-diff"><div>${esc(l.description)}</div></div>`;
    }
    return "";
  }
}

function setupActivityAccordion(requestId, container) {
  let loaded = false;
  const toggleBtn = container.querySelector("#fanActivityToggle");
  const collapseEl = container.querySelector("#fanActivityCollapse");
  const contentEl = container.querySelector("#fanActivityContent");

  if (!toggleBtn || !collapseEl || !contentEl) return;

  toggleBtn.addEventListener("click", async () => {
    const isExpanded = toggleBtn.getAttribute("aria-expanded") === "true";
    if (isExpanded) {
      toggleBtn.setAttribute("aria-expanded", "false");
      collapseEl.hidden = true;
    } else {
      toggleBtn.setAttribute("aria-expanded", "true");
      collapseEl.hidden = false;

      if (!loaded) {
        // If not a manager, immediately show restricted message
        if (!caps.auditLogs) {
          contentEl.innerHTML = `
            <div class="audit-restricted-box">
              <div class="audit-restricted-icon">${icon("alert")}</div>
              <div class="audit-restricted-text">
                <div class="audit-restricted-title">Manager Access Required</div>
                <div class="audit-restricted-desc">Activity history and audit logs are restricted to Managers & Administrators.</div>
              </div>
            </div>
          `;
          hydrateIcons(contentEl);
          loaded = true;
          return;
        }

        const auditRes = await fetchFanRequestAudit(requestId);
        if (auditRes.status === 403) {
          contentEl.innerHTML = `
            <div class="audit-restricted-box">
              <div class="audit-restricted-icon">${icon("alert")}</div>
              <div class="audit-restricted-text">
                <div class="audit-restricted-title">Manager Access Required</div>
                <div class="audit-restricted-desc">Activity history and audit logs are restricted to Managers & Administrators.</div>
              </div>
            </div>
          `;
        } else if (!auditRes.ok) {
          contentEl.innerHTML = `
            <div style="color: var(--red); font-size: 13px; padding: 8px 0;">
              ${esc(auditRes.data?.message || "Failed to load audit records.")}
            </div>
          `;
        } else {
          const logs = auditRes.data?.data || [];
          contentEl.innerHTML = logs.length
            ? logs
                .map((l) => {
                  const time = l.createdAt ? formatDateTime(parseUtc(l.createdAt)) : formatDate(l.createdAt);
                  const actorName = l.userFullName || l.userName || (l.actorType === "Management" ? "Management Staff" : (l.userId ? "Staff" : "System"));
                  const roleBadge = l.userRole
                    ? ` <span class="badge badge--gray" style="font-size: 10px; margin-left: 6px; padding: 2px 6px;">${esc(l.userRole)}</span>`
                    : "";
                  const diffHtml = renderAuditLogDiff(l);

                  return `
                    <div class="fan-audit-item">
                      <div class="fan-audit-header">
                        <div>
                          <strong>${esc(l.action || "Update")}</strong>
                          <span style="color: var(--text-muted); margin-left: 6px;">by <strong style="color: var(--text);">${esc(actorName)}</strong></span>
                          ${roleBadge}
                        </div>
                        <span class="audit-time">${time}</span>
                      </div>
                      ${diffHtml}
                    </div>
                  `;
                })
                .join("")
            : '<div style="color: var(--text-muted); font-size: 13px; padding: 8px 0;">No audit records found.</div>';
        }

        hydrateIcons(contentEl);
        loaded = true;
      }
    }
  });
}

async function handleRejectSubmit(e) {
  e.preventDefault();
  const id = $("rejectRequestId").value;
  const reason = $("rejectReasonText").value.trim();
  const btn = $("confirmRejectBtn");
  btn.disabled = true;

  const res = await changeFanRequestStatus(id, 5, reason);
  btn.disabled = false;

  if (res.ok) {
    toast("Fan submission rejected.", "success");
    $("rejectReasonModal").close();
    await loadRequests();
  } else {
    toast(res.data?.message || "Failed to reject submission.", "error");
  }
}

function renderPager(total, shownFrom, shownTo) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  $("pagerInfo").textContent = total ? `Showing ${shownFrom} to ${shownTo} of ${total} submissions` : "No submissions";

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

  $("pagerNav").innerHTML = html;
  hydrateIcons($("pagerNav"));
}
