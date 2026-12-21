const $ = (id) => document.getElementById(id);
let addPicker = null;
const ensurePicker = () => {
  const f = $('addPh');
  if (!addPicker) addPicker = new LocationPicker({ mapEl: $('addMap'), latInput: f.lat, lngInput: f.lng, statusEl: $('addPickStatus'), gpsBtn: $('addLoc') });
  addPicker.show();
};
const msg = (x) => ($('msg').textContent = x || '');

async function show() {
  const u = Auth.user;
  const logged = Auth.token && u && u.role === 'admin';
  $('loginForm').hidden = !!logged;
  $('dash').hidden = !logged;
  $('logoutBtn').hidden = !logged;
  if (Auth.token && u && u.role !== 'admin') msg(t('admin_only'));
  if (logged) { loadPharmacies(); loadReports(); ensurePicker(); }
}

async function loadPharmacies() {
  try {
    const rows = await api('/admin/pharmacies');
    $('phList').innerHTML = rows.length ? rows.map((p) => `
      <div class="row">
        <div><strong>${esc(p.name)}</strong> <span class="badge ${p.status === 'approved' ? 'available' : 'low'}">${esc(t('status_' + p.status))}</span>
          <br><span class="muted">${esc(p.area)} ${esc(p.address || '')} • ${p.lat}, ${p.lng}</span></div>
        <div class="actions">
          ${p.status === 'pending' ? `<button class="btn small primary" data-approve="${p.id}">${esc(t('approve'))}</button>` : ''}
          <button class="btn small danger" data-delph="${p.id}">${esc(t('remove'))}</button>
        </div>
      </div>`).join('') : `<p class="muted">${esc(t('no_items'))}</p>`;
  } catch (e) { msg(e.message); }
}

async function loadReports() {
  try {
    const rows = await api('/admin/reports?status=pending');
    $('repList').innerHTML = rows.length ? rows.map((r) => `
      <div class="row">
        <div><strong>${esc(r.pharmacy_name)}</strong> — ${esc(t('type_' + r.type))}
          ${r.name_ar ? ' — ' + esc(lang === 'ar' ? r.name_ar : r.name_en) : ''}
          <br><span class="muted">${esc(r.created_at)}</span></div>
        <div class="actions">
          <button class="btn small primary" data-rep="${r.id}" data-s="approved">${esc(t('approve'))}</button>
          <button class="btn small" data-rep="${r.id}" data-s="rejected">${esc(t('reject'))}</button>
        </div>
      </div>`).join('') : `<p class="muted">${esc(t('no_items'))}</p>`;
  } catch (e) { msg(e.message); }
}

document.addEventListener('DOMContentLoaded', () => {
  $('logoutBtn').onclick = () => { Auth.clear(); show(); };
  $('tabPh').onclick = () => { ensurePicker(); $('phSec').hidden = false; $('repSec').hidden = true; $('tabPh').classList.add('active'); $('tabRep').classList.remove('active'); };
  $('tabRep').onclick = () => { $('phSec').hidden = true; $('repSec').hidden = false; $('tabRep').classList.add('active'); $('tabPh').classList.remove('active'); };

  $('loginForm').onsubmit = async (e) => {
    e.preventDefault(); msg('');
    const f = e.target;
    try {
      const r = await api('/auth/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } });
      Auth.save(r.token, r.user); show();
    } catch (err) { msg(err.message); }
  };

  $('phList').addEventListener('click', async (e) => {
    try {
      const a = e.target.closest('[data-approve]');
      const d = e.target.closest('[data-delph]');
      if (a) { await api(`/admin/pharmacies/${a.dataset.approve}/approve`, { method: 'PUT' }); loadPharmacies(); }
      if (d && confirm(t('confirm_del'))) { await api(`/admin/pharmacies/${d.dataset.delph}`, { method: 'DELETE' }); loadPharmacies(); loadReports(); }
    } catch (err) { msg(err.message); }
  });

  $('repList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rep]');
    if (!b) return;
    try { await api(`/admin/reports/${b.dataset.rep}`, { method: 'PUT', body: { status: b.dataset.s } }); loadReports(); }
    catch (err) { msg(err.message); }
  });

  $('addPh').onsubmit = async (e) => {
    e.preventDefault(); msg('');
    const f = e.target;
    if (!f.lat.value || !f.lng.value) return msg(t('pick_required'));
    try {
      await api('/admin/pharmacies', { method: 'POST', body: Object.fromEntries(new FormData(f)) });
      f.reset(); loadPharmacies();
      if (addPicker && addPicker.marker) { addPicker.marker.setMap(null); addPicker.marker = null; }
    } catch (err) { msg(err.message); }
  };

  document.addEventListener('langchange', () => { if (!$('dash').hidden) { loadPharmacies(); loadReports(); } });
  show();
});
