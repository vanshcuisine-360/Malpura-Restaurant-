'use strict';

const WA_NUMBER = '918104689152';
const WA_BASE_URL = `https://wa.me/${WA_NUMBER}`;
const ALLOWED_THEMES = ['royal-gold', 'obsidian-ember', 'emerald-darbar', 'burgundy-velvet', 'ivory-palace'];

// Featured dishes mapped strictly to real menu-data.json IDs (never invent prices)
const FEATURED_SPECIALS = [
  { id: 'dish-151', image: './assets/images/cat-main-course.webp', imageSm: './assets/images/cat-main-course-sm.webp' },
  { id: 'dish-18', image: './assets/images/cat-pizza.webp', imageSm: './assets/images/cat-pizza-sm.webp' },
  { id: 'dish-127', image: './assets/images/cat-thali.webp', imageSm: './assets/images/cat-thali-sm.webp' },
  { id: 'dish-175', image: './assets/images/cat-rice-biryani.webp', imageSm: './assets/images/cat-rice-biryani-sm.webp' }
];

// ==================== PURE CORE LOGIC (Exported for Unit Testing) ====================

function formatMoney(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function normalizeMenuData(raw) {
  if (!raw || !Array.isArray(raw.categories) || !Array.isArray(raw.items)) {
    throw new Error('Invalid menu data');
  }
  const items = raw.items.map(entry => {
    if (Array.isArray(entry)) {
      const [id, category, name, price, priceType, sourcePage, verify] = entry;
      return { id, category, name, price, priceType, sourcePage, verify: Boolean(verify) };
    }
    return {
      id: entry.id,
      category: entry.category,
      name: entry.name,
      price: entry.price,
      priceType: entry.priceType,
      sourcePage: entry.sourcePage,
      verify: Boolean(entry.verify)
    };
  });
  return {
    restaurant: raw.restaurant || 'VANSH CUISINE 360',
    currency: raw.currency || 'INR',
    categories: raw.categories.slice(),
    items
  };
}

function filterAndSortMenu(items, { category = 'All', query = '', sort = 'default' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const list = items
    .map((item, idx) => ({ ...item, _idx: idx }))
    .filter(item => {
      const catOk = category === 'All' || item.category === category;
      const queryOk = !q || `${item.name} ${item.category}`.toLowerCase().includes(q);
      return catOk && queryOk;
    });

  if (sort === 'low') {
    list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  } else if (sort === 'high') {
    list.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
  } else if (sort === 'az') {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return list;
}

function cleanCartEntries(cartObj, items) {
  const validIds = new Set(items.map(item => item.id));
  const cleaned = {};
  let changed = false;
  for (const [id, qty] of Object.entries(cartObj || {})) {
    if (validIds.has(id) && Number.isInteger(qty) && qty > 0) {
      cleaned[id] = qty;
    } else {
      changed = true;
    }
  }
  return { cart: cleaned, changed };
}

function computeCartTotals(cartObj, items) {
  const itemMap = new Map(items.map(item => [item.id, item]));
  let units = 0;
  let fixedTotal = 0;
  let mrpUnits = 0;
  const lines = [];

  for (const [id, qty] of Object.entries(cartObj || {})) {
    const item = itemMap.get(id);
    if (!item || !Number.isInteger(qty) || qty <= 0) continue;
    units += qty;
    if (item.priceType === 'MRP') {
      mrpUnits += qty;
      lines.push({ item, qty, lineTotal: null });
    } else {
      const lineTotal = Number(item.price) * qty;
      fixedTotal += lineTotal;
      lines.push({ item, qty, lineTotal });
    }
  }

  return { units, fixedTotal, mrpUnits, lines };
}

function isValidIndianPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').trim());
}

function getTodayISODate(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function buildOrderMessage({ cartObj, items, customer }) {
  const totals = computeCartTotals(cartObj, items);
  const itemLines = totals.lines.map(({ item, qty, lineTotal }) =>
    `${item.name} × ${qty} = ${item.priceType === 'MRP' ? 'MRP to confirm' : formatMoney(lineTotal)}`
  );
  const orderType = customer.orderType || 'Home Delivery';
  const address = orderType === 'Home Delivery' ? String(customer.address || '').trim() : 'Takeaway';
  const landmark = String(customer.landmark || '').trim() || '—';
  const instructions = String(customer.instructions || '').trim() || '—';

  return [
    'VANSH CUISINE 360 — ORDER REQUEST',
    `Customer: ${String(customer.name || '').trim()}`,
    `Mobile: ${String(customer.phone || '').trim()}`,
    `Order type: ${orderType}`,
    `Address: ${address}`,
    `Landmark: ${landmark}`,
    '',
    'ITEMS',
    itemLines.join('\n'),
    '',
    `Priced items subtotal: ${formatMoney(totals.fixedTotal)}`,
    `MRP items: ${totals.mrpUnits ? `${totals.mrpUnits} unit(s) — actual MRP to be confirmed` : 'None'}`,
    `Special instructions: ${instructions}`,
    '',
    'Order request prepared — waiting for restaurant confirmation. Delivery charges/taxes, availability and final bill to be confirmed by restaurant.'
  ].join('\n');
}

function buildPartyMessage(enquiry) {
  return [
    'VANSH CUISINE 360 — PARTY / FUNCTION ENQUIRY',
    `Name: ${String(enquiry.name || '').trim()}`,
    `Mobile: ${String(enquiry.phone || '').trim()}`,
    `Function: ${String(enquiry.type || '').trim()}`,
    `Date: ${String(enquiry.date || '').trim()}`,
    `Guests: ${String(enquiry.guests || '').trim()}`,
    `Requirements: ${String(enquiry.needs || '').trim() || '—'}`,
    '',
    'Enquiry only. Date availability and package details require restaurant confirmation.'
  ].join('\n');
}

function buildWhatsAppUrl(message) {
  return `${WA_BASE_URL}?text=${encodeURIComponent(message)}`;
}

function getCategorySummary(items, categoryName) {
  const matches = items.filter(item => item.category === categoryName);
  const priced = matches.filter(item => item.priceType !== 'MRP' && typeof item.price === 'number');
  const minPrice = priced.length ? Math.min(...priced.map(item => item.price)) : null;
  return { count: matches.length, minPrice };
}

// ==================== BILINGUAL DICTIONARY (EN / HI) ====================

const I18N = {
  en: {
    refreshApp: 'Refresh app',
    topLocation: 'Pure Veg · Malpura, Agra',
    installApp: 'Install App',
    heroKicker: 'Pure Vegetarian Family Restaurant · Malpura, Agra',
    tagline: 'Royal Taste. Timeless Experience.',
    heroLead: 'Handcrafted pure-vegetarian cuisine, warm family hospitality, eggless celebration cakes, and memorable gatherings near Badi Nahar, Malpura.',
    exploreMenu: 'Explore Menu & Order →',
    bookParty: 'Book Party / Function',
    waRestaurant: 'WhatsApp Restaurant',
    proofVeg: '100% Pure Vegetarian',
    proofMenu: '27 Categories & 181 Dishes',
    proofEvents: 'Family Dining & Functions',
    illustrativeShort: 'Illustrative culinary photography',
    illustrativeDining: 'Illustrative hospitality imagery',
    srvDeliveryTitle: 'Home Delivery',
    srvDeliveryDesc: 'Availability & timing confirmed by restaurant',
    srvDineTitle: 'Family Dining',
    srvDineDesc: 'Pure vegetarian comfort for every occasion',
    srvPartyTitle: 'Party & Functions',
    srvPartyDesc: 'Birthday · Kitty Party · Ring Ceremony',
    srvCakeTitle: 'Eggless Cakes',
    srvCakeDesc: 'Fresh celebration cakes crafted without egg',
    catKicker: 'Signature Kitchen Selections',
    catHeading: 'Explore Our 12 Culinary Categories',
    catSub: 'Tap any category to open its complete dish list and prices. Category visuals are illustrative food photography.',
    viewFullMenu: 'View Complete Menu (27 Categories · 181 Dishes) →',
    specKicker: "Chef's Curated Highlights",
    specHeading: "Today's Special Recommendations",
    specSub: 'Direct picks from our official menu — prices shown match our live menu-data.json with zero markup.',
    galKicker: 'The Vansh Experience',
    galHeading: 'Culinary & Dining Showcase',
    galSub: 'Illustrative culinary & hospitality photography — presented to showcase our cuisine categories and dining warmth, not actual photographs of the premises.',
    galCap1: 'Warm Family Hospitality (Illustrative)',
    galCap2: 'Royal Indian Thalis (Illustrative)',
    galCap3: 'Eggless Celebration Cakes (Illustrative)',
    waKicker: 'Instant Table, Order & Party Assistance',
    waHeading: 'Ready to Order or Plan a Family Celebration?',
    waSub: 'Build your cart in our digital menu or message VANSH CUISINE 360 directly on WhatsApp for quick assistance.',
    waChatBtn: 'Chat on WhatsApp ↗',
    waPartyBtn: 'Enquire for Party',
    contactKicker: 'Visit Us · Malpura, Agra',
    openMaps: 'Open in Google Maps ↗',
    menuKicker: 'Explore the Menu',
    menuTitle: 'Complete Digital Menu',
    viewCartBtn: 'View Cart',
    emptyMenuText: 'No matching dishes found.',
    resetFilters: 'Show All Dishes',
    mrpNotice: 'Items marked MRP are billed at the actual printed-pack MRP confirmed by the restaurant. Some Burger entries are marked for owner verification because the printed layout has ambiguous line wrapping. Please confirm before final ordering.',
    cartKicker: 'Your Selection',
    cartTitle: 'Cart & Checkout',
    addMoreBtn: 'Add More Items',
    selectedItems: 'Selected Items',
    subtotalLabel: 'Items subtotal (priced items)',
    mrpLabel: 'MRP items',
    estimatedLabel: 'Estimated subtotal',
    billDisclaimer: 'MRP products are excluded from the numeric estimate until actual MRP is confirmed. Delivery charges, taxes and discounts are not assumed.',
    clearCartBtn: 'Clear Cart',
    clearCartConfirm: 'Tap again to confirm clear',
    customerDetails: 'Customer Details',
    upiNotice: 'UPI Payment option will be added in a future update. No payment is collected in this version.',
    prepareWaOrder: 'Prepare Order on WhatsApp',
    waDisclaimer: 'WhatsApp will open with your order request. This does not mean the restaurant has accepted or confirmed it.',
    copySummary: 'Copy Order Summary',
    partyKicker: 'Celebrations & Events',
    partyTitle: 'Party & Function Booking',
    partySub: 'Birthday Party · Kitty Party · Ring Ceremony · Family Functions',
    sendPartyWa: 'Send Booking Enquiry on WhatsApp',
    planCelebration: 'Plan Your Celebration',
    partyBody1: 'Birthday Party, Kitty Party, Ring Ceremony, and all types of family function booking enquiries are welcome at VANSH CUISINE 360.',
    partyBody2: 'Final date availability, custom pure-vegetarian menus, eggless celebration cakes, and package pricing will be confirmed directly by the restaurant.',
    footNote: 'Customer ordering app · UPI payment reserved for a future update · Food & dining photos are illustrative',
    navHome: 'Home',
    navMenu: 'Menu',
    navParty: 'Party',
    navCart: 'Cart',
    navCall: 'Call',
    iosTitle: 'Install VANSH CUISINE 360',
    iosSteps: '1. Tap the Share button in Safari.\n2. Scroll down and select "Add to Home Screen".',
    closeBtn: 'Close',
    navDesktop: { home: 'Home', menu: 'Menu', party: 'Party / Function', cart: 'Cart' },
    labels: {
      custName: 'Name *',
      custPhone: 'Mobile number *',
      orderType: 'Order type *',
      custAddress: 'Complete delivery address *',
      landmark: 'Landmark',
      instructions: 'Special instructions (optional)',
      partyName: 'Full name *',
      partyPhone: 'Mobile number *',
      partyType: 'Function type *',
      partyDate: 'Event date *',
      partyGuests: 'Estimated guests *',
      partyNeeds: 'Menu preferences / requirements'
    }
  },
  hi: {
    refreshApp: 'ऐप रिफ्रेश करें',
    topLocation: 'शुद्ध शाकाहारी · मालपुरा, आगरा',
    installApp: 'ऐप इंस्टॉल करें',
    heroKicker: 'शुद्ध शाकाहारी पारिवारिक रेस्टोरेंट · मालपुरा, आगरा',
    tagline: 'शाही स्वाद। यादगार अनुभव।',
    heroLead: 'मालपुरा, आगरा (बड़ी नहर के पास) में स्वादिष्ट शुद्ध शाकाहारी भोजन, पारिवारिक डाइनिंग, एगलेस केक और यादगार समारोहों की बेहतरीन सुविधा।',
    exploreMenu: 'मेन्यू देखें व ऑर्डर करें →',
    bookParty: 'पार्टी / समारोह बुक करें',
    waRestaurant: 'रेस्टोरेंट से व्हाट्सएप करें',
    proofVeg: '100% शुद्ध शाकाहारी',
    proofMenu: '27 श्रेणियाँ व 181 व्यंजन',
    proofEvents: 'फैमिली डाइनिंग व समारोह',
    illustrativeShort: 'प्रतीकात्मक व्यंजन फ़ोटोग्राफ़ी',
    illustrativeDining: 'प्रतीकात्मक आतिथ्य फ़ोटोग्राफ़ी',
    srvDeliveryTitle: 'होम डिलीवरी',
    srvDeliveryDesc: 'उपलब्धता और समय रेस्टोरेंट द्वारा पुष्टि',
    srvDineTitle: 'फैमिली डाइनिंग',
    srvDineDesc: 'हर अवसर के लिए शुद्ध शाकाहारी भोजन',
    srvPartyTitle: 'पार्टी व समारोह',
    srvPartyDesc: 'बर्थडे · किटी पार्टी · रिंग सेरेमनी',
    srvCakeTitle: 'एगलेस केक',
    srvCakeDesc: 'बिना अंडे के ताज़ा सेलिब्रेशन केक',
    catKicker: 'विशेष किचन श्रेणियाँ',
    catHeading: 'हमारी 12 लोकप्रिय व्यंजन श्रेणियाँ',
    catSub: 'किसी भी श्रेणी पर टैप करें और उसके सभी व्यंजन व वास्तविक मूल्य देखें। श्रेणी के चित्र प्रतीकात्मक फ़ूड फ़ोटोग्राफ़ी हैं।',
    viewFullMenu: 'पूरा मेन्यू देखें (27 श्रेणियाँ · 181 व्यंजन) →',
    specKicker: 'शेफ़ की ख़ास पसंद',
    specHeading: 'आज के विशेष सुझाव',
    specSub: 'हमारे आधिकारिक मेन्यू से चुने गए लोकप्रिय व्यंजन — सभी मूल्य menu-data.json के अनुसार वास्तविक हैं।',
    galKicker: 'वंश अनुभव',
    galHeading: 'व्यंजन एवं आतिथ्य गैलरी',
    galSub: 'प्रतीकात्मक व्यंजन व आतिथ्य फ़ोटोग्राफ़ी — हमारी श्रेणियों और स्वाद की झलक के लिए, रेस्टोरेंट की वास्तविक फ़ोटो नहीं।',
    galCap1: 'आरामदायक पारिवारिक आतिथ्य (प्रतीकात्मक)',
    galCap2: 'शाही भारतीय थाली (प्रतीकात्मक)',
    galCap3: 'एगलेस सेलिब्रेशन केक (प्रतीकात्मक)',
    waKicker: 'तुरंत ऑर्डर और पार्टी सहायता',
    waHeading: 'ऑर्डर देने या समारोह की योजना बनाने के लिए तैयार हैं?',
    waSub: 'डिजिटल मेन्यू से कार्ट तैयार करें या तुरंत जानकारी के लिए सीधे व्हाट्सएप पर संदेश भेजें।',
    waChatBtn: 'व्हाट्सएप पर चैट करें ↗',
    waPartyBtn: 'पार्टी पूछताछ करें',
    contactKicker: 'हमसे मिलें · मालपुरा, आगरा',
    openMaps: 'Google Maps में खोलें ↗',
    menuKicker: 'मेन्यू देखें',
    menuTitle: 'संपूर्ण डिजिटल मेन्यू',
    viewCartBtn: 'कार्ट देखें',
    emptyMenuText: 'कोई मिलता-जुलता व्यंजन नहीं मिला।',
    resetFilters: 'सभी व्यंजन दिखाएँ',
    mrpNotice: 'MRP अंकित उत्पादों का बिल रेस्टोरेंट द्वारा पुष्टि किए गए वास्तविक प्रिंटेड-पैक MRP पर किया जाता है। कुछ बर्गर प्रविष्टियाँ पुष्टि हेतु चिह्नित हैं — अंतिम ऑर्डर से पहले कृपया पुष्टि करें।',
    cartKicker: 'आपका चयन',
    cartTitle: 'कार्ट और चेकआउट',
    addMoreBtn: 'और व्यंजन जोड़ें',
    selectedItems: 'चयनित व्यंजन',
    subtotalLabel: 'व्यंजनों का उप-योग (निश्चित मूल्य)',
    mrpLabel: 'MRP उत्पाद',
    estimatedLabel: 'अनुमानित उप-योग',
    billDisclaimer: 'वास्तविक MRP की पुष्टि होने तक MRP उत्पाद अनुमानित राशि में शामिल नहीं हैं। डिलीवरी शुल्क, टैक्स व छूट अनुमानित नहीं हैं।',
    clearCartBtn: 'कार्ट खाली करें',
    clearCartConfirm: 'खाली करने हेतु पुनः टैप करें',
    customerDetails: 'ग्राहक विवरण',
    upiNotice: 'UPI भुगतान विकल्प आगामी अपडेट में जोड़ा जाएगा। इस संस्करण में कोई ऑनलाइन भुगतान नहीं लिया जाता।',
    prepareWaOrder: 'व्हाट्सएप पर ऑर्डर तैयार करें',
    waDisclaimer: 'आपके ऑर्डर अनुरोध के साथ व्हाट्सएप खुलेगा। इसका अर्थ रेस्टोरेंट द्वारा ऑर्डर की अंतिम स्वीकृति नहीं है।',
    copySummary: 'ऑर्डर विवरण कॉपी करें',
    partyKicker: 'समारोह एवं आयोजन',
    partyTitle: 'पार्टी और समारोह बुकिंग',
    partySub: 'बर्थडे पार्टी · किटी पार्टी · रिंग सेरेमनी · पारिवारिक समारोह',
    sendPartyWa: 'व्हाट्सएप पर बुकिंग पूछताछ भेजें',
    planCelebration: 'अपने समारोह की योजना बनाएँ',
    partyBody1: 'VANSH CUISINE 360 में बर्थडे पार्टी, किटी पार्टी, रिंग सेरेमनी और सभी पारिवारिक समारोहों की बुकिंग पूछताछ का स्वागत है।',
    partyBody2: 'तारीख की उपलब्धता, शुद्ध शाकाहारी मेन्यू, एगलेस केक और पैकेज मूल्य की पुष्टि सीधे रेस्टोरेंट द्वारा की जाएगी।',
    footNote: 'ग्राहक ऑर्डरिंग ऐप · UPI भुगतान आगामी अपडेट हेतु आरक्षित · भोजन व डाइनिंग चित्र प्रतीकात्मक हैं',
    navHome: 'होम',
    navMenu: 'मेन्यू',
    navParty: 'पार्टी',
    navCart: 'कार्ट',
    navCall: 'कॉल',
    iosTitle: 'VANSH CUISINE 360 इंस्टॉल करें',
    iosSteps: '1. Safari में Share बटन पर टैप करें।\n2. नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।',
    closeBtn: 'बंद करें',
    navDesktop: { home: 'होम', menu: 'मेन्यू', party: 'पार्टी / समारोह', cart: 'कार्ट' },
    labels: {
      custName: 'नाम *',
      custPhone: 'मोबाइल नंबर *',
      orderType: 'ऑर्डर का प्रकार *',
      custAddress: 'पूरा डिलीवरी पता *',
      landmark: 'नज़दीकी पहचान',
      instructions: 'विशेष निर्देश (वैकल्पिक)',
      partyName: 'पूरा नाम *',
      partyPhone: 'मोबाइल नंबर *',
      partyType: 'समारोह का प्रकार *',
      partyDate: 'कार्यक्रम की तारीख *',
      partyGuests: 'अनुमानित मेहमान *',
      partyNeeds: 'मेन्यू पसंद / आवश्यकताएँ'
    }
  }
};

// ==================== BROWSER RUNTIME ====================

let menuData = { categories: [], items: [] };
let selectedCategory = 'All';
let cart = {};
let deferredInstall = null;
let lastOrder = '';
let clearConfirmTimer = null;
let toastTimer = null;

function $(id) {
  return document.getElementById(id);
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    toast('Device storage is unavailable');
  }
}

function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

function attachImageFallbacks() {
  document.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', () => {
      if (img.parentElement) img.parentElement.classList.add('img-fallback');
      img.style.opacity = '0';
    }, { once: true });
  });
}

