/**
 * Official tourism resources.
 *
 * Rules for this file:
 * - Only official national tourism boards / government tourism portals.
 * - No invented URLs. Every entry passed `node scripts/verify-tourism-links.mjs`
 *   (a live HTTP check) or an equivalent direct fetch before being added.
 * - `cca3` is the ISO 3166-1 alpha-3 code; scripts/seed-tourism.mjs resolves it to
 *   the country slug stored in the database.
 * - A country without a verified entry shows an honest fallback instead of a
 *   guessed link. Update TOURISM_VERIFIED_AT after re-verifying the list.
 */
export const TOURISM_VERIFIED_AT = "2026-12-22";

/** Verification states used by the admin UI and the API validator. */
export const VERIFICATION_STATUSES = ["verified", "pending", "unverified"];

export const TOURISM_RESOURCES = [
  { cca3: "JPN", name: "Japan National Tourism Organization (JNTO)", url: "https://www.japan.travel" },
  { cca3: "FRA", name: "Atout France — Explore France", url: "https://www.france.fr" },
  { cca3: "IND", name: "Incredible India (Ministry of Tourism)", url: "https://www.incredibleindia.gov.in" },
  { cca3: "TZA", name: "Tanzania Tourist Board", url: "https://www.tanzaniatourism.go.tz" },
  { cca3: "ESP", name: "Spain.info (Turespaña)", url: "https://www.spain.info" },
  { cca3: "ITA", name: "Italia.it (Italian National Tourism Agency)", url: "https://www.italia.it" },
  { cca3: "DEU", name: "Germany.travel (German National Tourist Board)", url: "https://www.germany.travel" },
  { cca3: "GBR", name: "VisitBritain", url: "https://www.visitbritain.com" },
  { cca3: "NZL", name: "New Zealand Tourism", url: "https://www.newzealand.com" },
  { cca3: "ISL", name: "Visit Iceland", url: "https://www.visiticeland.com" },
  { cca3: "NOR", name: "Visit Norway", url: "https://www.visitnorway.com" },
  { cca3: "SWE", name: "Visit Sweden", url: "https://visitsweden.com" },
  { cca3: "FIN", name: "Visit Finland", url: "https://www.visitfinland.com" },
  { cca3: "DNK", name: "VisitDenmark", url: "https://www.visitdenmark.com" },
  { cca3: "NLD", name: "Holland.com (Netherlands Board of Tourism)", url: "https://www.holland.com" },
  { cca3: "CHE", name: "Switzerland Tourism", url: "https://www.myswitzerland.com" },
  { cca3: "AUT", name: "Austria.info (Austrian National Tourist Office)", url: "https://www.austria.info" },
  { cca3: "PRT", name: "Visit Portugal", url: "https://www.visitportugal.com" },
  { cca3: "GRC", name: "Visit Greece (Greek National Tourism Organisation)", url: "https://www.visitgreece.gr" },
  { cca3: "TUR", name: "Go Türkiye (Ministry of Culture and Tourism)", url: "https://www.goturkiye.com" },
  { cca3: "MAR", name: "Visit Morocco (Moroccan National Tourist Office)", url: "https://www.visitmorocco.com" },
  { cca3: "ZAF", name: "South African Tourism", url: "https://www.southafrica.net" },
  { cca3: "ARG", name: "Argentina.travel (Visit Argentina)", url: "https://www.argentina.travel" },
  { cca3: "CHL", name: "Chile Travel (Sernatur)", url: "https://www.chile.travel" },
  { cca3: "PER", name: "Peru.travel (PROMPERÚ)", url: "https://www.peru.travel" },
  { cca3: "COL", name: "Colombia Travel (PROCOLOMBIA)", url: "https://www.colombia.travel" },
  { cca3: "THA", name: "Tourism Authority of Thailand", url: "https://www.tourismthailand.org" },
  { cca3: "VNM", name: "Vietnam Tourism", url: "https://vietnam.travel" },
  { cca3: "IDN", name: "Wonderful Indonesia", url: "https://www.indonesia.travel" },
  { cca3: "MYS", name: "Tourism Malaysia", url: "https://www.malaysia.travel" },
  { cca3: "KOR", name: "Korea Tourism Organization", url: "https://english.visitkorea.or.kr" },
  { cca3: "IRL", name: "Tourism Ireland", url: "https://www.ireland.com" },
  { cca3: "POL", name: "Poland Travel (Polish Tourism Organisation)", url: "https://www.poland.travel" },
  { cca3: "CZE", name: "Visit Czechia (Czech Tourism)", url: "https://www.visitczechia.com" },
  { cca3: "HRV", name: "Croatia National Tourist Board", url: "https://croatia.hr" },
  { cca3: "EST", name: "Visit Estonia", url: "https://www.visitestonia.com" },
  { cca3: "LVA", name: "Latvia Travel", url: "https://www.latvia.travel" },
  { cca3: "LTU", name: "Lithuania Travel", url: "https://www.lithuania.travel" },
  { cca3: "LUX", name: "Visit Luxembourg", url: "https://www.visitluxembourg.com" },
  { cca3: "MLT", name: "Visit Malta (Malta Tourism Authority)", url: "https://www.visitmalta.com" },
  { cca3: "CYP", name: "Visit Cyprus (Cyprus Tourism Organisation)", url: "https://www.visitcyprus.com" },
  { cca3: "QAT", name: "Visit Qatar", url: "https://www.visitqatar.com" },
  { cca3: "SAU", name: "Visit Saudi", url: "https://www.visitsaudi.com" },
  { cca3: "JOR", name: "Visit Jordan (Jordan Tourism Board)", url: "https://www.visitjordan.com" },
  { cca3: "ISR", name: "Go Israel (Israel Ministry of Tourism)", url: "https://www.goisrael.com" },
  { cca3: "BTN", name: "Bhutan Travel (Tourism Council of Bhutan)", url: "https://www.bhutan.travel" },
  { cca3: "LKA", name: "Sri Lanka Tourism", url: "https://www.srilanka.travel" },
  { cca3: "SGP", name: "Visit Singapore", url: "https://www.visitsingapore.com" },
  { cca3: "TWN", name: "Taiwan Tourism Administration", url: "https://eng.taiwan.net.tw" },
  { cca3: "GEO", name: "Georgia Travel", url: "https://www.georgia.travel" },
  { cca3: "ARM", name: "Armenia Travel", url: "https://www.armenia.travel" },
  { cca3: "AZE", name: "Azerbaijan Travel", url: "https://azerbaijan.travel" },
  { cca3: "UZB", name: "Uzbekistan Travel", url: "https://uzbekistan.travel" },
  { cca3: "NAM", name: "Namibia Tourism Board", url: "https://www.namibiatourism.com.na" },
  { cca3: "BWA", name: "Botswana Tourism Organisation", url: "https://www.botswanatourism.co.bw" },
  { cca3: "TUN", name: "Discover Tunisia", url: "https://www.discovertunisia.com" },
  { cca3: "ECU", name: "Ecuador Travel", url: "https://www.ecuador.travel" },
  { cca3: "CRI", name: "Visit Costa Rica (ICT)", url: "https://www.visitcostarica.com" },
  { cca3: "GTM", name: "Visit Guatemala", url: "https://www.visitguatemala.com" },
  { cca3: "JAM", name: "Visit Jamaica", url: "https://www.visitjamaica.com" },
  { cca3: "BRB", name: "Visit Barbados", url: "https://www.visitbarbados.org" },
  { cca3: "DOM", name: "Go Dominican Republic", url: "https://www.godominicanrepublic.com" },
  { cca3: "PNG", name: "Papua New Guinea Tourism Promotion Authority", url: "https://www.papuanewguinea.travel" },
  { cca3: "VUT", name: "Vanuatu Tourism Office", url: "https://www.vanuatu.travel" },
];

/** Global/intergovernmental reference resources (shown in the site footer). */
export const GLOBAL_TOURISM_RESOURCES = [
  { name: "UN Tourism", url: "https://www.unwto.org", detail: "Global tourism policy and statistics" },
  { name: "UNESCO World Heritage Centre", url: "https://whc.unesco.org", detail: "World Heritage List and conservation" },
  { name: "IUCN", url: "https://www.iucn.org", detail: "Nature conservation and protected areas" },
];
