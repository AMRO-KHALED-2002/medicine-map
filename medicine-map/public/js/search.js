const $ = (id) => document.getElementById(id);

// ---------- الحالة ----------
let map = null, infoWindow = null, dirService = null, dirRenderer = null, fallbackLine = null;
let userMarker = null, userPos = null, setMode = false;
let lastParams = null;            // آخر بحث (لإعادته عند تغيير موقع المستخدم)
let current = null;               // آخر استجابة بحث
let activeIdx = 0;                // الدواء المعروض (عند وجود عدة تطابقات)
let selectedId = null;            // الصيدلية المختارة
let travelMode = 'WALKING';
let markers = new Map();          // pharmacy_id -> marker
let allPharmacies = [];
let routeToken = 0, searchToken = 0, suggestToken = 0;
let mapState = 'idle';            // idle | ready | failed

const COLORS = { available: '#15803d', low: '#ca8a04', unavailable: '#b91c1c', other: '#64748b', nearest: '#7c3aed', user: '#1a73e8' };
const msg = (x) => ($('msg').textContent = x || '');
const medLabel = (m) => `${esc(nameOf(m))} <small>${esc(altNameOf(m))}</small>`;

// ---------- الخريطة ----------
async function initMap() {
  try {
    await GMaps.load();
  } catch (e) {
    mapState = 'failed';
    $('map').hidden = true;
    $('mapMsg').hidden = false;
    $('mapMsg').textContent = e.message === 'NO_KEY' ? t('map_no_key') : t('map_load_error');
    return;
  }
  map = new google.maps.Map($('map'), {
    center: { lat: 31.42, lng: 34.37 }, zoom: 10, mapTypeControl: false, streetViewControl: false,
    fullscreenControl: true, clickableIcons: false,
  });
  infoWindow = new google.maps.InfoWindow();
  dirService = new google.maps.DirectionsService();
  dirRenderer = new google.maps.DirectionsRenderer({
    suppressMarkers: true, preserveViewport: true,
    polylineOptions: { strokeColor: COLORS.user, strokeWeight: 5, strokeOpacity: 0.85 },
  });
  dirRenderer.setMap(map);
  map.addListener('click', (e) => {
    if (!setMode) return;
    setMode = false;
    map.setOptions({ draggableCursor: null });
    $('setBtn').classList.remove('active');
    setUserPos({ lat: e.latLng.lat(), lng: e.latLng.lng() });
  });
  document.addEventListener('gmaps-auth-failed', () => {
    mapState = 'failed'; $('map').hidden = true; $('mapMsg').hidden = false; $('mapMsg').textContent = t('map_load_error');
  });
  mapState = 'ready';
  if (userPos) placeUserMarker();
  drawMarkers();
}

function userIcon() { return pinIcon(COLORS.user, { size: 1.15, glyph: '●' }); }

function placeUserMarker() {
  if (mapState !== 'ready' || !userPos) return;
  if (!userMarker) {
    userMarker = new google.maps.Marker({
      map, position: userPos, draggable: true, zIndex: 999, title: t('you_are_here'), icon: userIcon(),
    });
    userMarker.addListener('dragend', () => {
      const p = userMarker.getPosition();
      setUserPos({ lat: p.lat(), lng: p.lng() }, { fromMarker: true });
    });
  } else userMarker.setPosition(userPos);
}

function setUserPos(pos, { fromMarker = false } = {}) {
  userPos = pos;
  $('locStatus').textContent = t('loc_set');
  if (!fromMarker) placeUserMarker();
  if (lastParams) runSearch(lastParams, { keepSelection: true });
  else if (selectedId) selectPharmacy(selectedId);
  else drawMarkers();
}

function clearRoute() {
  routeToken++;
  if (dirRenderer) dirRenderer.set('directions', null);
  if (fallbackLine) { fallbackLine.setMap(null); fallbackLine = null; }
}

function activePharmacies() {
  if (current && current.matches[activeIdx]) return current.matches[activeIdx].pharmacies;
  return null;
}

function markerIcon(p, isNearest) {
  if (isNearest) return pinIcon(COLORS.nearest, { size: 1.4, glyph: '★' });
  return pinIcon(COLORS[p.status] || COLORS.other, { size: p.pharmacy_id === selectedId ? 1.25 : 1 });
}