function setActiveNav(viewId) {
  document.querySelectorAll('[data-nav]').forEach(btn => {
    const isCurrent = btn.dataset.nav === viewId;
    btn.classList.toggle('active', isCurrent);
    if (isCurrent) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function go(viewId, category) {
  if (category) {
    selectedCategory = category;
    drawCategories();
    renderMenu();
  }
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === 'view-' + viewId);
  });
  setActiveNav(viewId);
  if (viewId === 'cart') {
    drawCart();
  }
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function hydrateHomepageFromMenu() {
  // 1. Update live category dish counts & starting prices on the 12 photographic cards
  document.querySelectorAll('[data-cat-count]').forEach(el => {
    const catName = el.dataset.catCount;
    const summary = getCategorySummary(menuData.items, catName);
    if (summary.count > 0) {
      const fromText = summary.minPrice !== null ? ` · From ${formatMoney(summary.minPrice)}` : '';
      el.textContent = `${summary.count} dishes${fromText}`;
    }
  });

  // 2. Hydrate Today's Special Recommendations strictly from live menu-data.json
  const host = $('specialsGrid');
  if (!host || !menuData.items.length) return;

  const itemMap = new Map(menuData.items.map(item => [item.id, item]));
  const cards = [];

  for (const spec of FEATURED_SPECIALS) {
    const dish = itemMap.get(spec.id);
    if (!dish) continue;
    const card = document.createElement('article');
    card.className = 'special-card';
    card.dataset.dishId = dish.id;

    const media = document.createElement('div');
    media.className = 'special-media';
    const img = document.createElement('img');
    img.src = spec.image;
    img.srcset = `${spec.imageSm} 480w, ${spec.image} 800w`;
    img.sizes = '(max-width:720px) 100vw, 25vw';
    img.width = 800;
    img.height = 600;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = `Illustrative photograph of ${dish.name}`;
    media.append(img);

    const body = document.createElement('div');
    body.className = 'special-body';

    const cat = document.createElement('span');
    cat.className = 'special-cat';
    cat.textContent = dish.category;

    const title = document.createElement('h3');
    title.textContent = dish.name;

    const foot = document.createElement('div');
    foot.className = 'special-foot';

    const price = document.createElement('strong');
    price.className = 'price-tag';
    price.textContent = dish.priceType === 'MRP' ? 'MRP' : formatMoney(dish.price);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gold sm-btn';
    btn.dataset.addDish = dish.id;
    const qtyInCart = cart[dish.id] || 0;
    btn.textContent = qtyInCart ? `Added (${qtyInCart}) +` : 'Add +';
    btn.setAttribute('aria-label', `Add ${dish.name} to cart`);
    btn.addEventListener('click', () => addToCart(dish.id));

    foot.append(price, btn);
    body.append(cat, title, foot);
    card.append(media, body);
    cards.push(card);
  }

  if (cards.length) {
    host.replaceChildren(...cards);
    attachImageFallbacks();
  }
}

function drawCategories() {
  const host = $('categoryChips');
  if (!host) return;
  host.replaceChildren();
  ['All', ...menuData.categories].forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.setAttribute('aria-selected', String(selectedCategory === cat));
    btn.className = 'catbtn' + (selectedCategory === cat ? ' active' : '');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      selectedCategory = cat;
      drawCategories();
      renderMenu();
    });
    host.append(btn);
  });
}

