/**
 * auth/js/lang-switch.js
 * ------------------------------------------------------
 * Complete Language & Internationalization Driver for Auth Pages.
 * - Supports English (en), Arabic (ar - RTL), and Spanish (es).
 * - Updates the Accept-Language header for API calls.
 * - Fully translates the UI (headings, labels, placeholders, buttons, features, links).
 * - Adjusts page direction (dir="rtl" / "ltr") seamlessly.
 * ------------------------------------------------------
 */

import { SUPPORTED_LANGUAGES, getLanguage, setLanguage } from "../../shared/js/language.js";

const switchEl = document.getElementById("langSwitch");
const toggleBtn = document.getElementById("langSwitchToggle");
const menuEl = document.getElementById("langSwitchMenu");
const flagImg = document.getElementById("langSwitchFlag");
const codeLabel = document.getElementById("langSwitchCode");

const DICT = {
  en: {
    dir: "ltr",
    features: [
      { title: "Premium Quality", desc: "Top materials" },
      { title: "Exclusive Designs", desc: "Unique & limited" },
      { title: "Made for Fans", desc: "By fans, for fans" },
    ],
    login: {
      heading: `Welcome to <span>MK Galácticos</span>`,
      subtitle: "Sign in to continue to your account",
      google: "Continue with Google",
      or: "OR",
      emailLabel: "Email",
      emailPlaceholder: "Enter your email",
      passLabel: "Password",
      passPlaceholder: "Enter your password",
      remember: "Remember me",
      forgot: "Forgot password?",
      submit: "Login",
      submitting: "Logging in...",
      switchText: `Don't have an account? <a href="register.html">Sign up here →</a>`,
    },
    register: {
      heading: `Create <span>Account</span>`,
      subtitle: "Join the MK Galácticos community",
      firstNameLabel: "First Name",
      firstNamePlaceholder: "Enter your first name",
      lastNameLabel: "Last Name",
      lastNamePlaceholder: "Enter your last name",
      emailLabel: "Email",
      emailPlaceholder: "Enter your email address",
      passLabel: "Password",
      passPlaceholder: "Create a password",
      confirmPassLabel: "Confirm Password",
      confirmPassPlaceholder: "Confirm your password",
      termsText: `I agree to the <button type="button" id="openTerms">Terms &amp; Conditions</button> and <button type="button" id="openPrivacy">Privacy Policy</button>`,
      submit: "Create Account",
      submitting: "Creating account...",
      google: "Sign up with Google",
      switchText: `Already have an account? <a href="login.html">Login here →</a>`,
    },
    confirmEmail: {
      heading: "Verify Your Email",
      subtitlePrefix: "We sent a 6-digit verification code to",
      editBtn: "Edit",
      submit: "Confirm Email",
      submitting: "Confirming...",
      resendPrompt: "Didn't receive the code?",
      resendBtn: "Resend",
    },
    editEmail: {
      heading: "Edit Your Email",
      subtitle: "Enter the correct email address below",
      label: "New Email Address",
      placeholder: "Enter new email address",
      submit: "Update Email",
      submitting: "Updating...",
      cancel: "Cancel",
    },
    forgotPassword: {
      step1Badge: "Step 1 of 3",
      step1Heading: "Request Reset Link",
      step1Subtitle: "Enter the email address associated with your account and we'll send you a code.",
      emailLabel: "Email Address",
      emailPlaceholder: "Enter your email address",
      sendBtn: "Send Reset Link",
      backToLogin: "Back to login",
      step2Badge: "Step 2 of 3",
      step2Heading: "Enter Verification Code",
      step2SubtitlePrefix: "We sent a 6-digit code to",
      verifyBtn: "Verify Code",
      resendText: "Didn't receive code?",
      resendBtn: "Resend",
      step3Badge: "Step 3 of 3",
      step3Heading: "Set New Password",
      step3Subtitle: "Must be at least 6 characters",
      newPassLabel: "New Password",
      newPassPlaceholder: "Enter new password",
      confirmPassLabel: "Confirm Password",
      confirmPassPlaceholder: "Re-enter new password",
      resetBtn: "Reset Password",
      timelineRequest: "Request",
      timelineOtp: "Reset Link",
      timelinePass: "New Password",
    },
  },

  ar: {
    dir: "rtl",
    features: [
      { title: "جودة فائقة", desc: "أفضل الخامات والمواد" },
      { title: "تصاميم حصرية", desc: "فريدة ومحدودة الإصدار" },
      { title: "صُنعت للجماهير", desc: "من المشجعين للجماهير" },
    ],
    login: {
      heading: `مرحباً بك في <span>MK Galácticos</span>`,
      subtitle: "سجّل الدخول للمتابعة إلى حسابك",
      google: "المتابعة باستخدام Google",
      or: "أو",
      emailLabel: "البريد الإلكتروني",
      emailPlaceholder: "أدخل بريدك الإلكتروني",
      passLabel: "كلمة المرور",
      passPlaceholder: "أدخل كلمة المرور",
      remember: "تذكرني",
      forgot: "نسيت كلمة المرور؟",
      submit: "تسجيل الدخول",
      submitting: "جاري تسجيل الدخول...",
      switchText: `ليس لديك حساب؟ <a href="register.html">سجّل الآن ←</a>`,
    },
    register: {
      heading: `إنشاء <span>حساب جديد</span>`,
      subtitle: "انضم إلى عائلة مجتمع MK Galácticos",
      firstNameLabel: "الاسم الأول",
      firstNamePlaceholder: "أدخل اسمك الأول",
      lastNameLabel: "اسم العائلة",
      lastNamePlaceholder: "أدخل اسم العائلة",
      emailLabel: "البريد الإلكتروني",
      emailPlaceholder: "أدخل بريدك الإلكتروني",
      passLabel: "كلمة المرور",
      passPlaceholder: "أنشئ كلمة مرور (6 أحرف على الأقل)",
      confirmPassLabel: "تأكيد كلمة المرور",
      confirmPassPlaceholder: "أعد إدخال كلمة المرور",
      termsText: `أوافق على <button type="button" id="openTerms">الشروط والأحكام</button> و <button type="button" id="openPrivacy">سياسة الخصوصية</button>`,
      submit: "إنشاء الحساب",
      submitting: "جاري إنشاء الحساب...",
      google: "التسجيل باستخدام Google",
      switchText: `لديك حساب بالفعل؟ <a href="login.html">سجّل دخولك هنا ←</a>`,
    },
    confirmEmail: {
      heading: "تأكيد البريد الإلكتروني",
      subtitlePrefix: "أرسلنا رمز تأكيد مكون من 6 أرقام إلى",
      editBtn: "تعديل",
      submit: "تأكيد البريد الإلكتروني",
      submitting: "جاري التأكيد...",
      resendPrompt: "لم يصلك الرمز؟",
      resendBtn: "إعادة الإرسال",
    },
    editEmail: {
      heading: "تعديل بريدك الإلكتروني",
      subtitle: "أدخل البريد الإلكتروني الجديد بالأسفل",
      label: "البريد الإلكتروني الجديد",
      placeholder: "أدخل البريد الإلكتروني الجديد",
      submit: "تحديث البريد",
      submitting: "جاري التحديث...",
      cancel: "إلغاء",
    },
    forgotPassword: {
      step1Badge: "الخطوة 1 من 3",
      step1Heading: "طلب رابط الاستعادة",
      step1Subtitle: "أدخل بريدك الإلكتروني المسجل وسنرسل لك رمز التأكيد.",
      emailLabel: "البريد الإلكتروني",
      emailPlaceholder: "أدخل بريدك الإلكتروني",
      sendBtn: "إرسال رمز التأكيد",
      backToLogin: "العودة لتسجيل الدخول",
      step2Badge: "الخطوة 2 من 3",
      step2Heading: "أدخل رمز التأكيد",
      step2SubtitlePrefix: "أرسلنا رمزاً مكوناً من 6 أرقام إلى",
      verifyBtn: "تأكيد الرمز",
      resendText: "لم يصلك الرمز؟",
      resendBtn: "إعادة الإرسال",
      step3Badge: "الخطوة 3 من 3",
      step3Heading: "تعيين كلمة مرور جديدة",
      step3Subtitle: "يجب ألا تقل كلمة المرور عن 6 أحرف",
      newPassLabel: "كلمة المرور الجديدة",
      newPassPlaceholder: "أدخل كلمة المرور الجديدة",
      confirmPassLabel: "تأكيد كلمة المرور",
      confirmPassPlaceholder: "أعد إدخال كلمة المرور الجديدة",
      resetBtn: "حفظ كلمة المرور",
      timelineRequest: "طلب الرمز",
      timelineOtp: "رمز التأكيد",
      timelinePass: "كلمة مرور جديدة",
    },
  },

  es: {
    dir: "ltr",
    features: [
      { title: "Máxima Calidad", desc: "Los mejores materiales" },
      { title: "Diseños Exclusivos", desc: "Únicos y limitados" },
      { title: "Hecho para Fans", desc: "De fans, para fans" },
    ],
    login: {
      heading: `Bienvenido a <span>MK Galácticos</span>`,
      subtitle: "Inicia sesión para continuar en tu cuenta",
      google: "Continuar con Google",
      or: "O",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "Introduce tu correo",
      passLabel: "Contraseña",
      passPlaceholder: "Introduce tu contraseña",
      remember: "Recuérdame",
      forgot: "¿Olvidaste tu contraseña?",
      submit: "Iniciar Sesión",
      submitting: "Iniciando sesión...",
      switchText: `¿No tienes una cuenta? <a href="register.html">Regístrate aquí →</a>`,
    },
    register: {
      heading: `Crear <span>Cuenta</span>`,
      subtitle: "Únete a la comunidad MK Galácticos",
      firstNameLabel: "Nombre",
      firstNamePlaceholder: "Introduce tu nombre",
      lastNameLabel: "Apellidos",
      lastNamePlaceholder: "Introduce tus apellidos",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "Introduce tu correo",
      passLabel: "Contraseña",
      passPlaceholder: "Crea una contraseña",
      confirmPassLabel: "Confirmar Contraseña",
      confirmPassPlaceholder: "Confirma tu contraseña",
      termsText: `Acepto los <button type="button" id="openTerms">Términos y Condiciones</button> y la <button type="button" id="openPrivacy">Política de Privacidad</button>`,
      submit: "Crear Cuenta",
      submitting: "Creando cuenta...",
      google: "Registrarse con Google",
      switchText: `¿Ya tienes cuenta? <a href="login.html">Inicia sesión aquí →</a>`,
    },
    confirmEmail: {
      heading: "Verifica tu Correo",
      subtitlePrefix: "Hemos enviado un código de 6 dígitos a",
      editBtn: "Editar",
      submit: "Confirmar Correo",
      submitting: "Confirmando...",
      resendPrompt: "¿No recibiste el código?",
      resendBtn: "Reenviar",
    },
    editEmail: {
      heading: "Editar tu Correo",
      subtitle: "Introduce el correo electrónico correcto abajo",
      label: "Nuevo Correo Electrónico",
      placeholder: "Introduce nuevo correo",
      submit: "Actualizar Correo",
      submitting: "Actualizando...",
      cancel: "Cancelar",
    },
    forgotPassword: {
      step1Badge: "Paso 1 de 3",
      step1Heading: "Solicitar Enlace",
      step1Subtitle: "Introduce el correo de tu cuenta y te enviaremos un código.",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "Introduce tu correo",
      sendBtn: "Enviar Enlace",
      backToLogin: "Volver a iniciar sesión",
      step2Badge: "Paso 2 de 3",
      step2Heading: "Código de Verificación",
      step2SubtitlePrefix: "Hemos enviado un código a",
      verifyBtn: "Verificar Código",
      resendText: "¿No recibiste el código?",
      resendBtn: "Reenviar",
      step3Badge: "Paso 3 de 3",
      step3Heading: "Nueva Contraseña",
      step3Subtitle: "Debe tener al menos 6 caracteres",
      newPassLabel: "Nueva Contraseña",
      newPassPlaceholder: "Introduce nueva contraseña",
      confirmPassLabel: "Confirmar Contraseña",
      confirmPassPlaceholder: "Confirma la contraseña",
      resetBtn: "Restablecer Contraseña",
      timelineRequest: "Solicitar",
      timelineOtp: "Código",
      timelinePass: "Contraseña",
    },
  },
};

