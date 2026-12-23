/**
 * shared/js/contact-modal.js
 * ------------------------------------------------------
 * Luxury Contact Us Popup Modal matching the site's gold/obsidian & cream theme.
 * Works seamlessly across site pages and auth pages (login, register).
 * - Full Dark & Light mode support (no muddy grey patches).
 * - Generous, airy luxury spacing (not cramped).
 * - Footer-style circular social icons for Instagram, Facebook, TikTok (NO YouTube).
 * - Multi-language support (en, ar, es) and RTL adaptation.
 * - Handles form submission to /api/SupportMessages.
 * ------------------------------------------------------
 */

import { getLanguage } from "./language.js";
import { apiFetch } from "./api-core.js";

const STRINGS = {
  en: {
    title: "Contact Us",
    subtitle: "Got questions or feedback? Drop us a message!",
    emailLabel: "Email",
    emailPlaceholder: "Enter a valid email address",
    nameLabel: "Name",
    namePlaceholder: "Enter your Name",
    messageLabel: "Your message",
    messagePlaceholder: "How can we help you? Write your message...",
    send: "SEND MESSAGE",
    sending: "Sending...",
    success: "Your message has been sent successfully. Our support team will get back to you shortly.",
    error: "Failed to send your message. Please try again.",
    close: "Close",
    validation: {
      nameRequired: "Please enter your name.",
      emailRequired: "Please enter your email address.",
      emailInvalid: "Please enter a valid email address.",
      messageRequired: "Please enter your message.",
    },
    followUs: "Follow MK Galácticos",
    phone: "Phone",
    location: "Our Location",
    worldwide: "Worldwide Delivery",
    supportBtn: "Need help? Contact Support",
  },
  ar: {
    title: "تواصل معنا",
    subtitle: "لديك استفسار أو مشكلة؟ أرسل لنا رسالتك وسنرد عليك فوراً!",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "أدخل بريدك الإلكتروني",
    nameLabel: "الاسم",
    namePlaceholder: "أدخل اسمك بالكامل",
    messageLabel: "رسالتك",
    messagePlaceholder: "كيف يمكننا مساعدتك؟ اكتب رسالتك هنا...",
    send: "إرسال الرسالة",
    sending: "جاري الإرسال...",
    success: "تم إرسال رسالتك بنجاح! سيتواصل معك فريق الدعم في أقرب وقت.",
    error: "تعذر إرسال الرسالة، يرجى المحاولة مرة أخرى.",
    close: "إغلاق",
    validation: {
      nameRequired: "يرجى إدخال الاسم.",
      emailRequired: "يرجى إدخال البريد الإلكتروني.",
      emailInvalid: "يرجى إدخال بريد إلكتروني صالح.",
      messageRequired: "يرجى كتابة نص الرسالة.",
    },
    followUs: "تابع MK GALÁCTICOS",
    phone: "الهاتف",
    location: "موقعنا",
    worldwide: "توصيل لجميع المحافظات والدول",
    supportBtn: "هل تواجه مشكلة؟ تواصل مع الدعم",
  },
  es: {
    title: "Contáctanos",
    subtitle: "¿Tienes preguntas o comentarios? ¡Envíanos un mensaje!",
    emailLabel: "Correo electrónico",
    emailPlaceholder: "Introduce un correo válido",
    nameLabel: "Nombre",
    namePlaceholder: "Introduce tu nombre",
    messageLabel: "Tu mensaje",
    messagePlaceholder: "¿Cómo podemos ayudarte? Escribe tu mensaje...",
    send: "ENVIAR MENSAJE",
    sending: "Enviando...",
    success: "Tu mensaje ha sido enviado con éxito. Nuestro equipo te contactará pronto.",
    error: "No se pudo enviar tu mensaje. Inténtalo de nuevo.",
    close: "Cerrar",
    validation: {
      nameRequired: "Por favor introduce tu nombre.",
      emailRequired: "Por favor introduce tu correo electrónico.",
      emailInvalid: "Por favor introduce un correo válido.",
      messageRequired: "Por favor introduce tu mensaje.",
    },
    followUs: "Sigue a MK Galácticos",
    phone: "Teléfono",
    location: "Nuestra Ubicación",
    worldwide: "Envíos a todo el mundo",
    supportBtn: "¿Necesitas ayuda? Contactar a soporte",
  },
};