function renderMenu() {
  const host = $('menuGrid');
  if (!host) return;

  const query = $('searchInput') ? $('searchInput').value : '';
  const sort = $('sortSelect') ? $('sortSelect').value : 'default';
  const list = filterAndSortMenu(menuData.items, { category: selectedCategory, query, sort });

  host.replaceChildren();
  if ($('emptyMenu')) {
    $('emptyMenu').classList.toggle('hidden', list.length !== 0);
  }

  const frag = document.createDocumentFragment();
  list.forEach(item => {
    const card = document.createElement('article');
    card.className = 'foodcard';

    const cat = document.createElement('div');
    cat.className = 'category';
    cat.textContent = item.category;

    const h = document.createElement('h3');
    h.textContent = item.name;

    card.append(cat, h);

    if (item.verify) {
      const flag = document.createElement('small');
      flag.className = 'tiny';
      flag.textContent = 'Owner verification recommended';
      card.append(flag);
    }

    const foot = document.createElement('div');
    foot.className = 'foodfoot';

    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = item.priceType === 'MRP' ? 'MRP' : formatMoney(item.price);

    const qty = cart[item.id] || 0;
    if (qty > 0) {
      const stepper = document.createElement('div');
      stepper.className = 'inline-qty';

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.textContent = '−';
      dec.setAttribute('aria-label', `Decrease ${item.name}`);
      dec.addEventListener('click', () => changeQty(item.id, -1));

      const num = document.createElement('span');
      num.textContent = String(qty);

      const inc = document.createElement('button');
      inc.type = 'button';
      inc.textContent = '+';
      inc.setAttribute('aria-label', `Increase ${item.name}`);
      inc.addEventListener('click', () => changeQty(item.id, 1));

      stepper.append(dec, num, inc);
      foot.append(price, stepper);
    } else {
      const add = document.createElement('button');
      add.className = 'gold sm-btn';
      add.type = 'button';
      add.textContent = 'Add +';
      add.setAttribute('aria-label', `Add ${item.name} to cart`);
      add.addEventListener('click', () => addToCart(item.id));
      foot.append(price, add);
    }

    card.append(foot);
    frag.append(card);
  });

  host.append(frag);
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  saveJSON('vc360_cart', cart);
  drawCart();
  renderMenu();
  updateSpecialButtons();
  toast(document.documentElement.lang === 'hi' ? 'कार्ट में जोड़ा गया' : 'Added to cart');
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  saveJSON('vc360_cart', cart);
  drawCart();
  renderMenu();
  updateSpecialButtons();
}

