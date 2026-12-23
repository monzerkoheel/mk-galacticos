/**
 * shared/js/legal-modal.js
 * ------------------------------------------------------
 * Luxury branded modal for "Terms & Conditions" and "Privacy Policy".
 * Used across the application (register.html, auth, checkout, site).
 * Self-contained with localized content (en, ar, es) and responsive styling.
 * ------------------------------------------------------
 */

import { getLanguage } from "./language.js";

const DATA = {
  en: {
    close: "Close",
    terms: {
      title: "Terms & Conditions",
      lastUpdated: "Last updated: May 2025",
      badgeIcon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M12 6v6M9 9h6"/>`,
      sections: [
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "1. Acceptance of Terms",
          text: "By accessing, browsing, or placing orders on MK Galácticos, you agree to be bound by these Terms & Conditions, our Privacy Policy, and applicable sales terms. If you do not agree, please do not use our platform.",
        },
        {
          icon: `<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>`,
          title: "2. Products & Custom Printing",
          text: "We offer authentic match kits, retro collections, and fan apparel. All product sizes conform to standard guides. Custom printed jerseys featuring personalized names and numbers are tailored exclusively for you and cannot be cancelled, modified, or returned once printing begins, unless defective.",
        },
        {
          icon: `<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>`,
          title: "3. Orders & Pricing",
          text: "All prices are listed in Egyptian Pounds (EGP). While we strive for absolute accuracy, we reserve the right to correct any typographical or pricing errors before order fulfillment. Orders are confirmed upon verification.",
        },
        {
          icon: `<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>`,
          title: "4. Shipping & Delivery Terms",
          text: "We provide delivery across Egypt (3–5 business days for standard delivery, 1–2 days for express delivery in Cairo, Giza, and Qalyubia). In case of refusal upon delivery without a fault on our part, the customer is responsible for the full shipping fees.",
        },
        {
          icon: `<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z"/>`,
          title: "5. Fan Requests & Community Hub",
          text: "Our Fan Requests feature empowers fans to propose and vote on kit concepts. By submitting a concept, you confirm the idea is your own and grant MK Galácticos a non-exclusive license to evaluate, develop, or produce community-approved designs. Submission does not guarantee production.",
        },
        {
          icon: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`,
          title: "6. Intellectual Property & Brand Assets",
          text: "All logos, graphics, trademarks, custom crests, product imagery, and website assets of MK Galácticos are the intellectual property of the brand and cannot be used, reproduced, or distributed without prior written consent.",
        },
        {
          icon: `<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>`,
          title: "7. User Conduct & Accounts",
          text: "Users agree to provide true and accurate information during registration and checkout. Any fraudulent behavior, system disruption, or unauthorized use of promotional coupons may result in order cancellation and account suspension.",
        },
        {
          icon: `<path d="M3 6h18v12H3z"/><path d="M3 7l9 7 9-7"/>`,
          title: "8. Changes to Terms & Contact",
          text: "We reserve the right to modify these terms as our services evolve. Continued use of MK Galácticos indicates your acceptance of updated terms. If you have questions, our support team is available via our Contact Us channel.",
        },
      ],
    },
    privacy: {
      title: "Privacy Policy",
      lastUpdated: "Last updated: May 2025",
      badgeIcon: `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
      sections: [
        {
          icon: `<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>`,
          title: "1. Information We Collect",
          text: "We collect only essential details necessary to process your orders and enhance your shopping experience: your full name, mobile number, delivery address, and email address.",
        },
        {
          icon: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`,
          title: "2. Payment Security & Encryption",
          text: "All payment transactions are handled through certified, PCI-DSS compliant secure payment gateways. MK Galácticos never stores or has access to your full credit card numbers or security CVVs.",
        },
        {
          icon: `<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>`,
          title: "3. Order Fulfillment & Delivery",
          text: "Your shipping address and phone number are strictly utilized by our delivery operations to dispatch your kits, send delivery notifications, and ensure prompt arrival at your doorstep.",
        },
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "4. No Third-Party Data Selling",
          text: "Your trust is paramount. We never sell, rent, or trade your personal data, shopping history, or contact information to advertisers, marketing brokers, or any third party.",
        },
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "5. Password & Data Safeguards",
          text: "Account passwords are encrypted using state-of-the-art cryptographic hashing algorithms. We maintain robust electronic safeguards to protect all user data against unauthorized access.",
        },
        {
          icon: `<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>`,
          title: "6. Essential Storage & Preferences",
          text: "We utilize local browser storage strictly to maintain your active login session, preserve your shopping cart items, and remember your preferred website theme (Dark/Light) and language.",
        },
        {
          icon: `<path d="M20 6L9 17l-5-5"/>`,
          title: "7. Your Data Rights",
          text: "You retain full control over your personal data. You may review, edit, or request complete account deletion at any time directly through your account profile or by contacting support.",
        },
        {
          icon: `<path d="M3 6h18v12H3z"/><path d="M3 7l9 7 9-7"/>`,
          title: "8. Privacy Inquiries",
          text: "If you have questions, concerns, or requests regarding how your personal information is handled, our support team is available at any time via the Contact Us modal.",
        },
      ],
    },
  },
  ar: {
    close: "إغلاق",
    terms: {
      title: "الشروط والأحكام",
      lastUpdated: "آخر تحديث: مايو 2025",
      badgeIcon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M12 6v6M9 9h6"/>`,
      sections: [
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "١. الموافقة على الشروط",
          text: "باستخدامك لموقع MK Galácticos أو تصفحه أو إتمام أي طلب شراء، فإنك توافق على الالتزام الكامل بهذه الشروط والأحكام وسياسة الخصوصية وسياسات الشحن والاسترجاع المعتمدة لدينا.",
        },
        {
          icon: `<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>`,
          title: "٢. المنتجات والطباعة المخصصة",
          text: "نقدم قمصان وملابس كرة قدم فاخرة مطابقة للمواصفات الرسمية. القمصان التي تتضمن طباعة خاصة (أسماء أو أرقام مخصصة) تصنع خصيصاً لك، وبالتالي لا يمكن إلغاؤها أو تعديلها بعد بدء التنفيذ، ولا تخضع للاسترجاع أو الاستبدال إلا في حال وجود عيب صناعة أو خطأ من المتجر.",
        },
        {
          icon: `<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>`,
          title: "٣. الطلبات والأسعار والدفع",
          text: "جميع الأسعار المعروضة على الموقع بالجنيه المصري (EGP). نحرص على دقة الأسعار وتوافر المخزون، ونحتفظ بالحق في تصحيح أي أخطاء تسعيرية غير مقصودة قبل شحن الطلب بعد إخطار العميل.",
        },
        {
          icon: `<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>`,
          title: "٤. الشحن والتسليم",
          text: "نوفر خدمة الشحن لجميع محافظات جمهورية مصر العربية (الشحن العادي 3-5 أيام، والشحن السريع 1-2 يوم للقاهرة والجيزة والقليوبية). في حال رفض استلام الشحنة عند الباب دون خطأ من طرفنا، يتحمل العميل مصاريف الشحن كاملة.",
        },
        {
          icon: `<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z"/>`,
          title: "٥. طلبات الجماهير (Fan Requests)",
          text: "تتيح ميزة Fan Requests لعشاق اللعبة اقتراح تصاميم قمصان مبتكرة والتصويت عليها. بتقديمك لفكرة أو تصميم، تقر بأصالته وتمنح MK Galácticos ترخيصاً غير حصري لدراسته وتطويره وإنتاجه إن حاز على دعم المجتمع، دون إلزام المتجر بإنتاج كافة المقترحات.",
        },
        {
          icon: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`,
          title: "٦. حقوق الملكية الفكرية والعلامة التجارية",
          text: "جميع العلامات التجارية، والشعارات، والتاج الملكي الخاص بـ MK Galácticos، والتصاميم، والصور، والنصوص هي حقوق ملكية حصرية للمتجر ومحمية قانونياً ولا يجوز نسخها أو استخدامها تجارياً دون إذن مسبق.",
        },
        {
          icon: `<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>`,
          title: "٧. سلوك المستخدم والحسابات",
          text: "يلتزم المستخدم بتقديم بيانات صحيحة ودقيقة عند التسجيل والطلب. يحظر استخدام الموقع بأي وسيلة غير مشروعة أو إساءة استخدام الكوبونات أو محاولة التحايل على أنظمة المتجر.",
        },
        {
          icon: `<path d="M3 6h18v12H3z"/><path d="M3 7l9 7 9-7"/>`,
          title: "٨. تعديل الشروط والتواصل",
          text: "يحق لنا تحديث هذه الشروط والأحكام عند الحاجة. استمرارك في استخدام الموقع يعني موافقتك على الشروط المحدثة. للاستفسارات، يمكنك التواصل مع فريق الدعم في أي وقت عبر نافذة تواصل معنا.",
        },
      ],
    },
    privacy: {
      title: "سياسة الخصوصية",
      lastUpdated: "آخر تحديث: مايو 2025",
      badgeIcon: `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
      sections: [
        {
          icon: `<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>`,
          title: "١. البيانات التي نجمعها",
          text: "نجمع فقط البيانات الضرورية لإتمام طلباتك وتقديم تجربة تسوق سلسة: الاسم بالكامل، رقم الهاتف المحمول، عنوان التوصيل بالتفصيل، والبريد الإلكتروني.",
        },
        {
          icon: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`,
          title: "٢. أمان المدفوعات والمعاملات",
          text: "تتم جميع عمليات الدفع الإلكتروني عبر بوابات دفع معتمدة ومطابقة لأعلى معايير الأمان العالمية (PCI-DSS). متجر MK Galácticos لا يخزن ولا يطلع إطلاقاً على أرقام بطاقتك الائتمانية أو الرموز السرية.",
        },
        {
          icon: `<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>`,
          title: "٣. استخدام بيانات الشحن والتوصيل",
          text: "تُستخدم بيانات عنوانك ورقم هاتفك حصرياً من قِبل فريق التوصيل لتوصيل طردك، وإرسال تحديثات حالة الشحنة، والتواصل معك لتسليم القميص بأمان.",
        },
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "٤. عدم مشاركة أو بيع البيانات",
          text: "خصوصيتك خط أحمر. نحن لا نبيع ولا نؤجر ولا نشارك بياناتك الشخصية أو سجل مشترياتك مع أي شركات إعلانية أو أطراف خارجية تحت أي ظرف من الظروف.",
        },
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "٥. حماية الحسابات وكلمات المرور",
          text: "كلمات المرور مشفرة ومحمية بأحدث تقنيات التشفير الرقمي. نطبق إجراءات أمنية صارمة لمنع أي وصول غير مصرح به لحسابك أو معلوماتك.",
        },
        {
          icon: `<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>`,
          title: "٦. التخزين المحلي والتفضيلات",
          text: "نستخدم ملفات التخزين المحلي الضرورية فقط لحفظ جلسة تسجيل الدخول، والاحتفاظ بمحتويات سلة المشتريات، وتذكر تفضيلاتك للغة (عربي/إنجليزي) وثيم الموقع (دارك/لايت).",
        },
        {
          icon: `<path d="M20 6L9 17l-5-5"/>`,
          title: "٧. حقوقك في بياناتك",
          text: "لك كامل الحق في تعديل بياناتك الشخصية، أو تحديثها، أو طلب حذف حسابك وبياناتك نهائياً من الموقع في أي وقت من خلال ملفك الشخصي أو بالتواصل مع الدعم.",
        },
        {
          icon: `<path d="M3 6h18v12H3z"/><path d="M3 7l9 7 9-7"/>`,
          title: "٨. التواصل بشأن الخصوصية",
          text: "إذا كانت لديك أي استفسارات أو ملاحظات حول خصوصية بياناتك، يمكنك التواصل معنا في أي وقت عبر نافذة تواصل معنا.",
        },
      ],
    },
  },
  es: {
    close: "Cerrar",
    terms: {
      title: "Términos y Condiciones",
      lastUpdated: "Última actualización: mayo de 2025",
      badgeIcon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M12 6v6M9 9h6"/>`,
      sections: [
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "1. Aceptación de los Términos",
          text: "Al acceder, navegar o realizar pedidos en MK Galácticos, aceptas regirte por estos Términos y Condiciones, nuestra Política de Privacidad y las condiciones de venta aplicables. Si no estás de acuerdo, por favor no uses nuestra plataforma.",
        },
        {
          icon: `<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>`,
          title: "2. Productos y Estampados Personalizados",
          text: "Ofrecemos camisetas oficiales, colecciones retro y ropa de aficionado. Las camisetas con estampados personalizados (nombre y número) se confeccionan exclusivamente para ti y no pueden ser canceladas ni devueltas una vez iniciado el proceso, salvo tara o defecto de fábrica.",
        },
        {
          icon: `<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>`,
          title: "3. Pedidos y Precios",
          text: "Todos los precios se indican en Libras Egipcias (EGP). Nos esforzamos por garantizar la máxima precisión y nos reservamos el derecho de corregir cualquier error antes del envío del pedido.",
        },
        {
          icon: `<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>`,
          title: "4. Envíos y Entregas",
          text: "Ofrecemos envíos a todo Egipto (3-5 días hábiles para el envío estándar, 1-2 días para el envío exprés en El Cairo, Guiza y Caliubia). En caso de rechazo de entrega sin error atribuible a la tienda, el cliente asume los gastos de envío completos.",
        },
        {
          icon: `<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z"/>`,
          title: "5. Fan Requests y Comunidad",
          text: "La función Fan Requests permite proponer y votar conceptos de camisetas. Al enviar una propuesta, confirmas que es original y otorgas a MK Galácticos una licencia no exclusiva para desarrollarla o producirla si la comunidad la aprueba.",
        },
        {
          icon: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`,
          title: "6. Propiedad Intelectual",
          text: "Todos los logotipos, emblemas, coronas distintivas, imágenes y diseños de MK Galácticos son propiedad intelectual exclusiva de la marca y no pueden ser reproducidos ni utilizados sin consentimiento previo por escrito.",
        },
        {
          icon: `<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>`,
          title: "7. Conducta y Cuentas de Usuario",
          text: "Los usuarios deben proporcionar información veraz en su registro y compra. Cualquier conducta fraudulenta o abuso de cupones puede derivar en la cancelación de pedidos y suspensión de la cuenta.",
        },
        {
          icon: `<path d="M3 6h18v12H3z"/><path d="M3 7l9 7 9-7"/>`,
          title: "8. Modificaciones y Contacto",
          text: "Nos reservamos el derecho de actualizar estos términos periódicamente. El uso continuado del sitio implica su aceptación. Para cualquier duda, contáctanos a través de nuestro canal de Contacto.",
        },
      ],
    },
    privacy: {
      title: "Política de Privacidad",
      lastUpdated: "Última actualización: mayo de 2025",
      badgeIcon: `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
      sections: [
        {
          icon: `<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>`,
          title: "1. Datos que Recopilamos",
          text: "Recopilamos únicamente los datos necesarios para gestionar tus pedidos y ofrecerte la mejor experiencia: tu nombre completo, número de teléfono móvil, dirección de entrega y correo electrónico.",
        },
        {
          icon: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`,
          title: "2. Seguridad y Pasarelas de Pago",
          text: "Todas las transacciones se realizan a través de pasarelas de pago certificadas con el estándar PCI-DSS. MK Galácticos nunca almacena ni tiene acceso a los números completos de tu tarjeta ni códigos CVV.",
        },
        {
          icon: `<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>`,
          title: "3. Gestión y Envío de Pedidos",
          text: "Tu dirección y teléfono se emplean exclusivamente por nuestro equipo de logística para transportar tus camisetas, enviarte avisos de entrega y coordinar la recepción.",
        },
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "4. No Venta de Información Personal",
          text: "Tu privacidad es esencial. Nunca vendemos, alquilamos ni transferimos tus datos personales o historial de compras a terceros o plataformas publicitarias.",
        },
        {
          icon: `<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>`,
          title: "5. Seguridad y Cifrado de Cuentas",
          text: "Las contraseñas de las cuentas están protegidas mediante avanzados algoritmos de cifrado. Mantenemos rigurosas medidas para evitar cualquier acceso no autorizado.",
        },
        {
          icon: `<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>`,
          title: "6. Almacenamiento Local y Preferencias",
          text: "Utilizamos el almacenamiento local del navegador únicamente para mantener tu sesión activa, conservar los productos de tu carrito y recordar tu idioma y tema (Oscuro/Claro).",
        },
        {
          icon: `<path d="M20 6L9 17l-5-5"/>`,
          title: "7. Tus Derechos sobre tus Datos",
          text: "Tienes pleno derecho a revisar, modificar o solicitar la eliminación total de tus datos personales en cualquier momento desde tu perfil o contactando a soporte.",
        },
        {
          icon: `<path d="M3 6h18v12H3z"/><path d="M3 7l9 7 9-7"/>`,
          title: "8. Consultas de Privacidad",
          text: "Para cualquier pregunta relacionada con el tratamiento de tus datos personales, puedes contactar en cualquier momento con nosotros a través del modal de Contacto.",
        },
      ],
    },
  },
};

export function openLegalModal(type = "terms") {
  const lang = getLanguage();
  const dict = DATA[lang] || DATA.en;
  const entry = dict[type] || dict.terms;
  const isRtl = lang === "ar";
  const isLight = document.documentElement.getAttribute("data-theme") === "light";

  // Existing modal check
  let overlay = document.getElementById("legalModalOverlay");
  if (overlay) overlay.remove();

  overlay = document.createElement("div");
  overlay.id = "legalModalOverlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.dir = isRtl ? "rtl" : "ltr";

  overlay.style.cssText = `
    position: fixed; inset: 0; background: ${isLight ? "rgba(45, 20, 40, 0.45)" : "rgba(4, 4, 6, 0.85)"};
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    display: flex; align-items: center; justify-content: center;
    z-index: 9999; padding: 16px; font-family: 'Poppins', 'Cairo', sans-serif;
    animation: legalFadeIn 0.25s ease;
  `;

  const wrap = document.createElement("div");
  wrap.style.cssText = `
    position: relative; width: 100%; max-width: 660px; max-height: 88vh;
    display: flex; flex-direction: column; border-radius: 24px;
    background: ${isLight ? "linear-gradient(180deg, #ffffff 0%, #faf8f5 100%)" : "linear-gradient(180deg, #16161b 0%, #0d0d10 100%)"};
    border: 1px solid rgba(242, 182, 50, 0.42);
    box-shadow: ${isLight ? "0 24px 64px rgba(58, 15, 52, 0.16), 0 0 24px rgba(234, 170, 0, 0.12)" : "0 24px 64px rgba(0, 0, 0, 0.85), 0 0 32px rgba(242, 182, 50, 0.08)"};
    padding: 30px 32px 20px; color: ${isLight ? "#3a0f34" : "#f5f1e8"}; overflow: hidden;
  `;

  // Close X button
  const closeX = document.createElement("button");
  closeX.type = "button";
  closeX.setAttribute("aria-label", dict.close);
  closeX.style.cssText = `
    position: absolute; top: 16px; ${isRtl ? "left: 16px" : "right: 16px"};
    width: 36px; height: 36px; border: 0; background: transparent;
    color: ${isLight ? "#8c6786" : "#c5a059"}; border-radius: 50%; display: grid; place-items: center;
    cursor: pointer; transition: all 0.15s ease;
  `;
  closeX.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  closeX.addEventListener("mouseenter", () => {
    closeX.style.background = "rgba(242, 182, 50, 0.14)";
    closeX.style.color = isLight ? "#3a0f34" : "#fff";
  });
  closeX.addEventListener("mouseleave", () => {
    closeX.style.background = "transparent";
    closeX.style.color = isLight ? "#8c6786" : "#c5a059";
  });
  closeX.addEventListener("click", () => overlay.remove());

  // Header
  const header = document.createElement("div");
  header.style.cssText = "text-align: center; margin-bottom: 20px; flex-shrink: 0;";

  const badge = document.createElement("div");
  badge.style.cssText = `
    display: inline-grid; place-items: center; width: 50px; height: 50px;
    border-radius: 50%; border: 1.5px solid #f2b632; background: rgba(242, 182, 50, 0.08);
    color: #f2b632; margin-bottom: 10px; box-shadow: 0 0 16px rgba(242, 182, 50, 0.2);
  `;
  badge.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${entry.badgeIcon}</svg>`;

  const title = document.createElement("h2");
  title.textContent = entry.title;
  title.style.cssText = "font-size: 24px; font-weight: 800; color: #f2b632; margin: 0; letter-spacing: -0.3px;";

  const updated = document.createElement("span");
  updated.textContent = entry.lastUpdated;
  updated.style.cssText = `display: inline-block; font-size: 12px; color: ${isLight ? "#63365c" : "#8e8a82"}; margin-top: 4px;`;

  header.appendChild(badge);
  header.appendChild(title);
  header.appendChild(updated);

  // Body
  const body = document.createElement("div");
  body.style.cssText = `
    overflow-y: auto; padding-${isRtl ? "left" : "right"}: 6px; display: flex;
    flex-direction: column; gap: 14px; margin-bottom: 16px;
  `;

  entry.sections.forEach((sec) => {
    const secBox = document.createElement("div");
    secBox.style.cssText = `
      display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px;
      border-radius: 12px; background: ${isLight ? "#f7f4ed" : "rgba(255, 255, 255, 0.025)"};
      border: 1px solid ${isLight ? "rgba(58, 15, 52, 0.08)" : "rgba(255, 255, 255, 0.06)"};
    `;

    const secIcon = document.createElement("div");
    secIcon.style.cssText = `
      width: 30px; height: 30px; border-radius: 8px; background: rgba(242, 182, 50, 0.12);
      color: #f2b632; display: grid; place-items: center; flex-shrink: 0; margin-top: 2px;
    `;
    secIcon.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${sec.icon}</svg>`;

    const secContent = document.createElement("div");
    secContent.style.cssText = "display: flex; flex-direction: column; gap: 3px;";

    const secTitle = document.createElement("h3");
    secTitle.textContent = sec.title;
    secTitle.style.cssText = `font-size: 13.5px; font-weight: 800; color: ${isLight ? "#3a0f34" : "#ffffff"}; margin: 0;`;

    const secText = document.createElement("p");
    secText.textContent = sec.text;
    secText.style.cssText = `font-size: 12.5px; color: ${isLight ? "#63365c" : "#a8a49c"}; line-height: 1.55; margin: 0;`;

    secContent.appendChild(secTitle);
    secContent.appendChild(secText);
    secBox.appendChild(secIcon);
    secBox.appendChild(secContent);
    body.appendChild(secBox);
  });

  // Footer
  const footer = document.createElement("div");
  footer.style.cssText = `flex-shrink: 0; display: flex; justify-content: flex-end; padding-top: 10px; border-top: 1px solid ${isLight ? "rgba(58, 15, 52, 0.1)" : "rgba(255, 255, 255, 0.08)"};`;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = dict.close;
  closeBtn.style.cssText = `
    padding: 8px 22px; border: 1px solid ${isLight ? "rgba(58, 15, 52, 0.18)" : "rgba(255, 255, 255, 0.16)"}; border-radius: 10px;
    background: transparent; color: ${isLight ? "#3a0f34" : "#f5f1e8"}; font-size: 13px; font-weight: 700;
    cursor: pointer; transition: background 0.15s ease;
  `;
  closeBtn.addEventListener("mouseenter", () => {
    closeBtn.style.background = isLight ? "rgba(58, 15, 52, 0.06)" : "rgba(255, 255, 255, 0.08)";
  });
  closeBtn.addEventListener("mouseleave", () => {
    closeBtn.style.background = "transparent";
  });
  closeBtn.addEventListener("click", () => overlay.remove());

  footer.appendChild(closeBtn);

  wrap.appendChild(closeX);
  wrap.appendChild(header);
  wrap.appendChild(body);
  wrap.appendChild(footer);
  overlay.appendChild(wrap);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  document.addEventListener(
    "keydown",
    function onEsc(e) {
      if (e.key === "Escape") {
        overlay.remove();
        document.removeEventListener("keydown", onEsc);
      }
    },
    { once: true }
  );

  document.body.appendChild(overlay);
}
