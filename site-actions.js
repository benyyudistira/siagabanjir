// Registers SiagaBanjir's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the
// names in "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps an operation of the running page (App.page). The
// business rules stay in js/app.js and js/shelters.js. Operations return
// {ok:false, reason, field} when they refuse input, before changing
// anything. A throw is reported as "unknown".
// js/app.js is imported by the same URL that index.html uses, so there is
// one page state.
import { App } from "./js/app.js";
import { NEEDS } from "./js/shelters.js";

/**
 * Describes SiagaBanjir's operations as actions the agents can call.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.getReportsAction());
    actions.register(SiteActions.getGaugesAction());
    actions.register(SiteActions.getFloodsAction());
    actions.register(SiteActions.findSheltersAction());
    actions.register(SiteActions.filterReportsAction());
    actions.register(SiteActions.checkAidRequestAction());
    actions.register(SiteActions.recordAidRequestAction());
  }

  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read this page's facts and current state: today's date, the emergency number (112), what the site can and cannot do (no forecasts, no rescue dispatch), the live reports/gauges/floods status, the shelter count and known areas, the demo aid-record count, and the shelter peer site's link. Call it before answering about the site, and again in each turn that needs it: the visitor can also use the page. It never returns the visitor's precise location.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  static getReportsAction() {
    return {
      name: "get_reports",
      description: "Read LIVE confirmed flood reports from PetaBencana for the last 7 days (disaster_type=flood, status=confirmed). Returns each report's time, city, coordinates, text and photo link, up to 40. Call it again in each turn that needs it: reports change. When it returns ok false, say the live reports could not be loaded and give its reason; do not invent reports.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getReports,
    };
  }

  static getReports() {
    return App.page.loadReports();
  }

  static getGaugesAction() {
    return {
      name: "get_gauges",
      description: "Read LIVE flood gauge readings from PetaBencana (/floodgauges). Returns the readings, or count 0 with a note when there are no gauge readings right now: say exactly that, do not invent a water depth. Call it again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getGauges,
    };
  }

  static getGauges() {
    return App.page.loadGauges();
  }

  static getFloodsAction() {
    return {
      name: "get_floods",
      description: "Try to read LIVE flood polygons from PetaBencana (/floods). PetaBencana currently returns HTTP 500 for this endpoint, so it usually answers available false with a note: say the polygon data is unavailable right now and never draw or describe fake polygons. Call it again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getFloods,
    };
  }

  static getFloods() {
    return App.page.loadFloods();
  }

  static findSheltersAction() {
    return {
      name: "find_shelters",
      description: "Find the nearest shelters by real distance, computed from coordinates in the site's own code, never from model text. Give an area name (a kelurahan such as Kampung Melayu or Bidara Cina) or latitude and longitude the visitor gave. Coordinates win when both are given. Returns the nearest 5 shelters with distance in km and whether each location is exact or approximate. An unknown area returns ok false with the list of known areas. Call it again in each turn that needs it. It never returns the visitor's precise location: the visitor's own location stays in their browser.",
      effect: "read",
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
      execute: SiteActions.findShelters,
    };
  }

  static findShelters(args) {
    return App.page.findShelters(args);
  }

  static filterReportsAction() {
    return {
      name: "filter_reports",
      description: "Call it only when the visitor asks to filter the reports list shown on the page. Filter the visible live reports by an area name, or \"all\" to show every report again. Returns the filtered reports. It does not fetch new reports.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["area"],
        properties: {
          area: {
            type: "string",
            maxLength: 120,
            description: "Area to show, or \"all\" to clear the filter.",
          },
        },
      },
      execute: SiteActions.filterReports,
    };
  }

  static filterReports(args) {
    return App.page.filterReports(args.area);
  }

  static aidProperties() {
    // Bounds are looser than the page's own limits, so the page's check
    // refuses bad values with its own message (see site_actions.md).
    return {
      name: {
        type: "string",
        maxLength: 120,
        description: "Name of the person who needs help, as the visitor gave it.",
      },
      area: {
        type: "string",
        maxLength: 120,
        description: "Area (kelurahan) where help is needed, as the visitor gave it.",
      },
      need: {
        type: "string",
        enum: NEEDS.slice(),
        description: "What is needed: evakuasi, makanan, air bersih, obat-obatan, tempat tinggal, or lainnya.",
      },
      people: {
        type: "integer",
        minimum: 0,
        maximum: 100,
        description: "How many people need help.",
      },
      phone: {
        type: "string",
        maxLength: 30,
        description: "Phone number the visitor gave. Optional.",
      },
      notes: {
        type: "string",
        maxLength: 1000,
        description: "Extra notes the visitor gave. Optional.",
      },
    };
  }

  static checkAidRequestAction() {
    return {
      name: "check_aid_request",
      description: "Read-only check for a demo aid request: validates the name, area, need, people, phone and notes and returns what would be recorded. Stores nothing. Call it before website_record_aid_request, in the same turn, and pass its summary on.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "area", "need", "people"],
        properties: SiteActions.aidProperties(),
      },
      execute: SiteActions.checkAidRequest,
    };
  }

  static checkAidRequest(args) {
    return App.page.checkAidRequest(args);
  }

  static recordAidRequestAction() {
    return {
      name: "record_aid_request",
      description: "Record a DEMO aid request, stored only in this browser (localStorage) and sent nowhere. First ask for any missing name, area, need or people. In the turn you call it, first call website_check_aid_request and wait for its result: this needs its validated summary, and results from earlier turns are not kept. The browser asks the visitor to confirm. Returns the demo receipt with its id. Tell the visitor it is a demo record and that real rescue needs a call to 112.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "area", "need", "people"],
        properties: SiteActions.aidProperties(),
      },
      execute: SiteActions.recordAidRequest,
    };
  }

  static recordAidRequest(args) {
    return App.page.recordAidRequest(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