function updateSpecialButtons() {
  document.querySelectorAll('[data-add-dish]').forEach(btn => {
    const id = btn.dataset.addDish;
    const qty = cart[id] || 0;
    btn.textContent = qty ? `Added (${qty}) +` : 'Add +';
  });
}

function cleanCart() {
  const { cart: cleaned, changed } = cleanCartEntries(cart, menuData.items);
  cart = cleaned;
  if (changed) saveJSON('vc360_cart', cart);
}

function drawCart() {
  const host = $('cartItems');
  if (!host) return;
  host.replaceChildren();

  const totals = computeCartTotals(cart, menuData.items);

  if (!totals.units) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent =
      document.documentElement.lang === 'hi'
        ? 'आपका कार्ट खाली है। व्यंजन जोड़ने के लिए मेन्यू देखें।'
        : 'Your cart is empty. Browse the menu to add dishes.';
    host.append(empty);
  } else {
    totals.lines.forEach(({ item, qty }) => {
      const row = document.createElement('div');
      row.className = 'cartline';

      const info = document.createElement('div');
      info.className = 'cartline-info';

      const name = document.createElement('strong');
      name.textContent = item.name;

      const sub = document.createElement('small');
      sub.textContent = `${item.priceType === 'MRP' ? 'MRP' : formatMoney(item.price)} × ${qty}`;

      info.append(name, sub);

      const ctr = document.createElement('div');
      ctr.className = 'qty';

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.textContent = '−';
      dec.setAttribute('aria-label', `Decrease ${item.name}`);
      dec.addEventListener('click', () => changeQty(item.id, -1));

      const inc = document.createElement('button');
      inc.type = 'button';
      inc.textContent = '+';
      inc.setAttribute('aria-label', `Increase ${item.name}`);
      inc.addEventListener('click', () => changeQty(item.id, 1));

      ctr.append(dec, inc);
      row.append(info, ctr);
      host.append(row);
    });
  }

  if ($('cartCount')) $('cartCount').textContent = String(totals.units);
  if ($('mobileCount')) $('mobileCount').textContent = String(totals.units);
  if ($('cartUnits')) $('cartUnits').textContent = `(${totals.units} units)`;
  if ($('subtotal')) $('subtotal').textContent = formatMoney(totals.fixedTotal);
  if ($('estimatedTotal')) {
    $('estimatedTotal').textContent =
      formatMoney(totals.fixedTotal) + (totals.mrpUnits ? ' + MRP to be confirmed' : '');
  }
  if ($('mrpCount')) {
    $('mrpCount').textContent = totals.mrpUnits
      ? `${totals.mrpUnits} unit(s) — actual MRP pending`
      : 'None';
  }
}

