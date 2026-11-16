import { parseProximity } from "./proximity.js";
import { normalizeSearch } from "./fuzzySearch.js";

export const LANDMARK_ANCHORS = [
  {
    id: "hang_xanh",
    name: "Ngã tư Hàng Xanh",
    district: "Bình Thạnh",
    coordinates: [106.7114, 10.8016],
    aliases: ["nga tu hang xanh", "hang xanh"]
  },
  {
    id: "lang_dai_hoc",
    name: "Làng Đại học (ĐHQG)",
    district: "Thủ Đức",
    coordinates: [106.8007, 10.8756],
    aliases: ["lang dai hoc", "ktx khu b", "ktx khu a", "ktxb", "ktxa"]
  },
  {
    id: "ho_con_rua",
    name: "Hồ Con Rùa",
    district: "Quận 3",
    coordinates: [106.6958, 10.7827],
    aliases: ["ho con rua", "cong truong quoc te"]
  },
  {
    id: "cho_ben_thanh",
    name: "Chợ Bến Thành",
    district: "Quận 1",
    coordinates: [106.6980, 10.7725],
    aliases: ["cho ben thanh", "ben thanh"]
  },
  {
    id: "pho_di_bo_nguyen_hue",
    name: "Phố đi bộ Nguyễn Huệ",
    district: "Quận 1",
    coordinates: [106.7032, 10.7743],
    aliases: ["pho di bo nguyen hue", "pho di bo", "nguyen hue"]
  },
  {
    id: "suoi_tien",
    name: "KDL Suối Tiên",
    district: "Thủ Đức",
    coordinates: [106.8028, 10.8653],
    aliases: ["suoi tien", "kdl suoi tien"]
  },
  {
    id: "phu_my_hung",
    name: "Phú Mỹ Hưng",
    district: "Quận 7",
    coordinates: [106.7154, 10.7292],
    aliases: ["phu my hung", "pmh", "ho ban nguyet", "cau anh sao"]
  },
  {
    id: "san_bay_tan_son_nhat",
    name: "Sân bay Tân Sơn Nhất",
    district: "Tân Bình",
    coordinates: [106.6558, 10.8185],
    aliases: ["san bay tan son nhat", "tan son nhat", "san bay tsn", "tsn"]
  },
  {
    id: "landmark_81",
    name: "Landmark 81",
    district: "Bình Thạnh",
    coordinates: [106.7218, 10.7952],
    aliases: ["landmark 81", "lm81", "vinhomes central park"]
  },
  {
    id: "nga_sau_phu_dong",
    name: "Ngã Sáu Phù Đổng",
    district: "Quận 1",
    coordinates: [106.6917, 10.7709],
    aliases: ["nga sau phu dong", "phu dong"]
  },
  {
    id: "nga_tu_thu_duc",
    name: "Ngã tư Thủ Đức",
    district: "Thủ Đức",
    coordinates: [106.7728, 10.8522],
    aliases: ["nga tu thu duc"]
  }
];

export function extractLandmarkAnchor(text) {
  if (!text) return { anchor: null, remaining: text };
  let remaining = text;
  for (const landmark of LANDMARK_ANCHORS) {
    for (const alias of landmark.aliases) {
      // Look for alias preceded optionally by connectors like gan, quanh, tai, o
      const regex = new RegExp(`(?:\\b(?:gan|quanh|tai|o|khu vuc)\\s+)?\\b${alias.replace(/\s+/g, "\\s+")}\\b`, "i");
      if (regex.test(remaining)) {
        const stripped = remaining.replace(regex, " ").replace(/\s+/g, " ").trim();
        return {
          anchor: {
            id: landmark.id,
            name: landmark.name,
            district: landmark.district,
            coordinates: [...landmark.coordinates]
          },
          remaining: stripped
        };
      }
    }
  }
  return { anchor: null, remaining: text };
}

