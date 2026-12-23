/**
 * dashboard/js/legend-cards/legend-cards-list.js
 * ------------------------------------------------------
 * Interactive logic for VIP Collector Legend Cards Grid.
 * ------------------------------------------------------
 */

import { guardPage } from "../guard.js";
import { initLayout } from "../layout.js";
import { hydrateIcons, icon } from "../icons.js";
import { formatMoney, formatDate, resolveImageUrl, esc } from "../format.js";
import { toast, confirmDialog } from "../ui.js";
import {
  fetchLegendCards,
  createLegendCard,
  updateLegendCard,
  deleteLegendCard,
  fetchLegendCardAudit,
} from "./legend-cards-api.js";

const $ = (id) => document.getElementById(id);

let allCards = [];
let addSelectedFile = null;
let editSelectedFile = null;

function isCardActive(val) {
  if (val === 0 || val === "0") return true;
  if (typeof val === "string" && val.toLowerCase() === "active") return true;
  return false;
}

async function init() {
  initLayout();
  hydrateIcons();
  setupEventListeners();
  await loadCards();
}

if (guardPage("legend-cards")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

function setupEventListeners() {
  // Filters
  $("fSearch").addEventListener("input", renderCards);
  $("fStatus").addEventListener("change", renderCards);
  $("fSort").addEventListener("change", renderCards);
  $("clearFilters").addEventListener("click", () => {
    $("fSearch").value = "";
    $("fStatus").value = "";
    $("fSort").value = "newest";
    renderCards();
  });

  $("retryBtn")?.addEventListener("click", loadCards);

  // Add Modal
  const addModal = $("addCardModal");
  $("openAddCardBtn").addEventListener("click", () => {
    $("addCardForm").reset();
    addSelectedFile = null;
    $("addCardPreview").hidden = true;
    $("addDropzonePrompt").hidden = false;
    addModal.showModal();
  });
  $("closeAddModalBtn").addEventListener("click", () => addModal.close());
  $("cancelAddBtn").addEventListener("click", () => addModal.close());

  // Add Dropzone
  const addDropzone = $("addCardDropzone");
  const addFileInput = $("addCardFileInput");
  addDropzone.addEventListener("click", () => addFileInput.click());
  addFileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0], "add");
    }
  });
  setupDragDrop(addDropzone, (file) => handleFileSelected(file, "add"));

  // Add Form submit
  $("addCardForm").addEventListener("submit", handleAddSubmit);

  // Edit Modal
  const editModal = $("editCardModal");
  $("closeEditModalBtn").addEventListener("click", () => editModal.close());
  $("cancelEditBtn").addEventListener("click", () => editModal.close());

  // Edit Dropzone
  const editDropzone = $("editCardDropzone");
  const editFileInput = $("editCardFileInput");
  editDropzone.addEventListener("click", () => editFileInput.click());
  editFileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0], "edit");
    }
  });
  setupDragDrop(editDropzone, (file) => handleFileSelected(file, "edit"));

  // Edit Form submit
  $("editCardForm").addEventListener("submit", handleEditSubmit);

  // Audit Modal
  const auditModal = $("auditModal");
  $("closeAuditModalBtn").addEventListener("click", () => auditModal.close());
  $("closeAuditBtn").addEventListener("click", () => auditModal.close());
}

function setupDragDrop(el, onFile) {
  el.addEventListener("dragover", (e) => {
    e.preventDefault();
    el.style.borderColor = "var(--gold)";
  });
  el.addEventListener("dragleave", () => {
    el.style.borderColor = "";
  });
  el.addEventListener("drop", (e) => {
    e.preventDefault();
    el.style.borderColor = "";
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFile(e.dataTransfer.files[0]);
    }
  });
}

function handleFileSelected(file, mode) {
  if (!file.type.startsWith("image/")) {
    toast("Please select a valid image file.", "error");
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    if (mode === "add") {
      addSelectedFile = file;
      $("addCardPreview").src = e.target.result;
      $("addCardPreview").hidden = false;
      $("addDropzonePrompt").hidden = true;
    } else {
      editSelectedFile = file;
      $("editCardPreview").src = e.target.result;
    }
  };
  reader.readAsDataURL(file);
}

