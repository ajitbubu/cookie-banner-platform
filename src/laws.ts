// Privacy laws a location rule can follow. Wording comes from the approved design: change it
// only with the legal team. English only.
import type { Labels } from "@ajitbubu/cookie-banner-sdk";

export type LawKey =
  | "dpdp" | "au" | "lgpd" | "pipeda" | "gdpr" | "jp" | "mx" | "nz"
  | "ph" | "sg" | "za" | "kr" | "lk" | "ch" | "us";

export interface Rule {
  show: boolean; // ask on the first visit, or only when the visitor opens the cookie button
  start: boolean; // optional cookies on before the visitor chooses
  gpc: boolean; // treat Global Privacy Control as a rejection
}

export interface Law {
  key: LawKey;
  name: string;
  region: string;
  sum: string;
  optOut?: boolean;
  labels?: Partial<Labels>;
  zones: string[];
}

const zones = (area: string, cities: string) => cities.split(" ").map((c) => `${area}/${c}`);

// shortcut: location comes from the visitor's time zone, which needs no server but can be wrong
// (VPNs, travellers, shared zones). Switch to an IP lookup once there is a server.
export const LAWS: Law[] = [
  {
    key: "dpdp", name: "DPDP Act", region: "India", sum: "Opt-in, with easy withdrawal and a complaint route.",
    labels: { bannerText: "We use cookies and your data for the purposes listed under Preferences. You can withdraw your consent at any time, and complain to the Data Protection Board of India." },
    zones: zones("Asia", "Kolkata Calcutta"),
  },
  {
    key: "au", name: "Privacy Act", region: "Australia", sum: "Tell visitors what you collect and why.",
    zones: zones("Australia", "Sydney Melbourne Brisbane Lindeman Perth Eucla Adelaide Darwin Hobart Broken_Hill Lord_Howe Currie"),
  },
  {
    key: "lgpd", name: "LGPD", region: "Brazil", sum: "Consent for each purpose, free to revoke.",
    zones: zones("America", "Sao_Paulo Noronha Belem Fortaleza Recife Araguaina Maceio Bahia Campo_Grande Cuiaba Santarem Porto_Velho Boa_Vista Manaus Eirunepe Rio_Branco"),
  },
  {
    key: "pipeda", name: "PIPEDA", region: "Canada", sum: "Meaningful consent that is easy to withdraw.",
    zones: zones("America", "Toronto Montreal Vancouver Edmonton Winnipeg Halifax St_Johns Regina Moncton Glace_Bay Goose_Bay Blanc-Sablon Atikokan Thunder_Bay Nipigon Rainy_River Iqaluit Pangnirtung Resolute Rankin_Inlet Swift_Current Cambridge_Bay Yellowknife Inuvik Creston Dawson_Creek Fort_Nelson Whitehorse Dawson"),
  },
  {
    key: "gdpr", name: "GDPR", region: "EU and UK", sum: "Opt-in before any optional cookie is set.",
    zones: [
      ...zones("Europe", "London Dublin Paris Berlin Busingen Madrid Lisbon Rome Amsterdam Brussels Luxembourg Vienna Prague Warsaw Budapest Bratislava Ljubljana Zagreb Bucharest Sofia Athens Helsinki Mariehamn Stockholm Copenhagen Tallinn Riga Vilnius Malta Oslo Vaduz"),
      ...zones("Atlantic", "Canary Madeira Azores Reykjavik"),
      ...zones("Asia", "Nicosia Famagusta"),
      ...zones("America", "Martinique Guadeloupe Cayenne Marigot"),
      ...zones("Indian", "Reunion Mayotte"),
      "Africa/Ceuta",
    ],
  },
  {
    key: "jp", name: "APPI", region: "Japan", sum: "State the purpose, and get consent for some sharing with others.",
    zones: ["Asia/Tokyo"],
  },
  {
    key: "mx", name: "LFPDPPP", region: "Mexico", sum: "Privacy notice first, with a way to refuse optional uses.",
    zones: zones("America", "Mexico_City Cancun Merida Monterrey Matamoros Chihuahua Ciudad_Juarez Ojinaga Mazatlan Bahia_Banderas Hermosillo Tijuana"),
  },
  {
    key: "nz", name: "Privacy Act 2020", region: "New Zealand", sum: "Tell visitors what you collect and why.",
    zones: zones("Pacific", "Auckland Chatham"),
  },
  {
    key: "ph", name: "Data Privacy Act", region: "Philippines", sum: "Specific, informed consent with a record of it.",
    zones: ["Asia/Manila"],
  },
  {
    key: "sg", name: "PDPA", region: "Singapore", sum: "Consent for stated purposes, with the right to withdraw.",
    zones: ["Asia/Singapore"],
  },
  {
    key: "za", name: "POPIA", region: "South Africa", sum: "Voluntary, specific consent that can be withdrawn.",
    zones: ["Africa/Johannesburg"],
  },
  {
    key: "kr", name: "PIPA", region: "South Korea", sum: "Separate consent for each optional purpose.",
    zones: ["Asia/Seoul"],
  },
  {
    key: "lk", name: "PDPA", region: "Sri Lanka", sum: "Consent by purpose, with the right to withdraw. Confirm which parts are in force.",
    zones: ["Asia/Colombo"],
  },
  {
    key: "ch", name: "FADP", region: "Switzerland", sum: "Clear notice and an easy way to refuse.",
    zones: ["Europe/Zurich"],
  },
  {
    key: "us", name: "State Laws", region: "United States", optOut: true, sum: "Opt out of the sale or sharing of data.",
    labels: {
      bannerText: "We use cookies and share some data with partners. You can opt out of the sale or sharing of your personal information.",
      rejectAll: "Do Not Sell or Share",
      acceptAll: "OK",
    },
    zones: [
      ...zones("America", "New_York Detroit Chicago Denver Boise Phoenix Los_Angeles Anchorage Juneau Sitka Metlakatla Yakutat Nome Adak Menominee Indianapolis Louisville Kentucky/Louisville Kentucky/Monticello Indiana/Indianapolis Indiana/Vincennes Indiana/Winamac Indiana/Marengo Indiana/Petersburg Indiana/Vevay Indiana/Tell_City Indiana/Knox North_Dakota/Center North_Dakota/New_Salem North_Dakota/Beulah"),
      "Pacific/Honolulu",
    ],
  },
];

