/**
 * shared/js/website-config.js
 * ------------------------------------------------------
 * Unified single source of truth for dynamic storefront customization.
 * Editable by Admin/Manager/Editor/Owner via Dashboard > Website.
 * Stored in localStorage ("mk_website_config").
 * Supports multi-language (en, ar, es) and automatic default image fallbacks.
 * ------------------------------------------------------
 */

export const STORAGE_KEY = "mk_website_config";
export const STORAGE_SETTINGS_KEY = "mk_website_settings";

export const DEFAULT_WEBSITE_SETTINGS = {
  // Social Media Links (Footer & Contact Modal)
  socials: {
    instagram: "#",
    facebook: "https://facebook.com",
    tiktok: "https://tiktok.com",
    telegram: "https://t.me",
  },
  // Contact & Location Details
  contact: {
    phones: ["+20XXXXXXXXXX", "+20XXXXXXXXXX"],
    address: {
      en: "Nasr City, Cairo, Egypt",
      ar: "مدينة نصر، القاهرة، مصر",
      es: "Ciudad Nasr, El Cairo, Egipto",
    },
    delivery: {
      en: "Worldwide Delivery",
      ar: "توصيل لجميع المحافظات والدول",
      es: "Envíos a todo el mundo",
    },
    email: "support@example.com",
  },
  // Terms & Conditions Modal
  terms: {
    title: {
      en: "Terms & Conditions",
      ar: "الشروط والأحكام",
      es: "Términos y Condiciones",
    },
    lastUpdated: {
      en: "Last updated: May 2025",
      ar: "آخر تحديث: مايو 2025",
      es: "Última actualización: mayo de 2025",
    },
    sections: [
      {
        icon: "shield",
        title: {
          en: "1. Acceptance of Terms",
          ar: "١. الموافقة على الشروط",
          es: "1. Aceptación de los Términos",
        },
        text: {
          en: "By accessing, browsing, or placing orders on MK Galácticos, you agree to be bound by these Terms & Conditions, our Privacy Policy, and applicable sales terms. If you do not agree, please do not use our platform.",
          ar: "باستخدامك لموقع MK Galácticos أو تصفحه أو إتمام أي طلب شراء، فإنك توافق على الالتزام الكامل بهذه الشروط والأحكام وسياسة الخصوصية وسياسات الشحن والاسترجاع المعتمدة لدينا.",
          es: "Al acceder, navegar o realizar pedidos en MK Galácticos, aceptas regirte por estos Términos y Condiciones, nuestra Política de Privacidad y las condiciones de venta aplicables. Si no estás de acuerdo, por favor no uses nuestra plataforma.",
        },
      },
      {
        icon: "tag",
        title: {
          en: "2. Products & Custom Printing",
          ar: "٢. المنتجات والطباعة المخصصة",
          es: "2. Productos y Estampados Personalizados",
        },
        text: {
          en: "We offer authentic match kits, retro collections, and fan apparel. All product sizes conform to standard guides. Custom printed jerseys featuring personalized names and numbers are tailored exclusively for you and cannot be cancelled, modified, or returned once printing begins, unless defective.",
          ar: "نقدم قمصان وملابس كرة قدم فاخرة مطابقة للمواصفات الرسمية. القمصان التي تتضمن طباعة خاصة (أسماء أو أرقام مخصصة) تصنع خصيصاً لك، وبالتالي لا يمكن إلغاؤها أو تعديلها بعد بدء التنفيذ، ولا تخضع للاسترجاع أو الاستبدال إلا في حال وجود عيب صناعة أو خطأ من المتجر.",
          es: "Ofrecemos camisetas oficiales, colecciones retro y ropa de aficionado. Las camisetas con estampados personalizados (nombre y número) se confeccionan exclusivamente para ti y no pueden ser canceladas ni devueltas una vez iniciado el proceso, salvo tara o defecto de fábrica.",
        },
      },
      {
        icon: "cash",
        title: {
          en: "3. Orders & Pricing",
          ar: "٣. الطلبات والأسعار والدفع",
          es: "3. Pedidos y Precios",
        },
        text: {
          en: "All prices are listed in Egyptian Pounds (EGP). While we strive for absolute accuracy, we reserve the right to correct any typographical or pricing errors before order fulfillment. Orders are confirmed upon verification.",
          ar: "جميع الأسعار المعروضة على الموقع بالجنيه المصري (EGP). نحرص على دقة الأسعار وتوافر المخزون، ونحتفظ بالحق في تصحيح أي أخطاء تسعيرية غير مقصودة قبل شحن الطلب بعد إخطار العميل.",
          es: "Todos los precios se indican en Libras Egipcias (EGP). Nos esforzamos por garantizar la máxima precisión y nos reservamos el derecho de corregir cualquier error antes del envío del pedido.",
        },
      },
      {
        icon: "truck",
        title: {
          en: "4. Shipping & Delivery Terms",
          ar: "٤. الشحن والتسليم",
          es: "4. Envíos y Entregas",
        },
        text: {
          en: "We provide delivery across Egypt (3–5 business days for standard delivery, 1–2 days for express delivery in Cairo, Giza, and Qalyubia). In case of refusal upon delivery without a fault on our part, the customer is responsible for the full shipping fees.",
          ar: "نوفر خدمة الشحن لجميع محافظات جمهورية مصر العربية (الشحن العادي 3-5 أيام، والشحن السريع 1-2 يوم للقاهرة والجيزة والقليوبية). في حال رفض استلام الشحنة عند الباب دون خطأ من طرفنا، يتحمل العميل مصاريف الشحن كاملة.",
          es: "Ofrecemos envíos a todo Egipto (3-5 días hábiles para el envío estándar, 1-2 días para el envío exprés en El Cairo, Guiza y Caliubia). En caso de rechazo de entrega sin error atribuible a la tienda, el cliente asume los gastos de envío completos.",
        },
      },
      {
        icon: "lock",
        title: {
          en: "5. Intellectual Property & Brand Assets",
          ar: "٥. حقوق الملكية الفكرية والعلامة التجارية",
          es: "5. Propiedad Intelectual",
        },
        text: {
          en: "All logos, graphics, trademarks, custom crests, product imagery, and website assets of MK Galácticos are the intellectual property of the brand and cannot be used, reproduced, or distributed without prior written consent.",
          ar: "جميع العلامات التجارية، والشعارات، والتاج الملكي الخاص بـ MK Galácticos، والتصاميم، والصور، والنصوص هي حقوق ملكية حصرية للمتجر ومحمية قانونياً ولا يجوز نسخها أو استخدامها تجارياً دون إذن مسبق.",
          es: "Todos los logotipos, emblemas, coronas distintivas, imágenes y diseños de MK Galácticos son propiedad intelectual exclusiva de la marca y no pueden ser reproducidos ni utilizados sin consentimiento previo por escrito.",
        },
      },
    ],
  },
  // Privacy Policy Modal
  privacy: {
    title: {
      en: "Privacy Policy",
      ar: "سياسة الخصوصية",
      es: "Política de Privacidad",
    },
    lastUpdated: {
      en: "Last updated: May 2025",
      ar: "آخر تحديث: مايو 2025",
      es: "Última actualización: mayo de 2025",
    },
    sections: [
      {
        icon: "user",
        title: {
          en: "1. Information We Collect",
          ar: "١. البيانات التي نجمعها",
          es: "1. Datos que Recopilamos",
        },
        text: {
          en: "We collect only essential details necessary to process your orders and enhance your shopping experience: your full name, mobile number, delivery address, and email address.",
          ar: "نجمع فقط البيانات الضرورية لإتمام طلباتك وتقديم تجربة تسوق سلسة: الاسم بالكامل، رقم الهاتف المحمول، عنوان التوصيل بالتفصيل، والبريد الإلكتروني.",
          es: "Recopilamos únicamente los datos necesarios para gestionar tus pedidos y ofrecerte la mejor experiencia: tu nombre completo, número de teléfono móvil, dirección de entrega y correo electrónico.",
        },
      },
      {
        icon: "lock",
        title: {
          en: "2. Payment Security & Encryption",
          ar: "٢. أمان المدفوعات والمعاملات",
          es: "2. Seguridad y Pasarelas de Pago",
        },
        text: {
          en: "All payment transactions are handled through certified, PCI-DSS compliant secure payment gateways. MK Galácticos never stores or has access to your full credit card numbers or security CVVs.",
          ar: "تتم جميع عمليات الدفع الإلكتروني عبر بوابات دفع معتمدة ومطابقة لأعلى معايير الأمان العالمية (PCI-DSS). متجر MK Galácticos لا يخزن ولا يطلع إطلاقاً على أرقام بطاقتك الائتمانية أو الرموز السرية.",
          es: "Todas las transacciones se realizan a través de pasarelas de pago certificadas con el estándar PCI-DSS. MK Galácticos nunca almacena ni tiene acceso a los números completos de tu tarjeta ni códigos CVV.",
        },
      },
      {
        icon: "truck",
        title: {
          en: "3. Order Fulfillment & Delivery",
          ar: "٣. استخدام بيانات الشحن والتوصيل",
          es: "3. Gestión y Envío de Pedidos",
        },
        text: {
          en: "Your shipping address and phone number are strictly utilized by our delivery operations to dispatch your kits, send delivery notifications, and ensure prompt arrival at your doorstep.",
          ar: "تُستخدم بيانات عنوانك ورقم هاتفك حصرياً من قِبل فريق التوصيل لتوصيل طردك، وإرسال تحديثات حالة الشحنة، والتواصل معك لتسليم القميص بأمان.",
          es: "Tu dirección y teléfono se emplean exclusivamente por nuestro equipo de logística para transportar tus camisetas, enviarte avisos de entrega y coordinar la recepción.",
        },
      },
      {
        icon: "shield",
        title: {
          en: "4. No Third-Party Data Selling",
          ar: "٤. عدم مشاركة أو بيع البيانات",
          es: "4. No Venta de Información Personal",
        },
        text: {
          en: "Your trust is paramount. We never sell, rent, or trade your personal data, shopping history, or contact information to advertisers, marketing brokers, or any third party.",
          ar: "خصوصيتك خط أحمر. نحن لا نبيع ولا نؤجر ولا نشارك بياناتك الشخصية أو سجل مشترياتك مع أي شركات إعلانية أو أطراف خارجية تحت أي ظرف من الظروف.",
          es: "Tu privacidad es esencial. Nunca vendemos, alquilamos ni transferimos tus datos personales o historial de compras a terceros o plataformas publicitarias.",
        },
      },
      {
        icon: "globe",
        title: {
          en: "5. Essential Storage & Preferences",
          ar: "٥. التخزين المحلي والتفضيلات",
          es: "5. Almacenamiento Local y Preferencias",
        },
        text: {
          en: "We utilize local browser storage strictly to maintain your active login session, preserve your shopping cart items, and remember your preferred website theme (Dark/Light) and language.",
          ar: "نستخدم ملفات التخزين المحلي الضرورية فقط لحفظ جلسة تسجيل الدخول، والاحتفاظ بمحتويات سلة المشتريات، وتذكر تفضيلاتك للغة (عربي/إنجليزي) وثيم الموقع (دارك/لايت).",
          es: "Utilizamos el almacenamiento local del navegador únicamente para mantener tu sesión activa, conservar los productos de tu carrito y recordar tu idioma y tema (Oscuro/Claro).",
        },
      },
    ],
  },
  // Refund / Returns & Shipping Policy
  refund: {
    title: {
      en: "RETURNS & EXCHANGES",
      ar: "الاسترجاع والاستبدال",
      es: "DEVOLUCIONES Y CAMBIOS",
    },
    overview: {
      en: "We accept returns and size exchanges within 14 days of receiving your order. Items must be unworn, in original condition with all tags attached, and you must contact our customer service team first to initiate the return process.",
      ar: "نقبل طلبات الاسترجاع واستبدال المقاس خلال 14 يومًا من تاريخ استلام الطلب. يجب أن يكون المنتج غير مستخدم وبحالته الأصلية بالتيكت الأصلي، ويشترط التواصل مع خدمة العملاء أولاً لتسجيل طلب الإرجاع.",
      es: "Aceptamos devoluciones y cambios de talla dentro de los 14 días posteriores a la recepción de tu pedido. Los artículos deben estar sin usar, en su estado original con todas las etiquetas puestas, y debes contactar a nuestro equipo de atención antes de iniciar el proceso.",
    },
    refusalTitle: {
      en: "Refusal at Delivery",
      ar: "رفض استلام الطلب مع المندوب",
      es: "Rechazo en la Entrega",
    },
    refusalText: {
      en: "If you decide to reject and return the order directly with the courier upon delivery, you will be responsible for the full shipping fees, unless there was an error in the order on our part.",
      ar: "في حالة إرجاع الطلب مع مندوب الشحن أثناء التوصيل، يتحمل العميل مصاريف الشحن كاملة، إلا إذا كان هناك خطأ في الطلب من جانبنا.",
      es: "Si decides devolver el pedido directamente al repartidor en el momento de la entrega, serás responsable del costo total del envío, a menos que haya un error de nuestra parte.",
    },
    guaranteeTitle: {
      en: "Our Error Guarantee",
      ar: "ضمان أخطاء المتجر",
      es: "Garantía de Errores de la Tienda",
    },
    guaranteeText: {
      en: "In the rare event that an error was made by MK Galácticos (wrong size, defective kit, or incorrect item), please pay the delivery fee to the courier at the door and contact us immediately. We will promptly resolve the issue and either refund your payment or dispatch the correct replacement completely free of charge.",
      ar: "إذا وجد أي خطأ من طرف MK Galácticos (مقاس مختلف، عيب صناعة، أو منتج غير مطابق)، يرجى دفع مصاريف الشحن للمندوب عند الاستلام والتواصل معنا فوراً، وسنقوم بحل المشكلة وإعادة أموالك أو إرسال الطلب الصحيح مجاناً بالكامل.",
      es: "En caso de un error por parte de MK Galácticos (talla incorrecta, producto defectuoso o no coincidente), abona el costo al repartidor y contáctanos de inmediato. Resolveremos el problema reembolsando tu dinero o enviando el reemplazo correcto sin costo adicional.",
    },
    customPrintTitle: {
      en: "Custom Printed Kits (Name & Number)",
      ar: "الأطقم المطبوعة خصيصاً (الاسم والرقم)",
      es: "Camisetas con Estampado (Nombre y Número)",
    },
    customPrintText: {
      en: "Any jersey featuring custom personalized printing (player name, personal name, or custom numbers) is final sale and cannot be returned or exchanged under any circumstances, except in the case of a printing or manufacturing defect on our part.",
      ar: "القمصان التي تحتوي على طباعة مخصصة (اسم أو رقم مخصص) لا يمكن استرجاعها أو استبدالها بأي حال من الأحوال، إلا في حالة وجود خطأ في الطباعة أو عيب صناعة من جانبنا.",
      es: "Cualquier camiseta con estampado personalizado (nombre o número) es venta final y no puede ser devuelta ni cambiada bajo ninguna circunstancia, excepto por error de estampado o defecto de fábrica imputable a nosotros.",
    },
  },
};

