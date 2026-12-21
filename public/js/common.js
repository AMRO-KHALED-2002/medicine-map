// ===== الترجمة (عربي / English) =====
const I18N = {
  ar: {
    brand: '💊 ميديسن ماب', nav_pharmacist: 'الصيدلي', nav_admin: 'المشرف', home: 'الرئيسية',
    search_placeholder: 'ابحث عن دواء أو قسم… مثال: اكامول، كونكور، انسولين، ضغط', search: 'بحث', all_areas: 'كل المناطق',
    use_location: '📍 موقعي الحالي', set_on_map: '🖱️ حدد موقعي على الخريطة', set_mode_hint: 'اضغط على الخريطة لتحديد موقعك…',
    loc_set: 'تم تحديد موقعك (الدبوس الأزرق). يمكنك سحبه لتعديل الموقع.',
    loc_unset: 'لم تحدد موقعك بعد — حدّده لنعرض لك أقرب صيدلية والمسافة التقديرية.',
    loc_error: 'تعذّر تحديد موقعك تلقائياً. اضغط «حدد موقعي على الخريطة» واختر مكانك بنفسك.',
    categories_title: 'تصفّح أقسام الأدوية', categories_sub: 'الأدوية المعلَّمة بـ 🔴 «شحيح» تُعتبر شحيحة حالياً في غزة وتظهر أولاً.',
    scarce: 'شحيح', scarce_n: '{n} شحيح', meds_n: '{n} دواء', back: '→ رجوع للأقسام', in_category: 'أدوية قسم',
    avail_n: 'متوفر في {n} صيدلية', avail_none: 'غير متوفر حالياً', pick_medicine: 'اضغط على دواء لعرض الصيدليات التي يتوفر فيها',
    did_you_mean: 'هل تقصد:', other_matches: 'نتائج مشابهة:', results_for: 'نتائج البحث عن', category_label: 'قسم',
    no_results: 'لم نجد دواءً أو قسماً بهذا الاسم. جرّب كتابة مختلفة أو تصفّح الأقسام.',
    no_pharmacies: 'لا توجد صيدلية تسجّل هذا الدواء حالياً.', pharmacies_n: '{n} صيدلية',
    status_available: 'متوفر', status_low: 'قليل', status_unavailable: 'غير متوفر',
    km: 'كم', m: 'م', min: 'د', updated: 'آخر تحديث', auto_flag: 'تم تحديد "غير متوفر" تلقائياً من بلاغات المواطنين',
    report_out: 'الدواء نفد', report_closed: 'الصيدلية مغلقة', report_thanks: 'شكراً، تم إرسال البلاغ.',
    loading: 'جارٍ البحث...', nearest: 'الأقرب', you_are_here: 'موقعك', show_route: 'المسافة والمسار',
    distance_est: 'المسافة التقديرية', walking: 'مشياً', driving: 'بالسيارة', route_google: 'حسب الطريق على خرائط جوجل',
    route_straight: 'تقدير بخط مستقيم (تعذّر حساب الطريق، فقد تكون المسافة الفعلية أطول)',
    route_need_loc: 'حدد موقعك أولاً لنحسب المسافة بينك وبين هذه الصيدلية.', route_for: 'الطريق إلى',
    map_no_key: 'الخريطة غير مفعّلة: ضع مفتاح Google Maps في الملف public/js/config.js (راجع README). البحث والمسافات التقديرية تعمل بدونها.',
    map_load_error: 'تعذّر تحميل خرائط جوجل. تحقق من المفتاح ومن تفعيل Maps JavaScript API ومن الاتصال بالإنترنت.',
    legend_you: 'موقعك', legend_nearest: 'الأقرب', legend_available: 'متوفر', legend_low: 'قليل', legend_unavailable: 'غير متوفر', legend_other: 'صيدلية',
    login: 'تسجيل الدخول', register: 'تسجيل صيدلية جديدة', logout: 'خروج',
    email: 'البريد الإلكتروني', password: 'كلمة المرور (6 أحرف على الأقل)', your_name: 'اسمك',
    ph_name: 'اسم الصيدلية', ph_area: 'المنطقة', ph_address: 'العنوان', ph_phone: 'الهاتف',
    lat: 'خط العرض', lng: 'خط الطول', get_loc: '📍 استخدم موقعي', pick_title: 'موقع الصيدلية على الخريطة',
    pick_hint: 'اضغط على الخريطة في مكان الصيدلية لوضع الدبوس، أو اسحب الدبوس لتعديله.',
    pick_required: 'يرجى تحديد موقع الصيدلية على الخريطة أولاً.', pick_placed: 'تم تحديد الموقع:', pick_no_map: 'الخريطة غير متاحة (مفتاح Google Maps). يمكنك إدخال الإحداثيات يدوياً.',
    save_location: 'حفظ الموقع والبيانات', saved: 'تم الحفظ بنجاح.', my_pharmacy_location: 'بيانات وموقع صيدليتي',
    pending_note: '⏳ صيدليتك بانتظار موافقة المشرف، ولن تظهر في البحث قبل ذلك.',
    my_medicines: 'أدوية صيدليتي', add_medicine: 'إضافة دواء', choose_medicine: '— اختر دواء —',
    or_new: 'أو دواء جديد غير موجود في القائمة:', name_ar: 'الاسم بالعربي', name_en: 'الاسم بالإنجليزي',
    aliases: 'أسماء تجارية (اختياري، بفاصلة)', choose_category: '— اختر القسم —', add: 'إضافة', remove: 'حذف', approve: 'موافقة', reject: 'رفض',
    pharmacies: 'الصيدليات', reports: 'البلاغات', add_pharmacy: 'إضافة صيدلية', no_items: 'لا يوجد شيء هنا.',
    type_out_of_stock: 'نفد الدواء', type_pharmacy_closed: 'الصيدلية مغلقة', status_pending: 'معلّقة', status_approved: 'معتمدة',
    admin_only: 'هذه الصفحة للمشرف فقط.', pharmacist_only: 'هذه الصفحة للصيدلي فقط.', confirm_del: 'هل أنت متأكد؟',
    other_lang: 'English',
  },
  en: {
    brand: '💊 Medicine Map', nav_pharmacist: 'Pharmacist', nav_admin: 'Admin', home: 'Home',
    search_placeholder: 'Search a medicine or category… e.g. Acamol, Concor, insulin, pressure', search: 'Search', all_areas: 'All areas',
    use_location: '📍 My current location', set_on_map: '🖱️ Set my location on the map', set_mode_hint: 'Click on the map to set your location…',
    loc_set: 'Your location is set (blue pin). Drag it to adjust.',
    loc_unset: 'Your location is not set — set it to see the nearest pharmacy and estimated distance.',
    loc_error: 'Could not detect your location. Use "Set my location on the map" and pick it yourself.',
    categories_title: 'Browse medicine categories', categories_sub: 'Medicines marked 🔴 "Scarce" are currently scarce in Gaza and are listed first.',
    scarce: 'Scarce', scarce_n: '{n} scarce', meds_n: '{n} medicines', back: '← Back to categories', in_category: 'Medicines in',
    avail_n: 'Available in {n} pharmacies', avail_none: 'Not available now', pick_medicine: 'Click a medicine to see which pharmacies have it',
    did_you_mean: 'Did you mean:', other_matches: 'Similar results:', results_for: 'Results for', category_label: 'Category',
    no_results: 'No medicine or category found. Try another spelling or browse the categories.',
    no_pharmacies: 'No pharmacy lists this medicine yet.', pharmacies_n: '{n} pharmacies',
    status_available: 'Available', status_low: 'Low', status_unavailable: 'Unavailable',
    km: 'km', m: 'm', min: 'min', updated: 'Updated', auto_flag: 'Marked unavailable automatically from citizen reports',
    report_out: 'Out of stock', report_closed: 'Pharmacy closed', report_thanks: 'Thanks, report sent.',
    loading: 'Searching...', nearest: 'Nearest', you_are_here: 'You are here', show_route: 'Distance & route',
    distance_est: 'Estimated distance', walking: 'walking', driving: 'driving', route_google: 'Via Google Maps route',
    route_straight: 'Straight-line estimate (route unavailable; the real distance may be longer)',
    route_need_loc: 'Set your location first so we can compute the distance to this pharmacy.', route_for: 'Route to',
    map_no_key: 'Map disabled: put your Google Maps key in public/js/config.js (see README). Search and estimated distances still work.',
    map_load_error: 'Could not load Google Maps. Check the key, that Maps JavaScript API is enabled, and your internet connection.',
    legend_you: 'You', legend_nearest: 'Nearest', legend_available: 'Available', legend_low: 'Low', legend_unavailable: 'Unavailable', legend_other: 'Pharmacy',
    login: 'Log in', register: 'Register a new pharmacy', logout: 'Log out',
    email: 'Email', password: 'Password (min 6 chars)', your_name: 'Your name',
    ph_name: 'Pharmacy name', ph_area: 'Area', ph_address: 'Address', ph_phone: 'Phone',
    lat: 'Latitude', lng: 'Longitude', get_loc: '📍 Use my location', pick_title: 'Pharmacy location on the map',
    pick_hint: 'Click the map where the pharmacy is to drop the pin, or drag the pin to adjust.',
    pick_required: 'Please set the pharmacy location on the map first.', pick_placed: 'Location set:', pick_no_map: 'Map unavailable (Google Maps key). You can enter the coordinates manually.',
    save_location: 'Save location & details', saved: 'Saved successfully.', my_pharmacy_location: 'My pharmacy details & location',
    pending_note: '⏳ Your pharmacy is awaiting admin approval and will not appear in search until then.',
    my_medicines: 'My pharmacy medicines', add_medicine: 'Add medicine', choose_medicine: '— choose a medicine —',
    or_new: 'Or a new medicine not in the list:', name_ar: 'Arabic name', name_en: 'English name',
    aliases: 'Brand names (optional, comma separated)', choose_category: '— choose category —', add: 'Add', remove: 'Delete', approve: 'Approve', reject: 'Reject',
    pharmacies: 'Pharmacies', reports: 'Reports', add_pharmacy: 'Add pharmacy', no_items: 'Nothing here.',
    type_out_of_stock: 'Out of stock', type_pharmacy_closed: 'Pharmacy closed', status_pending: 'Pending', status_approved: 'Approved',
    admin_only: 'This page is for admins only.', pharmacist_only: 'This page is for pharmacists only.', confirm_del: 'Are you sure?',
    other_lang: 'العربية',
  },
};

