import { normalizeSearch } from "./fuzzySearch.js";

const nearby = /\b(?:gan nhat(?: voi (?:toi|minh|ban))?|gan (?:day|toi|minh|ban)|quanh (?:day|toi|minh)|xung quanh (?:day|toi|minh)|near me|nearby|nearest)\b/g;
// Compose spatial operators, optional origin/modifier, amount and unit independently
// of the business category. A bare number in a brand is not a spatial constraint.
const origin = String.raw`(?:day|toi|minh|ban|vi tri (?:hien tai|cua (?:toi|minh)))`;
const operator = String.raw`(?:cach(?:\s+${origin})?|trong(?:\s+(?:vong|pham vi|ban kinh))?|ban kinh|pham vi|khong (?:qua|xa hon)|toi da|within)`;
const modifier = String.raw`(?:(?:khoang|tam|duoi|toi da)\s*)?`;
const amount = String.raw`(-?\d+(?:[.,]\d+)?)`;
const unit = String.raw`(km|kilomet|kilometers?|m|met|meters?)`;
const distance = new RegExp(String.raw`\b${operator}\s*${modifier}${amount}\s*${unit}\b(?:\s*(?:tu|tinh tu|quanh)\s+${origin}\b)?`, "g");
export function parseProximity(query) {
  let core = normalizeSearch(query)
    .replace(/^(?:(?:hay |vui long )?(?:tim|kiem|goi y)(?: giup)?(?: cho)?(?: (?:toi|minh|em))?\s+|(?:toi|minh) (?:muon|can) (?:tim )?)+/, "")
    .replace(/\s+(?:nhe|nha|voi|giup toi|giup minh)[.!?]*$/, "");
  const radii = [];
  let invalidRadius = false;
  core = core.replace(distance, (match, amount, unit) => {
    const value = Number(amount.replace(",", ".")) / (/^(m|met|meters?)$/.test(unit) ? 1000 : 1);
    if (value <= 0 || value > 100) invalidRadius = true;
    else radii.push(value);
    return " ";
  });
  let isNearby = radii.length > 0 || invalidRadius;
  core = core.replace(nearby, () => { isNearby = true; return " "; });
  return {core:core.replace(/\s+/g, " ").trim(), nearby:isNearby,
    radiusKm:radii.length ? Math.min(...radii) : null, invalidRadius};
}
