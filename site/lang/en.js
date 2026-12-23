/**
 * site/lang/en.js — English text for the whole website.
 * ar.js and es.js MUST have exactly the same keys. English is also the fallback
 * for any key that's missing in the other two.
 */
export default {
  meta: {
    homeTitle: "MK Galácticos — Football Kits for True Fans",
    description: "Premium football kits and apparel for true fans around the world.",
  },
  nav: { home: "Home", products: "View All Products", collections: "Collections", legendCards: "Legend Cards", fanRequests: "Fan Requests", profile: "Profile", menu: "Menu", close: "Close" },
  header: {
    search: "Search",
    searchPlaceholder: "Search for kits, players, teams…",
    language: "Language",
    theme: "Switch theme",
    wishlist: "Wishlist",
    cart: "Cart",
    login: "Login",
    signup: "Sign up",
    account: "My account",
    orders: "My orders",
    dashboard: "Dashboard",
    logout: "Log out",
    skip: "Skip to content",
    myCart: "My Cart",
    itemsCount: "{n} items",
    emptyCart: "Your cart is empty",
    subtotal: "Subtotal",
    viewCart: "View Cart",
    guestCartNotice: "You must be signed in to view your cart.",
    signInRequired: "Sign in required",
    signInToAccess: "Please sign in to view your cart items and complete your order.",
    signInBtn: "Sign In",
    createAccount: "Don't have an account? Create one",
  },
  common: {
    shopNow: "Shop Now",
    viewAll: "View All Products",
    discoverNow: "Discover Now",
    requestNow: "Request Now",
    subscribe: "Subscribe",
    loading: "Loading…",
    retry: "Try again",
    loadError: "We couldn't load this right now.",
    outOfStock: "Out of stock",
    newArrival: "New",
    addToWishlist: "Add to wishlist",
    removeFromWishlist: "Remove from wishlist",
    chooseOptions: "Choose size",
    reviews: "reviews",
    explore: "Explore",
  },
  home: {
    hero: {
      badge: "NEW KIT",
      name: "Mbappé",
      number: "#10",
      title: "Mbappé #10",
      subtitle: "Real Madrid 2025/26",
      cta: "Shop Now",
    },
    benefits: [
      { title: "100% Authentic", text: "Original & Official Kits" },
      { title: "Worldwide Shipping", text: "Fast & Reliable Delivery" },
      { title: "Secure Payments", text: "100% Safe Checkout" },
      { title: "Premium Quality", text: "The Best for True Fans" },
    ],
    popular: { title: "Popular kits", empty: "No kits to show yet." },
    collections: {
      title: "Shop by Collection",
      empty: "Collections are coming soon.",
      women: { title: "Women's Collection", text: "Style. Power. You. Premium crop tops for every queen." },
    },
    stats: [
      { value: "3,000+", label: "Happy Customers" },
      { value: "1,200+", label: "Orders Delivered" },
      { value: "40+", label: "Countries Reached" },
      { value: "4.9/5", label: "Customer Rating" },
    ],
    promos: {
      fan: { title: "Fan Requests", text: "Can't find your favorite kit?\nTell us what you want,\nwe'll make it happen.", cta: "Request Now" },
      drops: { title: "Exclusive Drops", text: "Limited editions.\nUnique designs.\nOnly at MK Galácticos.", cta: "Discover Now" },
      newsletter: {
        title: "Join the Galácticos Family",
        text: "Get exclusive offers, new drops & updates.",
        placeholder: "Enter your email",
        button: "Subscribe",
        invalid: "Please enter a valid email address.",
        soon: "Thanks! Newsletter sign-up will open very soon.",
      },
    },
  },
  footer: {
    tagline: "Premium football kits and apparel for true fans around the world.",
    shop: { title: "Shop", all: "All Products", new: "New Arrivals", best: "Best Sellers", sale: "Sale", legendCards: "Legend Cards" },
    service: { title: "Customer Service", shipping: "Shipping & Delivery", returns: "Returns & Exchanges", faq: "FAQ", contact: "Contact Us" },
    company: { title: "Company", about: "About Us", story: "Our Story", careers: "Careers", press: "Press" },
    legal: { title: "Legal", terms: "Terms & Conditions", privacy: "Privacy Policy", refund: "Refund Policy" },
    accept: "We Accept",
    cod: "Cash on Delivery",
    rights: "All rights reserved.",
    social: "Follow us",
  },
  contactModal: {
    title: "Contact Us",
    subtitle: "Got questions or feedback? Drop us a message!",
    emailLabel: "Email",
    emailPlaceholder: "Enter a valid email address",
    nameLabel: "Name",
    namePlaceholder: "Enter your Name",
    messageLabel: "Your message",
    messagePlaceholder: "Your message...",
    send: "SEND",
    sending: "Sending...",
    success: "Your message has been sent successfully. Our support team will contact you soon.",
    error: "Failed to send your message. Please try again.",
    validation: {
      nameRequired: "Please enter your name.",
      emailRequired: "Please enter your email.",
      emailInvalid: "Please enter a valid email address.",
      messageRequired: "Please enter your message.",
    },
    followUs: "Follow MK GALÁCTICOS",
    phone: "PHONE",
    location: "OUR LOCATION",
    worldwide: "Worldwide Delivery",
    close: "Close",
  },
  shippingReturns: {
    breadcrumb: {
      home: "Home",
      current: "Returns & Shipping",
    },
    hero: {
      title: "Returns & Shipping",
      subtitle: "We want you to be 100% satisfied with your order. Learn about our return process and shipping options.",
    },
    nav: {
      returnsHeader: "Returns & Exchanges",
      policy: "Returns Policy",
      customPrints: "Custom Prints & Fan Kits",
      howToReturn: "How to Return",
      refunds: "Refunds & Settlement",
      shippingHeader: "Shipping & Delivery",
      shippingInfo: "Shipping Information",
      areas: "Shipping Areas",
      times: "Delivery Times",
      costs: "Shipping Costs",
      tracking: "Order Tracking",
      helpHeader: "Assistance",
      needHelp: "Need Help?",
    },
    returns: {
      title: "RETURNS & EXCHANGES",
      overview: "We accept returns and size exchanges within 14 days of receiving your order. Items must be unworn, in original condition with all tags attached, and you must contact our customer service team first to initiate the return process.",
      badges: {
        window: { title: "14 Days", desc: "Return Window" },
        condition: { title: "Unworn", desc: "Original Condition" },
        tags: { title: "Original Tags", desc: "Attached & Intact" },
        contact: { title: "Contact Support", desc: "Required to Initiate" },
      },
      notices: {
        courierDoor: {
          title: "Refusal at Delivery",
          text: "If you decide to reject and return the order directly with the courier upon delivery, you will be responsible for the full shipping fees, unless there was an error in the order on our part.",
        },
        storeError: {
          title: "Our Error Guarantee",
          text: "In the rare event that an error was made by MK Galácticos (wrong size, defective kit, or incorrect item), please pay the delivery fee to the courier at the door and contact us immediately. We will promptly resolve the issue and either refund your payment or dispatch the correct replacement completely free of charge.",
        },
      },
      custom: {
        title: "CUSTOM PRINTS & FAN REQUESTS",
        customItem: {
          badge: "Special Policy",
          title: "Custom Printed Kits (Name & Number)",
          text: "Any jersey featuring custom personalized printing (player name, personal name, or custom numbers) is final sale and cannot be returned or exchanged under any circumstances, except in the case of a printing or manufacturing defect on our part.",
        },
        fanRequests: {
          badge: "Standard Policy",
          title: "Fan Requests Collection",
          text: "Fan Requests are handled as standard store inventory and are eligible for regular returns and exchanges, provided they do not feature custom personalized printing.",
        },
      },
      howTo: {
        title: "HOW TO RETURN",
        steps: [
          { num: "1", title: "Contact Support", desc: "Message customer service with your order details and reason for return." },
          { num: "2", title: "Choose Method", desc: "Select either Courier Pickup from your doorstep or an In-Person Meetup." },
          { num: "3", title: "Secure & Document", desc: "Pack the parcel securely and take a photo before handing it over." },
          { num: "4", title: "Inspection & Refund", desc: "Receive your refund promptly once the item is inspected." },
        ],
        methods: {
          courier: {
            title: "Option 1: Courier Pickup from Your Location",
            desc: "A courier will be dispatched to your address to collect the returned item.",
            rules: [
              "You must place the item in a securely sealed package.",
              "You must take a clear photograph of the sealed package before handing it to the courier as proof of handover.",
              "The customer covers the courier delivery fee for the pickup service.",
              "After reaching our warehouse and passing quality inspection, your refund is transferred electronically within a maximum of 5 business days. Cash on pickup is strictly not available.",
            ],
          },
          inPerson: {
            title: "Option 2: Hand Delivery & In-Person Meetup",
            desc: "Coordinate directly with our support team to meet in person.",
            rules: [
              "We agree on a convenient time and designated meetup location.",
              "The item is inspected on the spot directly in your presence.",
              "If approved, your refund is processed immediately on the spot via instant electronic transfer (InstaPay / Mobile Wallet) or cash hand-to-hand.",
            ],
          },
        },
      },
      refunds: {
        title: "REFUNDS & TIMELINES",
        text: "Refunds for courier returns are processed via electronic transfer (InstaPay, bank transfer, or mobile wallet) within a maximum of 5 business days after inspection. For in-person returns, instant settlement is available on the spot.",
      },
    },
    shipping: {
      title: "SHIPPING & DELIVERY",
      subtitle: "We deliver your passion swiftly and safely across Egypt.",
      cards: {
        areas: {
          title: "SHIPPING AREAS",
          standardTitle: "Standard Delivery",
          standardText: "Covers all governorates across Egypt.",
          expressTitle: "Express Delivery",
          expressText: "Available exclusively in Cairo, Giza, and Qalyubia.",
        },
        times: {
          title: "DELIVERY TIMES",
          standardTitle: "Standard Shipping",
          standardText: "3 – 5 business days.",
          expressTitle: "Express Shipping",
          expressText: "1 – 2 business days.",
        },
        costs: {
          title: "SHIPPING COSTS",
          text: "Shipping fees are calculated automatically during checkout based on your selected method and governorate.",
          coupons: "Free shipping is available exclusively through special promotional coupons.",
        },
        tracking: {
          title: "ORDER TRACKING",
          text: "You can check your order status anytime by visiting the 'Orders' section in your account.",
          support: "Our support team is always available to provide you with live tracking updates.",
        },
      },
    },
    help: {
      title: "Need Help?",
      text: "Our support team is here to assist you with any questions regarding your order, delivery, or return.",
      button: "Contact Support",
    },
  },
  termsModal: {
    title: "Terms & Conditions",
    lastUpdated: "Last updated: May 2025",
    close: "Close",
    sections: [
      {
        icon: "shield",
        title: "1. Acceptance of Terms",
        text: "By accessing, browsing, or placing orders on MK Galácticos, you agree to be bound by these Terms & Conditions, our Privacy Policy, and applicable sales terms. If you do not agree, please do not use our platform.",
      },
      {
        icon: "tag",
        title: "2. Products & Custom Printing",
        text: "We offer authentic match kits, retro collections, and fan apparel. All product sizes conform to standard guides. Custom printed jerseys featuring personalized names and numbers are tailored exclusively for you and cannot be cancelled, modified, or returned once printing begins, unless defective.",
      },
      {
        icon: "cash",
        title: "3. Orders & Pricing",
        text: "All prices are listed in Egyptian Pounds (EGP). While we strive for absolute accuracy, we reserve the right to correct any typographical or pricing errors before order fulfillment. Orders are confirmed upon verification.",
      },
      {
        icon: "truck",
        title: "4. Shipping & Delivery Terms",
        text: "We provide delivery across Egypt (3–5 business days for standard delivery, 1–2 days for express delivery in Cairo, Giza, and Qalyubia). In case of refusal upon delivery without a fault on our part, the customer is responsible for the full shipping fees.",
      },
      {
        icon: "star",
        title: "5. Fan Requests & Community Hub",
        text: "Our Fan Requests feature empowers fans to propose and vote on kit concepts. By submitting a concept, you confirm the idea is your own and grant MK Galácticos a non-exclusive license to evaluate, develop, or produce community-approved designs. Submission does not guarantee production.",
      },
      {
        icon: "lock",
        title: "6. Intellectual Property & Brand Assets",
        text: "All logos, graphics, trademarks, custom crests, product imagery, and website assets of MK Galácticos are the intellectual property of the brand and cannot be used, reproduced, or distributed without prior written consent.",
      },
      {
        icon: "user",
        title: "7. User Conduct & Accounts",
        text: "Users agree to provide true and accurate information during registration and checkout. Any fraudulent behavior, system disruption, or unauthorized use of promotional coupons may result in order cancellation and account suspension.",
      },
      {
        icon: "mail",
        title: "8. Changes to Terms & Contact",
        text: "We reserve the right to modify these terms as our services evolve. Continued use of MK Galácticos indicates your acceptance of updated terms. If you have questions, our support team is available via our Contact Us channel.",
      },
    ],
  },
  privacyModal: {
    title: "Privacy Policy",
    lastUpdated: "Last updated: May 2025",
    close: "Close",
    sections: [
      {
        icon: "user",
        title: "1. Information We Collect",
        text: "We collect only essential details necessary to process your orders and enhance your shopping experience: your full name, mobile number, delivery address, and email address.",
      },
      {
        icon: "lock",
        title: "2. Payment Security & Encryption",
        text: "All payment transactions are handled through certified, PCI-DSS compliant secure payment gateways. MK Galácticos never stores or has access to your full credit card numbers or security CVVs.",
      },
      {
        icon: "truck",
        title: "3. Order Fulfillment & Delivery",
        text: "Your shipping address and phone number are strictly utilized by our delivery operations to dispatch your kits, send delivery notifications, and ensure prompt arrival at your doorstep.",
      },
      {
        icon: "shield",
        title: "4. No Third-Party Data Selling",
        text: "Your trust is paramount. We never sell, rent, or trade your personal data, shopping history, or contact information to advertisers, marketing brokers, or any third party.",
      },
      {
        icon: "shield",
        title: "5. Password & Data Safeguards",
        text: "Account passwords are encrypted using state-of-the-art cryptographic hashing algorithms. We maintain robust electronic safeguards to protect all user data against unauthorized access.",
      },
      {
        icon: "globe",
        title: "6. Essential Storage & Preferences",
        text: "We utilize local browser storage strictly to maintain your active login session, preserve your shopping cart items, and remember your preferred website theme (Dark/Light) and language.",
      },
      {
        icon: "check",
        title: "7. Your Data Rights",
        text: "You retain full control over your personal data. You may review, edit, or request complete account deletion at any time directly through your account profile or by contacting support.",
      },
      {
        icon: "mail",
        title: "8. Privacy Inquiries",
        text: "If you have questions, concerns, or requests regarding how your personal information is handled, our support team is available at any time via the Contact Us modal.",
      },
    ],
  },
  aboutModal: {
    title: "About MK Galácticos",
    subtitle: "The official jersey house crafted by true fans, for true fans.",
    close: "Close",
    intro: "MK Galácticos is not just an online store — it is a sanctuary dedicated to the culture, history, and passion of football kits. We curate official match jerseys, iconic retro classics, player-issue editions, and limited concepts with uncompromising craftsmanship.",
    pillars: [
      {
        icon: "shield",
        title: "Uncompromising Quality",
        text: "Authentic match-grade breathable fabrics, precise heat-transfer badges, and player-version details that honor the beauty of the game.",
      },
      {
        icon: "star",
        title: "Iconic Retro Archive",
        text: "Relive golden football eras with meticulously preserved and remade retro classics from the world's most legendary teams and icons.",
      },
      {
        icon: "cube",
        title: "Fan Requests Hub",
        text: "The first platform that empowers fans to pitch custom kit concepts, vote with the community, and see dream designs brought to life.",
      },
      {
        icon: "heart",
        title: "Dedicated Women's Line",
        text: "Thoughtfully tailored fits and premium cuts designed specifically for female football lovers who live and breathe the sport.",
      },
      {
        icon: "tag",
        title: "Official Custom Printing",
        text: "Personalize your kit with your own name and number or your favorite legend's font, complete with official tournament badges.",
      },
      {
        icon: "truck",
        title: "Express Delivery & Unboxing",
        text: "Fast, reliable shipping across Egypt with luxury protective packaging that makes receiving every jersey an unboxing celebration.",
      },
    ],
  },
  storyModal: {
    title: "Our Story",
    subtitle: "From a university coding assignment to the home of true Galácticos.",
    close: "Close",
    founderLabel: "Founder & Creative Lead",
    chapters: [
      {
        tag: "Chapter 1",
        title: "The Spark & Milan 2016",
        text: "It all began with pure passion. As a Computer Science student, I was assigned a university coursework project to build a web application. Like many, an e-commerce website was the obvious technical challenge. But a deeper thought struck me: 'If I were to dedicate my life to building a brand that sells something I truly cherish, what would it be?' In less than sixty seconds, the answer was crystal clear: football kits. Collecting is my ultimate joy in life — the thrill of hunting down and completing full sets of iconic pieces. At the same time, I am a die-hard Real Madrid supporter. The very first football match I ever witnessed in my life was the 2016 UEFA Champions League Final in Milan. That climactic fifth penalty taken by Cristiano Ronaldo — ripping off his shirt, the iconic warrior physique, the sheer euphoria of victory, and his teammates embracing him — mesmerized me as a child. That single golden moment tied my heart to football and jersey culture forever.",
      },
      {
        tag: "Chapter 2",
        title: "The Collector's Dilemma",
        text: "As I grew older and began actively collecting shirts of my favorite clubs and legends, I constantly hit four painful walls: 1) Kit Scarcity: Legendary editions were rarely available locally, or came locked with only one specific player print that didn't match what I wanted. 2) The Birthday Rush: Every time a close friend's birthday crept up and I wanted to gift them a dream kit, delivery times stretched for weeks, arriving long after the celebration was over. 3) Ignored Fan Concepts: I would imagine breathtaking concept kits in my head and message boutique pages, only to be met with silence, knowing thousands of fans would cherish those exact designs. 4) Neglecting Female Fans: I always romanticized Champions League Wednesday date nights — cheering alongside my partner in matching jerseys — only to find the entire market offering virtually nothing fitted for women, save for the occasional generic Brazil top.",
      },
      {
        tag: "Chapter 3",
        title: "The Mission & Revolution",
        text: "That was the turning point. MK Galácticos transformed from a mere university submission into an urgent personal mission: to eliminate every single barrier that frustrated me and fellow collectors. We set out to offer rare historical kits alongside modern releases with total customization freedom, instituted rapid express delivery for last-minute gifts, launched the Fan Requests hub to bring community-voted ideas into reality, and created a dedicated Women's Collection tailored specifically for female football fans.",
      },
      {
        tag: "Chapter 4",
        title: "From Solo Craft to Community",
        text: "What started on a student laptop with a single pair of hands handling every line of code, every design, and every package with love, steadily grew. Today, with a passionate team and thousands of satisfied fans across the country, MK Galácticos stands as proof of what happens when genuine fan obsession meets modern craftsmanship. We know where we came from, and this is just the beginning of our legacy.",
      },
    ],
  },
  catalog: {
    title: "All Products",
    subtitle: "Explore our premium football kits, rare editions, and authentic club apparel.",
    showing: "Showing",
    products: "products",
    sortBy: "Sort by:",
    newest: "Newest First",
    oldest: "Oldest First",
    popular: "Most Popular",
    priceAsc: "Price: Low to High",
    priceDesc: "Price: High to Low",
    filters: "Filters",
    resetAll: "Reset All",
    collections: "Collections",
    allCollections: "All Collections",
    categories: "Categories",
    allProducts: "All Products",
    clubKits: "Club Kits",
    nationalTeams: "National Teams",
    retroEditions: "Retro Editions",
    trainingWear: "Training Wear",
    typeGender: "Type & Gender",
    allGenders: "All Genders",
    men: "Men",
    women: "Women",
    kids: "Kids",
    sizes: "Sizes",
    printType: "Print Type",
    allPrints: "All Prints",
    playersPrinting: "Players Printing",
    customPrinting: "Custom Printing",
    availability: "Availability",
    allItems: "All Items",
    inStockOnly: "In Stock Only",
    priceRange: "Price Range (EGP)",
    min: "Min:",
    max: "Max:",
    maxPrice: "Max Price",
    noProductsFound: "No Products Found",
    noProductsHint: "Try adjusting your search criteria or resetting filters.",
    clearFilters: "Clear All Filters",
  },
  product: {
    share: "Share:",
    description: "Description",
    prints: "Available Prints",
    printNone: "None",
    customPrint: "Custom Print",
    customNamePlaceholder: "Player Name (e.g. RONALDO)",
    customNumberPlaceholder: "Number (e.g. 7)",
    typeGender: "Type (Gender)",
    men: "Men",
    women: "Women",
    size: "Size",
    sizeGuide: "Size Guide",
    outOfStock: "Out of Stock",
    addToCart: "ADD TO CART",
    badge1Title: "100% Authentic",
    badge1Sub: "Official Products",
    badge2Title: "Premium Quality",
    badge2Sub: "Best Materials",
    badge3Title: "Easy Returns",
    badge3Sub: "14 Days Return",
    reviewsTitle: "Customer Ratings & Reviews",
    review: "review",
    reviews: "reviews",
    verifiedRatings: "Verified ratings",
    verifiedBuyer: "Verified Buyer",
    noReviewsYet: "No reviews yet",
    beTheFirst: "Be the first to review this iconic kit after receiving your order!",
    writeReview: "Write a Review",
    youMayAlsoLike: "You May Also Like",
    signInRequired: "Please sign in to add items to your cart.",
  },
  search: {
    resultsTitle: "Search Results",
    foundFor: "Showing results for",
    viewAllResults: "View all results for",
    noProductsMatching: "No products found matching",
    searching: "Searching...",
    itemsFound: "items found",
  },
  fanRequests: {
    subtitle: "VOICE OF THE MADRIDISTAS",
    title: "COMMUNITY FAN REQUESTS",
    desc: "Suggest legendary retro editions, classic player printings, or customized matchday grails. Vote on community submissions — once an approved kit hits 100 votes, it enters Coming Soon!",
    submitBtn: "SUBMIT A REQUEST",
    scopeCommunity: "Community Hub",
    scopeMine: "My Requests",
    statTotal: "Total Requests",
    statApproved: "Open for Voting",
    statComing: "Coming Soon",
    statAvailable: "Available On Site",
    searchPlaceholder: "Search fan requests...",
    filterAll: "All Requests",
    filterApproved: "Voting Open",
    filterComingSoon: "Coming Soon",
    filterAvailable: "Available On Site",
    sortVotes: "Most Voted",
    sortNewest: "Newest First",
    sortLeast: "Least Voted",
    modalSub: "COMMUNITY SUGGESTION",
    modalTitle: "Submit a Fan Request",
    modalDesc: "Have a rare vintage kit, iconic commemorative edition, or player kit you'd love us to produce? Tell our design team!",
    kitNameLabel: "Kit Name / Edition *",
    kitNamePlaceholder: "e.g. Real Madrid 2002 Zidane Volley Final",
    kitDescLabel: "Description & Details *",
    kitDescPlaceholder: "Include season, sponsor, special patches, or match details...",
    kitImageLabel: "Reference Photo *",
    uploadPrompt: "Click or drag image here",
    uploadLimit: "PNG, JPG, WEBP up to 5MB",
    changeImage: "Change Image",
    submitFormBtn: "SUBMIT FOR REVIEW",
    submitting: "Submitting...",
    statusProcessing: "Processing (AI)",
    statusPending: "Pending Review",
    statusApproved: "Voting Open",
    statusComingSoon: "Coming Soon",
    statusAvailableOnSite: "Available On Site",
    statusRejected: "Rejected",
    statusRejectedByAi: "Rejected by AI",
    voteGoal: "{count} / 100 votes to unlock Coming Soon",
    voteGoalReached: "100+ Votes Goal Reached!",
    rejectedReason: "Rejection Reason:",
    emptyTitle: "No requests found",
    emptyDesc: "No matching community requests right now. Be the first to suggest a legendary kit!",
    emptyMineDesc: "You haven't submitted any fan requests yet. Share your dream kit idea now!",
    emptyBtn: "Submit Request Now",
    loadError: "Could not load fan requests right now. Please try again.",
    retryBtn: "Retry",
    loginToVote: "Please sign in to vote on community requests.",
    loginToSubmit: "Please sign in to submit a fan request.",
    loginToViewMine: "Please sign in to view your submitted requests.",
    fillRequired: "Please enter the kit name and description.",
    imageRequired: "Please upload a reference photo for your kit request.",
    imageTooLarge: "Image size must not exceed 5MB.",
    submitSuccess: "Request submitted! It is now entering AI & team moderation.",
    submitFailed: "Failed to submit request.",
    voteFailed: "Could not update your vote.",
    cannotVoteStatus: "Only approved or live requests can be voted on.",
  },
  cart: {
    subtitle: "YOUR EXCLUSIVE SELECTION",
    title: "SHOPPING BAG",
    emptyTitle: "Your Shopping Bag is Empty",
    emptyDesc: "Explore our exclusive player editions, vintage classics, and collections to add your first kit.",
    exploreBtn: "EXPLORE PRODUCTS",
    guestTitle: "Sign In to View Your Shopping Bag",
    guestDesc: "Your bag stays synced with your MK Galácticos account across all your devices.",
    signInBtn: "SIGN IN",
    createAccount: "Create an Account",
    loadError: "Could not load your shopping bag right now. Please try again.",
    retryBtn: "Retry",
    itemsLabel: "{n} item(s) in your bag",
    size: "Size",
    men: "Men",
    women: "Women",
    customPrint: "Custom Print",
    playerPrint: "Player Print",
    printNone: "Print: None",
    remove: "Remove",
    continueShopping: "Continue Shopping",
    clearBag: "Clear Bag",
    clearing: "Clearing...",
    clearedSuccess: "Your shopping bag has been cleared.",
    removedSuccess: "Item removed from your shopping bag.",
    updateFailed: "Could not update item quantity.",
    summaryTitle: "Order Summary",
    promoPlaceholder: "Enter coupon code",
    apply: "Apply",
    removeCoupon: "Remove",
    availableCoupons: "Your Available Coupons:",
    couponApplied: "Coupon {code} applied!",
    couponRemoved: "Coupon removed.",
    couponNotFound: "Coupon not found or not available in your account.",
    couponMinOrder: "Minimum order amount of {amount} required for this coupon.",
    couponFreeShipping: "Free Shipping",
    couponShippingUpgrade: "Free Shipping Upgrade",
    subtotal: "Subtotal",
    discount: "Coupon Discount",
    shipping: "Shipping",
    shippingAtCheckout: "Calculated at checkout",
    totalEstimate: "Estimated Total",
    checkoutBtn: "PROCEED TO CHECKOUT",
    trustAuthentic: "100% Authentic Craftsmanship Guaranteed",
    trustShipping: "Express Delivery & Royal Packaging",
    trustSecure: "End-to-End Encrypted Secure Checkout",
  },
  collections: {
    subtitle: "DISCOVER ALL EDITIONS",
    title: "CURATED COLLECTIONS",
    bannerTitle: "HAVE A SPECIFIC KIT IN MIND?",
    bannerDesc: "Submit a fan request for rare vintage kits, retro printing, or customized editions and vote on community ideas.",
    bannerBtn: "SUBMIT FAN REQUEST",
    archiveSubtitle: "MK CURATED ARCHIVE",
    backToCollections: "← Back to Collections",
    explore: "EXPLORE COLLECTION",
    officialEdition: "OFFICIAL EDITION",
    featured: "FEATURED COLLECTION",
    communityTitle: "Have ideas? Share with us",
    communitySubtitle: "Join it to +300 Kit in our website",
    communitySearch: "Search...",
    communityBtn: "Contact us",
  },
  checkout: {
    subtitle: "SECURE ORDER COMPLETION",
    title: "CHECKOUT",
    step1: "Delivery Address",
    step2: "Shipping Method",
    step3: "Payment",
    step4: "Review",
    step1Title: "Delivery Address & Recipient",
    addNewAddress: "Add New Address",
    defaultLabel: "Address",
    noSavedAddresses: "You don't have any saved delivery addresses yet.",
    notesLabel: "Delivery Notes / Instructions (Optional)",
    notesPlaceholder: "e.g. Please call 30 mins before arrival",
    continueShipping: "Continue to Shipping",
    selectAddressWarn: "Please select or add a delivery address first.",
    step2Title: "Select Shipping Method",
    estimatedDays: "Estimated delivery: {n} day(s)",
    standardDelivery: "Standard delivery",
    noShippingMethods: "No active shipping methods available right now.",
    legendCardTitle: "Add a Legend Card",
    exploreLegendCards: "What are Legend Cards? →",
    optional: "Optional",
    noLegendCard: "No Legend Card",
    backAddress: "Back to Address",
    continuePayment: "Continue to Payment",
    selectShippingWarn: "Please select a shipping method.",
    step3Title: "Payment Method",
    paymentInstant: "Secure & Verified",
    comingSoon: "Coming Soon",
    noPaymentMethods: "No available payment methods right now.",
    backShipping: "Back to Shipping",
    reviewOrderBtn: "Review Order",
    selectPaymentWarn: "Please select an available payment method.",
    step4Title: "Order Review & Confirmation",
    reviewAddressLabel: "DELIVERY ADDRESS",
    reviewShippingPaymentLabel: "SHIPPING & PAYMENT",
    notesTag: "Notes",
    backPayment: "Back to Payment",
    placingOrder: "Placing Order...",
    placeOrderBtn: "PLACE ORDER NOW",
    qty: "Qty",
    totalLabel: "Total",
    missingDetailsWarn: "Please complete your address, shipping, and payment selections.",
    placeOrderError: "Could not complete your order. Please try again.",
    orderSuccessToast: "Order placed successfully!",
    orderNumberLabel: "Order Number",
    orderSuccessTitle: "Thank You! Your Order Has Been Placed",
    orderSuccessDesc: "Your order has been registered and is now being prepared by the MK Galácticos team.",
    trackOrderBtn: "VIEW ORDER DETAILS",
    confirmedEyebrow: "ORDER CONFIRMED",
    copiedOrderNumber: "Order number copied to clipboard.",
    successMetaTotal: "Order Total",
    successMetaShipping: "Shipping Method",
    successMetaAddress: "Destination",
    successMetaPayment: "Payment",
    addressModalSub: "DESTINATION DETAILS",
    addressModalTitle: "Add New Delivery Address",
    addressNameLabel: "Address Label *",
    addressNamePlaceholder: "e.g. Home, Work",
    recipientLabel: "Recipient Full Name *",
    phoneLabel: "Phone Number *",
    countryLabel: "Country *",
    govLabel: "Governorate *",
    areaLabel: "Area / District *",
    areaPlaceholder: "e.g. New Cairo / Heliopolis / Dokki",
    detailedAddressLabel: "Street Address, Building, Floor *",
    detailedAddressPlaceholder: "Building number, apartment, landmark...",
    addrNotesLabel: "Address Notes (Optional)",
    addrNotesPlaceholder: "Gate code, nearest landmark...",
    saveAddrBtn: "SAVE ADDRESS",
    fillAddressWarn: "Please fill in all required address fields.",
    saveAddrFailed: "Could not save the new address.",
    addressSaved: "Delivery address added successfully.",
    loadError: "Could not load checkout details right now.",
    guestTitle: "Sign In to Complete Your Order",
    guestDesc: "Please sign in with your MK Galácticos account to select your delivery address and place your order.",
    backToBag: "Back to Bag",
  },
  orders: {
    eyebrow: "ORDER TRACKING & SUMMARY",
    pageTitle: "ORDER DETAILS",
    listEyebrow: "YOUR ORDER ARCHIVE",
    listTitle: "MY ORDERS",
    viewList: "List",
    viewGrid: "Grid",
    backToOrders: "All My Orders",
    viewMyOrders: "View My Orders",
    viewDetails: "Track & Details",
    continueShopping: "Continue Shopping",
    startShopping: "Explore Jerseys",
    guestTitle: "Sign In to View Your Orders",
    guestDesc: "Sign in to your MK Galácticos account to track shipments, cancel eligible orders, and request invoices.",
    emptyTitle: "No Orders Yet",
    emptyDesc: "You haven't placed any orders yet. Explore the latest official jerseys to start your collection.",
    notFoundTitle: "Order Unavailable",
    notFoundDesc: "We couldn't find this order or it doesn't belong to your account.",
    placedOn: "Placed on",
    updatedAt: "Updated",
    itemsUnit: "item(s)",
    emailInvoice: "Email Invoice",
    sendingInvoice: "Sending...",
    invoiceSent: "Invoice sent to your email address.",
    invoiceError: "Could not send invoice. Please try again.",
    cancelOrder: "Cancel Order",
    cancelConfirmText: "Are you sure you want to cancel this order? This action cannot be undone.",
    keepOrder: "Keep Order",
    confirmCancelBtn: "Confirm Cancel",
    cancelling: "Cancelling...",
    cancelExpiredHint: "Cancellation is only available within 8 hours of placing the order.",
    cancelSuccess: "Order cancelled successfully.",
    cancelError: "Could not cancel this order.",
    trackingTitle: "Shipment Timeline",
    estimatedDelivery: "Estimated delivery",
    deliveredOn: "Delivered on",
    stepPlaced: "Order Placed",
    stepProcessing: "Preparing",
    stepShipped: "On the Way",
    stepDelivered: "Delivered",
    statusPending: "Pending",
    statusProcessing: "Processing",
    statusShipped: "Shipped",
    statusDelivered: "Delivered",
    statusCancelled: "Cancelled",
    statusNotReceived: "Not Received",
    statusRefunded: "Refunded",
    itemsTitle: "Order Items",
    qty: "Qty",
    summaryTitle: "Order Summary",
    subtotal: "Subtotal",
    legendCard: "Legend Card",
    shippingCost: "Shipping",
    free: "Free",
    discount: "Discount",
    coupon: "Coupon",
    total: "Total",
    shippingTitle: "Delivery Address",
    phone: "Phone",
    notes: "Notes",
    paymentTitle: "Payment",
    paymentAmount: "Amount",
    paidAt: "Paid at",
    payPending: "Pending",
    payPaid: "Paid",
    payFailed: "Failed",
    payCancelled: "Cancelled",
    payRefunded: "Refunded",
  },
  account: {
    breadcrumb: "My Account",
    pageTitle: "My Account",
    pageSubtitle: "Manage your account information and preferences.",
    guestTitle: "Sign In to Access Your Account",
    guestDesc: "Sign in to manage your profile, saved addresses, orders, loyalty points, coupons, and fan requests.",
    errorTitle: "Could Not Load Account",
    errorDesc: "Something went wrong while loading your profile. Please try again.",
    retry: "Retry",
    changePhoto: "Upload Photo",
    removePhoto: "Remove Photo",
    photoUpdated: "Profile photo updated.",
    photoRemoved: "Profile photo removed.",
    photoError: "Could not update profile photo.",
    invalidImageType: "Please choose a valid image file.",
    cropTitle: "Adjust Profile Photo",
    cropHint: "Drag to reposition inside the square. The gold circle shows your avatar preview.",
    cropZoomLabel: "Zoom",
    cropPreviewLabel: "Circle preview",
    cropSaveBtn: "Save Photo",
    cropUploadingBtn: "Uploading...",
    memberSince: "Member Since",
    editProfile: "Edit Profile",
    kpiOrders: "Orders",
    kpiWishlist: "Wishlist Items",
    kpiFanRequests: "Fan Requests",
    kpiLoyalty: "Loyalty Points",
    personalTitle: "Personal Information",
    fullName: "Full Name",
    email: "Email",
    phone: "Phone",
    saveChanges: "Save Changes",
    saving: "Saving...",
    nameRequired: "Full name cannot be empty.",
    profileUpdated: "Personal information updated.",
    profileError: "Could not update personal information.",
    addressesTitle: "Addresses",
    addAddress: "Add Address",
    addAddressTitle: "Add New Address",
    editAddressTitle: "Edit Address",
    addressLabelDefault: "Address",
    governorate: "Governorate",
    area: "Area",
    country: "Country",
    details: "Details",
    editBtn: "Edit",
    deleteBtn: "Delete",
    confirmDelete: "Confirm?",
    cancel: "Cancel",
    addressDeleted: "Address deleted.",
    addressDeleteError: "Could not delete address.",
    noAddresses: "No saved addresses yet. Add your first delivery address.",
    ordersTitle: "My Orders",
    viewAllOrders: "View All Orders",
    noOrders: "You haven't placed any orders yet.",
    securityTitle: "Security",
    securitySub: "Change your password to keep your account secure.",
    currentPassword: "Current Password",
    currentPasswordPh: "Enter current password",
    newPassword: "New Password",
    newPasswordPh: "Enter new password",
    confirmPassword: "Confirm New Password",
    confirmPasswordPh: "Confirm new password",
    updatePassword: "Update Password",
    updatingPw: "Updating...",
    passwordMismatch: "New password and confirmation do not match.",
    passwordUpdated: "Password updated successfully.",
    passwordError: "Could not update password.",
    loyaltyTitle: "Loyalty",
    pointsWord: "Points",
    currentLevel: "Current Level",
    pointsToNextTier: "{points} points to reach {tier}",
    topTierReached: "Top Galáctico tier reached",
    recentActivity: "Recent Activity",
    noLoyaltyTx: "No loyalty transactions yet.",
    viewAllLoyalty: "View All Loyalty Activity",
    loyaltyHistoryModalTitle: "Loyalty Activity History",
    couponsTitle: "Coupons",
    viewAllCoupons: "View All Coupons",
    noCoupons: "No coupons available yet.",
    off: "OFF",
    freeShippingBadge: "FREE SHIPPING",
    minSpend: "Min. spend {amount}",
    noMinSpend: "No minimum spend",
    expiresInDays: "Expires in {n} day(s)",
    validUntil: "Valid until",
    expired: "Expired",
    used: "Used",
    usedOn: "Used on",
    applyBtn: "Apply",
    appliedBtn: "Applied ✓",
    couponAppliedToast: "Coupon {code} applied to your shopping bag.",
    fanRequestsTitle: "My Fan Requests",
    viewAllRequests: "View All Requests",
    colRequest: "Request",
    colLikes: "Likes",
    colStatus: "Status",
    noFanRequests: "You haven't submitted any fan kit concepts yet.",
    fanStatusProcessing: "Processing",
    fanStatusPending: "Pending",
    fanStatusApproved: "Approved",
    fanStatusComingSoon: "Coming Soon",
    fanStatusAvailable: "Released",
    fanStatusRejected: "Rejected",
    dangerTitle: "Danger Zone",
    dangerDesc: "Sign out of your current session, or request account deletion (with a 3-month recovery period).",
    logoutBtn: "Logout",
    deleteAccountBtn: "Delete Account",
    deleteAccountConfirmDesc: "Before proceeding, please review how account deletion works on MK Galácticos:",
    deletePolicy1: "Immediate deactivation: You will be signed out right away and cannot sign in, use Google login, reset your password, or re-register using the same email.",
    deletePolicy2: "3-month grace period: Your account is scheduled for permanent deletion after 3 months. To restore it during that time, you must contact our Support Team (email re-verification will be required).",
    deletePolicy3: "Permanent data loss: After permanent removal, your profile, addresses, cart, wishlist, coupons, loyalty points & transactions, reviews, and fan requests will be erased (order records remain archived for legal/accounting purposes).",
    deletePolicyAck: "I have read and understood these policies and want to delete my account.",
    deleteAckRequired: "Please confirm that you have read and understood the deletion policy first.",
    deletePasswordRequired: "Please enter your current password.",
    confirmDeleteAccountBtn: "Confirm Delete Account",
    deletingAccountBtn: "Deleting...",
    accountDeleted: "Your account has been deleted.",
    deleteAccountError: "Could not delete account. Verify your password and try again.",
  },
  rewards: {
    guestTitle: "Sign In to View Rewards",
    guestDesc: "Sign in to check your loyalty level, points history, and exchange points for exclusive discount coupons.",
    backToAccount: "Back to My Account",
    viewLoyaltyLink: "Loyalty Activity",
    loyaltyEyebrow: "GALÁCTICOS LOYALTY CLUB",
    loyaltyPageTitle: "LOYALTY & POINTS ACTIVITY",
    availablePoints: "Available Points",
    lifetimePoints: "Lifetime Earned",
    txHistoryTitle: "Points Transactions",
    txCountUnit: "transaction(s)",
    filterAll: "All",
    filterEarned: "Earned",
    filterRedeemed: "Redeemed",
    noTxForFilter: "No transactions match the selected filter.",
    asideTitle: "Redeem Points for Coupons",
    asideDesc: "Turn your Galácticos points into instant discounts, fixed savings, or free shipping vouchers.",
    goToRedeemBtn: "Choose Coupon & Redeem",
    viewMyCouponsBtn: "View My Coupons",
    couponsEyebrow: "COUPON VAULT & REDEMPTION",
    couponsPageTitle: "REWARDS & COUPONS",
    tabRedeem: "Redeem Coupons",
    tabMyCoupons: "My Coupons",
    typePercentage: "Percentage",
    typeFixed: "Fixed Amount",
    typeFreeShipping: "Free Shipping",
    typeUpgrade: "Express Upgrade",
    freeUpgradeBadge: "EXPRESS UPGRADE",
    maxDiscount: "Max {amount}",
    needMorePoints: "Need {n} more pts",
    instantReward: "Added instantly to your vault",
    redeemBtn: "Redeem",
    confirmRedeemBtn: "Confirm Redeem",
    redeeming: "Redeeming...",
    redeemSuccess: "Coupon redeemed and added to your coupons!",
    redeemError: "Could not redeem this coupon.",
    noActiveCoupons: "No coupons available for this category right now.",
    statusAvailable: "Available",
    allTypes: "All Types",
    sortAssigned: "Newest First",
    sortExpiring: "Expiring Soon",
    readyToUse: "Ready to use at checkout",
  },
  wishlist: {
    eyebrow: "SAVED GRAILS",
    title: "MY WISHLIST",
    subtitle: "Your personal locker of authentic kits saved for later.",
    savedUnit: "Saved Kit(s)",
    browseAll: "Explore Catalog",
    guestTitle: "Sign In to View Your Wishlist",
    guestDesc: "Sign in to access your saved kits across devices and move them to your bag anytime.",
    emptyTitle: "Your Wishlist is Empty",
    emptyDesc: "Tap the heart icon on any kit to save your favorites here for later.",
    emptyBtn: "Explore Kits",
    loadError: "Could not load your wishlist right now.",
    retryBtn: "Try Again",
  },
  notFound: {
    oops: "Oops!",
    headline: "This page is off the pitch.",
    descLine1: "It looks like you've taken a wrong turn.",
    descLine2: "The page you're looking for doesn't exist or has been moved.",
    homeBtn: "Back to Home",
    productsBtn: "View All Products",
    lookingFor: "You might be looking for",
    cardProducts: "All Products",
    cardCollections: "Collections",
    cardFanRequests: "Fan Requests",
    cardProfile: "Profile",
  },
  legendCards: {
    pageTitle: "Legend Cards — Collector's Edition",
    eyebrow: "COLLECTOR'S EDITION • PLAYING CARD SERIES",
    title: "THE LEGEND CARDS VAULT",
    desc: "Inspired by classic playing cards, crafted for true football collectors. Each physical Legend Card honors an icon of the game with deck proportions and metallic finish — collect them one by one by adding a card to any order at checkout.",
    exploreDeckBtn: "Browse Active Deck",
    goCheckoutBtn: "Proceed to Checkout",
    shopKitsBtn: "Browse Kits to Order",
    storyCards: [
      {
        suit: "♠",
        title: "Playing-Card Heritage",
        text: "Designed in classic playing-card style — swapping kings and aces for unforgettable football legends.",
      },
      {
        suit: "♥",
        title: "Built for Collectors",
        text: "Physical keepsake cards meant to be collected, framed, and completed across your Galácticos orders.",
      },
      {
        suit: "♦",
        title: "Seamless Order Add-On",
        text: "Select your favorite card here to pre-queue it for your next order, or pick it during Step 2 of Checkout.",
      },
    ],
    deckHeading: "Active Collector's Deck",
    deckSub: "Available editions you can pair with your next kit order.",
    searchPh: "Search legend cards...",
    sortNewest: "Featured Order",
    sortPriceAsc: "Price: Low to High",
    sortPriceDesc: "Price: High to Low",
    sortName: "Name: A–Z",
    cardsCount: "{n} card(s) available",
    editionLabel: "COLLECTOR'S CARD",
    addonNote: "Order Add-On",
    previewBtn: "Inspect",
    selectBtn: "Select for Order",
    selectedBtn: "Selected ✓",
    deselectBtn: "Remove Selection",
    modalBadge: "OFFICIAL COLLECTOR'S CARD",
    modalStory: "Physical playing-card inspired collectible featuring a football legend. Pre-select it now and it will automatically be ready in Step 2 of your Checkout.",
    queuedNotice: "Selected for your next order:",
    queuedHintHasCart: "Ready in your checkout Step 2.",
    queuedHintNoCart: "Add any kit to your bag and this card will be pre-selected at checkout.",
    toastSelected: "{name} selected! It will be pre-selected when you checkout.",
    toastCleared: "Legend Card selection cleared.",
    emptyTitle: "No Legend Cards Available Yet",
    emptyDesc: "New collector playing cards are being prepared. Check back soon!",
    noMatch: "No cards match your search.",
    clearSearch: "Clear Search",
    loadError: "We couldn't load the Legend Cards deck right now.",
    retryBtn: "Try Again",
  },
};