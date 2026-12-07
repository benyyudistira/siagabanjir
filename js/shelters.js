// Curated shelter dataset for SiagaBanjir.
//
// Source: real shelter locations used in actual floods, as documented in
// BNPB / BPBD DKI Jakarta reports on the January 2026 floods (Kampung Melayu,
// Bidara Cina, Cawang, Rawa Buaya, Kedaung Kali Angke, Kota Bambu Selatan,
// Karet Tengsin, Cipinang Melayu, Duri Kosambi, Kapuk Muara). BPBD DKI
// Jakarta has prepared 403 shelter locations for 2027 (reported by
// BeritaNow, December 2026); no official BPBD dataset with coordinates was
// found, so this list is curated from those public reports.
//
// Coordinates were geocoded from the place names (never invented).
// precision "exact" means the geocoder matched the named place at full
// address level; "approximate" means the match is at street or area level
// inside the named kelurahan, so the marker shows the area, not a verified
// doorstep. The site labels the dataset honestly and tells visitors to
// confirm with BPBD DKI / JAKI or call 112 in an emergency.
export const SHELTERS = [
  {
    id: "sdn-kampung-melayu-01",
    name: "SDN Kampung Melayu 01",
    kind: "Sekolah / School",
    kelurahan: "Kampung Melayu",
    district: "Jatinegara",
    city: "Jakarta Timur",
    lat: -6.22422,
    lon: 106.8665,
    precision: "exact",
    address: "Jl Kampung Melayu Besar 1",
  },
  {
    id: "sdn-kampung-melayu-02",
    name: "SDN Kampung Melayu 02",
    kind: "Sekolah / School",
    kelurahan: "Kampung Melayu",
    district: "Jatinegara",
    city: "Jakarta Timur",
    lat: -6.2147,
    lon: 106.8596,
    precision: "exact",
    address: "Jl Kebon Pala I 34",
  },
  {
    id: "masjid-ittihadul-ikhwan",
    name: "Masjid Jami Ittihaadul Ikhwan",
    kind: "Masjid / Mosque",
    kelurahan: "Kampung Melayu",
    district: "Jatinegara",
    city: "Jakarta Timur",
    lat: -6.21569,
    lon: 106.8596,
    precision: "exact",
    address: "Jl Kebun Pala I",
  },
  {
    id: "aula-bidara-cina",
    name: "Aula Kelurahan Bidara Cina",
    kind: "Aula kelurahan / Village hall",
    kelurahan: "Bidara Cina",
    district: "Jatinegara",
    city: "Jakarta Timur",
    lat: -6.23996,
    lon: 106.8674,
    precision: "exact",
    address: "Jl Tanjung Lengkong (Kantor Lurah Bidara Cina)",
  },
  {
    id: "skkt-bidara-cina",
    name: "Gedung SKKT Bidara Cina",
    kind: "Gedung / Hall",
    kelurahan: "Bidara Cina",
    district: "Jatinegara",
    city: "Jakarta Timur",
    lat: -6.24159,
    lon: 106.86463,
    precision: "exact",
    address: "Jl Baiduri Bulan",
  },
  {
    id: "masjid-al-abror",
    name: "Masjid Al Abror",
    kind: "Masjid / Mosque",
    kelurahan: "Bidara Cina",
    district: "Jatinegara",
    city: "Jakarta Timur",
    lat: -6.23884,
    lon: 106.87008,
    precision: "approximate",
    address: "Jl Cipinang Cempedak 5 area",
  },
  {
    id: "sdn-rawa-buaya-02",
    name: "SDN 02 Rawa Buaya",
    kind: "Sekolah / School",
    kelurahan: "Rawa Buaya",
    district: "Cengkareng",
    city: "Jakarta Barat",
    lat: -6.16053,
    lon: 106.72842,
    precision: "approximate",
    address: "Jl Rawa Buaya 2 area",
  },
  {
    id: "sdn-rawa-buaya-07",
    name: "SDN 07 Rawa Buaya",
    kind: "Sekolah / School",
    kelurahan: "Rawa Buaya",
    district: "Cengkareng",
    city: "Jakarta Barat",
    lat: -6.16009,
    lon: 106.72927,
    precision: "approximate",
    address: "Jl Rawa Buaya 7 area",
  },
  {
    id: "masjid-al-muqorrobin",
    name: "Masjid Al Muqorrobin",
    kind: "Masjid / Mosque",
    kelurahan: "Cipinang Melayu",
    district: "Makasar",
    city: "Jakarta Timur",
    lat: -6.2407,
    lon: 106.88349,
    precision: "approximate",
    address: "Jl Mesjid area",
  },
  {
    id: "masjid-al-falah-duri-kosambi",
    name: "Masjid Majlis Al-Falah",
    kind: "Masjid / Mosque",
    kelurahan: "Duri Kosambi",
    district: "Cengkareng",
    city: "Jakarta Barat",
    lat: -6.18097,
    lon: 106.71485,
    precision: "approximate",
    address: "Jl Al Falah area",
  },
  {
    id: "masjid-nurul-jannah-kapuk",
    name: "Masjid Nurul Jannah",
    kind: "Masjid / Mosque",
    kelurahan: "Kapuk Muara",
    district: "Penjaringan",
    city: "Jakarta Utara",
    lat: -6.14082,
    lon: 106.76966,
    precision: "exact",
    address: "Jl Kapuk Raya",
  },
  {
    id: "rusunawa-ks-tubun",
    name: "Aula Rusunawa KS Tubun",
    kind: "Rusunawa / Public housing hall",
    kelurahan: "Kota Bambu Selatan",
    district: "Palmerah",
    city: "Jakarta Barat",
    lat: -6.18601,
    lon: 106.81,
    precision: "approximate",
    address: "Jl Taman Bunga 1 area",
  },
  {
    id: "rptra-intiland",
    name: "RPTRA Intiland RW 07",
    kind: "RPTRA / Community space",
    kelurahan: "Karet Tengsin",
    district: "Tanah Abang",
    city: "Jakarta Pusat",
    lat: -6.20479,
    lon: 106.81102,
    precision: "approximate",
    address: "Jl Karet Tengsin area",
  },
  {
    id: "saung-tenis-cawang",
    name: "Saung Lapangan Tenis RW 03",
    kind: "Saung / Community shelter",
    kelurahan: "Cawang",
    district: "Kramat Jati",
    city: "Jakarta Timur",
    lat: -6.25276,
    lon: 106.86458,
    precision: "approximate",
    address: "Cawang area (RW 03)",
  },
];

