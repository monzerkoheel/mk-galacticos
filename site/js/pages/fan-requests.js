/**
 * site/js/pages/fan-requests.js
 * ------------------------------------------------------
 * Fan Requests Hub Controller.
 * Connects directly to /api/FanRequests endpoints:
 *   GET    /api/FanRequests/public-requests
 *   GET    /api/FanRequests/my-requests
 *   POST   /api/FanRequests
 *   POST   /api/FanRequests/{id}/like
 *   DELETE /api/FanRequests/{id}/like
 * ------------------------------------------------------
 */

import { publicFetch, softAuthFetch } from "../core/api.js";
import { getLocale, t } from "../core/i18n.js";
import { isSignedIn } from "../core/session.js";
import { esc, resolveImageUrl, initials, formatNumber } from "../core/utils.js";
import { authUrl } from "../core/routes.js";
import { showToast } from "../components/toast.js";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // Matches backend 5 MB limit
const LIKES_FOR_COMING_SOON = 100;

const state = {
  scope: "community", // "community" | "mine"
  communityRequests: [],
  myRequests: [],
  activeFilter: "all",
  searchQuery: "",
  sortBy: "MostLikes",
};

const STATUS_META = {
  Processing: { key: "fanRequests.statusProcessing", cls: "processing" },
  Pending: { key: "fanRequests.statusPending", cls: "pending" },
  Approved: { key: "fanRequests.statusApproved", cls: "approved" },
  ComingSoon: { key: "fanRequests.statusComingSoon", cls: "coming-soon" },
  AvailableOnSite: { key: "fanRequests.statusAvailableOnSite", cls: "available" },
  Rejected: { key: "fanRequests.statusRejected", cls: "rejected" },
  RejectedByAi: { key: "fanRequests.statusRejectedByAi", cls: "rejected" },
};

function normalizeStatus(status) {
  if (typeof status === "number") {
    const byIndex = ["Processing", "Pending", "Approved", "ComingSoon", "AvailableOnSite", "Rejected", "RejectedByAi"];
    return byIndex[status] || "Pending";
  }
  const s = String(status || "").trim();
  const lookup = Object.keys(STATUS_META).find((k) => k.toLowerCase() === s.toLowerCase());
  return lookup || "Pending";
}

function isPublicVoteableStatus(status) {
  const norm = normalizeStatus(status);
  return norm === "Approved" || norm === "ComingSoon" || norm === "AvailableOnSite";
}

export async function initFanRequestsPage() {
  const params = new URLSearchParams(window.location.search);
  const initialScope = (params.get("scope") || params.get("tab") || "").toLowerCase();
  if (initialScope === "mine" || initialScope === "my") {
    state.scope = "mine";
    updateScopeUI();
  }

  setupScopeHandlers();
  setupModalHandlers();
  setupFilterControls();
  await loadCurrentScope();
}

async function loadCurrentScope() {
  const gridEl = document.getElementById("fr-requests-grid");
  if (gridEl) {
    gridEl.innerHTML = `<div class="fr-state-box"><div class="spinner"></div></div>`;
  }

  try {
    if (state.scope === "mine") {
      if (!isSignedIn()) {
        state.scope = "community";
        updateScopeUI();
        showToast(t("fanRequests.loginToViewMine"), "warning");
        return await loadCurrentScope();
      }
      const res = await softAuthFetch("/api/FanRequests/my-requests?PageIndex=1&PageSize=50");
      if (res.status === 401) {
        state.scope = "community";
        updateScopeUI();
        showToast(t("fanRequests.loginToViewMine"), "warning");
        setTimeout(() => { window.location.href = authUrl("login.html"); }, 1100);
        return;
      }
      if (!res.ok) throw new Error(res.data?.message || t("fanRequests.loadError"));
      state.myRequests = extractList(res.data);
    } else {
      const fetcher = isSignedIn() ? softAuthFetch : publicFetch;
      const res = await fetcher("/api/FanRequests/public-requests?PageIndex=1&PageSize=50");
      if (!res.ok) throw new Error(res.data?.message || t("fanRequests.loadError"));
      state.communityRequests = extractList(res.data);
    }

    updateStats();
    applyFiltersAndRender();
  } catch (err) {
    console.error("Failed to fetch fan requests:", err);
    if (gridEl) {
      gridEl.innerHTML = `
        <div class="fr-state-box">
          <h3>${esc(t("common.loadError"))}</h3>
          <p>${esc(t("fanRequests.loadError"))}</p>
          <button type="button" class="btn" id="fr-retry-btn">${esc(t("fanRequests.retryBtn"))}</button>
        </div>
      `;
      gridEl.querySelector("#fr-retry-btn")?.addEventListener("click", loadCurrentScope);
    }
  }
}