function drawMarkers() {
  if (mapState !== 'ready') return;
  markers.forEach((m) => m.setMap(null));
  markers.clear();
  clearRoute();
  const active = activePharmacies();
  const nearestId = active ? current.matches[activeIdx].nearest_pharmacy_id : null;
  const list = active
    ? active.map((p) => ({ ...p, id: p.pharmacy_id }))
    : allPharmacies.map((p) => ({ ...p, id: p.id, status: 'other', pharmacy_id: p.id }));
  const bounds = new google.maps.LatLngBounds();
  let n = 0;
  for (const p of list) {
    const mk = new google.maps.Marker({
      map, position: { lat: p.lat, lng: p.lng }, title: p.name,
      icon: markerIcon(p, p.id === nearestId), zIndex: p.id === nearestId ? 500 : p.status === 'unavailable' ? 1 : 10,
    });
    mk.addListener('click', () => selectPharmacy(p.id, { fromMarker: true }));
    markers.set(p.id, mk);
    bounds.extend(mk.getPosition());
    n++;
  }
  if (userPos) bounds.extend(userPos);
  if (n || userPos) {
    if (n + (userPos ? 1 : 0) === 1) { map.setCenter(bounds.getCenter()); map.setZoom(14); }
    else map.fitBounds(bounds, 48);
  }
  if (selectedId && markers.has(selectedId)) highlightMarker(selectedId);
}

function highlightMarker(id) {
  const active = activePharmacies();
  const nearestId = active ? current.matches[activeIdx].nearest_pharmacy_id : null;
  markers.forEach((mk, pid) => {
    const p = active ? active.find((x) => x.pharmacy_id === pid) : { status: 'other', pharmacy_id: pid };
    if (p) mk.setIcon(markerIcon({ ...p, pharmacy_id: pid }, pid === nearestId));
  });
}

// ---------- اختيار صيدلية + المسافة والمسار ----------
function pharmacyData(id) {
  const a = activePharmacies();
  const p = a ? a.find((x) => x.pharmacy_id === id) : null;
  return p || allPharmacies.find((x) => x.id === id) || null;
}

async function selectPharmacy(id, { fromMarker = false } = {}) {
  const p = pharmacyData(id);
  if (!p) return;
  selectedId = id;
  document.querySelectorAll('.pcard').forEach((c) => c.classList.toggle('sel', Number(c.dataset.id) === id));
  const card = document.querySelector(`.pcard[data-id="${id}"]`);
  if (card && fromMarker) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (mapState === 'ready') {
    highlightMarker(id);
    const mk = markers.get(id);
    if (mk) {
      infoWindow.setContent(`<div class="iw"><strong>${esc(p.name)}</strong><br>${esc(p.area || '')}${p.phone ? '<br>📞 ' + esc(p.phone) : ''}</div>`);
      infoWindow.open({ map, anchor: mk });
    }
  }
  await computeRoute(p);
}

