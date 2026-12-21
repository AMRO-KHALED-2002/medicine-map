// أدوات معالجة النص للبحث الذكي (عربي + إنجليزي + أخطاء إملائية + أسماء تجارية)

// كلمات عامة تُهمَل عند البحث (مثل: "دواء الضغط" ← "ضغط")
const STOP_WORDS = new Set([
  'دواء', 'ادويه', 'علاج', 'حبوب', 'اقراص', 'حبه', 'قرص', 'عندكم', 'اريد', 'ابغي', 'بدي',
  'عربي', 'انجليزي', 'انكليزي', 'عربيه', 'arabic', 'english',
  'medicine', 'medicines', 'drug', 'drugs', 'pills', 'pill', 'tablet', 'tablets', 'for', 'the', 'of',
]);

function normalize(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '') // التشكيل والتطويل
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/پ/g, 'ب')
    .replace(/ڤ/g, 'ف')
    .replace(/گ/g, 'ك')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// تطبيع للبحث: إزالة "ال" التعريف من بداية كل كلمة
function normalizeSearch(str = '') {
  return normalize(str)
    .split(' ')
    .map((w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w))
    .join(' ');
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

// ------------------------------------------------------------------
// المفتاح الصوتي: هيكل الحروف الساكنة، ليتطابق الاسم العربي مع كتابته
// بالحروف اللاتينية (اكامول ≈ acamol ، كونكور ≈ concor).
// ------------------------------------------------------------------
const AR_MAP = {
  ب: 'b', ت: 't', ط: 't', ث: 't', ج: 'g', غ: 'g', ح: 'h', ه: 'h', خ: 'k', ق: 'k', ك: 'k',
  د: 'd', ض: 'd', ذ: 's', ز: 's', ر: 'r', س: 's', ش: 's', ص: 's', ظ: 's', ف: 'f',
  ل: 'l', م: 'm', ن: 'n',
  // حروف العلّة والهمزة والعين تُهمل: ا و ي ع ء
};
const LATIN_MAP = {
  b: 'b', d: 'd', f: 'f', g: 'g', h: 'h', j: 'g', k: 'k', l: 'l', m: 'm', n: 'n', p: 'b', q: 'k',
  r: 'r', s: 's', t: 't', v: 'f', x: 'ks', z: 's',
  // a e i o u w y تُهمل
};

function latinToKey(w) {
  let s = w
    .replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/sh/g, 's').replace(/ch/g, 's')
    .replace(/th/g, 't').replace(/kh/g, 'k').replace(/gh/g, 'g').replace(/qu/g, 'k')
    .replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k');
  let out = '';
  for (const ch of s) out += LATIN_MAP[ch] || '';
  return out;
}

function arabicToKey(w) {
  let out = '';
  for (const ch of w) out += AR_MAP[ch] || '';
  return out;
}

function collapse(s) {
  return s.replace(/(.)\1+/g, '$1');
}

// مفتاح كلمة واحدة
function wordKey(word) {
  const w = normalizeSearch(word).replace(/\s/g, '');
  let key = '';
  let latin = '';
  const flush = () => {
    if (latin) { key += latinToKey(latin); latin = ''; }
  };
  for (const ch of w) {
    if (/[a-z]/.test(ch)) latin += ch;
    else { flush(); key += arabicToKey(ch); }
  }
  flush();
  return collapse(key);
}

// مفتاح عبارة: مفتاح لكل كلمة مفصولة بمسافة
function phoneticKey(str) {
  return normalizeSearch(str).split(' ').filter(Boolean).map(wordKey).filter(Boolean).join(' ');
}

function maxEdits(len) {
  return len <= 3 ? 0 : len <= 6 ? 1 : 2;
}

// يزيل الكلمات العامة؛ وإن لم يتبقَّ شيء يُعاد النص الأصلي
function stripStopWords(q) {
  const words = normalizeSearch(q).split(' ').filter(Boolean);
  // تُهمل أيضاً الأرقام والتراكيز (مثل 5mg أو 500 ملغ)
  const kept = words.filter((w) => !STOP_WORDS.has(w) && !/^\d+(\.\d+)?(mg|g|ml|mcg|iu|ملغ|مج|غم)?$/.test(w) && !['mg', 'ml', 'ملغ', 'مجم'].includes(w));
  return (kept.length ? kept : words).join(' ');
}

const isArabic = (x) => /[\u0600-\u06FF]/.test(x);

// نفس نوع الحروف: نطلب تقارباً إملائياً حتى لا تتطابق أدوية مختلفة بالصدفة
function acceptPhonetic(q, cand) {
  if (isArabic(q) !== isArabic(cand)) return true;
  return levenshtein(q, cand) <= Math.max(2, Math.ceil(q.length * 0.4));
}

// درجة تطابق الاستعلام مع اسم واحد: رقم أصغر = أفضل، و null = لا تطابق
//  0 تطابق تام | 1 بداية الاسم | 1.5 كلمة كاملة | 2 يحتوي | 3 صوتي مطابق
//  3.5 بداية صوتية | 4+d خطأ إملائي | 5+d خطأ إملائي صوتي
function matchScore(query, candidate) {
  const q = normalizeSearch(stripStopWords(query));
  const c = normalizeSearch(candidate);
  if (!q || !c) return null;
  if (q === c) return 0;
  if (c.startsWith(q)) return 1;
  const cTokens = c.split(' ');
  if (cTokens.includes(q)) return 1.5;
  if (q.length >= 2 && cTokens.some((t) => t.startsWith(q))) return 1.8;
  if (q.length >= 4 && c.includes(q)) return 3.2; // داخل كلمة (ضعيف)

  const kq = phoneticKey(q).replace(/ /g, '');
  const kcFull = phoneticKey(c).replace(/ /g, '');
  const kTokens = cTokens.map(wordKey).filter(Boolean);
  if (kq.length >= 3) {
    // تطابق صوتي: مقبول إن اختلف نوع الحروف (عربي/لاتيني) أو كانت الكلمتان متقاربتين
    const hit = cTokens.some((tk, i) => kTokens[i] === kq && acceptPhonetic(q, tk));
    if (hit || (kq === kcFull && acceptPhonetic(q, c))) return 3;
    if (kq.length >= 4 && (kcFull.startsWith(kq) || kTokens.some((k) => k.startsWith(kq)))) return 3.5;
  }

  let best = null;
  const md = maxEdits(q.length);
  if (md > 0) {
    for (const p of [c, ...cTokens]) {
      const d = levenshtein(q, p);
      if (d <= md && (best === null || 4 + d < best)) best = 4 + d;
    }
  }
  if (kq.length >= 4) {
    const mk = kq.length >= 6 ? 2 : 1;
    for (const k of [kcFull, ...kTokens]) {
      if (Math.abs(k.length - kq.length) > mk) continue;
      const d = levenshtein(kq, k);
      if (d <= mk && (best === null || 5 + d < best)) best = 5 + d;
    }
  }
  return best;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

module.exports = {
  normalize, normalizeSearch, levenshtein, phoneticKey, wordKey, stripStopWords,
  matchScore, haversineKm,
};