export const DEFAULT_WEBSITE_CONFIG = {
  // Home Hero Banner
  hero: {
    darkImage: "hero-1.jpg",
    lightImage: "hero-1-light.jpg",
    sameImage: false,
    badge: { en: "NEW KIT", ar: "قميص جديد", es: "NUEVO KIT" },
    name: { en: "Mbappé", ar: "مبابي", es: "Mbappé" },
    number: { en: "#10", ar: "#10", es: "#10" },
    subtitle: { en: "Real Madrid 2025/26", ar: "ريال مدريد 2025/26", es: "Real Madrid 2025/26" },
    cta: { en: "Shop Now", ar: "تسوق الآن", es: "Comprar ahora" },
    productId: "", // linked product ID if chosen
    href: "pages/products.html",
  },
  // Home Collections Grid (Tile A, B, W, C)
  collections: {
    tileA: { type: "random", collectionId: "" },
    tileB: { type: "random", collectionId: "" },
    tileW: { type: "women", collectionId: "" },
    tileC: { type: "random", collectionId: "" },
  },
  // Home Promo Banners
  promos: {
    fan: {
      title: { en: "Fan Requests", ar: "طلبات المشجعين", es: "Peticiones de fans" },
      text: {
        en: "Can't find your favorite kit?\nTell us what you want,\nwe'll make it happen.",
        ar: "لا تجد قميصك المفضل؟\nأخبرنا بما تريد،\nوسنحقق لك ذلك.",
        es: "¿No encuentras tu equipación favorita?\nDinos qué buscas y lo haremos posible.",
      },
      cta: { en: "Request Now", ar: "اطلب الآن", es: "Pedir ahora" },
      image: "fan-request.png",
    },
    drops: {
      title: { en: "Exclusive Drops", ar: "إصدارات حصرية", es: "Lanzamientos exclusivos" },
      text: {
        en: "Limited editions.\nUnique designs.\nOnly at MK Galácticos.",
        ar: "إصدارات محدودة.\nتصاميم فريدة.\nفقط في MK Galácticos.",
        es: "Ediciones limitadas.\nDiseños únicos.\nSolo en MK Galácticos.",
      },
      cta: { en: "Discover Now", ar: "اكتشف الآن", es: "Descubrir ahora" },
      image: "exclusive-drop.png",
    },
  },
  // Returns & Shipping / Refund Page Banner
  shippingBanner: {
    darkImage: "returns-box-dark.jpg",
    lightImage: "returns-box-light.jpg",
    sameImage: false,
    badge: { en: "MK Galácticos Exclusive", ar: "MK Galácticos Exclusive", es: "MK Galácticos Exclusive" },
    title: { en: "Returns & Shipping", ar: "الشحن والاسترجاع", es: "Envíos y devoluciones" },
    subtitle: {
      en: "We want you to be 100% satisfied with your order. Learn about our return process and shipping options.",
      ar: "نهتم برضاك بنسبة 100% عن كل طلب. تعرف على سياسة الاسترجاع وخيارات الشحن والتوصيل لدينا.",
      es: "Queremos que estés 100% satisfecho con tu pedido. Conoce nuestra política de devoluciones y opciones de envío.",
    },
  },
};