function toggleAddress() {
  const orderType = $('orderType');
  const addressFields = $('addressFields');
  const custAddress = $('custAddress');
  if (!orderType || !addressFields || !custAddress) return;
  const delivery = orderType.value === 'Home Delivery';
  addressFields.classList.toggle('hidden', !delivery);
  custAddress.required = delivery;
}

function saveDraft() {
  const ids = ['custName', 'custPhone', 'orderType', 'custAddress', 'landmark', 'instructions'];
  const draft = {};
  ids.forEach(id => {
    const el = $(id);
    if (el) draft[id] = el.value;
  });
  saveJSON('vc360_customer_draft', draft);
}

function restoreDraft() {
  const draft = loadJSON('vc360_customer_draft', {});
  Object.entries(draft).forEach(([id, val]) => {
    const el = $(id);
    if (el && typeof val === 'string') el.value = val;
  });
  toggleAddress();

  const savedTheme = loadJSON('vc360_theme', 'royal-gold');
  const theme = ALLOWED_THEMES.includes(savedTheme) ? savedTheme : 'royal-gold';
  if ($('themeSelect')) $('themeSelect').value = theme;
  document.documentElement.dataset.theme = theme;
  syncThemeColorMeta(theme);

  const savedLang = loadJSON('vc360_lang', 'en');
  document.documentElement.lang = savedLang === 'hi' ? 'hi' : 'en';
}