async function computeRoute(p) {
  const box = $('routeInfo');
  box.hidden = false;
  clearRoute();
  const myToken = ++routeToken;
  if (!userPos) {
    box.innerHTML = `<h3>${esc(t('route_for'))} ${esc(p.name)}</h3><p class="muted">${esc(t('route_need_loc'))}</p>`;
    if (mapState === 'ready') { map.panTo({ lat: p.lat, lng: p.lng }); }
    return;
  }
  const km = haversineKm(userPos.lat, userPos.lng, p.lat, p.lng);
  renderRouteInfo(p, { km, walkMin: (km * 1.3 / 5) * 60, driveMin: (km * 1.3 / 25) * 60, source: 'straight' });

  if (mapState !== 'ready') return;
  // خط مستقيم متقطع كاحتياط إلى أن يصل المسار الفعلي
  fallbackLine = new google.maps.Polyline({
    map, path: [userPos, { lat: p.lat, lng: p.lng }], strokeOpacity: 0,
    icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3, strokeColor: COLORS.user }, offset: '0', repeat: '14px' }],
  });
  const b = new google.maps.LatLngBounds(); b.extend(userPos); b.extend({ lat: p.lat, lng: p.lng });
  map.fitBounds(b, 70);

  try {
    const res = await new Promise((resolve, reject) => {
      dirService.route(
        { origin: userPos, destination: { lat: p.lat, lng: p.lng }, travelMode: google.maps.TravelMode[travelMode] },
        (r, status) => (status === 'OK' ? resolve(r) : reject(new Error(status)))
      );
    });
    if (myToken !== routeToken) return; // طلب أحدث ألغى هذا
    const leg = res.routes[0].legs[0];
    if (fallbackLine) { fallbackLine.setMap(null); fallbackLine = null; }
    dirRenderer.setDirections(res);
    const sec = leg.duration.value / 60;
    renderRouteInfo(p, {
      km: leg.distance.value / 1000,
      walkMin: travelMode === 'WALKING' ? sec : (leg.distance.value / 1000 / 5) * 60,
      driveMin: travelMode === 'DRIVING' ? sec : (leg.distance.value / 1000 / 25) * 60,
      source: 'google',
    });
  } catch (e) {
    // Directions API غير مفعّلة أو لا يوجد طريق: نبقي التقدير بخط مستقيم
  }
}

function renderRouteInfo(p, r) {
  $('routeInfo').innerHTML = `
    <h3>${esc(t('route_for'))} ${esc(p.name)}</h3>
    <div class="routenums">
      <div><span class="big">${esc(fmtKm(r.km))}</span><span class="muted">${esc(t('distance_est'))}</span></div>
      <div><span class="big">🚶 ${esc(fmtMin(r.walkMin))}</span><span class="muted">${esc(t('walking'))}</span></div>
      <div><span class="big">🚗 ${esc(fmtMin(r.driveMin))}</span><span class="muted">${esc(t('driving'))}</span></div>
    </div>
    <div class="modes">
      <button type="button" class="btn small ${travelMode === 'WALKING' ? 'active' : ''}" data-mode="WALKING">🚶 ${esc(t('walking'))}</button>
      <button type="button" class="btn small ${travelMode === 'DRIVING' ? 'active' : ''}" data-mode="DRIVING">🚗 ${esc(t('driving'))}</button>
    </div>
    <p class="muted">${esc(r.source === 'google' ? t('route_google') : t('route_straight'))}</p>`;
  const el = document.querySelector(`.pcard[data-id="${p.pharmacy_id ?? p.id}"] .dist`);
  if (el) el.textContent = '📏 ' + fmtKm(r.km);
}

// ---------- البحث ----------
function currentArea() { return $('area').value; }

function buildQuery(params) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') qs.set(k, v);
  if (currentArea()) qs.set('area', currentArea());
  if (userPos) { qs.set('lat', userPos.lat); qs.set('lng', userPos.lng); }
  return qs.toString();
}

async function runSearch(params, { keepSelection = false } = {}) {
  lastParams = params;
  const my = ++searchToken;
  hideSuggest();
  msg(t('loading'));
  try {
    const data = await api('/search?' + buildQuery(params));
    if (my !== searchToken) return;
    msg('');
    current = data;
    activeIdx = 0;
    if (!keepSelection) selectedId = null;
    $('catsBox').hidden = !!(data.category || data.matches.length);
    renderCategoryPanel(data.category, data.category_medicines);
    renderResults();
    drawMarkers();
    if (keepSelection && selectedId) selectPharmacy(selectedId);
    else if (userPos && data.matches[0] && data.matches[0].nearest_pharmacy_id) selectPharmacy(data.matches[0].nearest_pharmacy_id);
    else $('routeInfo').hidden = true;
  } catch (e) { if (my === searchToken) msg(e.message); }
}

function statusBadge(s) { return `<span class="badge ${s}">${esc(t('status_' + s))}</span>`; }