/** Get localized string from an object or string field with fallback */
export function getLocalizedText(field, lang = "en", fallback = "") {
  if (!field) return fallback;
  if (typeof field === "string") return field.trim() || fallback;
  if (typeof field === "object") {
    const val = field[lang] || field.en;
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return fallback;
}

export function getWebsiteConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_WEBSITE_CONFIG));
    const parsed = JSON.parse(raw);

    const mergeLocalized = (savedVal, defaultVal) => {
      if (!savedVal) return { ...defaultVal };
      if (typeof savedVal === "string") {
        return { ...defaultVal, en: savedVal };
      }
      return { ...defaultVal, ...savedVal };
    };

    return {
      hero: {
        ...DEFAULT_WEBSITE_CONFIG.hero,
        ...(parsed.hero || {}),
        badge: mergeLocalized(parsed.hero?.badge, DEFAULT_WEBSITE_CONFIG.hero.badge),
        name: mergeLocalized(parsed.hero?.name, DEFAULT_WEBSITE_CONFIG.hero.name),
        number: mergeLocalized(parsed.hero?.number, DEFAULT_WEBSITE_CONFIG.hero.number),
        subtitle: mergeLocalized(parsed.hero?.subtitle, DEFAULT_WEBSITE_CONFIG.hero.subtitle),
        cta: mergeLocalized(parsed.hero?.cta, DEFAULT_WEBSITE_CONFIG.hero.cta),
      },
      collections: {
        tileA: { ...DEFAULT_WEBSITE_CONFIG.collections.tileA, ...(parsed.collections?.tileA || {}) },
        tileB: { ...DEFAULT_WEBSITE_CONFIG.collections.tileB, ...(parsed.collections?.tileB || {}) },
        tileW: { ...DEFAULT_WEBSITE_CONFIG.collections.tileW, ...(parsed.collections?.tileW || {}) },
        tileC: { ...DEFAULT_WEBSITE_CONFIG.collections.tileC, ...(parsed.collections?.tileC || {}) },
      },
      promos: {
        fan: {
          ...DEFAULT_WEBSITE_CONFIG.promos.fan,
          ...(parsed.promos?.fan || {}),
          title: mergeLocalized(parsed.promos?.fan?.title, DEFAULT_WEBSITE_CONFIG.promos.fan.title),
          text: mergeLocalized(parsed.promos?.fan?.text, DEFAULT_WEBSITE_CONFIG.promos.fan.text),
          cta: mergeLocalized(parsed.promos?.fan?.cta, DEFAULT_WEBSITE_CONFIG.promos.fan.cta),
        },
        drops: {
          ...DEFAULT_WEBSITE_CONFIG.promos.drops,
          ...(parsed.promos?.drops || {}),
          title: mergeLocalized(parsed.promos?.drops?.title, DEFAULT_WEBSITE_CONFIG.promos.drops.title),
          text: mergeLocalized(parsed.promos?.drops?.text, DEFAULT_WEBSITE_CONFIG.promos.drops.text),
          cta: mergeLocalized(parsed.promos?.drops?.cta, DEFAULT_WEBSITE_CONFIG.promos.drops.cta),
        },
      },
      shippingBanner: {
        ...DEFAULT_WEBSITE_CONFIG.shippingBanner,
        ...(parsed.shippingBanner || {}),
        badge: mergeLocalized(parsed.shippingBanner?.badge, DEFAULT_WEBSITE_CONFIG.shippingBanner.badge),
        title: mergeLocalized(parsed.shippingBanner?.title, DEFAULT_WEBSITE_CONFIG.shippingBanner.title),
        subtitle: mergeLocalized(parsed.shippingBanner?.subtitle, DEFAULT_WEBSITE_CONFIG.shippingBanner.subtitle),
      },
    };
  } catch (err) {
    console.warn("Failed reading website config", err);
    return JSON.parse(JSON.stringify(DEFAULT_WEBSITE_CONFIG));
  }
}