function syncThemeColorMeta(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  meta.setAttribute('content', theme === 'ivory-palace' ? '#F8F4EC' : '#0A0908');
}

function renderStatusWithWhatsApp(statusEl, text, waUrl, linkLabel) {
  if (!statusEl) return;
  statusEl.replaceChildren();

  const p = document.createElement('p');
  p.style.margin = '0';
  p.textContent = text;

  const link = document.createElement('a');
  link.className = 'green sm-btn wa-direct';
  link.href = waUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = linkLabel;

  statusEl.append(p, link);
  statusEl.classList.remove('hidden');
}

function submitOrder(e) {
  e.preventDefault();
  if (!Object.keys(cart).length) {
    toast('Please add food items first');
    return;
  }

  const form = $('checkoutForm');
  const phoneVal = $('custPhone').value.trim();
  if (!isValidIndianPhone(phoneVal)) {
    $('custPhone').setCustomValidity('Enter a valid 10-digit Indian mobile number starting with 6-9');
  } else {
    $('custPhone').setCustomValidity('');
  }

  if (!form.reportValidity()) return;

  lastOrder = buildOrderMessage({
    cartObj: cart,
    items: menuData.items,
    customer: {
      name: $('custName').value,
      phone: phoneVal,
      orderType: $('orderType').value,
      address: $('custAddress').value,
      landmark: $('landmark').value,
      instructions: $('instructions').value
    }
  });

  const waUrl = buildWhatsAppUrl(lastOrder);
  renderStatusWithWhatsApp(
    $('orderStatus'),
    'Order request prepared — waiting for restaurant confirmation. Use the button below if WhatsApp did not open automatically.',
    waUrl,
    'Open Order in WhatsApp ↗'
  );
  toast('Order prepared for WhatsApp');
}