function flagPath(code) {
  return `../assets/images/${code}.png`;
}

function syncToggleDisplay() {
  const current = getLanguage();
  const lang = SUPPORTED_LANGUAGES.find((l) => l.code === current) || SUPPORTED_LANGUAGES[0];
  if (flagImg) {
    flagImg.src = flagPath(lang.code);
    flagImg.alt = `${lang.label} flag`;
  }
  if (codeLabel) {
    codeLabel.textContent = lang.code.toUpperCase();
  }
}

export function translateAuthPage(langCode) {
  const code = DICT[langCode] ? langCode : "en";
  const dict = DICT[code];

  // Set html attributes
  document.documentElement.lang = code;
  document.documentElement.dir = dict.dir;

  // Translate brand features
  const featureEls = document.querySelectorAll(".auth-feature");
  if (featureEls.length === 3 && dict.features) {
    dict.features.forEach((feat, i) => {
      const strong = featureEls[i].querySelector("strong");
      const span = featureEls[i].querySelector("span");
      if (strong) strong.textContent = feat.title;
      if (span) span.textContent = feat.desc;
    });
  }

  // Translate Login View
  const loginHeading = document.querySelector("#loginView .auth-panel__heading");
  if (loginHeading) loginHeading.innerHTML = dict.login.heading;

  const loginSub = document.querySelector("#loginView .auth-panel__subtitle");
  if (loginSub) loginSub.textContent = dict.login.subtitle;

  const googleLoginBtn = document.getElementById("googleLoginBtn");
  if (googleLoginBtn) {
    const svg = googleLoginBtn.querySelector("svg");
    googleLoginBtn.innerHTML = "";
    if (svg) googleLoginBtn.appendChild(svg);
    googleLoginBtn.append(" " + dict.login.google);
  }

  const dividers = document.querySelectorAll(".auth-divider");
  dividers.forEach((d) => (d.textContent = dict.login.or));

  const emailLabel = document.querySelector('label[for="email"]');
  if (emailLabel) emailLabel.textContent = dict.login.emailLabel;
  const emailInput = document.getElementById("email");
  if (emailInput) emailInput.placeholder = dict.login.emailPlaceholder;

  const passLabel = document.querySelector('label[for="password"]');
  if (passLabel) passLabel.textContent = dict.login.passLabel;
  const passInput = document.getElementById("password");
  if (passInput) passInput.placeholder = dict.login.passPlaceholder;

  const rememberLabel = document.querySelector(".auth-remember");
  if (rememberLabel) {
    const chk = rememberLabel.querySelector('input[type="checkbox"]');
    rememberLabel.innerHTML = "";
    if (chk) rememberLabel.appendChild(chk);
    rememberLabel.append(" " + dict.login.remember);
  }

  const forgotLink = document.getElementById("forgotPasswordLink");
  if (forgotLink) forgotLink.textContent = dict.login.forgot;

  const loginSubmitLabel = document.getElementById("loginSubmitLabel");
  if (loginSubmitLabel) loginSubmitLabel.textContent = dict.login.submit;

  const loginSwitch = document.querySelector("#loginView .auth-switch");
  if (loginSwitch) loginSwitch.innerHTML = dict.login.switchText;

  // Translate Register View
  const registerHeading = document.querySelector("#registerView .auth-panel__heading");
  if (registerHeading) registerHeading.innerHTML = dict.register.heading;

  const registerSub = document.querySelector("#registerView .auth-panel__subtitle");
  if (registerSub) registerSub.textContent = dict.register.subtitle;

  const fnLabel = document.querySelector('label[for="firstName"]');
  if (fnLabel) fnLabel.textContent = dict.register.firstNameLabel;
  const fnInput = document.getElementById("firstName");
  if (fnInput) fnInput.placeholder = dict.register.firstNamePlaceholder;

  const lnLabel = document.querySelector('label[for="lastName"]');
  if (lnLabel) lnLabel.textContent = dict.register.lastNameLabel;
  const lnInput = document.getElementById("lastName");
  if (lnInput) lnInput.placeholder = dict.register.lastNamePlaceholder;

  const regEmailLabel = document.querySelector('label[for="registerEmail"]');
  if (regEmailLabel) regEmailLabel.textContent = dict.register.emailLabel;
  const regEmailInput = document.getElementById("registerEmail");
  if (regEmailInput) regEmailInput.placeholder = dict.register.emailPlaceholder;

  const regPassLabel = document.querySelector('label[for="registerPassword"]');
  if (regPassLabel) regPassLabel.textContent = dict.register.passLabel;
  const regPassInput = document.getElementById("registerPassword");
  if (regPassInput) regPassInput.placeholder = dict.register.passPlaceholder;

  const regConfirmPassLabel = document.querySelector('label[for="registerConfirmPassword"]');
  if (regConfirmPassLabel) regConfirmPassLabel.textContent = dict.register.confirmPassLabel;
  const regConfirmPassInput = document.getElementById("registerConfirmPassword");
  if (regConfirmPassInput) regConfirmPassInput.placeholder = dict.register.confirmPassPlaceholder;

  const termsSpan = document.querySelector(".auth-terms span");
  if (termsSpan) {
    termsSpan.innerHTML = dict.register.termsText;
  }

  const registerSubmitLabel = document.getElementById("registerSubmitLabel");
  if (registerSubmitLabel) registerSubmitLabel.textContent = dict.register.submit;

  const googleSignupBtn = document.getElementById("googleSignupBtn");
  if (googleSignupBtn) {
    const svg = googleSignupBtn.querySelector("svg");
    googleSignupBtn.innerHTML = "";
    if (svg) googleSignupBtn.appendChild(svg);
    googleSignupBtn.append(" " + dict.register.google);
  }

  const registerSwitch = document.querySelector("#registerView .auth-switch");
  if (registerSwitch) registerSwitch.innerHTML = dict.register.switchText;

  // Translate Confirm Email View
  const ceHeading = document.querySelector("#confirmEmailView .auth-panel__heading");
  if (ceHeading) ceHeading.textContent = dict.confirmEmail.heading;

  const ceEditBtn = document.getElementById("ceEditEmailBtn");
  if (ceEditBtn) ceEditBtn.textContent = dict.confirmEmail.editBtn;

  const ceConfirmBtnLabel = document.getElementById("ceConfirmBtnLabel");
  if (ceConfirmBtnLabel) ceConfirmBtnLabel.textContent = dict.confirmEmail.submit;

  const ceResendText = document.querySelector("#confirmEmailView .fp-resend");
  if (ceResendText) {
    const btn = document.getElementById("ceResendBtn");
    if (btn) btn.textContent = dict.confirmEmail.resendBtn;
  }

  // Translate Edit Email View
  const eeHeading = document.querySelector("#editEmailView .auth-panel__heading");
  if (eeHeading) eeHeading.textContent = dict.editEmail.heading;
  const eeSub = document.querySelector("#editEmailView .auth-panel__subtitle");
  if (eeSub) eeSub.textContent = dict.editEmail.subtitle;
  const eeLabel = document.querySelector('label[for="newEmail"]');
  if (eeLabel) eeLabel.textContent = dict.editEmail.label;
  const eeInput = document.getElementById("newEmail");
  if (eeInput) eeInput.placeholder = dict.editEmail.placeholder;
  const eeSubmitLabel = document.getElementById("eeSubmitBtnLabel");
  if (eeSubmitLabel) eeSubmitLabel.textContent = dict.editEmail.submit;
  const eeReturn = document.getElementById("eeReturnToConfirm");
  if (eeReturn) eeReturn.textContent = dict.editEmail.cancel;

  // Translate Forgot Password View
  const fpBadge1 = document.querySelector("#fpStepRequest .fp-step-badge");
  if (fpBadge1) fpBadge1.textContent = dict.forgotPassword.step1Badge;
  const fpHeading1 = document.querySelector("#fpStepRequest .auth-panel__heading");
  if (fpHeading1) fpHeading1.textContent = dict.forgotPassword.step1Heading;
  const fpSub1 = document.querySelector("#fpStepRequest .auth-panel__subtitle");
  if (fpSub1) fpSub1.textContent = dict.forgotPassword.step1Subtitle;
  const fpEmailLabel = document.querySelector('label[for="fpEmail"]');
  if (fpEmailLabel) fpEmailLabel.textContent = dict.forgotPassword.emailLabel;
  const fpEmailInput = document.getElementById("fpEmail");
  if (fpEmailInput) fpEmailInput.placeholder = dict.forgotPassword.emailPlaceholder;
  const fpReqBtn = document.getElementById("fpRequestBtnLabel");
  if (fpReqBtn) fpReqBtn.textContent = dict.forgotPassword.sendBtn;
  const fpBack = document.getElementById("fpBackToLogin");
  if (fpBack) fpBack.textContent = dict.forgotPassword.backToLogin;

  const fpBadge2 = document.querySelector("#fpStepOtp .fp-step-badge");
  if (fpBadge2) fpBadge2.textContent = dict.forgotPassword.step2Badge;
  const fpHeading2 = document.querySelector("#fpStepOtp .auth-panel__heading");
  if (fpHeading2) fpHeading2.textContent = dict.forgotPassword.step2Heading;
  const fpVerifyBtn = document.getElementById("fpVerifyBtnLabel");
  if (fpVerifyBtn) fpVerifyBtn.textContent = dict.forgotPassword.verifyBtn;

  const fpBadge3 = document.querySelector("#fpStepPassword .fp-step-badge");
  if (fpBadge3) fpBadge3.textContent = dict.forgotPassword.step3Badge;
  const fpHeading3 = document.querySelector("#fpStepPassword .auth-panel__heading");
  if (fpHeading3) fpHeading3.textContent = dict.forgotPassword.step3Heading;
  const fpSub3 = document.querySelector("#fpStepPassword .auth-panel__subtitle");
  if (fpSub3) fpSub3.textContent = dict.forgotPassword.step3Subtitle;
  const fpNewPassLabel = document.querySelector('label[for="fpNewPassword"]');
  if (fpNewPassLabel) fpNewPassLabel.textContent = dict.forgotPassword.newPassLabel;
  const fpNewPassInput = document.getElementById("fpNewPassword");
  if (fpNewPassInput) fpNewPassInput.placeholder = dict.forgotPassword.newPassPlaceholder;
  const fpConfPassLabel = document.querySelector('label[for="fpConfirmPassword"]');
  if (fpConfPassLabel) fpConfPassLabel.textContent = dict.forgotPassword.confirmPassLabel;
  const fpConfPassInput = document.getElementById("fpConfirmPassword");
  if (fpConfPassInput) fpConfPassInput.placeholder = dict.forgotPassword.confirmPassPlaceholder;
  const fpPassBtn = document.getElementById("fpPasswordBtnLabel");
  if (fpPassBtn) fpPassBtn.textContent = dict.forgotPassword.resetBtn;

  // Timeline labels
  const tlRequest = document.querySelector('[data-step="request"] .fp-timeline__label');
  if (tlRequest) tlRequest.textContent = dict.forgotPassword.timelineRequest;
  const tlOtp = document.querySelector('[data-step="otp"] .fp-timeline__label');
  if (tlOtp) tlOtp.textContent = dict.forgotPassword.timelineOtp;
  const tlPass = document.querySelector('[data-step="password"] .fp-timeline__label');
  if (tlPass) tlPass.textContent = dict.forgotPassword.timelinePass;
}

