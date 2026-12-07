// SiagaBanjir Shelters peer page script. Exports App.page: one page object
// shared by the page's own buttons and by site-actions.js. This peer only
// answers shelter lookups from its curated list; it has no live flood data
// and no aid requests. Operations return {ok:false, reason, field} when they
// refuse input, before changing anything.
import { SHELTERS, AREA_CENTERS, findShelters } from "./shelters.js";

export class Page {
  constructor() {
    this.lastSearch = null;
  }

  el(id) {
    if (typeof document === "undefined") {
      return null;
    }
    return document.getElementById(id);
  }

  /** Plain-JSON snapshot for the assistant: facts and the shelter list. */
  getState() {
    return {
      site: "SiagaBanjir Shelters — shelter lookup peer for SiagaBanjir",
      facts: {
        sheltersNote: "14 shelters curated from public BPBD/BNPB reports on the January 2026 floods. No official BPBD dataset with coordinates was found. Confirm with BPBD DKI / JAKI or call 112 in an emergency.",
        notSupported: "No live flood reports, no gauge readings, no flood polygons, no aid requests, no forecasts. This peer only lists shelters. For live flood data, see the main SiagaBanjir site.",
        mainSiteLink: "https://benyyudistira.github.io/siagabanjir/",
        emergency: "112 (Jakarta Siaga, free, 24 hours)",
      },
      shelters: {
        count: SHELTERS.length,
        areas: Object.values(AREA_CENTERS).map((a) => a.label),
        list: SHELTERS,
      },
      lastSearch: this.lastSearch,
    };
  }

  /** Pure read: nearest shelters by real distance. Changes nothing on the page. */
  findShelters(args = {}) {
    return findShelters(args);
  }

  /** Page's own shelter search: same read, then shows the results on the page. */
  searchShelters(args = {}) {
    const result = this.findShelters(args);
    this.lastSearch = result.ok ? { center: result.center, count: result.shelters.length } : null;
    this.renderShelters(result.ok ? result.shelters : [], result.ok ? result.center : "");
    return result;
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

  /** Browser-only wiring. Never runs under Node tests (no window there). */
  init() {
    this.renderShelters(SHELTERS);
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
  }
}

export class App {
  static page = new Page();
}

// Browser only: Node tests import this module with a DOM stand-in and no window.
if (typeof window !== "undefined") {
  App.page.init();
}
