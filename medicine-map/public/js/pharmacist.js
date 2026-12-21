const $ = (id) => document.getElementById(id);
let me = null, regPicker = null, editPicker = null;
const STATUSES = ['available', 'low', 'unavailable'];
const msg = (x) => ($('msg').textContent = x || '');

function fillStatusOptions() {
  document.querySelectorAll('#addForm [name=status] option').forEach((o) => (o.textContent = t('status_' + o.value)));
}

async function show() {
  const u = Auth.user;
  const logged = Auth.token && u && u.role === 'pharmacist';
  $('authBox').hidden = !!logged;
  $('dash').hidden = !logged;
  $('logoutBtn').hidden = !logged;
  if (Auth.token && u && u.role !== 'pharmacist') msg(t('pharmacist_only'));
  if (logged) await loadDash();
}

async function loadDash() {
  try {
    me = await api('/auth/me');
    $('phName').textContent = me.pharmacy.name + ' — ' + me.pharmacy.area;
    $('pendingNote').hidden = me.pharmacy.status === 'approved';
    fillEditForm();
    const [items, catalog, cats] = await Promise.all([api(`/pharmacies/${me.pharmacy.id}/medicines`), api('/medicines'), api('/categories')]);
    $('catSelect').innerHTML = `<option value="">${esc(t('choose_category'))}</option>` +
      cats.map((c) => `<option value="${c.id}">${esc(c.icon)} ${esc(lang === 'ar' ? c.name_ar : c.name_en)}</option>`).join('');
    renderList(items);
    $('catalog').innerHTML = `<option value="">${esc(t('choose_medicine'))}</option>` +
      catalog.map((m) => `<option value="${m.id}">${esc(m.name_ar)} / ${esc(m.name_en)}</option>`).join('');
    fillStatusOptions();
  } catch (e) { msg(e.message); show(); }
}

function fillEditForm() {
  const f = $('editForm'), p = me.pharmacy;
  f.name.value = p.name; f.area.value = p.area; f.address.value = p.address || ''; f.phone.value = p.phone || '';
  f.lat.value = p.lat; f.lng.value = p.lng;
  if (!editPicker) {
    editPicker = new LocationPicker({ mapEl: $('editMap'), latInput: f.lat, lngInput: f.lng, statusEl: $('editPickStatus'), gpsBtn: $('editLoc'), center: { lat: p.lat, lng: p.lng }, zoom: 15 });
  }
  editPicker.show().then(() => editPicker.setPosition(Number(p.lat), Number(p.lng), true, false));
}

function renderList(items) {
  $('medList').innerHTML = items.length ? items.map((i) => `
    <div class="row">
      <div><strong>${esc(i.name_ar)}</strong> / ${esc(i.name_en)}${i.is_scarce ? ' 🔴' : ''}
        <br><span class="muted">${esc(t('updated'))}: ${esc(i.updated_at)}${i.auto_flagged ? ' ⚠️ ' + esc(t('auto_flag')) : ''}</span></div>
      <div class="actions">
        <select data-med="${i.medicine_id}">${STATUSES.map((s) =>
          `<option value="${s}" ${s === i.status ? 'selected' : ''}>${esc(t('status_' + s))}</option>`).join('')}</select>
        <button class="btn small danger" data-del="${i.medicine_id}">${esc(t('remove'))}</button>
      </div>
    </div>`).join('') : `<p class="muted">${esc(t('no_items'))}</p>`;
}

document.addEventListener('DOMContentLoaded', () => {
  $('tabLogin').onclick = () => { $('loginForm').hidden = false; $('regForm').hidden = true; $('tabLogin').classList.add('active'); $('tabReg').classList.remove('active'); };
  $('tabReg').onclick = () => {
    $('loginForm').hidden = true; $('regForm').hidden = false; $('tabReg').classList.add('active'); $('tabLogin').classList.remove('active');
    // الخريطة تُنشأ عند ظهور النموذج لأن حاويتها كانت مخفية
    if (!regPicker) regPicker = new LocationPicker({ mapEl: $('regMap'), latInput: $('regForm').lat, lngInput: $('regForm').lng, statusEl: $('regPickStatus'), gpsBtn: $('regLoc') });
    regPicker.show();
  };
  $('logoutBtn').onclick = () => { Auth.clear(); show(); };

  $('loginForm').onsubmit = async (e) => {
    e.preventDefault(); msg('');
    const f = e.target;
    try {
      const r = await api('/auth/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } });
      Auth.save(r.token, r.user); show();
    } catch (err) { msg(err.message); }
  };

  $('regForm').onsubmit = async (e) => {
    e.preventDefault(); msg('');
    const f = e.target;
    if (!f.lat.value || !f.lng.value) return msg(t('pick_required'));
    try {
      const r = await api('/auth/register', { method: 'POST', body: {
        name: f.name.value, email: f.email.value, password: f.password.value,
        pharmacy: { name: f.pname.value, area: f.area.value, address: f.address.value, phone: f.phone.value, lat: f.lat.value, lng: f.lng.value },
      } });
      Auth.save(r.token, r.user); show();
    } catch (err) { msg(err.message); }
  };

  $('editForm').onsubmit = async (e) => {
    e.preventDefault(); msg('');
    const f = e.target;
    if (!f.lat.value || !f.lng.value) return msg(t('pick_required'));
    try {
      await api(`/pharmacies/${me.pharmacy.id}`, { method: 'PUT', body: {
        name: f.name.value, area: f.area.value, address: f.address.value, phone: f.phone.value, lat: f.lat.value, lng: f.lng.value } });
      msg(t('saved')); loadDash();
    } catch (err) { msg(err.message); }
  };

  $('medList').addEventListener('change', async (e) => {
    const sel = e.target.closest('[data-med]');
    if (!sel) return;
    try { await api(`/pharmacies/${me.pharmacy.id}/medicines/${sel.dataset.med}`, { method: 'PUT', body: { status: sel.value } }); loadDash(); }
    catch (err) { msg(err.message); }
  });

  $('medList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b || !confirm(t('confirm_del'))) return;
    try { await api(`/pharmacies/${me.pharmacy.id}/medicines/${b.dataset.del}`, { method: 'DELETE' }); loadDash(); }
    catch (err) { msg(err.message); }
  });

  $('addForm').onsubmit = async (e) => {
    e.preventDefault(); msg('');
    const f = e.target;
    try {
      let medId = f.medicine_id.value;
      if (!medId) {
        if (!f.name_ar.value || !f.name_en.value) return msg(t('choose_medicine'));
        const m = await api('/medicines', { method: 'POST', body: { name_ar: f.name_ar.value, name_en: f.name_en.value, aliases: f.aliases.value, category_id: f.category_id.value || undefined } });
        medId = m.id;
      }
      await api(`/pharmacies/${me.pharmacy.id}/medicines`, { method: 'POST', body: { medicine_id: Number(medId), status: f.status.value } });
      f.reset(); loadDash();
    } catch (err) { msg(err.message); }
  };

  document.addEventListener('langchange', () => { if (!$('dash').hidden) loadDash(); });
  show();
});