const CONTACT_DEFAULTS = {
  phones: ["+20XXXXXXXXXX", "+20XXXXXXXXXX"],
  address: "Nasr City, Cairo, Egypt",
  socials: {
    instagram: "#",
    facebook: "https://facebook.com",
    telegram: "https://t.me",
  },
};

const ICONS = {
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
  pencil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>`,
  send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`,
  mapPin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>`,
  facebook: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>`,
  telegram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2L2 9.5l7 3 2 7 3.5-4 5 3.5 2-17z"></path><path d="M9.5 12.2l8.5-6.7-6.8 7.5-.2 3.5z"></path></svg>`,
};

let modalContainer = null;

function getInfo() {
  const currentLang = getLanguage() || "en";
  try {
    const rawSettings = localStorage.getItem("mk_website_settings");
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      const addr = parsed.contact?.address;
      const localizedAddress = (typeof addr === "object" && addr)
        ? (addr[currentLang] || addr.en || CONTACT_DEFAULTS.address)
        : (addr || CONTACT_DEFAULTS.address);

      return {
        phones: Array.isArray(parsed.contact?.phones) && parsed.contact.phones.length ? parsed.contact.phones : CONTACT_DEFAULTS.phones,
        address: localizedAddress,
        socials: { ...CONTACT_DEFAULTS.socials, ...(parsed.socials || {}) },
      };
    }

    const saved = localStorage.getItem("mk_contact_info");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...CONTACT_DEFAULTS,
        ...parsed,
        socials: { ...CONTACT_DEFAULTS.socials, ...(parsed.socials || {}) },
      };
    }
  } catch {}
  return CONTACT_DEFAULTS;
}

export function getSupportButtonText() {
  const lang = getLanguage() || "en";
  return (STRINGS[lang] || STRINGS.en).supportBtn;
}

