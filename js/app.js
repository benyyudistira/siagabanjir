// SiagaBanjir page script. Exports App.page: one page object shared by the
// page's own buttons and forms and by site-actions.js, so both follow one
// set of rules. Operations return {ok:false, reason, field} when they refuse
// input, before changing anything, and throw only on unexpected failures.
//
// Live data comes from PetaBencana (data.petabencana.id), called directly
// from the browser: its responses carry Access-Control-Allow-Origin: *.
//   /reports?geoformat=geojson&timeperiod=604800  -> live, works (200)
//   /floodgauges?geoformat=geojson                -> works (200), often empty
//   /floods                                       -> returns HTTP 500; the
//   site reports that honestly and never fakes polygons.
// This site gives flood RESPONSE from live citizen reports. It does not
// forecast: it cannot say whether a street will flood tomorrow.
//
// The visitor's precise location, when they tap "Use my precise location",
// stays in App.page.privateLocation. It is never returned by getState(),
// never sent in any tool result, and never sent to the peer site. The page's
// own "nearest shelter" button uses it directly in page code. The assistant
// only knows coordinates the visitor types in chat.
import { SHELTERS, AREA_CENTERS, NEEDS, findShelters } from "./shelters.js";

export const PETABENCANA = "https://data.petabencana.id";
export const EMERGENCY = "112 (Jakarta Siaga, free, 24 hours)";

function todayStrings() {
  const now = new Date();
  const iso = now.toISOString().slice(0, 10);
  const weekday = now.toLocaleDateString("en-US", { weekday: "short", timeZone: "Asia/Jakarta" });
  const long = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Jakarta",
  });
  return { iso, weekday, long };
}

function storage() {
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage;
    }
  } catch (error) {
    // Private mode or no storage: fall through to memory.
  }
  return null;
}

export class Page {
  constructor() {
    this.reports = { status: "not-loaded", count: 0, floodCount: 0, fetchedAt: null, items: [] };
    this.gauges = { status: "not-loaded", count: 0, fetchedAt: null, items: [] };
    this.floods = { status: "not-loaded", available: null, fetchedAt: null, note: "" };
    this.areaFilter = "all";
    this.aidRecords = Page.loadAidRecords();
    // Precise location: private, never leaves this page object.
    this.privateLocation = null;
    this.map = null;
    this.reportLayer = null;
    this.shelterLayer = null;
  }

  static loadAidRecords() {
    const store = storage();
    if (!store) {
      return Page.memoryAidRecords || (Page.memoryAidRecords = []);
    }
    try {
      return JSON.parse(store.getItem("siagabanjir.aidRequests") || "[]");
    } catch (error) {
      return [];
    }
  }

  static saveAidRecords(records) {
    const store = storage();
    if (store) {
      try {
        store.setItem("siagabanjir.aidRequests", JSON.stringify(records));
        return;
      } catch (error) {
        // Fall through to memory.
      }
    }
    Page.memoryAidRecords = records;
  }

  el(id) {
    if (typeof document === "undefined") {
      return null;
    }
    return document.getElementById(id);
  }

  setText(id, text) {
    const node = this.el(id);
    if (node) {
      node.textContent = text;
    }
  }

  /** Plain-JSON snapshot for the assistant: facts, live-data status, counts. */
  getState() {
    const today = todayStrings();
    return {
      today: today.iso,
      todayLong: `${today.weekday}, ${today.long}`,
      site: "SiagaBanjir — flood response for Jabodetabek (Greater Jakarta)",
      facts: {
        emergency: EMERGENCY,
        liveSource: "PetaBencana (data.petabencana.id), live citizen reports, last 7 days",
        floodsNote: "Flood polygons (/floods) are unavailable right now: PetaBencana returns HTTP 500. The site never fakes polygons.",
        gaugesNote: "Flood gauges (/floodgauges) work but often return no readings; when empty, say there are no gauge readings right now.",
        sheltersNote: "14 shelters curated from public BPBD/BNPB reports on the January 2026 floods. No official BPBD dataset with coordinates was found. Confirm with BPBD DKI / JAKI or call 112 in an emergency.",
        notSupported: "No flood forecasts, no water-depth predictions, no rescue dispatch, no real-time rescue tracking. This is a response tool, not a forecast dashboard.",
        peerLink: "Shelter peer site: ./peer-shelters/ (agent network siagabanjir_shelters)",
        privacy: "Your precise location, if you share it with the page, stays in this browser and is never sent to the assistant or to any other site.",
      },
      reports: {
        status: this.reports.status,
        count: this.reports.count,
        floodCount: this.reports.floodCount,
        fetchedAt: this.reports.fetchedAt,
        areaFilter: this.areaFilter,
        items: this.visibleReports().slice(0, 10),
      },
      gauges: {
        status: this.gauges.status,
        count: this.gauges.count,
        fetchedAt: this.gauges.fetchedAt,
        items: this.gauges.items.slice(0, 10),
      },
      floods: {
        status: this.floods.status,
        available: this.floods.available,
        fetchedAt: this.floods.fetchedAt,
        note: this.floods.note,
      },
      shelters: {
        count: SHELTERS.length,
        areas: Object.values(AREA_CENTERS).map((a) => a.label),
      },
      aid: {
        demoRecordCount: this.aidRecords.length,
        latestDemoId: this.aidRecords.length ? this.aidRecords[this.aidRecords.length - 1].id : null,
        note: "Aid requests are DEMO records stored only in this browser (localStorage). Nothing is sent to any server.",
      },
    };
  }