function renderResults() {
  const box = $('results');
  if (!current) { box.innerHTML = ''; return; }
  const { matches, category, did_you_mean: dym } = current;
  if (!matches.length && !category) {
    box.innerHTML = `<div class="card"><p>${esc(t('no_results'))}</p></div>`;
    return;
  }
  if (!matches.length) { box.innerHTML = ''; return; }

  const tabs = matches.length > 1
    ? `<div class="chips">${matches.map((m, i) =>
        `<button type="button" class="chip ${i === activeIdx ? 'active' : ''}" data-match="${i}">${m.medicine.is_scarce ? '🔴 ' : ''}${esc(nameOf(m.medicine))}</button>`).join('')}</div>`
    : '';
  const m = matches[activeIdx];
  const dymHtml = current.fuzzy && dym
    ? `<p class="dym">${esc(t('did_you_mean'))} <button type="button" class="linkbtn" data-dym="${dym.id}">${esc(nameOf(dym))}</button></p>` : '';
  const pharm = m.pharmacies;
  box.innerHTML = `
    <div class="card">
      <button type="button" class="linkbtn" data-back>${esc(t('back'))}</button>
      <h2>${m.medicine.is_scarce ? '<span class="scarce">🔴 ' + esc(t('scarce')) + '</span> ' : ''}${medLabel(m.medicine)}
        <small>— ${esc(t('pharmacies_n', { n: pharm.length }))}</small></h2>
      ${dymHtml}${tabs}
      ${pharm.length ? pharm.map((p) => pharmacyCard(p, m)).join('') : `<p class="muted">${esc(t('no_pharmacies'))}</p>`}
    </div>`;
  if (selectedId) box.querySelector(`.pcard[data-id="${selectedId}"]`)?.classList.add('sel');
}

function pharmacyCard(p, m) {
  const isNearest = p.pharmacy_id === m.nearest_pharmacy_id;
  return `
  <div class="pcard ${isNearest ? 'nearest' : ''}" data-id="${p.pharmacy_id}">
    <div class="pmain">
      <strong>${esc(p.name)}</strong> ${statusBadge(p.status)}
      ${isNearest ? `<span class="badge near">⭐ ${esc(t('nearest'))}</span>` : ''}
      <br><span class="muted">${esc(p.area)}${p.address ? ' — ' + esc(p.address) : ''}${p.phone ? ' • 📞 ' + esc(p.phone) : ''}</span>
      <br><span class="muted">${esc(t('updated'))}: ${esc(p.updated_at)}${p.auto_flagged ? ' ⚠️ ' + esc(t('auto_flag')) : ''}</span>
    </div>
    <div class="pside">
      <span class="dist">${p.distance_km != null ? '📏 ' + esc(fmtKm(p.distance_km)) : ''}</span>
      <div class="actions">
        <button type="button" class="btn small" data-route="${p.pharmacy_id}">🗺️ ${esc(t('show_route'))}</button>
        ${p.status !== 'unavailable' ? `<button type="button" class="btn small" data-rep-out="${p.pharmacy_id}" data-med="${m.medicine.id}">${esc(t('report_out'))}</button>` : ''}
        <button type="button" class="btn small" data-rep-closed="${p.pharmacy_id}">${esc(t('report_closed'))}</button>
      </div>
    </div>
  </div>`;
}

// ---------- الأقسام ----------
async function loadCategories() {
  try {
    const cats = await api('/categories');
    $('cats').innerHTML = cats.map((c) => `
      <button type="button" class="catcard" data-cat="${c.id}">
        <span class="cicon">${esc(c.icon)}</span>
        <span class="cname">${esc(nameOf(c))}</span>
        <span class="cmeta">${esc(t('meds_n', { n: c.medicine_count }))}${c.scarce_count ? ` • <b class="scarce">🔴 ${esc(t('scarce_n', { n: c.scarce_count }))}</b>` : ''}</span>
      </button>`).join('');
  } catch (e) { msg(e.message); }
}

function renderCategoryPanel(cat, meds) {
  const box = $('catPanel');
  if (!cat) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = `
    <button type="button" class="linkbtn" id="backCats">${esc(t('back'))}</button>
    <h2>${esc(cat.icon)} ${esc(t('in_category'))} ${esc(nameOf(cat))}</h2>
    <p class="muted">${esc(t('pick_medicine'))}</p>
    <div class="medchips">${meds.map((m) => `
      <button type="button" class="medchip ${m.is_scarce ? 'scarce-chip' : ''}" data-med-search="${m.id}">
        <span class="mname">${m.is_scarce ? '🔴 ' : ''}${esc(nameOf(m))}</span>
        <span class="malt">${esc(altNameOf(m))}${m.form ? ' • ' + esc(m.form) : ''}</span>
        <span class="mav ${m.available_pharmacies ? 'ok' : 'no'}">${esc(m.available_pharmacies ? t('avail_n', { n: m.available_pharmacies }) : t('avail_none'))}</span>
      </button>`).join('')}</div>`;
}

