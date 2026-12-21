// طبقة توافق: تنفّذ الجزء المستخدم من google.maps فوق Leaflet + خرائط OpenStreetMap (بدون مفتاح).
// تُحمَّل تلقائياً فقط عندما لا يوجد مفتاح Google Maps صالح (انظر GMaps.load في common.js).
(function () {
  const ll = (x) => (typeof x.lat === 'function' ? [x.lat(), x.lng()] : [x.lat, x.lng]);
  const LatLng = (a) => ({ lat: () => a[0], lng: () => a[1] });
  const handlers = (obj, getTarget) => ({
    addListener(ev, fn) {
      const t = getTarget();
      if (obj._isMap) t.on(ev, (e) => fn({ latLng: LatLng([e.latlng.lat, e.latlng.lng]) }));
      else t.on(ev, () => fn());
    },
  });

  class Map {
    constructor(el, o = {}) {
      this._isMap = true;
      this._m = L.map(el, { zoomControl: true, attributionControl: true }).setView(ll(o.center), o.zoom || 10);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(this._m);
      this._el = el;
    }
    addListener(ev, fn) { handlers(this, () => this._m).addListener(ev, fn); }
    setOptions(o) { if ('draggableCursor' in o) this._el.style.cursor = o.draggableCursor || ''; }
    setCenter(c) { this._m.setView(ll(c)); }
    panTo(c) { this._m.panTo(ll(c)); }
    setZoom(z) { this._m.setZoom(z); }
    getZoom() { return this._m.getZoom(); }
    fitBounds(b, pad) { if (b._b.isValid()) this._m.fitBounds(b._b, { padding: [pad || 0, pad || 0], maxZoom: 17 }); }
  }

  class LatLngBounds {
    constructor() { this._b = L.latLngBounds([]); }
    extend(p) { this._b.extend(ll(p)); }
    getCenter() { const c = this._b.getCenter(); return { lat: c.lat, lng: c.lng }; }
  }

  const toIcon = (i) => L.icon({
    iconUrl: i.url, iconSize: [i.scaledSize.w, i.scaledSize.h], iconAnchor: [i.anchor.x, i.anchor.y], popupAnchor: [0, -i.anchor.y],
  });

  class Marker {
    constructor(o) {
      this._mk = L.marker(ll(o.position), {
        draggable: !!o.draggable, title: o.title || '', zIndexOffset: o.zIndex || 0,
        icon: o.icon ? toIcon(o.icon) : undefined,
      });
      if (o.map) this.setMap(o.map);
    }
    setMap(m) { if (m) this._mk.addTo(m._m); else this._mk.remove(); }
    getPosition() { const p = this._mk.getLatLng(); return LatLng([p.lat, p.lng]); }
    setPosition(p) { this._mk.setLatLng(ll(p)); }
    setIcon(i) { this._mk.setIcon(toIcon(i)); }
    addListener(ev, fn) { handlers(this, () => this._mk).addListener(ev, fn); }
  }

  class InfoWindow {
    setContent(c) { this._c = c; }
    open({ anchor }) { anchor._mk.unbindPopup().bindPopup(this._c).openPopup(); }
  }

  class Polyline {
    constructor(o) {
      const col = (o.icons && o.icons[0] && o.icons[0].icon.strokeColor) || o.strokeColor || '#1a73e8';
      this._pl = L.polyline(o.path.map(ll), { color: col, weight: 4, dashArray: o.icons ? '4 10' : null });
      if (o.map) this.setMap(o.map);
    }
    setMap(m) { if (m) this._pl.addTo(m._m); else this._pl.remove(); }
  }

  // لا يوجد مسار فعلي بدون Google: نعيد خطأً فيبقى الخط المتقطع والمسافة التقديرية
  class DirectionsService { route(_r, cb) { cb(null, 'ZERO_RESULTS'); } }
  class DirectionsRenderer { setMap() {} set() {} setDirections() {} }

  window.google = {
    maps: {
      Map, LatLngBounds, Marker, InfoWindow, Polyline, DirectionsService, DirectionsRenderer,
      Size: class { constructor(w, h) { this.w = w; this.h = h; } },
      Point: class { constructor(x, y) { this.x = x; this.y = y; } },
      TravelMode: { WALKING: 'WALKING', DRIVING: 'DRIVING' },
      event: { trigger(m) { if (m && m._m) m._m.invalidateSize(); } },
      __osm: true,
    },
  };
})();