function extractList(data) {
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data)) return data;
  return [];
}

function getActiveSourceList() {
  return state.scope === "mine" ? state.myRequests : state.communityRequests;
}

function updateStats() {
  const list = getActiveSourceList();
  const total = list.length;
  const approved = list.filter((r) => normalizeStatus(r.status) === "Approved").length;
  const coming = list.filter((r) => normalizeStatus(r.status) === "ComingSoon").length;
  const available = list.filter((r) => normalizeStatus(r.status) === "AvailableOnSite").length;

  setText("fr-stat-total", formatNumber(total));
  setText("fr-stat-approved", formatNumber(approved));
  setText("fr-stat-coming", formatNumber(coming));
  setText("fr-stat-available", formatNumber(available));
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function applyFiltersAndRender() {
  let list = [...getActiveSourceList()];

  if (state.scope === "community" && state.activeFilter !== "all") {
    list = list.filter((r) => normalizeStatus(r.status) === state.activeFilter);
  }

  if (state.searchQuery.trim()) {
    const q = state.searchQuery.trim().toLowerCase();
    list = list.filter(
      (r) =>
        String(r.name || "").toLowerCase().includes(q) ||
        String(r.description || "").toLowerCase().includes(q)
    );
  }

  if (state.sortBy === "MostLikes") {
    list.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
  } else if (state.sortBy === "LeastLikes") {
    list.sort((a, b) => (a.likesCount || 0) - (b.likesCount || 0));
  } else {
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  renderRequests(list);
}

function renderRequests(items) {
  const gridEl = document.getElementById("fr-requests-grid");
  if (!gridEl) return;

  if (!items.length) {
    const emptyDesc = state.scope === "mine" ? t("fanRequests.emptyMineDesc") : t("fanRequests.emptyDesc");
    gridEl.innerHTML = `
      <div class="fr-state-box">
        <h3>${esc(t("fanRequests.emptyTitle"))}</h3>
        <p>${esc(emptyDesc)}</p>
        <button type="button" class="btn" id="open-modal-empty-btn">${esc(t("fanRequests.emptyBtn"))}</button>
      </div>
    `;
    gridEl.querySelector("#open-modal-empty-btn")?.addEventListener("click", handleOpenSubmitClick);
    return;
  }

  const locale = getLocale();
  gridEl.innerHTML = items.map((item) => renderCard(item, locale)).join("");

  gridEl.querySelectorAll(".fr-vote-btn").forEach((btn) => {
    btn.addEventListener("click", handleVoteClick);
  });

  gridEl.querySelectorAll("[data-open-detail]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = Number(el.dataset.openDetail);
      const found = getActiveSourceList().find((r) => r.id === id);
      if (found) openDetailModal(found);
    });
  });
}

