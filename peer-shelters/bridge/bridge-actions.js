// The reads the shelter peer shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this peer, the bridge loads it in a hidden frame on this peer's origin, which
// has no page. Only the names in the manifest's "actions.agentTools" reach a caller.
//
// Every read shared here returns only facts the public page already shows:
// the public curated shelter list and the page's own facts. Nothing personal.
// That is why callerOrigins is "*" for these reads. No write is shared.
import { findShelters, SHELTERS, AREA_CENTERS } from "../js/shelters.js";
// Parsing a page needs the runtime's Trusted Types policy where the site turns them on.
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Shares the shelter peer's public reads with other agent sites.
 */
class BridgeActions {
  /**
   * Every site on the web, for reads that return only what the public page shows.
   */
  static EVERY_SITE = ["*"];

  /**
   * The peer's page, for facts that only its HTML holds.
   */
  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.findSheltersAction());
  }

  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read this peer's public facts: the shelter count and known areas, what the peer can and cannot do (no live flood data), the main SiagaBanjir site's link, and the emergency number 112. Changes nothing. Call it before answering about shelters.",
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
      site: "SiagaBanjir Shelters — shelter lookup peer for SiagaBanjir",
      emergency: page.querySelector(".emergency")?.textContent.trim() || "112 (Jakarta Siaga, free, 24 hours)",
      sheltersNote: "14 shelters curated from public BPBD/BNPB reports on the January 2026 floods. Confirm with BPBD DKI / JAKI or call 112 in an emergency.",
      notSupported: "No live flood reports, no gauge readings, no flood polygons, no aid requests, no forecasts.",
      mainSiteLink: page.querySelector("#main-link")?.href || "https://benyyudistira.github.io/siagabanjir/",
      shelterCount: SHELTERS.length,
      areas: Object.values(AREA_CENTERS).map((a) => a.label),
    };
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
   * Fetch one of the peer's pages and parse it, so its facts can be read as on the page.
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
