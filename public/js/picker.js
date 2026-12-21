// أداة اختيار موقع الصيدلية على خرائط جوجل: اضغط على الخريطة أو اسحب الدبوس أو استخدم موقعك.
// تُنشأ الخريطة عند أول استدعاء لـ show() (لأن الحاوية قد تكون مخفية عند تحميل الصفحة).
class LocationPicker {
  constructor({ mapEl, latInput, lngInput, statusEl, gpsBtn, center = { lat: 31.42, lng: 34.37 }, zoom = 10 }) {
    Object.assign(this, { mapEl, latInput, lngInput, statusEl, center, zoom });
    this.map = null; this.marker = null; this.failed = false;
    const onManual = () => {
      const lat = parseFloat(latInput.value), lng = parseFloat(lngInput.value);
      if (Number.isFinite(lat) && Number.isFinite(lng)) this.setPosition(lat, lng, true, false);
    };
    latInput.addEventListener('change', onManual);
    lngInput.addEventListener('change', onManual);
    if (gpsBtn) gpsBtn.addEventListener('click', async () => {
      try { const p = await getLocation(); this.setPosition(p.lat, p.lng, true, true); this.status(t('pick_placed') + ' ' + p.lat.toFixed(5) + ', ' + p.lng.toFixed(5)); }
      catch (e) { this.status(e.message); }
    });
  }

  status(txt) { if (this.statusEl) this.statusEl.textContent = txt || ''; }

  get hasPosition() {
    return Number.isFinite(parseFloat(this.latInput.value)) && Number.isFinite(parseFloat(this.lngInput.value));
  }

  // استدعِها عندما تصبح الحاوية ظاهرة
  async show() {
    if (this.failed) return;
    try {
      await GMaps.load();
    } catch (e) {
      this.failed = true;
      this.mapEl.classList.add('map-error');
      this.mapEl.textContent = e.message === 'NO_KEY' ? t('pick_no_map') : t('map_load_error');
      return;
    }
    if (!this.map) {
      this.map = new google.maps.Map(this.mapEl, {
        center: this.center, zoom: this.zoom, mapTypeControl: false, streetViewControl: false, clickableIcons: false,
      });
      this.map.addListener('click', (e) => this.setPosition(e.latLng.lat(), e.latLng.lng(), false, true));
      if (this.hasPosition) this.setPosition(parseFloat(this.latInput.value), parseFloat(this.lngInput.value), true, false);
    } else {
      google.maps.event.trigger(this.map, 'resize');
      if (this.marker) this.map.panTo(this.marker.getPosition());
    }
  }

  setPosition(lat, lng, pan, writeInputs = true) {
    if (writeInputs) {
      this.latInput.value = lat.toFixed(6);
      this.lngInput.value = lng.toFixed(6);
    }
    this.status(t('pick_placed') + ' ' + lat.toFixed(5) + ', ' + lng.toFixed(5));
    if (!this.map) return;
    const pos = { lat, lng };
    if (!this.marker) {
      this.marker = new google.maps.Marker({
        map: this.map, position: pos, draggable: true, icon: pinIcon('#0f766e', { size: 1.2 }),
      });
      this.marker.addListener('dragend', () => {
        const p = this.marker.getPosition();
        this.setPosition(p.lat(), p.lng(), false, true);
      });
    } else this.marker.setPosition(pos);
    if (pan) { this.map.panTo(pos); if (this.map.getZoom() < 15) this.map.setZoom(16); }
  }
}