async function loadCards() {
  $("pageError").hidden = true;
  $("cardsGridLoading").hidden = false;
  $("cardsGrid").hidden = true;
  $("cardsGridEmpty").hidden = true;

  const res = await fetchLegendCards();
  $("cardsGridLoading").hidden = true;

  if (!res.ok) {
    $("pageError").hidden = false;
    $("pageErrorText").textContent = res.data?.message || "Failed to load legend cards.";
    return;
  }

  allCards = res.data || [];
  updateKpis();
  renderCards();
}

function updateKpis() {
  const total = allCards.length;
  const active = allCards.filter((c) => isCardActive(c.status)).length;
  const inactive = total - active;
  const avg = total > 0 ? allCards.reduce((acc, c) => acc + Number(c.price || 0), 0) / total : 0;

  $("statTotal").textContent = String(total);
  $("statActive").textContent = String(active);
  $("statInactive").textContent = String(inactive);
  $("statAvgPrice").textContent = formatMoney(avg);
}

function getFilteredCards() {
  const q = $("fSearch").value.trim().toLowerCase();
  const st = $("fStatus").value;
  const sort = $("fSort").value;

  let list = allCards.filter((c) => {
    if (q && !String(c.name || "").toLowerCase().includes(q)) return false;
    if (st !== "") {
      const cardActive = isCardActive(c.status);
      if (st === "0" && !cardActive) return false;
      if (st === "1" && cardActive) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (sort === "newest") return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    if (sort === "name") return String(a.name || "").localeCompare(String(b.name || ""));
    if (sort === "priceDesc") return Number(b.price || 0) - Number(a.price || 0);
    if (sort === "priceAsc") return Number(a.price || 0) - Number(b.price || 0);
    return 0;
  });

  return list;
}

function renderCards() {
  const cards = getFilteredCards();
  const container = $("cardsGrid");

  if (!cards.length) {
    container.hidden = true;
    $("cardsGridEmpty").hidden = false;
    return;
  }

  $("cardsGridEmpty").hidden = true;
  container.hidden = false;

  container.innerHTML = cards
    .map((c) => {
      const isActive = isCardActive(c.status);
      const imgUrl = resolveImageUrl(c.imageUrl);
      const priceText = formatMoney(c.price);

      return `
        <article class="legend-card-item ${isActive ? "" : "is-inactive"}" data-id="${c.id}">
          <div class="legend-card-item__top">
            <span class="legend-card-tag">
              ${icon("star")} VIP Gold Edition
            </span>
            <span class="badge ${isActive ? "badge--green" : "badge--gray"}">
              ${isActive ? "Active" : "Inactive"}
            </span>
          </div>

          <div class="legend-card-media">
            ${
              imgUrl
                ? `<img class="legend-card-img" src="${esc(imgUrl)}" alt="${esc(c.name)}" loading="lazy" />`
                : `<div class="legend-card-fallback">${icon("image")}<br>No Image</div>`
            }
            <div class="legend-card-media__price">${priceText}</div>
          </div>

          <div class="legend-card-item__info">
            <h3 class="legend-card-title" title="${esc(c.name)}">${esc(c.name)}</h3>
            <p class="legend-card-desc">Authentic MK Galácticos Collector's Item.</p>
          </div>

          <div class="legend-card-actions">
            <div class="legend-card-actions__left">
              <button type="button" class="btn btn--sm ${isActive ? "btn--outline" : "btn--gold-outline"} toggle-status-btn" data-id="${c.id}" data-active="${isActive ? "1" : "0"}" title="${isActive ? "Deactivate card" : "Activate card"}">
                ${isActive ? "Deactivate" : "Activate"}
              </button>
            </div>
            <div class="legend-card-actions__right">
              <button type="button" class="icon-btn edit-card-btn" data-id="${c.id}" title="Edit card">
                ${icon("pencil")}
              </button>
              <button type="button" class="icon-btn audit-card-btn" data-id="${c.id}" title="View activity history">
                ${icon("clock")}
              </button>
              <button type="button" class="icon-btn delete-card-btn" data-id="${c.id}" title="Delete card" style="color: var(--red);">
                ${icon("trash")}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  hydrateIcons(container);
  bindCardButtons(container);
}

function bindCardButtons(container) {
  // Toggle status
  container.querySelectorAll(".toggle-status-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const currentlyActive = btn.dataset.active === "1";
      const nextActive = !currentlyActive;
      const nextStatusVal = nextActive ? 0 : 1; // 0 = Active, 1 = Inactive
      const nextStatusName = nextActive ? "Active" : "Inactive";

      btn.disabled = true;
      const fd = new FormData();
      fd.append("Status", String(nextStatusVal));

      const res = await updateLegendCard(id, fd);
      btn.disabled = false;
      if (res.ok) {
        toast(`Legend card marked as ${nextStatusName}.`, "success");
        await loadCards();
      } else {
        toast(res.data?.message || "Failed to update status.", "error");
      }
    });
  });

  // Edit card
  container.querySelectorAll(".edit-card-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      const card = allCards.find((c) => c.id === id);
      if (!card) return;

      $("editCardId").value = card.id;
      $("editCardName").value = card.name;
      $("editCardPrice").value = card.price;
      const isActive = isCardActive(card.status);
      $("editCardStatus").value = isActive ? "0" : "1";
      $("editCardPreview").src = resolveImageUrl(card.imageUrl) || "";
      editSelectedFile = null;

      $("editCardModal").showModal();
    });
  });

  // Audit Logs
  container.querySelectorAll(".audit-card-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const modal = $("auditModal");
      const body = $("auditModalBody");
      body.innerHTML = `<div class="table-state">${icon("clock")} Loading activity history…</div>`;
      modal.showModal();

      const res = await fetchLegendCardAudit(id, 1, 20);
      if (!res.ok) {
        body.innerHTML = `<div class="table-state" style="color: var(--red);">${esc(res.data?.message || "Failed to load audit logs.")}</div>`;
        return;
      }

      const logs = res.data?.data || [];
      if (!logs.length) {
        body.innerHTML = `<div class="table-state">No audit logs recorded for this card yet.</div>`;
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
    });
  });

  // Delete card
  container.querySelectorAll(".delete-card-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const confirmed = await confirmDialog({
        title: "Delete Legend Card",
        message: "Are you sure you want to permanently delete this collector legend card?",
        confirmText: "Delete",
        danger: true,
      });

      if (!confirmed) return;

      const res = await deleteLegendCard(id);
      if (res.ok) {
        toast("Legend card deleted successfully.", "success");
        await loadCards();
      } else {
        toast(res.data?.message || "Failed to delete legend card.", "error");
      }
    });
  });
}

async function handleAddSubmit(e) {
  e.preventDefault();
  if (!addSelectedFile) {
    toast("Please select an image for the legend card.", "error");
    return;
  }

  const saveBtn = $("saveAddBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "Creating…";

  const fd = new FormData();
  fd.append("Name", $("addCardName").value.trim());
  fd.append("Price", $("addCardPrice").value);
  fd.append("Status", $("addCardStatus").value);
  fd.append("Image", addSelectedFile);

  const res = await createLegendCard(fd);
  saveBtn.disabled = false;
  saveBtn.textContent = "Create Legend Card";

  if (res.ok) {
    toast("Legend card created successfully!", "success");
    $("addCardModal").close();
    await loadCards();
  } else {
    toast(res.data?.message || "Failed to create legend card.", "error");
  }
}

async function handleEditSubmit(e) {
  e.preventDefault();
  const id = $("editCardId").value;
  const saveBtn = $("saveEditBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving…";

  const fd = new FormData();
  fd.append("Name", $("editCardName").value.trim());
  fd.append("Price", $("editCardPrice").value);
  fd.append("Status", $("editCardStatus").value);
  if (editSelectedFile) {
    fd.append("Image", editSelectedFile);
  }

  const res = await updateLegendCard(id, fd);
  saveBtn.disabled = false;
  saveBtn.textContent = "Save Changes";

  if (res.ok) {
    toast("Legend card updated successfully!", "success");
    $("editCardModal").close();
    await loadCards();
  } else {
    toast(res.data?.message || "Failed to update legend card.", "error");
  }
}