// Reference coordinates for named areas (kelurahan), geocoded from the
// kelurahan names. find_shelters resolves a visitor's area to the nearest
// of these, then measures real distances from there. Areas not listed here
// are refused with the list of known areas, never guessed.
export const AREA_CENTERS = {
  "kampung melayu": { lat: -6.22, lon: 106.863, label: "Kampung Melayu, Jakarta Timur" },
  "bidara cina": { lat: -6.23996, lon: 106.8674, label: "Bidara Cina, Jakarta Timur" },
  "cawang": { lat: -6.25276, lon: 106.86458, label: "Cawang, Jakarta Timur" },
  "rawa buaya": { lat: -6.1605, lon: 106.7284, label: "Rawa Buaya, Jakarta Barat" },
  "kedaung kali angke": { lat: -6.15441, lon: 106.75925, label: "Kedaung Kali Angke, Jakarta Barat" },
  "duri kosambi": { lat: -6.18097, lon: 106.71485, label: "Duri Kosambi, Jakarta Barat" },
  "kapuk muara": { lat: -6.14082, lon: 106.76966, label: "Kapuk Muara, Jakarta Utara" },
  "kota bambu selatan": { lat: -6.18601, lon: 106.81, label: "Kota Bambu Selatan, Jakarta Barat" },
  "karet tengsin": { lat: -6.20479, lon: 106.81102, label: "Karet Tengsin, Jakarta Pusat" },
  "cipinang melayu": { lat: -6.2407, lon: 106.88349, label: "Cipinang Melayu, Jakarta Timur" },
  "jatinegara": { lat: -6.22422, lon: 106.8665, label: "Jatinegara, Jakarta Timur" },
  "cengkareng": { lat: -6.1605, lon: 106.7284, label: "Cengkareng, Jakarta Barat" },
  "penjaringan": { lat: -6.14082, lon: 106.76966, label: "Penjaringan, Jakarta Utara" },
  "tanah abang": { lat: -6.20479, lon: 106.81102, label: "Tanah Abang, Jakarta Pusat" },
  "makasar": { lat: -6.2407, lon: 106.88349, label: "Makasar, Jakarta Timur" },
  "palmerah": { lat: -6.18601, lon: 106.81, label: "Palmerah, Jakarta Barat" },
};

export const NEEDS = ["evakuasi", "makanan", "air bersih", "obat-obatan", "tempat tinggal", "lainnya"];

/** Haversine distance in kilometres between two WGS-84 points. */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * r * Math.asin(Math.sqrt(a));
}

/**
 * Find shelters near a point or a named area.
 * Distances are always computed from coordinates, never from model text.
 * Returns {ok:false, reason} when the area is unknown, listing known areas.
 */
export function findShelters({ area, latitude, longitude, limit = 5 } = {}) {
  let center = null;
  let centerLabel = "";
  if (typeof latitude === "number" && typeof longitude === "number") {
    center = { lat: latitude, lon: longitude };
    centerLabel = `koordinat ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  } else if (area) {
    const key = String(area).trim().toLowerCase();
    const match = AREA_CENTERS[key] || null;
    if (!match) {
      return {
        ok: false,
        reason: `Area "${area}" is not in the shelter list. Known areas: ${Object.values(AREA_CENTERS).map((a) => a.label).join("; ")}.`,
        knownAreas: Object.values(AREA_CENTERS).map((a) => a.label),
      };
    }
    center = { lat: match.lat, lon: match.lon };
    centerLabel = match.label;
  }
  const ranked = SHELTERS.map((s) => ({
    id: s.id,
    name: s.name,
    kind: s.kind,
    kelurahan: s.kelurahan,
    district: s.district,
    city: s.city,
    lat: s.lat,
    lon: s.lon,
    precision: s.precision,
    address: s.address,
    distanceKm: center ? Math.round(haversineKm(center.lat, center.lon, s.lat, s.lon) * 100) / 100 : null,
  }));
  if (center) {
    ranked.sort((a, b) => a.distanceKm - b.distanceKm);
  }
  return {
    ok: true,
    center: centerLabel || "all shelters",
    count: ranked.length,
    shelters: ranked.slice(0, limit),
    note: "Curated from public BPBD/BNPB reports on the January 2026 floods. Confirm with BPBD DKI / JAKI or call 112 in an emergency. Markers with precision 'approximate' show the area, not a verified doorstep.",
  };
}