function renderCard(item, locale) {
  const status = normalizeStatus(item.status);
  const meta = STATUS_META[status] || STATUS_META.Pending;
  const imgUrl = resolveImageUrl(item.imageUrl);
  const authorName = item.userFullName || (state.scope === "mine" ? t("fanRequests.scopeMine") : "Madridista");
  const avatarUrl = resolveImageUrl(item.userImageUrl);
  const formattedDate = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })
    : "";

  const likes = Number(item.likesCount) || 0;
  const canVote = isPublicVoteableStatus(status);
  const showProgress = status === "Approved";
  const pct = Math.min(100, Math.round((likes / LIKES_FOR_COMING_SOON) * 100));

  const mediaHtml = imgUrl
    ? `<img class="fr-card__img" src="${esc(imgUrl)}" alt="${esc(item.name)}" loading="lazy" />`
    : `<div class="fr-card__placeholder"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>`;

  const avatarHtml = avatarUrl
    ? `<img class="fr-author-avatar" src="${esc(avatarUrl)}" alt="${esc(authorName)}" loading="lazy" />`
    : `<div class="fr-author-avatar">${esc(initials(authorName))}</div>`;

  const progressHtml = showProgress
    ? `<div class="fr-progress">
         <div class="fr-progress__head">
           <span>${esc(t("fanRequests.voteGoal", { count: formatNumber(likes) }))}</span>
           <span>${pct}%</span>
         </div>
         <div class="fr-progress__track"><div class="fr-progress__bar" style="width:${pct}%"></div></div>
       </div>`
    : "";

  const rejectedHtml =
    item.rejectedReason && (status === "Rejected" || status === "RejectedByAi")
      ? `<div class="fr-rejected-note"><strong>${esc(t("fanRequests.rejectedReason"))}</strong> ${esc(item.rejectedReason)}</div>`
      : "";

  return `
    <article class="fr-card" data-id="${item.id}">
      <div class="fr-card__media" data-open-detail="${item.id}">
        ${mediaHtml}
        <span class="fr-card__status fr-card__status--${meta.cls}">${esc(t(meta.key))}</span>
      </div>
      <div class="fr-card__body">
        <h3 class="fr-card__title" data-open-detail="${item.id}">${esc(item.name)}</h3>
        <p class="fr-card__desc">${esc(item.description || "")}</p>
        ${progressHtml}
        ${rejectedHtml}
        <div class="fr-card__footer">
          <div class="fr-card__author">
            ${avatarHtml}
            <div class="fr-author-meta">
              <span class="fr-author-name">${esc(authorName)}</span>
              <span class="fr-author-date">${esc(formattedDate)}</span>
            </div>
          </div>
          <button
            type="button"
            class="fr-vote-btn ${item.isLikedByCurrentUser ? "voted" : ""}"
            data-id="${item.id}"
            ${canVote ? "" : `disabled title="${esc(t("fanRequests.cannotVoteStatus"))}"`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="${item.isLikedByCurrentUser ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            <span class="vote-count">${formatNumber(likes)}</span>
          </button>
        </div>
      </div>
    </article>
  `;
}

async function handleVoteClick(e) {
  const btn = e.currentTarget;
  const id = Number(btn.dataset.id);
  const item = getActiveSourceList().find((r) => r.id === id);
  if (!item || !isPublicVoteableStatus(item.status)) return;

  if (!isSignedIn()) {
    showToast(t("fanRequests.loginToVote"), "warning");
    setTimeout(() => { window.location.href = authUrl("login.html"); }, 1100);
    return;
  }

  const wasLiked = Boolean(item.isLikedByCurrentUser);
  const prevLikes = Number(item.likesCount) || 0;
  const prevStatus = item.status;

  btn.disabled = true;

  // Optimistic update
  item.isLikedByCurrentUser = !wasLiked;
  item.likesCount = Math.max(0, prevLikes + (wasLiked ? -1 : 1));
  if (!wasLiked && normalizeStatus(prevStatus) === "Approved" && item.likesCount >= LIKES_FOR_COMING_SOON) {
    item.status = "ComingSoon";
  }

  updateStats();
  applyFiltersAndRender();

  const endpoint = `/api/FanRequests/${id}/like`;
  const res = await softAuthFetch(endpoint, { method: wasLiked ? "DELETE" : "POST" });

  if (!res.ok) {
    item.isLikedByCurrentUser = wasLiked;
    item.likesCount = prevLikes;
    item.status = prevStatus;
    updateStats();
    applyFiltersAndRender();

    if (res.status === 401) {
      showToast(t("fanRequests.loginToVote"), "warning");
      setTimeout(() => { window.location.href = authUrl("login.html"); }, 1100);
    } else {
      showToast(res.data?.message || t("fanRequests.voteFailed"), "error");
    }
    return;
  }

  if (normalizeStatus(prevStatus) === "Approved" && normalizeStatus(item.status) === "ComingSoon") {
    showToast(t("fanRequests.voteGoalReached"), "success");
  }
}