let lang = localStorage.getItem('lang') || 'ar';
const t = (k, vars) => {
  let s = (I18N[lang] && I18N[lang][k]) || k;
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace('{' + a + '}', b);
  return s;
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// اسم الدواء/القسم حسب اللغة الحالية (الاسم الآخر يظهر بخط أصغر عند الحاجة)
const nameOf = (o) => (lang === 'ar' ? o.name_ar : o.name_en);
const altNameOf = (o) => (lang === 'ar' ? o.name_en : o.name_ar);

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
  const b = document.getElementById('langBtn');
  if (b) b.textContent = t('other_lang');
}

function toggleLang() {
  lang = lang === 'ar' ? 'en' : 'ar';
  localStorage.setItem('lang', lang);
  applyLang();
  document.dispatchEvent(new Event('langchange'));
}

const Auth = {
  get token() { return localStorage.getItem('token'); },
  get user() { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } },
  save(token, user) { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); },
  clear() { localStorage.removeItem('token'); localStorage.removeItem('user'); },
};

async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (Auth.token) headers.Authorization = 'Bearer ' + Auth.token;
  const res = await fetch('/api' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && Auth.token) Auth.clear();
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

function getLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation not supported'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => reject(new Error(e.message)),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function fmtKm(km) {
  if (km == null) return '';
  return km < 1 ? Math.round(km * 1000) + ' ' + t('m') : (Math.round(km * 10) / 10) + ' ' + t('km');
}
function fmtMin(min) {
  if (min < 60) return Math.max(1, Math.round(min)) + ' ' + t('min');
  return Math.floor(min / 60) + ' س ' + Math.round(min % 60) + ' ' + t('min');
}

