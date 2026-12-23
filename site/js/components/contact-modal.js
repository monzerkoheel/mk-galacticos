/**
 * site/js/components/contact-modal.js
 * ------------------------------------------------------
 * Contact Us Popup Modal matching the design reference.
 * Delegates to the unified shared/js/contact-modal.js module
 * with prefill from session when available.
 * ------------------------------------------------------
 */

import {
  openContactModal as openSharedContactModal,
  closeContactModal as closeSharedContactModal,
  initContactModalListeners as initSharedContactListeners,
} from "../../../shared/js/contact-modal.js";
import { isSignedIn, loadUser } from "../core/session.js";

export async function openContactModal(customPrefill = {}) {
  let prefill = { ...customPrefill };

  if (isSignedIn() && (!prefill.email || !prefill.name)) {
    try {
      const user = await loadUser();
      if (user) {
        if (!prefill.email && user.email) prefill.email = user.email;
        if (!prefill.name && user.userName) prefill.name = user.userName;
      }
    } catch {}
  }

  openSharedContactModal(prefill);
}

export function closeContactModal() {
  closeSharedContactModal();
}

export function initContactModalListeners() {
  initSharedContactListeners();
}