  visibleReports() {
    if (this.areaFilter === "all") {
      return this.reports.items;
    }
    const needle = this.areaFilter.toLowerCase();
    return this.reports.items.filter(
      (r) => (r.city || "").toLowerCase().includes(needle) || (r.text || "").toLowerCase().includes(needle),
    );
  }

  static shapeReport(feature) {
    const p = feature.properties || {};
    const coords = (feature.geometry && feature.geometry.coordinates) || [null, null];
    return {
      pkey: String(p.pkey || ""),
      createdAt: p.created_at || null,
      disasterType: p.disaster_type || null,
      status: p.status || null,
      source: p.source || null,
      city: (p.tags && p.tags.city) || null,
      text: p.text || null,
      imageUrl: p.image_url || null,
      lon: coords[0],
      lat: coords[1],
    };
  }

  async loadReports() {
    this.reports.status = "loading";
    this.renderReports();
    let response;
    try {
      response = await fetch(`${PETABENCANA}/reports?geoformat=geojson&timeperiod=604800`);
    } catch (error) {
      this.reports = { status: "failed", count: 0, floodCount: 0, fetchedAt: null, items: [], error: String(error) };
      this.renderReports();
      return { ok: false, reason: `Could not reach PetaBencana: ${error.message || error}.`, reports: this.reportsSummary() };
    }
    if (!response.ok) {
      this.reports = { status: "failed", count: 0, floodCount: 0, fetchedAt: null, items: [], error: `HTTP ${response.status}` };
      this.renderReports();
      return { ok: false, reason: `PetaBencana answered HTTP ${response.status} for live reports.`, reports: this.reportsSummary() };
    }
    const data = await response.json();
    const features = (data.result && data.result.features) || [];
    const items = features.map(Page.shapeReport);
    const floods = items.filter((r) => r.disasterType === "flood" && r.status === "confirmed");
    this.reports = {
      status: "loaded",
      count: items.length,
      floodCount: floods.length,
      fetchedAt: new Date().toISOString(),
      items: floods,
    };
    this.renderReports();
    this.renderMapReports();
    return { ok: true, reports: this.reportsSummary() };
  }

  reportsSummary() {
    return {
      status: this.reports.status,
      count: this.reports.count,
      floodCount: this.reports.floodCount,
      fetchedAt: this.reports.fetchedAt,
      areaFilter: this.areaFilter,
      items: this.visibleReports().slice(0, 40),
      note: "Confirmed flood reports from the last 7 days, from PetaBencana live data. Floods only: other disaster types are not shown.",
    };
  }

  async loadGauges() {
    this.gauges.status = "loading";
    let response;
    try {
      response = await fetch(`${PETABENCANA}/floodgauges?geoformat=geojson`);
    } catch (error) {
      this.gauges = { status: "failed", count: 0, fetchedAt: null, items: [], error: String(error) };
      this.renderGauges();
      return { ok: false, reason: `Could not reach PetaBencana gauges: ${error.message || error}.`, gauges: this.gaugesSummary() };
    }
    if (!response.ok) {
      this.gauges = { status: "failed", count: 0, fetchedAt: null, items: [], error: `HTTP ${response.status}` };
      this.renderGauges();
      return { ok: false, reason: `PetaBencana answered HTTP ${response.status} for flood gauges.`, gauges: this.gaugesSummary() };
    }
    const data = await response.json();
    const features = (data.result && data.result.features) || [];
    this.gauges = {
      status: "loaded",
      count: features.length,
      fetchedAt: new Date().toISOString(),
      items: features.slice(0, 20).map((f) => ({
        properties: f.properties || {},
        lon: (f.geometry && f.geometry.coordinates && f.geometry.coordinates[0]) || null,
        lat: (f.geometry && f.geometry.coordinates && f.geometry.coordinates[1]) || null,
      })),
    };
    this.renderGauges();
    return { ok: true, gauges: this.gaugesSummary() };
  }