function setupScopeHandlers() {
  const communityBtn = document.getElementById("fr-scope-community");
  const mineBtn = document.getElementById("fr-scope-mine");

  communityBtn?.addEventListener("click", async () => {
    if (state.scope === "community") return;
    state.scope = "community";
    updateScopeUI();
    await loadCurrentScope();
  });

  mineBtn?.addEventListener("click", async () => {
    if (!isSignedIn()) {
      showToast(t("fanRequests.loginToViewMine"), "warning");
      setTimeout(() => { window.location.href = authUrl("login.html"); }, 1100);
      return;
    }
    if (state.scope === "mine") return;
    state.scope = "mine";
    updateScopeUI();
    await loadCurrentScope();
  });
}

function updateScopeUI() {
  document.getElementById("fr-scope-community")?.classList.toggle("active", state.scope === "community");
  document.getElementById("fr-scope-mine")?.classList.toggle("active", state.scope === "mine");

  const pillsEl = document.getElementById("fr-status-pills");
  if (pillsEl) {
    pillsEl.hidden = state.scope === "mine";
  }
}

function setupFilterControls() {
  document.getElementById("fr-search-input")?.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    applyFiltersAndRender();
  });

  document.querySelectorAll(".fr-status-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".fr-status-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.activeFilter = pill.dataset.filter;
      applyFiltersAndRender();
    });
  });

  document.getElementById("fr-sort-select")?.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    applyFiltersAndRender();
  });
}

function handleOpenSubmitClick() {
  if (!isSignedIn()) {
    showToast(t("fanRequests.loginToSubmit"), "warning");
    setTimeout(() => { window.location.href = authUrl("login.html"); }, 1100);
    return;
  }
  openSubmitModal();
}

function setupModalHandlers() {
  const modalBackdrop = document.getElementById("fr-modal-backdrop");
  const detailBackdrop = document.getElementById("fr-detail-backdrop");
  const openBtn = document.getElementById("open-fr-modal-btn");
  const closeBtn = document.getElementById("close-fr-modal-btn");
  const closeDetailBtn = document.getElementById("close-fr-detail-btn");
  const form = document.getElementById("fr-submit-form");
  const fileInput = document.getElementById("fr-file-input");
  const dropBox = document.getElementById("fr-upload-box");

  openBtn?.addEventListener("click", handleOpenSubmitClick);
  closeBtn?.addEventListener("click", closeSubmitModal);
  closeDetailBtn?.addEventListener("click", closeDetailModal);

  modalBackdrop?.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeSubmitModal();
  });
  detailBackdrop?.addEventListener("click", (e) => {
    if (e.target === detailBackdrop) closeDetailModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSubmitModal();
      closeDetailModal();
    }
  });

  // Upload click + keyboard + drag & drop
  dropBox?.addEventListener("click", () => fileInput?.click());
  dropBox?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput?.click();
    }
  });
  dropBox?.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropBox.classList.add("dragover");
  });
  dropBox?.addEventListener("dragleave", () => dropBox.classList.remove("dragover"));
  dropBox?.addEventListener("drop", (e) => {
    e.preventDefault();
    dropBox.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file && fileInput) {
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      previewSelectedFile(file);
    }
  });

  fileInput?.addEventListener("change", (e) => {
    previewSelectedFile(e.target.files?.[0]);
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("fr-kit-name")?.value.trim() || "";
    const desc = document.getElementById("fr-kit-desc")?.value.trim() || "";
    const file = fileInput?.files?.[0];

    if (!name || !desc) {
      showToast(t("fanRequests.fillRequired"), "warning");
      return;
    }
    if (!file) {
      showToast(t("fanRequests.imageRequired"), "warning");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showToast(t("fanRequests.imageTooLarge"), "warning");
      return;
    }

    const submitBtn = document.getElementById("fr-submit-btn");
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = t("fanRequests.submitting");

    const formData = new FormData();
    formData.append("Name", name);
    formData.append("Description", desc);
    formData.append("Image", file);

    const res = await softAuthFetch("/api/FanRequests", {
      method: "POST",
      body: formData,
    });

    submitBtn.disabled = false;
    submitBtn.textContent = originalText;

    if (!res.ok) {
      if (res.status === 401) {
        showToast(t("fanRequests.loginToSubmit"), "warning");
        setTimeout(() => { window.location.href = authUrl("login.html"); }, 1100);
        return;
      }
      showToast(res.data?.message || t("fanRequests.submitFailed"), "error");
      return;
    }

    showToast(res.data?.message || t("fanRequests.submitSuccess"), "success");
    form.reset();
    resetUploadPreview();
    closeSubmitModal();

    // Switch to My Requests so the user immediately sees their newly submitted request
    if (isSignedIn()) {
      state.scope = "mine";
      updateScopeUI();
    }
    await loadCurrentScope();
  });
}