export const lawOf = (key: LawKey): Law => LAWS.find((l) => l.key === key)!;
export const lawLabel = (l: Law) => `${l.region} · ${l.name}`;
export const newRule = (key: LawKey): Rule => ({ show: true, start: !!lawOf(key).optOut, gpc: true });

export const DEFAULT_TITLE = "This website uses cookies";

const DETAILED_LABELS = {
  acceptAll: "Allow All",
  savePreferences: "Allow Selection",
  rejectAll: "Reject Cookies",
  preferences: "Show details",
  modalTitle: "Cookie Preferences",
  alwaysActive: "Mandatory",
  policyLinkText: "Read our Cookie Notice",
  noCookies: "No cookies in this category.",
  columns: { name: "Name", provider: "Provider", domain: "Domain", expiry: "Expiry" },
  categoryNames: { necessary: "Necessary", functional: "Preferences", analytics: "Statistics", marketing: "Marketing" },
};

/** What a visitor sees when the banner's own text is left blank. */
export function defaultLabels(key: LawKey, rule: Rule, layout?: "detailed"): Partial<Labels> {
  // The standard promise ("only if you allow them") is untrue when cookies start on,
  // so that case falls through to the SDK's neutral wording.
  const standard = rule.start
    ? {}
    : { bannerText: "We use optional cookies only if you allow them. Choose which categories to allow. You can change your mind at any time." };
  const law = lawOf(key).labels;
  if (!layout) return { ...standard, ...law };
  const labels = { ...standard, ...DETAILED_LABELS, ...law };
  // Here the button is called "Show details", and "Preferences" is a category.
  if (labels.bannerText) labels.bannerText = labels.bannerText.replace("under Preferences", `under ${DETAILED_LABELS.preferences}`);
  return labels;
}

/** Why a rule may not fit its law, or "" when it does. */
export function ruleWarning(key: LawKey, rule: Rule): string {
  const law = lawOf(key);
  if (law.optOut) return "";
  if (rule.start) return `Cookies would run before the visitor agrees. Check with your legal team before using this in ${law.region}.`;
  if (!rule.show) return "Visitors cannot agree to a banner they never see. Check with your legal team.";
  return "";
}

export const describeRule = (r: Rule) =>
  `${r.show ? "Asks on the first visit." : "No banner until they ask."} ${r.start ? "Optional cookies start on." : "Optional cookies start off."}`;