function setPartyDateMinimum() {
  const input = $('partyDate');
  if (!input) return;
  input.min = getTodayISODate();
}

function submitParty(e) {
  e.preventDefault();
  setPartyDateMinimum();

  const form = $('partyForm');
  const phoneVal = $('partyPhone').value.trim();
  if (!isValidIndianPhone(phoneVal)) {
    $('partyPhone').setCustomValidity('Enter a valid 10-digit Indian mobile number starting with 6-9');
  } else {
    $('partyPhone').setCustomValidity('');
  }

  if (!form.reportValidity()) return;

  const minDate = $('partyDate').min;
  if ($('partyDate').value < minDate) {
    toast('Please choose today or a future date');
    return;
  }

  const msg = buildPartyMessage({
    name: $('partyName').value,
    phone: phoneVal,
    type: $('partyType').value,
    date: $('partyDate').value,
    guests: $('partyGuests').value,
    needs: $('partyNeeds').value
  });

  const waUrl = buildWhatsAppUrl(msg);
  renderStatusWithWhatsApp(
    $('partyStatus'),
    'Booking enquiry prepared — waiting for restaurant confirmation. Open WhatsApp below to send your enquiry.',
    waUrl,
    'Open Enquiry in WhatsApp ↗'
  );
  toast('Party enquiry prepared for WhatsApp');
}

async function copyText(text) {
  if (!text) {
    toast('Prepare an order first');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Order summary copied');
  } catch {
    toast('Copy is not available in this browser');
  }
}

function networkState() {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const bar = $('netbar');
  const txt = $('nettext');
  if (bar) {
    bar.classList.toggle('online', online);
    bar.classList.toggle('offline', !online);
  }
  if (txt) {
    const hi = document.documentElement.lang === 'hi';
    if (online) {
      txt.textContent = hi
        ? 'ऑनलाइन मोड — इंटरनेट कनेक्शन सक्रिय है'
        : 'Online — Digital menu synced';
    } else {
      txt.textContent = hi
        ? 'ऑफ़लाइन मोड — सहेजा गया मेन्यू और कार्ट उपलब्ध हैं'
        : 'Offline mode — Cached menu and cart remain available';
    }
  }
}

function applyLanguage() {
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  const dict = I18N[lang];

  if ($('langBtn')) {
    $('langBtn').textContent = lang === 'hi' ? 'English' : 'हिंदी';
  }

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) {
      if (key === 'iosSteps') {
        el.innerHTML = dict[key].replace(/\n/g, '<br>');
      } else {
        el.textContent = dict[key];
      }
    }
  });

  // Update desktop navigation labels while preserving #cartCount span
  document.querySelectorAll('.primary-nav [data-nav]').forEach(btn => {
    const navKey = btn.dataset.nav;
    const countSpan = btn.querySelector('#cartCount');
    if (dict.navDesktop[navKey]) {
      btn.textContent = dict.navDesktop[navKey] + (countSpan ? ' ' : '');
      if (countSpan) btn.append(countSpan);
    }
  });

  // Update form labels by htmlFor
  document.querySelectorAll('label[for]').forEach(label => {
    const target = label.getAttribute('for');
    if (dict.labels[target]) {
      label.textContent = dict.labels[target];
    }
  });

  if ($('searchInput')) {
    $('searchInput').placeholder =
      lang === 'hi' ? '181 शाकाहारी व्यंजन खोजें…' : 'Search 181 vegetarian dishes…';
  }

  networkState();
  drawCart();
}

function toggleLanguage() {
  const next = document.documentElement.lang === 'hi' ? 'en' : 'hi';
  document.documentElement.lang = next;
  saveJSON('vc360_lang', next);
  applyLanguage();
  toast(next === 'hi' ? 'हिंदी इंटरफ़ेस सक्रिय' : 'English interface active');
}

function handleClearCart() {
  const btn = $('clearCart');
  if (!btn) return;
  if (!Object.keys(cart).length) {
    toast('Cart is already empty');
    return;
  }

  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  if (btn.dataset.confirming === '1') {
    cart = {};
    saveJSON('vc360_cart', cart);
    btn.dataset.confirming = '0';
    btn.textContent = I18N[lang].clearCartBtn;
    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    drawCart();
    renderMenu();
    updateSpecialButtons();
    toast(lang === 'hi' ? 'कार्ट खाली कर दिया गया' : 'Cart cleared');
  } else {
    btn.dataset.confirming = '1';
    btn.textContent = I18N[lang].clearCartConfirm;
    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    clearConfirmTimer = setTimeout(() => {
      btn.dataset.confirming = '0';
      btn.textContent = I18N[document.documentElement.lang === 'hi' ? 'hi' : 'en'].clearCartBtn;
    }, 3500);
  }
}