function ensureStyles() {
  if (document.getElementById("mkContactModalStyles")) return;
  const style = document.createElement("style");
  style.id = "mkContactModalStyles";
  style.textContent = `
    .mk-contact-modal {
      position: fixed;
      inset: 0;
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      visibility: hidden;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease, visibility 0.25s ease;
      font-family: inherit;
    }
    .mk-contact-modal.is-open {
      visibility: visible;
      opacity: 1;
      pointer-events: auto;
    }
    .mk-contact-modal__backdrop {
      position: absolute;
      inset: 0;
      background: rgba(4, 4, 6, 0.82);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
    }
    .mk-contact-modal__wrap {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 680px;
      max-height: 92vh;
      overflow-y: auto;
      border-radius: 26px;
      transform: translateY(18px) scale(0.97);
      transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .mk-contact-modal.is-open .mk-contact-modal__wrap {
      transform: translateY(0) scale(1);
    }
    .mk-contact-modal__dialog {
      position: relative;
      background: #111115;
      background: linear-gradient(180deg, #17171d 0%, #0d0d10 100%);
      border: 1px solid rgba(242, 182, 50, 0.4);
      box-shadow: 0 28px 72px rgba(0, 0, 0, 0.85), 0 0 32px rgba(242, 182, 50, 0.08);
      border-radius: 26px;
      padding: 40px 44px 34px;
      color: #f5f1e8;
    }
    .mk-contact-modal__close {
      position: absolute;
      top: 20px;
      inset-inline-end: 20px;
      width: 38px;
      height: 38px;
      border: 0;
      background: rgba(255, 255, 255, 0.04);
      color: #c5a059;
      border-radius: 50%;
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
    }
    .mk-contact-modal__close:hover {
      background: rgba(242, 182, 50, 0.15);
      color: #ffffff;
      transform: scale(1.08);
    }
    .mk-contact-modal__close svg {
      width: 20px;
      height: 20px;
    }
    .mk-contact-modal__header {
      text-align: center;
      margin-bottom: 26px;
    }
    .mk-contact-modal__badge {
      display: inline-grid;
      place-items: center;
      width: 58px;
      height: 58px;
      border-radius: 50%;
      border: 1.5px solid #f2b632;
      background: rgba(242, 182, 50, 0.09);
      color: #f2b632;
      margin-bottom: 14px;
      box-shadow: 0 0 20px rgba(242, 182, 50, 0.22);
    }
    .mk-contact-modal__badge svg {
      width: 26px;
      height: 26px;
    }
    .mk-contact-modal__title {
      font-size: 28px;
      font-weight: 800;
      color: #f2b632;
      letter-spacing: -0.3px;
      margin: 0;
      line-height: 1.25;
    }
    .mk-contact-modal__subtitle {
      font-size: 14.5px;
      color: #a8a49c;
      margin-top: 8px;
      margin-bottom: 0;
      line-height: 1.5;
    }
    .mk-contact-modal__form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .mk-contact-modal__row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
    }
    .mk-contact-modal__field {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .mk-contact-modal__field label {
      font-size: 13px;
      font-weight: 700;
      color: #e2ddd5;
    }
    .mk-contact-modal__control {
      position: relative;
      display: flex;
      align-items: center;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(242, 182, 50, 0.32);
      border-radius: 14px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
    }
    .mk-contact-modal__control:focus-within {
      border-color: #f2b632;
      background: rgba(255, 255, 255, 0.06);
      box-shadow: 0 0 0 3px rgba(242, 182, 50, 0.18);
    }
    .mk-contact-modal__control.has-error {
      border-color: #ff5c5c !important;
      box-shadow: 0 0 0 2px rgba(255, 92, 92, 0.2) !important;
    }
    .mk-contact-modal__field-icon {
      position: absolute;
      inset-inline-start: 16px;
      display: grid;
      place-items: center;
      color: rgba(242, 182, 50, 0.85);
      pointer-events: none;
    }
    .mk-contact-modal__field-icon svg {
      width: 18px;
      height: 18px;
    }
    .mk-contact-modal__control input,
    .mk-contact-modal__control textarea {
      width: 100%;
      border: 0;
      background: transparent;
      color: #ffffff;
      font-size: 14px;
      font-family: inherit;
      outline: none;
      box-sizing: border-box;
    }
    .mk-contact-modal__control input {
      padding: 13px 16px;
      padding-inline-start: 46px;
      height: 48px;
    }
    .mk-contact-modal__control--textarea {
      align-items: flex-start;
    }
    .mk-contact-modal__control--textarea .mk-contact-modal__field-icon {
      top: 15px;
    }
    .mk-contact-modal__control textarea {
      padding: 14px 16px;
      padding-inline-start: 46px;
      resize: vertical;
      min-height: 110px;
      line-height: 1.5;
    }
    .mk-contact-modal__control input::placeholder,
    .mk-contact-modal__control textarea::placeholder {
      color: #7a766e;
      font-size: 13.5px;
    }
    .mk-contact-modal__error {
      min-height: 16px;
      font-size: 12px;
      color: #ff5c5c;
      line-height: 1.25;
    }
    .mk-contact-modal__status {
      display: none;
      padding: 10px 14px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.4;
      margin-bottom: 8px;
    }
    .mk-contact-modal__status--success {
      display: block;
      background: rgba(88, 214, 141, 0.12);
      border: 1px solid rgba(88, 214, 141, 0.45);
      color: #58d68d;
    }
    .mk-contact-modal__status--error {
      display: block;
      background: rgba(255, 92, 92, 0.12);
      border: 1px solid rgba(255, 92, 92, 0.45);
      color: #ff5c5c;
    }
    .mk-contact-modal__btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      min-height: 50px;
      background: linear-gradient(180deg, #f8cd63 0%, #f2b632 100%);
      color: #161205;
      font-weight: 800;
      font-size: 15px;
      letter-spacing: 0.6px;
      border: 0;
      border-radius: 14px;
      cursor: pointer;
      margin-top: 4px;
      transition: transform 0.15s ease, filter 0.15s ease, box-shadow 0.15s ease;
      box-shadow: 0 4px 20px rgba(242, 182, 50, 0.32);
    }
    .mk-contact-modal__btn:hover {
      filter: brightness(1.05);
      box-shadow: 0 6px 26px rgba(242, 182, 50, 0.45);
      transform: translateY(-1px);
    }
    .mk-contact-modal__btn:active {
      transform: translateY(1px);
    }
    .mk-contact-modal__btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
      transform: none;
      filter: grayscale(0.4);
    }
    .mk-contact-modal__btn svg {
      width: 18px;
      height: 18px;
    }
    /* Bottom Info Card */
    .mk-contact-modal__card {
      margin-top: 28px;
      padding: 22px 24px;
      border: 1px solid rgba(242, 182, 50, 0.22);
      border-radius: 20px;
      background: rgba(255, 255, 255, 0.025);
      display: grid;
      grid-template-columns: 1.15fr 1fr 1.15fr;
      gap: 18px;
      align-items: stretch;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
    }
    .mk-contact-modal__card-col {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .mk-contact-modal__card-col:not(:last-child) {
      border-inline-end: 1px solid rgba(255, 255, 255, 0.08);
      padding-inline-end: 16px;
    }
    .mk-contact-modal__card-head {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .mk-contact-modal__card-icon {
      display: inline-grid;
      place-items: center;
      width: 20px;
      height: 20px;
      color: #f2b632;
    }
    .mk-contact-modal__card-icon svg {
      width: 18px;
      height: 18px;
    }
    .mk-contact-modal__card-label {
      font-size: 11.5px;
      font-weight: 800;
      color: #f2b632;
      letter-spacing: 0.6px;
      text-transform: uppercase;
    }
    .mk-contact-modal__socials {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .mk-contact-social-btn {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: transparent;
      color: #a8a49c;
      transition: color 0.18s ease, border-color 0.18s ease, background 0.18s ease, transform 0.18s ease;
      text-decoration: none;
    }
    .mk-contact-social-btn:hover {
      border-color: #f2b632;
      color: #f2b632;
      background: rgba(242, 182, 50, 0.1);
      transform: translateY(-2px);
    }
    .mk-contact-social-btn svg {
      width: 17px;
      height: 17px;
    }
    .mk-contact-modal__phones {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .mk-contact-phone-link {
      font-size: 13px;
      color: #f5f1e8;
      font-weight: 600;
      text-decoration: none;
      letter-spacing: 0.3px;
      transition: color 0.15s ease;
    }
    .mk-contact-phone-link:hover {
      color: #f2b632;
      text-decoration: underline;
    }
    .mk-contact-modal__location {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .mk-contact-loc-main {
      font-size: 13px;
      font-weight: 700;
      color: #f5f1e8;
      line-height: 1.4;
    }
    .mk-contact-loc-sub {
      font-size: 11.5px;
      color: #9f9b93;
    }

    /* ================= LIGHT THEME ================= */
    [data-theme="light"] .mk-contact-modal__dialog,
    .mk-contact-modal--light .mk-contact-modal__dialog {
      background: linear-gradient(180deg, #ffffff 0%, #faf8f5 100%);
      border: 1px solid rgba(234, 170, 0, 0.45);
      box-shadow: 0 28px 72px rgba(58, 15, 52, 0.16), 0 0 28px rgba(234, 170, 0, 0.12);
      color: #3a0f34;
    }
    [data-theme="light"] .mk-contact-modal__close,
    .mk-contact-modal--light .mk-contact-modal__close {
      background: rgba(58, 15, 52, 0.05);
      color: #724b6c;
    }
    [data-theme="light"] .mk-contact-modal__close:hover,
    .mk-contact-modal--light .mk-contact-modal__close:hover {
      background: rgba(234, 170, 0, 0.14);
      color: #3a0f34;
    }
    [data-theme="light"] .mk-contact-modal__badge,
    .mk-contact-modal--light .mk-contact-modal__badge {
      background: rgba(234, 170, 0, 0.12);
      border-color: #b58100;
      color: #b58100;
      box-shadow: 0 0 18px rgba(234, 170, 0, 0.2);
    }
    [data-theme="light"] .mk-contact-modal__title,
    .mk-contact-modal--light .mk-contact-modal__title {
      color: #b58100;
    }
    [data-theme="light"] .mk-contact-modal__subtitle,
    .mk-contact-modal--light .mk-contact-modal__subtitle {
      color: #63365c;
    }
    [data-theme="light"] .mk-contact-modal__field label,
    .mk-contact-modal--light .mk-contact-modal__field label {
      color: #3a0f34;
    }
    [data-theme="light"] .mk-contact-modal__control,
    .mk-contact-modal--light .mk-contact-modal__control {
      background: #ffffff;
      border: 1px solid rgba(58, 15, 52, 0.16);
    }
    [data-theme="light"] .mk-contact-modal__control:focus-within,
    .mk-contact-modal--light .mk-contact-modal__control:focus-within {
      border-color: #b58100;
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(234, 170, 0, 0.18);
    }
    [data-theme="light"] .mk-contact-modal__control input,
    [data-theme="light"] .mk-contact-modal__control textarea,
    .mk-contact-modal--light .mk-contact-modal__control input,
    .mk-contact-modal--light .mk-contact-modal__control textarea {
      color: #2b0b27;
    }
    [data-theme="light"] .mk-contact-modal__control input::placeholder,
    [data-theme="light"] .mk-contact-modal__control textarea::placeholder,
    .mk-contact-modal--light .mk-contact-modal__control input::placeholder,
    .mk-contact-modal--light .mk-contact-modal__control textarea::placeholder {
      color: #958091;
    }
    [data-theme="light"] .mk-contact-modal__card,
    .mk-contact-modal--light .mk-contact-modal__card {
      background: #fbf9f5;
      border: 1px solid rgba(234, 170, 0, 0.28);
      box-shadow: 0 4px 18px rgba(58, 15, 52, 0.04);
    }
    [data-theme="light"] .mk-contact-modal__card-col:not(:last-child),
    .mk-contact-modal--light .mk-contact-modal__card-col:not(:last-child) {
      border-inline-end-color: rgba(58, 15, 52, 0.1);
    }
    [data-theme="light"] .mk-contact-modal__card-label,
    .mk-contact-modal--light .mk-contact-modal__card-label,
    [data-theme="light"] .mk-contact-modal__card-icon,
    .mk-contact-modal--light .mk-contact-modal__card-icon {
      color: #b58100;
    }
    [data-theme="light"] .mk-contact-social-btn,
    .mk-contact-modal--light .mk-contact-social-btn {
      border-color: rgba(58, 15, 52, 0.18);
      color: #63365c;
      background: #ffffff;
    }
    [data-theme="light"] .mk-contact-social-btn:hover,
    .mk-contact-modal--light .mk-contact-social-btn:hover {
      border-color: #b58100;
      color: #b58100;
      background: rgba(234, 170, 0, 0.12);
    }
    [data-theme="light"] .mk-contact-phone-link,
    .mk-contact-modal--light .mk-contact-phone-link {
      color: #2b0b27;
    }
    [data-theme="light"] .mk-contact-phone-link:hover,
    .mk-contact-modal--light .mk-contact-phone-link:hover {
      color: #b58100;
    }
    [data-theme="light"] .mk-contact-loc-main,
    .mk-contact-modal--light .mk-contact-loc-main {
      color: #2b0b27;
    }
    [data-theme="light"] .mk-contact-loc-sub,
    .mk-contact-modal--light .mk-contact-loc-sub {
      color: #724b6c;
    }

    /* Responsive */
    @media (max-width: 640px) {
      .mk-contact-modal {
        padding: 12px;
      }
      .mk-contact-modal__dialog {
        padding: 26px 20px;
        border-radius: 20px;
      }
      .mk-contact-modal__row {
        grid-template-columns: 1fr;
        gap: 14px;
      }
      .mk-contact-modal__card {
        grid-template-columns: 1fr;
        gap: 16px;
        padding: 18px 16px;
      }
      .mk-contact-modal__card-col:not(:last-child) {
        border-inline-end: 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        padding-bottom: 14px;
        padding-inline-end: 0;
      }
      [data-theme="light"] .mk-contact-modal__card-col:not(:last-child),
      .mk-contact-modal--light .mk-contact-modal__card-col:not(:last-child) {
        border-bottom-color: rgba(58, 15, 52, 0.1);
      }
    }
  `;
  document.head.appendChild(style);
}