async function openCategory(id) {
  lastParams = { category_id: id };
  searchToken++;
  try {
    const data = await api('/search?' + buildQuery({ category_id: id }));
    current = data;
    selectedId = null;
    $('catsBox').hidden = true;
    renderCategoryPanel(data.category, data.category_medicines);
    renderResults();
    drawMarkers();
    $('routeInfo').hidden = true;
    $('catPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) { msg(e.message); }
}

function backToCategories() {
  current = null; lastParams = null; selectedId = null; activeIdx = 0;
  $('catsBox').hidden = false;
  renderCategoryPanel(null);
  $('results').innerHTML = '';
  $('routeInfo').hidden = true;
  $('q').value = '';
  drawMarkers();
}

// ---------- الاقتراحات أثناء الكتابة ----------
let suggestItems = [], suggestActive = -1, debounceTimer = null;

function hideSuggest() { $('suggestBox').hidden = true; $('q').setAttribute('aria-expanded', 'false'); suggestActive = -1; }

async function fetchSuggest() {
  const q = $('q').value.trim();
  if (q.length < 1) return hideSuggest();
  const my = ++suggestToken;
  try {
    const data = await api('/search/suggest?q=' + encodeURIComponent(q));
    if (my !== suggestToken) return;
    suggestItems = [
      ...data.categories.map((c) => ({ type: 'cat', id: c.id, c })),
      ...data.medicines.map((m) => ({ type: 'med', id: m.id, m })),
    ];
    if (!suggestItems.length) return hideSuggest();
    $('suggestBox').innerHTML = suggestItems.map((it, i) => it.type === 'cat'
      ? `<li role="option" data-i="${i}" class="s-cat">${esc(it.c.icon)} <b>${esc(nameOf(it.c))}</b> <small>${esc(t('category_label'))}</small></li>`
      : `<li role="option" data-i="${i}">${it.m.is_scarce ? '🔴 ' : '💊 '}<b>${esc(nameOf(it.m))}</b> <small>${esc(altNameOf(it.m))}${it.m.category ? ' • ' + esc(nameOf(it.m.category)) : ''}</small></li>`).join('');
    $('suggestBox').hidden = false;
    $('q').setAttribute('aria-expanded', 'true');
    suggestActive = -1;
  } catch { hideSuggest(); }
}

function pickSuggest(i) {
  const it = suggestItems[i];
  if (!it) return;
  hideSuggest();
  if (it.type === 'cat') { $('q').value = nameOf(it.c); openCategory(it.id); }
  else { $('q').value = nameOf(it.m); runSearch({ medicine_id: it.id }); }
}

function markActive() {
  [...$('suggestBox').children].forEach((li, i) => li.classList.toggle('active', i === suggestActive));
}

// ---------- الإبلاغ ----------
async function sendReport(body) {
  try {
    const r = await api('/reports', { method: 'POST', body });
    msg(t('report_thanks'));
    if (r.flagged && lastParams) runSearch(lastParams, { keepSelection: true });
  } catch (e) { msg(e.message); }
}

// ---------- الموقع ----------
async function useGps() {
  $('locStatus').textContent = '…';
  try {
    setUserPos(await getLocation());
    if (mapState === 'ready') map.panTo(userPos);
  } catch { $('locStatus').textContent = t('loc_error'); }
}

function toggleSetMode() {
  if (mapState !== 'ready') { $('locStatus').textContent = t('map_no_key'); return; }
  setMode = !setMode;
  $('setBtn').classList.toggle('active', setMode);
  map.setOptions({ draggableCursor: setMode ? 'crosshair' : null });
  $('locStatus').textContent = setMode ? t('set_mode_hint') : (userPos ? t('loc_set') : t('loc_unset'));
  if (setMode) $('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderLegend() {
  const item = (c, k) => `<span><i style="background:${c}"></i>${esc(t(k))}</span>`;
  $('legend').innerHTML = item(COLORS.user, 'legend_you') + item(COLORS.nearest, 'legend_nearest') +
    item(COLORS.available, 'legend_available') + item(COLORS.low, 'legend_low') + item(COLORS.unavailable, 'legend_unavailable');
}

// ---------- التشغيل ----------
document.addEventListener('DOMContentLoaded', async () => {
  renderLegend();
  $('locStatus').textContent = t('loc_unset');

  const rerender = async () => {
    renderLegend();
    $('locStatus').textContent = userPos ? t('loc_set') : t('loc_unset');
    await Promise.all([loadCategories(), loadAreas()]);
    if (current) { renderCategoryPanel(current.category, current.category_medicines); renderResults(); }
    if (selectedId) { const p = pharmacyData(selectedId); if (p) computeRoute(p); }
  };
  async function loadAreas() {
    try {
      const areas = await api('/pharmacies/areas');
      const sel = currentArea();
      $('area').innerHTML = `<option value="">${esc(t('all_areas'))}</option>` + areas.map((a) => `<option ${a === sel ? 'selected' : ''}>${esc(a)}</option>`).join('');
    } catch (e) { msg(e.message); }
  }
  document.addEventListener('langchange', rerender);

  $('searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const active = suggestItems[suggestActive];
    if (active) return pickSuggest(suggestActive);
    const q = $('q').value.trim();
    if (q) runSearch({ q });
  });
  $('q').addEventListener('input', () => { clearTimeout(debounceTimer); debounceTimer = setTimeout(fetchSuggest, 150); });
  $('q').addEventListener('keydown', (e) => {
    if ($('suggestBox').hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); suggestActive = (suggestActive + 1) % suggestItems.length; markActive(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); suggestActive = (suggestActive - 1 + suggestItems.length) % suggestItems.length; markActive(); }
    else if (e.key === 'Escape') hideSuggest();
  });
  $('suggestBox').addEventListener('mousedown', (e) => {
    const li = e.target.closest('li[data-i]');
    if (li) { e.preventDefault(); pickSuggest(Number(li.dataset.i)); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.suggest-wrap')) hideSuggest(); });
  $('area').addEventListener('change', () => { if (lastParams) runSearch(lastParams); });
  $('gpsBtn').onclick = useGps;
  $('setBtn').onclick = toggleSetMode;

  $('cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (b) openCategory(Number(b.dataset.cat));
  });
  $('catPanel').addEventListener('click', (e) => {
    if (e.target.closest('#backCats')) return backToCategories();
    const b = e.target.closest('[data-med-search]');
    if (b) runSearch({ medicine_id: Number(b.dataset.medSearch) });
  });

  $('results').addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) return backToCategories();
    const chip = e.target.closest('[data-match]');
    if (chip) { activeIdx = Number(chip.dataset.match); selectedId = null; renderResults(); drawMarkers(); $('routeInfo').hidden = true; return; }
    const dym = e.target.closest('[data-dym]');
    if (dym) return runSearch({ medicine_id: Number(dym.dataset.dym) });
    const out = e.target.closest('[data-rep-out]');
    if (out) return sendReport({ pharmacy_id: Number(out.dataset.repOut), medicine_id: Number(out.dataset.med), type: 'out_of_stock' });
    const closed = e.target.closest('[data-rep-closed]');
    if (closed) return sendReport({ pharmacy_id: Number(closed.dataset.repClosed), type: 'pharmacy_closed' });
    const rt = e.target.closest('[data-route]');
    if (rt) return selectPharmacy(Number(rt.dataset.route));
    const card = e.target.closest('.pcard');
    if (card) selectPharmacy(Number(card.dataset.id));
  });

  $('routeInfo').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    travelMode = b.dataset.mode;
    const p = pharmacyData(selectedId);
    if (p) computeRoute(p);
  });

  await Promise.all([loadCategories(), loadAreas()]);
  try { allPharmacies = await api('/pharmacies'); } catch (e) { msg(e.message); }
  initMap();
});