function setupInstallUi() {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isStandalone) return;

  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (isIOS && $('installBtn')) {
    $('installBtn').classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    if ($('installBtn')) $('installBtn').classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    deferredInstall = null;
    if ($('installBtn')) $('installBtn').classList.add('hidden');
    toast('VANSH CUISINE 360 installed');
  });
}

async function installApp() {
  if (deferredInstall) {
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
    if ($('installBtn')) $('installBtn').classList.add('hidden');
    return;
  }
  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (isIOS && $('iosInstallModal')) {
    $('iosInstallModal').classList.remove('hidden');
    return;
  }
  toast('Use browser menu → Add to Home screen');
}

function bindEvents() {
  document.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', e => {
      if (el.tagName === 'A') e.preventDefault();
      go(el.dataset.view, el.dataset.category || null);
    });
  });

  document.querySelectorAll('[data-add-dish]').forEach(btn => {
    btn.addEventListener('click', () => addToCart(btn.dataset.addDish));
  });

  if ($('searchInput')) $('searchInput').addEventListener('input', renderMenu);
  if ($('sortSelect')) $('sortSelect').addEventListener('change', renderMenu);

  if ($('resetFiltersBtn')) {
    $('resetFiltersBtn').addEventListener('click', () => {
      selectedCategory = 'All';
      if ($('searchInput')) $('searchInput').value = '';
      if ($('sortSelect')) $('sortSelect').value = 'default';
      drawCategories();
      renderMenu();
    });
  }

  if ($('clearCart')) $('clearCart').addEventListener('click', handleClearCart);

  if ($('checkoutForm')) {
    $('checkoutForm').addEventListener('input', saveDraft);
    $('checkoutForm').addEventListener('change', saveDraft);
    $('checkoutForm').addEventListener('submit', submitOrder);
  }
  if ($('custPhone')) {
    $('custPhone').addEventListener('input', () => $('custPhone').setCustomValidity(''));
  }
  if ($('partyPhone')) {
    $('partyPhone').addEventListener('input', () => $('partyPhone').setCustomValidity(''));
  }

  if ($('partyForm')) $('partyForm').addEventListener('submit', submitParty);
  if ($('orderType')) $('orderType').addEventListener('change', toggleAddress);
  if ($('copyOrder')) $('copyOrder').addEventListener('click', () => copyText(lastOrder));

  if ($('themeSelect')) {
    $('themeSelect').addEventListener('change', e => {
      const theme = ALLOWED_THEMES.includes(e.target.value) ? e.target.value : 'royal-gold';
      document.documentElement.dataset.theme = theme;
      saveJSON('vc360_theme', theme);
      syncThemeColorMeta(theme);
    });
  }

  if ($('langBtn')) $('langBtn').addEventListener('click', toggleLanguage);
  if ($('refreshBtn')) $('refreshBtn').addEventListener('click', () => location.reload());
  if ($('installBtn')) $('installBtn').addEventListener('click', installApp);
  if ($('iosModalClose')) {
    $('iosModalClose').addEventListener('click', () => $('iosInstallModal').classList.add('hidden'));
  }

  window.addEventListener('online', networkState);
  window.addEventListener('offline', networkState);
}

async function init() {
  cart = loadJSON('vc360_cart', {});
  restoreDraft();
  bindEvents();
  attachImageFallbacks();
  networkState();
  setPartyDateMinimum();
  setupInstallUi();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker
      .register('./service-worker.js', { updateViaCache: 'none' })
      .then(reg => reg.update())
      .catch(() => toast('Offline cache setup could not start.'));
  }

  let menuLoaded = false;
  try {
    const res = await fetch('./menu-data.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Menu data could not load');
    const raw = await res.json();
    menuData = normalizeMenuData(raw);
    saveJSON('vc360_menu_cache', menuData);
    menuLoaded = true;
  } catch {
    const cached = loadJSON('vc360_menu_cache', null);
    if (cached && Array.isArray(cached.categories) && Array.isArray(cached.items)) {
      menuData = normalizeMenuData(cached);
      menuLoaded = true;
      toast('Showing saved offline menu');
    } else {
      if ($('menuGrid')) {
        $('menuGrid').textContent =
          'Menu unavailable. Check your connection and refresh. Your saved cart and details remain on this device.';
      }
      if ($('menuStats')) $('menuStats').textContent = 'Menu unavailable';
    }
  }

  if ($('menuStats')) {
    $('menuStats').textContent = menuData.items.length
      ? `${menuData.categories.length} categories · ${menuData.items.length} menu entries`
      : 'Menu unavailable';
  }

  hydrateHomepageFromMenu();
  drawCategories();
  renderMenu();
  if (menuLoaded) cleanCart();
  drawCart();
  updateSpecialButtons();
  applyLanguage();
}

// Export pure logic for Node.js unit tests without breaking static browser loading
const VC360Core = {
  WA_NUMBER,
  WA_BASE_URL,
  ALLOWED_THEMES,
  FEATURED_SPECIALS,
  formatMoney,
  normalizeMenuData,
  filterAndSortMenu,
  cleanCartEntries,
  computeCartTotals,
  isValidIndianPhone,
  getTodayISODate,
  buildOrderMessage,
  buildPartyMessage,
  buildWhatsAppUrl,
  getCategorySummary
};

if (typeof globalThis !== 'undefined') {
  globalThis.VC360Core = VC360Core;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VC360Core;
}

if (typeof document !== 'undefined') {
  init();
}