// ===== Google Maps =====
// يحمّل واجهة Google Maps JavaScript API مرة واحدة. المفتاح في public/js/config.js
const GMaps = (() => {
  let promise = null;
  const hasKey = () => {
    const k = window.GOOGLE_MAPS_API_KEY;
    return !!k && !/PUT_YOUR|YOUR_/i.test(k);
  };
  function load() {
    if (promise) return promise;
    promise = new Promise((resolve, reject) => {
      if (window.google && window.google.maps) return resolve(window.google.maps);
      if (!hasKey() || window.MAP_PROVIDER === 'osm') return loadOSM().then(resolve, (e) => { promise = null; reject(e); });
      window.__gmapsReady = () => resolve(window.google.maps);
      window.gm_authFailure = () => { window.__gmapsAuthFailed = true; document.dispatchEvent(new Event('gmaps-auth-failed')); };
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(window.GOOGLE_MAPS_API_KEY) +
        '&callback=__gmapsReady&loading=async&language=' + lang + '&region=PS';
      s.onerror = () => { promise = null; reject(new Error('LOAD_ERROR')); };
      document.head.appendChild(s);
    });
    return promise;
  }
  // بديل مجاني بدون مفتاح: Leaflet + OpenStreetMap عبر js/osm-shim.js
  function loadOSM() {
    const add = (tag, attrs) => new Promise((res, rej) => {
      const el = document.createElement(tag); Object.assign(el, attrs); el.onload = res; el.onerror = rej; document.head.appendChild(el);
    });
    const base = 'https://unpkg.com/leaflet@1.9.4/dist/';
    add('link', { rel: 'stylesheet', href: base + 'leaflet.css' });
    return add('script', { src: base + 'leaflet.js' })
      .then(() => add('script', { src: 'js/osm-shim.js' }))
      .then(() => window.google.maps)
      .catch(() => { throw new Error('LOAD_ERROR'); });
  }
  return { load, hasKey };
})();

// دبوس SVG بلون محدد (يُستخدم كأيقونة Marker)
function pinIcon(color, { size = 1, glyph = '', stroke = '#fff' } = {}) {
  const w = Math.round(32 * size), h = Math.round(42 * size);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 32 42">` +
    `<path d="M16 1C7.7 1 1 7.6 1 15.8 1 26.6 16 41 16 41s15-14.4 15-25.2C31 7.6 24.3 1 16 1z" fill="${color}" stroke="${stroke}" stroke-width="2"/>` +
    `<circle cx="16" cy="16" r="9" fill="#fff" fill-opacity=".95"/>` +
    (glyph ? `<text x="16" y="21" font-size="14" text-anchor="middle" font-family="Arial" fill="${color}">${glyph}</text>` : `<circle cx="16" cy="16" r="4" fill="${color}"/>`) +
    `</svg>`;
  return {
    url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
    scaledSize: new google.maps.Size(w, h),
    anchor: new google.maps.Point(w / 2, h),
  };
}

document.addEventListener('DOMContentLoaded', () => {
  const b = document.getElementById('langBtn');
  if (b) b.addEventListener('click', toggleLang);
  applyLang();
});
