/**
 * dashboard/js/notifications/notifications-list.js
 * ------------------------------------------------------
 * Interactive logic for Notifications & Support Messages inbox.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatDate, formatDateTime, esc } from "../format.js";
import { toast } from "../ui.js";
import { setNotificationCount } from "../layout.js";
import {
  fetchSupportMessages,
  fetchSupportMessageById,
  toggleMessageHandled,
  replyToSupportMessage,
} from "./notifications-api.js";

const $ = (id) => document.getElementById(id);

let currentPage = 1;
const PAGE_SIZE = 10;
let totalCount = 0;
let activeHandledFilter = "";
let messagesList = [];

async function init() {
  try {
    initLayout();
    hydrateIcons();
    setupEventListeners();
    await loadMessages();
  } catch (err) {
    console.error("Notifications init error:", err);
    const errEl = $("pageError");
    if (errEl) {
      errEl.hidden = false;
      const textEl = $("pageErrorText");
      if (textEl) textEl.textContent = err.message || "An unexpected error occurred.";
    }
  }
}

if (guardPage("notifications")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

function setupEventListeners() {
  // Filters
  $("fSearch").addEventListener("input", debounce(() => {
    renderMessages();
  }, 200));

  $("fHandled").addEventListener("change", () => {
    currentPage = 1;
    loadMessages();
  });

  $("clearFilters").addEventListener("click", () => {
    $("fSearch").value = "";
    $("fHandled").value = "";
    currentPage = 1;
    loadMessages();
  });

  $("retryBtn")?.addEventListener("click", loadMessages);

  // Pagination
  $("prevMsgPageBtn").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      loadMessages();
    }
  });

  $("nextMsgPageBtn").addEventListener("click", () => {
    if (currentPage * PAGE_SIZE < totalCount) {
      currentPage++;
      loadMessages();
    }
  });

  // Modal
  const modal = $("msgModal");
  $("closeMsgModalBtn").addEventListener("click", () => modal.close());
  $("closeMsgBtn").addEventListener("click", () => modal.close());
}

function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

async function loadMessages() {
  $("pageError").hidden = true;
  $("msgLoading").hidden = false;
  $("msgListWrap").hidden = true;
  $("msgEmpty").hidden = true;

  try {
    const handled = $("fHandled").value;

    const [res, pendingRes] = await Promise.all([
      fetchSupportMessages({
        pageIndex: currentPage,
        pageSize: PAGE_SIZE,
        isHandled: handled !== "" ? handled : undefined,
      }),
      fetchSupportMessages({
        pageIndex: 1,
        pageSize: 1,
        isHandled: "false",
      }),
    ]);

    $("msgLoading").hidden = true;

    if (!res.ok) {
      $("pageError").hidden = false;
      $("pageErrorText").textContent = res.data?.message || "Failed to load messages.";
      return;
    }

    const result = res.data || {};
    messagesList = result.data || [];
    totalCount = result.totalCount ?? messagesList.length;

    const totalPending = pendingRes.ok ? (pendingRes.data?.totalCount ?? 0) : 0;

    updateKpis(totalPending);
    renderMessages();
    updatePagination();
  } catch (err) {
    $("msgLoading").hidden = true;
    $("pageError").hidden = false;
    $("pageErrorText").textContent = err.message || "Failed to load messages.";
  }
}

function updateKpis(totalPending = 0) {
  $("kpiTotalMsg").textContent = String(totalCount);
  $("kpiPendingMsg").textContent = String(totalPending);
  const handledCount = Math.max(0, totalCount - totalPending);
  $("kpiHandledMsg").textContent = String(handledCount);

  // Update layout badge
  setNotificationCount(totalPending);
}

function renderMessages() {
  const container = $("msgListWrap");
  const q = $("fSearch").value.trim().toLowerCase();

  let list = messagesList;
  if (q) {
    list = list.filter(
      (m) =>
        String(m.name || "").toLowerCase().includes(q) ||
        String(m.email || "").toLowerCase().includes(q) ||
        String(m.message || "").toLowerCase().includes(q)
    );
  }

  if (!list.length) {
    container.hidden = true;
    $("msgEmpty").hidden = false;
    $("inboxSubtitle").textContent = "No messages match your criteria";
    return;
  }

  $("msgEmpty").hidden = true;
  container.hidden = false;
  $("inboxSubtitle").textContent = `Showing ${list.length} message${list.length === 1 ? "" : "s"}`;

  container.innerHTML = list
    .map((m) => {
      const isUnread = !m.isHandled;
      const dt = formatDateTime(m.createdAt);

      return `
        <article class="notif-item ${isUnread ? "is-unread" : ""}" data-id="${m.id}">
          <div class="notif-item__body">
            <div class="notif-item__head">
              <span class="notif-item__name">${esc(m.name)}</span>
              <span class="notif-item__email">&lt;${esc(m.email)}&gt;</span>
              <span class="badge ${isUnread ? "badge--red" : "badge--green"}" style="font-size: 0.75rem;">
                ${isUnread ? "Pending Action" : "Handled"}
              </span>
            </div>
            <div class="notif-item__msg">${esc(m.message)}</div>
          </div>
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
            <span class="notif-item__time">${dt}</span>
            <button type="button" class="btn btn--sm btn--outline view-msg-btn" data-id="${m.id}">
              Open & Reply
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  hydrateIcons(container);
  bindMessageActions(container);
}

function bindMessageActions(container) {
  container.querySelectorAll(".notif-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      openMessageModal(item.dataset.id);
    });
  });

  container.querySelectorAll(".view-msg-btn").forEach((btn) => {
    btn.addEventListener("click", () => openMessageModal(btn.dataset.id));
  });
}

async function openMessageModal(id) {
  const modal = $("msgModal");
  const body = $("msgModalBody");
  body.innerHTML = `<div class="table-state">${icon("clock")} Loading message…</div>`;
  modal.showModal();

  const res = await fetchSupportMessageById(id);
  if (!res.ok) {
    body.innerHTML = `<div class="table-state" style="color: var(--red);">${esc(res.data?.message || "Failed to load message.")}</div>`;
    return;
  }

  const m = res.data;
  const isHandled = Boolean(m.isHandled);
  const created = formatDateTime(m.createdAt);

  body.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 14px;">
      <div>
        <h3 style="margin: 0; color: var(--text); font-size: 1.15rem;">${esc(m.name)}</h3>
        <a href="mailto:${esc(m.email)}" style="font-size: 0.85rem; color: var(--gold);">${esc(m.email)}</a>
        <div style="font-size: 0.75rem; color: var(--text-dim); margin-top: 4px;">Received on ${created}</div>
      </div>
      <div>
        <button type="button" class="btn btn--sm ${isHandled ? "btn--outline" : "btn--gold"}" id="modalToggleHandledBtn">
          ${isHandled ? "Mark as Pending" : "Mark as Resolved"}
        </button>
      </div>
    </div>

    <!-- Inquiry Content -->
    <div class="reply-history-box">
      <strong style="font-size: 0.8rem; color: var(--text-dim); text-transform: uppercase;">Customer Message:</strong>
      <p style="margin: 0; color: var(--text); font-size: 0.95rem; line-height: 1.5; white-space: pre-wrap;">${esc(m.message)}</p>
    </div>

    ${
      m.handledByName
        ? `<div style="font-size: 0.85rem; color: var(--text-dim);">
            Handled by <strong>${esc(m.handledByName)}</strong> on ${formatDateTime(m.handledAt)}
          </div>`
        : ""
    }

    <!-- Reply Form -->
    <form id="replyMessageForm" style="display: flex; flex-direction: column; gap: 10px; margin-top: 8px;">
      <label for="replyInput" style="font-weight: 600;">Direct Email Reply</label>
      <textarea class="input" id="replyInput" rows="4" placeholder="Write your professional response to this customer..." required></textarea>
      <button type="submit" class="btn btn--gold" id="sendReplyBtn" style="align-self: flex-end;">
        <span data-icon="mail"></span> Send Reply
      </button>
    </form>
  `;

  hydrateIcons(body);

  // Toggle Handled button
  const toggleBtn = $("modalToggleHandledBtn");
  toggleBtn.addEventListener("click", async () => {
    toggleBtn.disabled = true;
    const resToggle = await toggleMessageHandled(m.id, !isHandled);
    toggleBtn.disabled = false;
    if (resToggle.ok) {
      toast(`Message marked as ${!isHandled ? "Resolved" : "Pending"}.`, "success");
      modal.close();
      await loadMessages();
    } else {
      toast(resToggle.data?.message || "Failed to update state.", "error");
    }
  });

  // Reply Submit
  $("replyMessageForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const replyText = $("replyInput").value.trim();
    const sendBtn = $("sendReplyBtn");
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";

    const resReply = await replyToSupportMessage(m.id, replyText);
    sendBtn.disabled = false;
    sendBtn.textContent = "Send Reply";

    if (resReply.ok) {
      toast("Reply sent to customer successfully!", "success");
      modal.close();
      await loadMessages();
    } else {
      toast(resReply.data?.message || "Failed to send reply.", "error");
    }
  });
}

function updatePagination() {
  const wrap = $("msgPaginationWrap");
  if (totalCount <= PAGE_SIZE) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  const start = (currentPage - 1) * PAGE_SIZE + 1;
  const end = Math.min(currentPage * PAGE_SIZE, totalCount);
  $("msgPageInfo").textContent = `Showing ${start} to ${end} of ${totalCount} messages`;
  $("prevMsgPageBtn").disabled = currentPage === 1;
  $("nextMsgPageBtn").disabled = end >= totalCount;
}