  gaugesSummary() {
    return {
      status: this.gauges.status,
      count: this.gauges.count,
      fetchedAt: this.gauges.fetchedAt,
      items: this.gauges.items,
      note:
        this.gauges.count === 0
          ? "No gauge readings right now: PetaBencana returned no flood gauge features."
          : `${this.gauges.count} flood gauge readings from PetaBencana.`,
    };
  }

  async loadFloods() {
    this.floods.status = "loading";
    let response;
    try {
      response = await fetch(`${PETABENCANA}/floods?geoformat=geojson`);
    } catch (error) {
      this.floods = { status: "failed", available: false, fetchedAt: new Date().toISOString(), note: `Could not reach PetaBencana flood polygons: ${error.message || error}.` };
      this.renderFloods();
      return { ok: true, floods: this.floodsSummary() };
    }
    if (!response.ok) {
      this.floods = {
        status: "failed",
        available: false,
        fetchedAt: new Date().toISOString(),
        note: `PetaBencana flood polygons are unavailable right now (HTTP ${response.status}). No polygon data is shown, and none is invented.`,
      };
      this.renderFloods();
      return { ok: true, floods: this.floodsSummary() };
    }
    const data = await response.json();
    const features = (data.result && data.result.features) || [];
    this.floods = {
      status: "loaded",
      available: true,
      fetchedAt: new Date().toISOString(),
      note: `${features.length} live flood polygons from PetaBencana.`,
      count: features.length,
    };
    this.renderFloods();
    return { ok: true, floods: this.floodsSummary() };
  }

  floodsSummary() {
    return {
      status: this.floods.status,
      available: this.floods.available,
      fetchedAt: this.floods.fetchedAt,
      count: this.floods.count || 0,
      note: this.floods.note,
    };
  }

  /** Pure read: nearest shelters by real distance. Changes nothing on the page. */
  findShelters(args = {}) {
    return findShelters(args);
  }

  /** Page's own shelter search: same read, then shows the results on the page. */
  searchShelters(args = {}) {
    const result = this.findShelters(args);
    this.renderShelters(result.ok ? result.shelters : [], result.ok ? result.center : "");
    return result;
  }

  /** Write: filter the reports list the page shows. Undo by filtering "all". */
  filterReports(area) {
    const value = typeof area === "string" ? area.trim() : "";
    if (!value) {
      return { ok: false, reason: "Give an area to filter by, or \"all\" to show every report.", field: "area" };
    }
    this.areaFilter = value.toLowerCase() === "all" ? "all" : value;
    this.renderReports();
    const shown = this.visibleReports();
    return {
      ok: true,
      areaFilter: this.areaFilter,
      shown: shown.length,
      total: this.reports.items.length,
      items: shown.slice(0, 40),
    };
  }

  /** Read-only check for recordAidRequest: validates everything, stores nothing. */
  checkAidRequest(args = {}) {
    const name = typeof args.name === "string" ? args.name.trim() : "";
    if (!name) {
      return { ok: false, reason: "Give the name of the person who needs help.", field: "name" };
    }
    if (name.length > 80) {
      return { ok: false, reason: "The name is too long: keep it under 80 characters.", field: "name" };
    }
    const area = typeof args.area === "string" ? args.area.trim() : "";
    if (!area) {
      return { ok: false, reason: "Give the area (kelurahan) where help is needed.", field: "area" };
    }
    if (area.length > 80) {
      return { ok: false, reason: "The area is too long: keep it under 80 characters.", field: "area" };
    }
    if (!NEEDS.includes(args.need)) {
      return { ok: false, reason: `Need must be one of: ${NEEDS.join(", ")}.`, field: "need" };
    }
    const people = args.people;
    if (!Number.isInteger(people) || people < 1 || people > 50) {
      return { ok: false, reason: "People must be a whole number from 1 to 50.", field: "people" };
    }
    const phone = typeof args.phone === "string" ? args.phone.trim() : "";
    if (phone && !/^[+0-9][0-9 ()-]{5,19}$/.test(phone)) {
      return { ok: false, reason: "The phone number looks wrong: use digits, spaces, + or -, 6 to 20 characters.", field: "phone" };
    }
    const notes = typeof args.notes === "string" ? args.notes.trim() : "";
    if (notes.length > 500) {
      return { ok: false, reason: "Notes are too long: keep them under 500 characters.", field: "notes" };
    }
    return {
      ok: true,
      summary: { name, area, need: args.need, people, phone: phone || null, notes: notes || null },
      note: "Demo record only: it is stored in this browser and sent nowhere. For real rescue, call 112.",
    };
  }