function renderHtml(lang, isLight, info) {
  const dict = STRINGS[lang] || STRINGS.en;
  const isRtl = lang === "ar";

  return `
    <div class="mk-contact-modal__backdrop" data-close-mk-contact></div>
    <div class="mk-contact-modal__wrap" role="dialog" aria-modal="true" aria-labelledby="mkContactModalTitle" dir="${isRtl ? "rtl" : "ltr"}">
      <div class="mk-contact-modal__dialog">
        <button type="button" class="mk-contact-modal__close" data-close-mk-contact aria-label="${dict.close}">
          ${ICONS.x}
        </button>

        <div class="mk-contact-modal__header">
          <div class="mk-contact-modal__badge">
            ${ICONS.mail}
          </div>
          <h2 class="mk-contact-modal__title" id="mkContactModalTitle">${dict.title}</h2>
          <p class="mk-contact-modal__subtitle">${dict.subtitle}</p>
        </div>

        <div class="mk-contact-modal__status" id="mkContactStatus"></div>

        <form class="mk-contact-modal__form" id="mkContactForm" novalidate>
          <div class="mk-contact-modal__row">
            <div class="mk-contact-modal__field">
              <label for="mkContactEmail">${dict.emailLabel}</label>
              <div class="mk-contact-modal__control" id="mkControlEmail">
                <span class="mk-contact-modal__field-icon">${ICONS.mail}</span>
                <input
                  type="email"
                  id="mkContactEmail"
                  name="email"
                  required
                  autocomplete="email"
                  placeholder="${dict.emailPlaceholder}"
                />
              </div>
              <span class="mk-contact-modal__error" id="mkErrorEmail"></span>
            </div>

            <div class="mk-contact-modal__field">
              <label for="mkContactName">${dict.nameLabel}</label>
              <div class="mk-contact-modal__control" id="mkControlName">
                <span class="mk-contact-modal__field-icon">${ICONS.user}</span>
                <input
                  type="text"
                  id="mkContactName"
                  name="name"
                  required
                  autocomplete="name"
                  placeholder="${dict.namePlaceholder}"
                />
              </div>
              <span class="mk-contact-modal__error" id="mkErrorName"></span>
            </div>
          </div>

          <div class="mk-contact-modal__field">
            <label for="mkContactMessage">${dict.messageLabel}</label>
            <div class="mk-contact-modal__control mk-contact-modal__control--textarea" id="mkControlMessage">
              <span class="mk-contact-modal__field-icon">${ICONS.pencil}</span>
              <textarea
                id="mkContactMessage"
                name="message"
                rows="4"
                required
                placeholder="${dict.messagePlaceholder}"
              ></textarea>
            </div>
            <span class="mk-contact-modal__error" id="mkErrorMessage"></span>
          </div>

          <button type="submit" class="mk-contact-modal__btn" id="mkContactSubmit">
            ${ICONS.send}
            <span id="mkContactSubmitText">${dict.send}</span>
          </button>
        </form>

        <div class="mk-contact-modal__card">
          <div class="mk-contact-modal__card-col">
            <div class="mk-contact-modal__card-head">
              <span class="mk-contact-modal__card-icon">${ICONS.globe}</span>
              <span class="mk-contact-modal__card-label">${dict.followUs}</span>
            </div>
            <div class="mk-contact-modal__socials">
              <a href="${info.socials.instagram}" target="_blank" rel="noopener" class="mk-contact-social-btn" aria-label="Instagram">
                ${ICONS.instagram}
              </a>
              <a href="${info.socials.facebook}" target="_blank" rel="noopener" class="mk-contact-social-btn" aria-label="Facebook">
                ${ICONS.facebook}
              </a>
              <a href="${info.socials.telegram || 'https://t.me'}" target="_blank" rel="noopener" class="mk-contact-social-btn" aria-label="Telegram">
                ${ICONS.telegram}
              </a>
            </div>
          </div>

          <div class="mk-contact-modal__card-col">
            <div class="mk-contact-modal__card-head">
              <span class="mk-contact-modal__card-icon">${ICONS.phone}</span>
              <span class="mk-contact-modal__card-label">${dict.phone}</span>
            </div>
            <div class="mk-contact-modal__phones">
              ${info.phones.map((p) => `<a href="tel:${p}" class="mk-contact-phone-link">${p}</a>`).join("")}
            </div>
          </div>

          <div class="mk-contact-modal__card-col">
            <div class="mk-contact-modal__card-head">
              <span class="mk-contact-modal__card-icon">${ICONS.mapPin}</span>
              <span class="mk-contact-modal__card-label">${dict.location}</span>
            </div>
            <div class="mk-contact-modal__location">
              <span class="mk-contact-loc-main">${info.address}</span>
              <span class="mk-contact-loc-sub">${dict.worldwide}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function ensureContactModal() {
  ensureStyles();
  if (modalContainer && document.body.contains(modalContainer)) return modalContainer;

  modalContainer = document.createElement("div");
  modalContainer.className = "mk-contact-modal";
  modalContainer.id = "mkContactModal";
  modalContainer.setAttribute("aria-hidden", "true");
  document.body.appendChild(modalContainer);

  return modalContainer;
}

export function openContactModal(prefill = {}) {
  const modal = ensureContactModal();
  const lang = getLanguage() || "en";
  const isLight =
    document.documentElement.getAttribute("data-theme") === "light" ||
    document.body.getAttribute("data-theme") === "light" ||
    localStorage.getItem("theme") === "light";

  if (isLight) {
    modal.classList.add("mk-contact-modal--light");
  } else {
    modal.classList.remove("mk-contact-modal--light");
  }

  const info = getInfo();
  modal.innerHTML = renderHtml(lang, isLight, info);
  bindEvents(modal, lang, prefill);

  modal.setAttribute("aria-hidden", "false");
  modal.classList.add("is-open");
  document.body.classList.add("modal-open");

  // Focus appropriate field
  setTimeout(() => {
    const emailInput = modal.querySelector("#mkContactEmail");
    const nameInput = modal.querySelector("#mkContactName");
    const msgInput = modal.querySelector("#mkContactMessage");
    if (prefill.email && emailInput) emailInput.value = prefill.email;
    if (prefill.name && nameInput) nameInput.value = prefill.name;
    if (prefill.message && msgInput) msgInput.value = prefill.message;

    if (!emailInput.value) emailInput.focus();
    else if (!nameInput.value) nameInput.focus();
    else msgInput.focus();
  }, 100);
}

export function closeContactModal() {
  if (!modalContainer) return;
  modalContainer.setAttribute("aria-hidden", "true");
  modalContainer.classList.remove("is-open");
  document.body.classList.remove("modal-open");
}

function bindEvents(modal, lang, prefill) {
  const dict = STRINGS[lang] || STRINGS.en;

  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-mk-contact]")) {
      e.preventDefault();
      closeContactModal();
    }
  });

  const form = modal.querySelector("#mkContactForm");
  const emailInput = modal.querySelector("#mkContactEmail");
  const nameInput = modal.querySelector("#mkContactName");
  const msgInput = modal.querySelector("#mkContactMessage");
  const submitBtn = modal.querySelector("#mkContactSubmit");
  const submitText = modal.querySelector("#mkContactSubmitText");
  const statusBox = modal.querySelector("#mkContactStatus");

  const errEmail = modal.querySelector("#mkErrorEmail");
  const errName = modal.querySelector("#mkErrorName");
  const errMsg = modal.querySelector("#mkErrorMessage");

  const ctrlEmail = modal.querySelector("#mkControlEmail");
  const ctrlName = modal.querySelector("#mkControlName");
  const ctrlMsg = modal.querySelector("#mkControlMessage");

  [emailInput, nameInput, msgInput].forEach((input) => {
    input.addEventListener("input", () => {
      input.closest(".mk-contact-modal__control")?.classList.remove("has-error");
      if (input === emailInput) errEmail.textContent = "";
      if (input === nameInput) errName.textContent = "";
      if (input === msgInput) errMsg.textContent = "";
      statusBox.className = "mk-contact-modal__status";
      statusBox.textContent = "";
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = (emailInput.value || "").trim();
    const name = (nameInput.value || "").trim();
    const message = (msgInput.value || "").trim();

    let hasErrors = false;

    if (!email) {
      errEmail.textContent = dict.validation.emailRequired;
      ctrlEmail.classList.add("has-error");
      hasErrors = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errEmail.textContent = dict.validation.emailInvalid;
      ctrlEmail.classList.add("has-error");
      hasErrors = true;
    }

    if (!name) {
      errName.textContent = dict.validation.nameRequired;
      ctrlName.classList.add("has-error");
      hasErrors = true;
    }

    if (!message) {
      errMsg.textContent = dict.validation.messageRequired;
      ctrlMsg.classList.add("has-error");
      hasErrors = true;
    }

    if (hasErrors) return;

    submitBtn.disabled = true;
    submitText.textContent = dict.sending;
    statusBox.className = "mk-contact-modal__status";
    statusBox.textContent = "";

    try {
      const res = await apiFetch("/api/SupportMessages", {
        method: "POST",
        body: { name, email, message },
      });

      if (res.ok || res.status === 200) {
        statusBox.className = "mk-contact-modal__status mk-contact-modal__status--success";
        statusBox.textContent = res.data?.message || dict.success;
        form.reset();
        setTimeout(() => {
          closeContactModal();
        }, 1600);
      } else {
        const errorText = res.data?.message || res.data?.errors?.[0] || dict.error;
        statusBox.className = "mk-contact-modal__status mk-contact-modal__status--error";
        statusBox.textContent = errorText;
      }
    } catch (err) {
      statusBox.className = "mk-contact-modal__status mk-contact-modal__status--error";
      statusBox.textContent = dict.error;
    } finally {
      submitBtn.disabled = false;
      submitText.textContent = dict.send;
    }
  });
}

// Global click listeners for any link with data-open-contact or href="#contact"
export function initContactModalListeners() {
  ensureStyles();

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a, button");
    if (!link) return;

    const href = link.getAttribute("href") || "";
    const isContactLink =
      link.hasAttribute("data-open-contact") ||
      href === "#contact" ||
      href.endsWith("contact.html") ||
      href.includes("pages/contact.html");

    if (isContactLink) {
      e.preventDefault();
      openContactModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalContainer && modalContainer.classList.contains("is-open")) {
      closeContactModal();
    }
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("contact") === "1" || window.location.hash === "#contact") {
    setTimeout(openContactModal, 300);
  }
}