export function saveWebsiteConfig(config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent("mk_website_config_updated", { detail: config }));
    return true;
  } catch (e) {
    console.error("Failed saving website config", e);
    return false;
  }
}

export function resetWebsiteConfig() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("mk_website_config_updated", { detail: DEFAULT_WEBSITE_CONFIG }));
    return true;
  } catch (e) {
    console.error("Failed resetting website config", e);
    return false;
  }
}

/** Resolves an image path whether it is a file name, relative path, base64 data URL, or external URL */
export function resolveConfigImage(img, fallbackFolder = "home", baseUrl = "../../") {
  if (!img) return "";
  const s = String(img).trim();
  if (s.startsWith("data:") || s.startsWith("http://") || s.startsWith("https://") || s.startsWith("blob:")) {
    return s;
  }
  if (s.startsWith("assets/")) {
    return `${baseUrl}${s}`;
  }
  if (s.startsWith("/")) {
    return `${baseUrl}${s.slice(1)}`;
  }
  // relative file name
  return `${baseUrl}assets/images/${fallbackFolder}/${s}`;
}

/* ==========================================================
   Website Settings & Legal Policies (Terms, Privacy, Refund, Contact, Social)
   ========================================================== */

function deepMerge(target, source) {
  if (!source || typeof source !== "object") return target;
  const output = Array.isArray(target) ? [...target] : { ...target };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
      output[key] = deepMerge(target[key] || {}, source[key]);
    } else if (Array.isArray(source[key])) {
      output[key] = source[key].map((item, idx) => {
        if (item && typeof item === "object" && target[key] && target[key][idx]) {
          return deepMerge(target[key][idx], item);
        }
        return item;
      });
    } else {
      output[key] = source[key];
    }
  }
  return output;
}

