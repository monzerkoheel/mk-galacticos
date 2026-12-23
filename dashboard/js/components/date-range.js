/**
 * dashboard/js/components/date-range.js
 * ------------------------------------------------------
 * Button + popover for choosing the dashboard period.
 *   const picker = createDateRange(rootEl, { onChange({ from, to }) {} });
 *   picker.setPeriod(fromDate, toDate);   // update the button label
 * `from` / `to` are passed to onChange as "yyyy-MM-dd" strings.
 * ------------------------------------------------------
 */

import { icon } from "../icons.js";
import { formatPeriod, toISODate } from "../format.js";

const PRESETS = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "lastMonth", label: "Last month" },
];

function presetRange(id) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const from = new Date(today);
  let to = new Date(today);

  if (id === "7d") from.setDate(from.getDate() - 6);
  if (id === "30d") from.setDate(from.getDate() - 29);
  if (id === "month") from.setDate(1);
  if (id === "lastMonth") {
    from.setMonth(from.getMonth() - 1, 1);
    to = new Date(today.getFullYear(), today.getMonth(), 0);
  }
  return { from, to };
}

export function createDateRange(root, { onChange }) {
  root.style.position = "relative";
  root.innerHTML = `
    <button type="button" class="btn btn--sm date-range__btn" aria-haspopup="dialog" aria-expanded="false">
      ${icon("calendar")}<span data-label>Select period</span>${icon("chevronDown")}
    </button>
    <div class="popover date-range__pop" role="dialog" aria-label="Choose a date range" hidden
         style="right:0; top:calc(100% + 8px); width:260px;">
      <div style="display:grid; gap:4px; margin-bottom:10px;">
        ${PRESETS.map((p) => `<button type="button" class="menu-item" data-preset="${p.id}">${p.label}</button>`).join("")}
      </div>
      <div style="display:grid; gap:8px; padding-top:10px; border-top:1px solid var(--border);">
        <label style="display:grid; gap:4px; font-size:12px; color:var(--text-muted);">From
          <input type="date" data-from class="select" style="color:var(--text); padding-right:10px; background-image:none;" />
        </label>
        <label style="display:grid; gap:4px; font-size:12px; color:var(--text-muted);">To
          <input type="date" data-to class="select" style="color:var(--text); padding-right:10px; background-image:none;" />
        </label>
        <button type="button" class="btn btn--gold btn--sm" data-apply disabled>Apply</button>
      </div>
    </div>`;

  const btn = root.querySelector(".date-range__btn");
  const pop = root.querySelector(".date-range__pop");
  const label = root.querySelector("[data-label]");
  const fromInput = root.querySelector("[data-from]");
  const toInput = root.querySelector("[data-to]");
  const applyBtn = root.querySelector("[data-apply]");

  const setOpen = (open) => {
    pop.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  };

  const emit = (from, to) => {
    setOpen(false);
    onChange({ from: toISODate(from), to: toISODate(to) });
  };

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(pop.hidden);
  });
  pop.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));

  root.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => {
      const { from, to } = presetRange(b.dataset.preset);
      emit(from, to);
    })
  );

  const validate = () => {
    applyBtn.disabled = !(fromInput.value && toInput.value && fromInput.value <= toInput.value);
  };
  fromInput.addEventListener("input", validate);
  toInput.addEventListener("input", validate);

  applyBtn.addEventListener("click", () => {
    const [fy, fm, fd] = fromInput.value.split("-").map(Number);
    const [ty, tm, td] = toInput.value.split("-").map(Number);
    emit(new Date(fy, fm - 1, fd), new Date(ty, tm - 1, td));
  });

  return {
    setPeriod(from, to) {
      label.textContent = formatPeriod(from, to);
      fromInput.value = toISODate(from);
      toInput.value = toISODate(to);
      validate();
    },
  };
}