function renderOptions() {
  if (!menuEl) return;
  menuEl.innerHTML = "";
  const current = getLanguage();

  SUPPORTED_LANGUAGES.forEach(({ code, label }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "auth-lang-switch__option";
    btn.setAttribute("aria-selected", String(code === current));
    btn.innerHTML = `<img src="${flagPath(code)}" alt="${label} flag" /><span>${label}</span>`;
    btn.addEventListener("click", () => {
      setLanguage(code);
      syncToggleDisplay();
      translateAuthPage(code);
      closeMenu();
    });
    menuEl.appendChild(btn);
  });
}

function openMenu() {
  if (switchEl) switchEl.classList.add("is-open");
  renderOptions();
}
function closeMenu() {
  if (switchEl) switchEl.classList.remove("is-open");
}

if (toggleBtn) {
  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    switchEl.classList.contains("is-open") ? closeMenu() : openMenu();
  });
}

document.addEventListener("click", (e) => {
  if (switchEl && !switchEl.contains(e.target)) closeMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

// Check for URL query param lang (e.g. ?lang=ar)
const urlParams = new URLSearchParams(window.location.search);
const qLang = urlParams.get("lang");
if (qLang && ["en", "ar", "es"].includes(qLang)) {
  setLanguage(qLang);
}

// Initial boot translation from stored language
const initialLang = getLanguage() || "en";
syncToggleDisplay();
translateAuthPage(initialLang);
