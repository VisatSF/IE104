import { parseProximity } from "./proximity.js";
import { normalizeSearch } from "./fuzzySearch.js";
import { extractLandmarkAnchor } from "./searchIntent.js";

export const reviewAttributes = [
  { id: "quiet", label: "yên tĩnh", query: /\b(yen tinh|khong qua on|it on ao)\b/g, evidence: /\b(yen tinh|it on ao|khong qua on)\b/ },
  { id: "outlets", label: "ổ cắm", query: /\b(co o cam|o cam dien|o cam)\b/g, evidence: /\b(o cam|o dien)\b/ },
  { id: "work", label: "học tập/làm việc", query: /\b(chay deadline|lam viec|hoc bai|hoc tap)\b/g, evidence: /\b(lam viec|hoc bai|hoc tap|chay deadline)\b/ },
  { id: "parking", label: "đậu ô tô", query: /\b(co cho dau o to|cho dau o to|dau o to|do o to)\b/g, evidence: /\b(dau o to|do o to|bai do o to)\b/ },
  { id: "affordable", label: "giá bình dân", query: /\b(gia sinh vien|gia binh dan|gia re|ngon re)\b/g, evidence: /\b(gia sinh vien|gia binh dan|gia re|ngon re)\b/ },
  { id: "cozy", label: "ấm cúng", query: /\b(am cung|lang man|hen ho)\b/g, evidence: /\b(am cung|lang man|hen ho)\b/ },
  { id: "view", label: "view đẹp", query: /\b(view dep|song ao|check in|rooftop)\b/g, evidence: /\b(view dep|song ao|check in|rooftop)\b/ },
  { id: "ac", label: "máy lạnh", query: /\b(may lanh|dieu hoa)\b/g, evidence: /\b(may lanh|dieu hoa)\b/ },
];

export function parseMapNeeds(query) {
  const proximity = parseProximity(query);
  let core = proximity.core, attributes = [];
  const unsupported = [];
  const negative = /\b(khong co|khong can|khong muon)\s+(o cam|cho dau o to|dau o to)\b/g;
  if (negative.test(core)) {
    unsupported.push("Chưa hỗ trợ lọc theo yêu cầu loại trừ tiện ích.");
    core = core.replace(negative, " ");
  }

  // Extract review attributes
  for (const item of reviewAttributes) {
    item.query.lastIndex = 0;
    if (item.query.test(core)) {
      attributes.push(item.id);
      item.query.lastIndex = 0;
      core = core.replace(item.query, " ");
    }
  }

  // Check unsupported filters
  const time = /\b(dang mo cua|mo xuyen dem|mo dem|mo cua 24h|mo 24h)\b/g;
  if (time.test(core)) {
    unsupported.push("Chưa có dữ liệu giờ mở cửa đã xác minh.");
    core = core.replace(time, " ");
  }
  const price = /\b(?:duoi|khong qua|tam gia)\s*\d+\s*(?:k|nghin|ngan|dong)\b/g;
  if (price.test(core)) {
    unsupported.push("Chưa có dữ liệu giá để lọc theo số tiền.");
    core = core.replace(price, " ");
  }

  // Extract landmark anchor if present in query
  let anchor = null;
  const extracted = extractLandmarkAnchor(core);
  if (extracted.anchor && extracted.remaining !== core) {
    anchor = extracted.anchor;
    core = extracted.remaining;
  }

  core = core.replace(/\s+/g, " ").trim();
  return { core, attributes, unsupported, anchor: anchor || null, proximity };
}

// Keep a source excerpt, never manufacture a factual amenity profile.
export function extractReviewSignals(reviews) {
  const signals = {};
  for (const review of reviews) {
    for (const sentence of String(review.content || "").split(/[.!?;\n]+/)) {
      const normalized = normalizeSearch(sentence).replace(/khong gian/g, "space").replace(/khong qua on/g, "yen tinh");
      if (/\b(khong|chang|chua|thieu|het|it o cam|mong|uoc|hy vong|nen co|can them)\b/.test(normalized)) continue;
      for (const attr of reviewAttributes) {
        if (!signals[attr.id] && attr.evidence.test(normalized)) {
          signals[attr.id] = { text: sentence.trim().slice(0, 260), author: review.reviewer_name || "Thực khách" };
        }
      }
    }
  }
  return signals;
}