function previewSelectedFile(file) {
  const previewWrap = document.getElementById("fr-preview-wrap");
  const previewImg = document.getElementById("fr-image-preview");
  const uploadHint = document.getElementById("fr-upload-hint");
  const fileInput = document.getElementById("fr-file-input");

  if (!file) {
    resetUploadPreview();
    return;
  }

  if (file.size > MAX_IMAGE_BYTES) {
    showToast(t("fanRequests.imageTooLarge"), "warning");
    if (fileInput) fileInput.value = "";
    resetUploadPreview();
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    if (previewImg) previewImg.src = ev.target.result;
    if (previewWrap) previewWrap.hidden = false;
    if (uploadHint) uploadHint.hidden = true;
  };
  reader.readAsDataURL(file);
}

function resetUploadPreview() {
  const previewWrap = document.getElementById("fr-preview-wrap");
  const previewImg = document.getElementById("fr-image-preview");
  const uploadHint = document.getElementById("fr-upload-hint");
  if (previewImg) previewImg.src = "";
  if (previewWrap) previewWrap.hidden = true;
  if (uploadHint) uploadHint.hidden = false;
}

function openDetailModal(item) {
  const backdrop = document.getElementById("fr-detail-backdrop");
  const bodyEl = document.getElementById("fr-detail-body");
  if (!backdrop || !bodyEl) return;

  const status = normalizeStatus(item.status);
  const meta = STATUS_META[status] || STATUS_META.Pending;
  const imgUrl = resolveImageUrl(item.imageUrl);
  const formattedDate = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString(getLocale(), { month: "short", day: "numeric", year: "numeric" })
    : "";

  bodyEl.innerHTML = `
    <span class="fr-modal__eyebrow">${esc(t(meta.key))}</span>
    <h2 id="fr-detail-title" class="fr-modal__title">${esc(item.name)}</h2>
    ${imgUrl ? `<div class="fr-detail-img-wrap"><img class="fr-detail-img" src="${esc(imgUrl)}" alt="${esc(item.name)}" /></div>` : ""}
    <p class="fr-detail-text">${esc(item.description || "")}</p>
    ${item.rejectedReason ? `<div class="fr-rejected-note"><strong>${esc(t("fanRequests.rejectedReason"))}</strong> ${esc(item.rejectedReason)}</div>` : ""}
    <div class="fr-card__footer">
      <div class="fr-author-meta">
        <span class="fr-author-name">${esc(item.userFullName || (state.scope === "mine" ? t("fanRequests.scopeMine") : "Madridista"))}</span>
        <span class="fr-author-date">${esc(formattedDate)}</span>
      </div>
      <span class="fr-vote-btn voted" style="cursor:default;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
        <span>${formatNumber(item.likesCount || 0)}</span>
      </span>
    </div>
  `;

  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
}

function closeDetailModal() {
  const backdrop = document.getElementById("fr-detail-backdrop");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");
}

export function openSubmitModal() {
  const modalBackdrop = document.getElementById("fr-modal-backdrop");
  if (!modalBackdrop) return;
  modalBackdrop.classList.add("open");
  modalBackdrop.setAttribute("aria-hidden", "false");
}

export function closeSubmitModal() {
  const modalBackdrop = document.getElementById("fr-modal-backdrop");
  if (!modalBackdrop) return;
  modalBackdrop.classList.remove("open");
  modalBackdrop.setAttribute("aria-hidden", "true");
}
