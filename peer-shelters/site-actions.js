// Registers the shelter peer's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the
// names in "actions.agentTools" become model tools, called website_<name>.
import { App } from "./js/app.js";

/**
 * Describes the shelter peer's operations as actions the agents can call.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.findSheltersAction());
  }

  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read this peer's facts and the full shelter list: 14 shelters curated from public BPBD/BNPB reports, with kind, kelurahan, coordinates and whether each location is exact or approximate, plus the known areas and the main SiagaBanjir site's link. This peer has no live flood data. Call it before answering about shelters, and again in each turn that needs it.",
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

  static findSheltersAction() {
    return {
      name: "find_shelters",
      description: "Find the nearest shelters by real distance, computed from coordinates in the site's own code, never from model text. Give an area name (a kelurahan such as Kampung Melayu or Bidara Cina) or latitude and longitude the visitor gave. Coordinates win when both are given. Returns the nearest 5 shelters with distance in km and whether each location is exact or approximate. An unknown area returns ok false with the list of known areas. Call it again in each turn that needs it.",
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
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