  /** Irreversible (demo): stores one aid request in this browser only. */
  recordAidRequest(args = {}) {
    const check = this.checkAidRequest(args);
    if (!check.ok) {
      return check;
    }
    const id = `SB-${Date.now().toString(36).toUpperCase()}`;
    const record = {
      id,
      createdAt: new Date().toISOString(),
      ...check.summary,
      demo: true,
    };
    this.aidRecords = [...this.aidRecords, record];
    Page.saveAidRecords(this.aidRecords);
    this.renderAidRecords();
    return {
      ok: true,
      receipt: record,
      note: "Demo record stored only in this browser (localStorage). Nothing was sent to any server. For real rescue, call 112.",
    };
  }

  // ---- Rendering (page only; actions call the logic above) ----

  renderReports() {
    const list = this.el("reports-list");
    const status = this.el("reports-status");
    if (status) {
      if (this.reports.status === "loading") {
        status.textContent = "Loading live reports from PetaBencana…";
      } else if (this.reports.status === "loaded") {
        status.textContent = `${this.reports.floodCount} confirmed flood reports in the last 7 days (fetched ${this.reports.fetchedAt}).`;
      } else if (this.reports.status === "failed") {
        status.textContent = `Live reports could not be loaded (${this.reports.error || "unknown error"}). Try again.`;
      } else {
        status.textContent = "Live reports not loaded yet.";
      }
    }
    if (!list) {
      return;
    }
    const items = this.visibleReports();
    list.innerHTML = "";
    if (!items.length && this.reports.status === "loaded") {
      const li = document.createElement("li");
      li.textContent = "No confirmed flood reports in the last 7 days. That is good news — check again later.";
      list.append(li);
      return;
    }
    for (const r of items.slice(0, 40)) {
      const li = document.createElement("li");
      const when = r.createdAt ? new Date(r.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "unknown time";
      li.textContent = `${when} — ${r.city || "unknown city"} (${r.lat}, ${r.lon})${r.text ? ": " + r.text : ""}`;
      if (r.imageUrl) {
        const a = document.createElement("a");
        a.href = r.imageUrl;
        a.textContent = " photo";
        a.target = "_blank";
        a.rel = "noopener";
        li.append(" ", a);
      }
      list.append(li);
    }
  }

  renderGauges() {
    const status = this.el("gauges-status");
    const list = this.el("gauges-list");
    if (status) {
      if (this.gauges.status === "loaded") {
        status.textContent =
          this.gauges.count === 0
            ? "No gauge readings right now."
            : `${this.gauges.count} flood gauge readings (fetched ${this.gauges.fetchedAt}).`;
      } else if (this.gauges.status === "failed") {
        status.textContent = `Gauge readings could not be loaded (${this.gauges.error || "unknown error"}).`;
      } else if (this.gauges.status === "loading") {
        status.textContent = "Loading gauge readings…";
      }
    }
    if (!list) {
      return;
    }
    list.innerHTML = "";
    for (const g of this.gauges.items) {
      const li = document.createElement("li");
      li.textContent = JSON.stringify(g.properties);
      list.append(li);
    }
  }

  renderFloods() {
    const status = this.el("floods-status");
    if (status) {
      status.textContent =
        this.floods.note || "Flood polygons not checked yet.";
    }
  }

  renderShelters(shelters = SHELTERS, center = "") {
    const list = this.el("shelters-list");
    if (!list) {
      return;
    }
    list.innerHTML = "";
    if (center) {
      const head = document.createElement("li");
      head.textContent = `Nearest to ${center}:`;
      list.append(head);
    }
    for (const s of shelters) {
      const li = document.createElement("li");
      li.textContent = `${s.name} — ${s.kind}, ${s.kelurahan}, ${s.city}${s.distanceKm != null ? `, ${s.distanceKm} km away` : ""}${s.precision === "approximate" ? " (location approximate)" : ""}`;
      list.append(li);
    }
  }

  renderAidRecords() {
    const list = this.el("aid-records");
    if (!list) {
      return;
    }
    list.innerHTML = "";
    for (const r of this.aidRecords) {
      const li = document.createElement("li");
      li.textContent = `${r.id} — ${r.name}, ${r.area}, ${r.need}, ${r.people} people (demo record, this browser only)`;
      list.append(li);
    }
    const count = this.el("aid-count");
    if (count) {
      count.textContent = String(this.aidRecords.length);
    }
  }

  initMap() {
    const node = this.el("map");
    if (!node || typeof L === "undefined" || this.map) {
      return;
    }
    this.map = L.map("map").setView([-6.2088, 106.8456], 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this.map);
    this.shelterLayer = L.layerGroup().addTo(this.map);
    // Div icons, not image markers, so the site needs no binary assets.
    const shelterIcon = L.divIcon({
      className: "shelter-marker",
      html: "<span></span>",
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    for (const s of SHELTERS) {
      L.marker([s.lat, s.lon], { icon: shelterIcon })
        .bindPopup(`<strong>${s.name}</strong><br>${s.kind}, ${s.kelurahan}, ${s.city}<br>Location: ${s.precision}`)
        .addTo(this.shelterLayer);
    }
    this.reportLayer = L.layerGroup().addTo(this.map);
  }

  renderMapReports() {
    if (!this.map || !this.reportLayer || typeof L === "undefined") {
      return;
    }
    this.reportLayer.clearLayers();
    for (const r of this.reports.items) {
      if (r.lat == null || r.lon == null) {
        continue;
      }
      L.circleMarker([r.lat, r.lon], { radius: 6, color: "#b91c1c", fillColor: "#ef4444", fillOpacity: 0.8 })
        .bindPopup(`<strong>Confirmed flood report</strong><br>${r.city || ""}<br>${r.createdAt || ""}${r.text ? `<br>${r.text}` : ""}`)
        .addTo(this.reportLayer);
    }
  }

  /** Browser-only wiring. Never runs under Node tests (no window there). */
  init() {
    this.initMap();
    this.renderShelters(SHELTERS);
    this.renderAidRecords();
    this.renderFloods();
    const refresh = this.el("refresh-reports");
    if (refresh) {
      refresh.addEventListener("click", () => this.loadReports());
    }
    const gaugesBtn = this.el("refresh-gauges");
    if (gaugesBtn) {
      gaugesBtn.addEventListener("click", () => this.loadGauges());
    }
    const floodsBtn = this.el("refresh-floods");
    if (floodsBtn) {
      floodsBtn.addEventListener("click", () => this.loadFloods());
    }
    const areaInput = this.el("shelter-area");
    const shelterBtn = this.el("find-shelters");
    if (shelterBtn) {
      shelterBtn.addEventListener("click", () => {
        const area = areaInput ? areaInput.value : "";
        const result = this.searchShelters({ area });
        const status = this.el("shelters-status");
        if (status) {
          status.textContent = result.ok
            ? `Nearest shelters to ${result.center}.`
            : result.reason;
        }
      });
    }
    const locBtn = this.el("use-location");
    if (locBtn && typeof navigator !== "undefined" && navigator.geolocation) {
      locBtn.addEventListener("click", () => {
        const status = this.el("location-status");
        if (status) {
          status.textContent = "Asking for your location…";
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            // Stays in this page object. Never in getState(), never sent anywhere.
            this.privateLocation = { lat: pos.coords.latitude, lon: pos.coords.longitude };
            if (status) {
              status.textContent = "Location saved in this browser only. Finding the nearest shelters…";
            }
            const result = this.searchShelters({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
            const sstatus = this.el("shelters-status");
            if (sstatus && result.ok) {
              sstatus.textContent = `Nearest shelters to your location (used only in this browser).`;
            }
          },
          () => {
            if (status) {
              status.textContent = "Location was not shared. Type an area name instead.";
            }
          },
        );
      });
    }
    const form = this.el("aid-form");
    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const args = {
          name: this.el("aid-name") ? this.el("aid-name").value : "",
          area: this.el("aid-area") ? this.el("aid-area").value : "",
          need: this.el("aid-need") ? this.el("aid-need").value : "",
          people: this.el("aid-people") ? Number(this.el("aid-people").value) : 0,
          phone: this.el("aid-phone") ? this.el("aid-phone").value : "",
          notes: this.el("aid-notes") ? this.el("aid-notes").value : "",
        };
        const result = this.el("aid-result");
        const receipt = this.recordAidRequest(args);
        if (result) {
          result.textContent = receipt.ok
            ? `Demo request recorded: ${receipt.receipt.id}. Stored in this browser only — for real rescue call 112.`
            : receipt.reason;
        }
      });
    }
    // Live data on load; failures are shown honestly on the page.
    this.loadReports();
    this.loadGauges();
    this.loadFloods();
  }
}

export class App {
  static page = new Page();
}

// Browser only: Node tests import this module with a DOM stand-in and no window.
if (typeof window !== "undefined") {
  App.page.init();
}