export function getWebsiteSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_WEBSITE_SETTINGS));
    const parsed = JSON.parse(raw);
    const result = deepMerge(JSON.parse(JSON.stringify(DEFAULT_WEBSITE_SETTINGS)), parsed);
    if (result.socials) {
      delete result.socials.youtube;
    }
    return result;
  } catch (err) {
    console.warn("Failed reading website settings", err);
    return JSON.parse(JSON.stringify(DEFAULT_WEBSITE_SETTINGS));
  }
}

export function saveWebsiteSettings(settings) {
  try {
    const merged = deepMerge(JSON.parse(JSON.stringify(DEFAULT_WEBSITE_SETTINGS)), settings);
    if (merged.socials) {
      delete merged.socials.youtube;
    }
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(merged));

    // Keep mk_contact_info synced for backward compatibility
    try {
      const contactSync = {
        phones: merged.contact.phones || [],
        address: typeof merged.contact.address === "object" ? (merged.contact.address.en || "") : merged.contact.address,
        delivery: typeof merged.contact.delivery === "object" ? (merged.contact.delivery.en || "") : merged.contact.delivery,
        socials: merged.socials || {},
      };
      delete contactSync.socials.youtube;
      localStorage.setItem("mk_contact_info", JSON.stringify(contactSync));
    } catch {}

    window.dispatchEvent(new CustomEvent("mk_website_settings_updated", { detail: merged }));
    return true;
  } catch (e) {
    console.error("Failed saving website settings", e);
    return false;
  }
}

export function resetWebsiteSettings() {
  try {
    localStorage.removeItem(STORAGE_SETTINGS_KEY);
    const defaults = JSON.parse(JSON.stringify(DEFAULT_WEBSITE_SETTINGS));
    const contactSync = {
      phones: defaults.contact.phones || [],
      address: defaults.contact.address.en,
      delivery: defaults.contact.delivery.en,
      socials: defaults.socials || {},
    };
    localStorage.setItem("mk_contact_info", JSON.stringify(contactSync));
    window.dispatchEvent(new CustomEvent("mk_website_settings_updated", { detail: defaults }));
    return true;
  } catch (e) {
    console.error("Failed resetting website settings", e);
    return false;
  }
}
