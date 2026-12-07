// The actions SiagaBanjir shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// Every read shared here returns only facts the public page already shows:
// live PetaBencana data, the public curated shelter list, and the page's own
// facts. Nothing personal, no visitor's records, no precise location. That is
// why callerOrigins is "*" for these reads. No write is shared.
import { findShelters, SHELTERS } from "../js/shelters.js";
// Parsing a page needs the runtime's Trusted Types policy where the site turns them on.
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Shares SiagaBanjir's public reads with other agent sites.
 */
class BridgeActions {
  /**
   * Every site on the web, for reads that return only what the public page shows.
   */
  static EVERY_SITE = ["*"];

  /**
   * The site's page, for facts that only its HTML holds.
   */
  static PAGE = new URL("../index.html", import.meta.url).href;

  static PETABENCANA = "https://data.petabencana.id";

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.getReportsAction());
    actions.register(BridgeActions.getGaugesAction());
    actions.register(BridgeActions.getFloodsAction());
    actions.register(BridgeActions.findSheltersAction());
  }

  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read SiagaBanjir's public facts: today's date, the emergency number (112), what the site can and cannot do (no forecasts, no rescue dispatch), the shelter count and known areas, and the shelter peer site's link. Changes nothing. Call it before answering about the site.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      site: "SiagaBanjir — flood response for Jabodetabek (Greater Jakarta)",
      emergency: page.querySelector(".emergency")?.textContent.trim() || "112 (Jakarta Siaga, free, 24 hours)",
      liveSource: "PetaBencana (data.petabencana.id), live citizen reports, last 7 days",
      sheltersNote: "14 shelters curated from public BPBD/BNPB reports on the January 2026 floods. Confirm with BPBD DKI / JAKI or call 112 in an emergency.",
      notSupported: "No flood forecasts, no water-depth predictions, no rescue dispatch, no real-time rescue tracking.",
      peerLink: page.querySelector("#peer-link")?.href || "./peer-shelters/",
      shelterCount: SHELTERS.length,
    };
  }

  static getReportsAction() {
    return {
      name: "get_reports",
      description: "Read LIVE confirmed flood reports from PetaBencana for the last 7 days (disaster_type=flood, status=confirmed). Returns each report's time, city, coordinates, text and photo link, up to 40. Changes nothing. When it returns ok false, say the live reports could not be loaded and give its reason; do not invent reports.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.getReports,
    };
  }

  static async getReports() {
    const response = await fetch(`${BridgeActions.PETABENCANA}/reports?geoformat=geojson&timeperiod=604800`);
    if (!response.ok) {
      return { ok: false, reason: `PetaBencana answered HTTP ${response.status} for live reports.` };
    }
    const data = await response.json();
    const features = (data.result && data.result.features) || [];
    const items = features
      .map((f) => {
        const p = f.properties || {};
        const coords = (f.geometry && f.geometry.coordinates) || [null, null];
        return {
          pkey: String(p.pkey || ""),
          createdAt: p.created_at || null,
          disasterType: p.disaster_type || null,
          status: p.status || null,
          city: (p.tags && p.tags.city) || null,
          text: p.text || null,
          imageUrl: p.image_url || null,
          lon: coords[0],
          lat: coords[1],
        };
      })
      .filter((r) => r.disasterType === "flood" && r.status === "confirmed");
    return { ok: true, floodCount: items.length, items: items.slice(0, 40) };
  }

  static getGaugesAction() {
    return {
      name: "get_gauges",
      description: "Read LIVE flood gauge readings from PetaBencana (/floodgauges). Returns the readings, or count 0 with a note when there are no gauge readings right now: say exactly that, do not invent a water depth. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.getGauges,
    };
  }

  static async getGauges() {
    const response = await fetch(`${BridgeActions.PETABENCANA}/floodgauges?geoformat=geojson`);
    if (!response.ok) {
      return { ok: false, reason: `PetaBencana answered HTTP ${response.status} for flood gauges.` };
    }
    const data = await response.json();
    const features = (data.result && data.result.features) || [];
    return {
      ok: true,
      count: features.length,
      items: features.slice(0, 20).map((f) => ({ properties: f.properties || {} })),
      note: features.length === 0 ? "No gauge readings right now: PetaBencana returned no flood gauge features." : `${features.length} flood gauge readings from PetaBencana.`,
    };
  }

  static getFloodsAction() {
    return {
      name: "get_floods",
      description: "Try to read LIVE flood polygons from PetaBencana (/floods). PetaBencana currently returns HTTP 500 for this endpoint, so it usually answers available false with a note: say the polygon data is unavailable right now and never draw or describe fake polygons. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.getFloods,
    };
  }

  static async getFloods() {
    let response;
    try {
      response = await fetch(`${BridgeActions.PETABENCANA}/floods?geoformat=geojson`);
    } catch (error) {
      return { ok: true, available: false, note: `Could not reach PetaBencana flood polygons: ${error.message || error}.` };
    }
    if (!response.ok) {
      return { ok: true, available: false, note: `PetaBencana flood polygons are unavailable right now (HTTP ${response.status}). No polygon data is shown, and none is invented.` };
    }
    const data = await response.json();
    const features = (data.result && data.result.features) || [];
    return { ok: true, available: true, count: features.length, note: `${features.length} live flood polygons from PetaBencana.` };
  }

  static findSheltersAction() {
    return {
      name: "find_shelters",
      description: "Find the nearest shelters by real distance, computed from coordinates in the site's own code, never from model text. Give an area name (a kelurahan such as Kampung Melayu or Bidara Cina) or latitude and longitude the visitor gave. Returns the nearest 5 shelters with distance in km and whether each location is exact or approximate. An unknown area returns ok false with the list of known areas. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          area: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Area (kelurahan) the visitor named, such as Kampung Melayu. Leave out when giving coordinates.",
          },
          latitude: {
            type: "number",
            minimum: -7,
            maximum: -5,
            description: "Latitude the visitor gave, in Jabodetabek. Leave out when giving an area.",
          },
          longitude: {
            type: "number",
            minimum: 106,
            maximum: 108,
            description: "Longitude the visitor gave, in Jabodetabek. Leave out when giving an area.",
          },
        },
      },
      execute: BridgeActions.findShelters,
    };
  }

  static findShelters(args) {
    return findShelters(args);
  }

  /**
   * Fetch one of the site's pages and parse it, so its facts can be read as on the page.
   *
   * :param url: The page's address.
   * :return: A promise of the parsed document, with links resolved against the page.
   * :raises Error: When there is no DOMParser, or the page cannot be read.
   */
  static async readPage(url) {
    // Check first: Node has fetch but no DOMParser, so a test never sends a real request.
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    // A parsed page resolves links against this frame's address. A base element makes
    // them resolve against the page's own address, as they do on the page.
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