export function fixDanglingTelex(text) {
  if (!text) return "";
  let s = String(text);
  s = s.replace(/\bdd/gi, "d").replace(/([a-z]+)dd([a-z]*)/gi, "$1d$2");
  s = s.replace(/\bphow?r?\b/gi, "pho");
  s = s.replace(/([a-z]*)aw([a-z]*)/gi, "$1a$2");
  s = s.replace(/([a-z]*)ow([a-z]*)/gi, "$1o$2");
  s = s.replace(/([a-z]*)uw([a-z]*)/gi, "$1u$2");
  s = s.replace(/([a-z]+)aau([a-z]*)/gi, "$1au$2");
  s = s.replace(/\b(cafe|tra|trasua)f\b/gi, "$1");
  s = s.replace(/\btras\b/gi, "tra");
  s = s.replace(/\bquans\b/gi, "quan");
  s = s.replace(/\b([a-z]+[aeiouy]+)j\b/gi, "$1");
  return s;
}

export const normalizeGeoQuery = query => {
  const telexFixed = fixDanglingTelex(normalizeSearch(query));
  return telexFixed
    .replace(/\bq\s*\.?\s*(\d{1,2})\b/g, "quan $1")
    .replace(/\bp\s*\.?\s*(\d{1,2})\b/g, "phuong $1")
    .replace(/\btp\s*\.?\s*thu duc\b/g, "thu duc")
    .replace(/\bcmt8\b/g, "cach mang thang tam")
    .replace(/\bkhtn\b/g, "khoa hoc tu nhien")
    .replace(/\bktxb\b/g, "ktx khu b")
    .replace(/\bktxa\b/g, "ktx khu a");
};

// Domain query interpretation runs before spelling correction. These are explicit
// product rules, inspired by query-intent retrieval, not a learned language model.
export function searchIntent(query) {
  let term = normalizeGeoQuery(parseProximity(query).core).replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
  term = term.replace(/^(?:(?:tim|cho toi|goi y)\s+)+/, "");
  term = term.replace(/\b(gan nhat|gan day|gan toi|quanh day|near me|nearby|nearest)\b/g, " ").replace(/\s+/g, " ").trim();

  // Extract landmark anchor if present
  let anchor = null;
  // Only extract anchor if query is not an exact match for a single full entity
  const extracted = extractLandmarkAnchor(term);
  if (extracted.anchor && extracted.remaining !== term) {
    anchor = extracted.anchor;
    term = extracted.remaining;
  }

  // Remove location connectors only when followed by a recognizable area.
  // Do not delete short words from restaurant names globally.
  term = term.replace(/\b(?:o|tai|khu vuc)\s+(?=(?:thu duc|di an|binh thanh|go vap|tan binh|tan phu|quan\s+\d|phuong\s))/g, "");
  const groups = [
    ["Đồ ăn", /^(?:quan an|do an|nha hang|an uong)(?=\s|$)/],
    ["Nước uống", /^(?:quan nuoc|nuoc uong|do uong)(?=\s|$)/],
    ["Đồ ngọt", /^(?:do ngot|trang mieng)(?=\s|$)/],
  ];
  for (const [foodType, pattern] of groups) {
    if (pattern.test(term)) {
      return {
        foodType,
        term: term.replace(pattern, "").trim().replace(/^(?:o|tai|khu vuc)\s+/, "").trim(),
        anchor: anchor || null
      };
    }
  }
  return { foodType: null, term, anchor: anchor || null };
}

export const classifyFoodType = (category = "") => {
  const normalizedCategory = normalizeSearch(category);
  const has = pattern => pattern.test(normalizedCategory);
  if (has(/\b(banh mi|banh canh|banh xeo|banh cuon|banh khot|banh trang)\b/)) return "Đồ ăn";
  if (has(/\b(che|banh|kem|dessert|bakery|sweet|trang mieng)\b/)) return "Đồ ngọt";
  if (has(/\b(cafe|coffee|ca phe|tra sua|tra|nuoc uong|sinh to|juice)\b/)) return "Nước uống";
  return "Đồ ăn";
};
