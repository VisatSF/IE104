import { parseProximity } from "./proximity.js"
import { searchIntent, normalizeGeoQuery } from "./searchIntent.js"
import { getDistanceKm, getFoodType } from "./mapHelper.js"
import { typoDistance } from "./fuzzySearch.js"

// Shared canonical vocabulary for queries and restaurant fields.
const canonical = value => normalizeGeoQuery(value)
  .replace(/\b(ca phe|caphe|cafe|coffee)\b/g, "coffee")
  .replace(/\b(milk tea|milktea|tra sua)\b/g, "milktea")
  .replace(/\b(barbecue|bbq|do nuong)\b/g, "nuong")
  .replace(/\b(hotpot|hot pot)\b/g, "lau")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ")
export const mapSearchTerm = query => canonical(parseProximity(query).core)
export const isNearbySearch = query => parseProximity(query).nearby
const generic = new Set(["coffee", "milktea", "pho", "bun", "com", "pizza", "sushi", "lau", "nuong", "buffet", "kem", "che", "banh", "chay"])
const documents = new WeakMap()
const words = value => value.split(" ").filter(Boolean)
const phrase = (text, term) => (` ${text} `).includes(` ${term} `)
function document(place) {
  let doc = documents.get(place)
  if (doc) return doc
  const name = canonical(place.name), category = canonical(place.category), district = canonical(place.district)
  doc = {name, category, district, nameWords: words(name), categoryWords: words(category), allWords: [...new Set(words(`${name} ${category} ${district}`))]}
  documents.set(place, doc)
  return doc
}
function tokenCost(token, candidates, cache, allowPrefix = false) {
  if (candidates.includes(token)) return 0
  if (allowPrefix && token.length >= 3 && !/\d/.test(token) && candidates.some(word => word.startsWith(token))) return 0.25
  if (/\d/.test(token)) return Infinity
  const tolerance = token.length < 4 ? 0 : token.length < 8 ? 1 : 2
  if (!tolerance) return Infinity
  let best = Infinity
  for (const candidate of candidates) {
    if (Math.abs(token.length-candidate.length) > tolerance) continue
    const key = token + "\0" + candidate
    let cost = cache.get(key)
    if (cost === undefined) { cost = typoDistance(token, candidate, tolerance); cache.set(key, cost) }
    if (cost <= tolerance) best = Math.min(best, cost)
  }
  return best
}
export function rankMapPlaces(places, query, limit = 30, location = null) {
  const raw = mapSearchTerm(query)
  if (raw.length > 200) return []
  const intent = searchIntent(raw)
  const term = canonical(intent.term).replace(/^(?:tim|cho toi|goi y)\s+/, "").replace(/^(?:quan(?!\s+\d)|nha hang|tiem)\s+/, "")
  const originalTokens = words(term)
  // Correct a misspelled food term only when there is a single close food term
  // and the original spelling is absent from the candidate vocabulary.
  // Exact brand spellings are never silently changed into food categories.
  let vocabulary
  const tokens = originalTokens.map(token => {
    if (generic.has(token) || token.length < 4) return token
    const alternatives = [...generic].filter(type => typoDistance(token, type, 1) <= 1)
    if (alternatives.length !== 1) return token
    if (!vocabulary) {
      vocabulary = new Set()
      for (const place of places) for (const word of document(place).allWords) vocabulary.add(word)
    }
    return vocabulary.has(token) ? token : alternatives[0]
  })
  const types = tokens.filter(token => generic.has(token))
  const specific = tokens.filter(token => !generic.has(token))
  const numberedArea = term.match(/\b(quan|phuong)\s+(\d{1,2})\b/g) || []
  const effectiveLocation = intent.anchor
    ? { latitude: intent.anchor.coordinates[1], longitude: intent.anchor.coordinates[0] }
    : location
  const hasLocation = effectiveLocation && Number.isFinite(effectiveLocation.latitude) && Number.isFinite(effectiveLocation.longitude)
  const rows = []
  const costsCache = new Map()
  for (const place of places) {
    const coordinates = place.location?.coordinates
    if (coordinates && (coordinates.length !== 2 || !coordinates.every(Number.isFinite) || Math.abs(coordinates[0]) > 180 || Math.abs(coordinates[1]) > 90)) continue
    const doc = document(place)
    if (intent.foodType && (place.foodType || getFoodType(place.category)) !== intent.foodType) continue
    if (numberedArea.some(area => !phrase(`${doc.district} ${doc.name}`, area))) continue
    // Imported non-food POIs must not fill the restaurant shortlist.
    if (/\b(benh vien|tram y te|apartment|dormitory|tuyen dung|tuyen nhan vien|sua xe|yamaha|university|student cultural house|nha van hoa|truong dai hoc|bang hieu|quang cao|decor|vat lieu xay dung)\b/.test(doc.name) && doc.name !== term) continue
    if (types.some(type => ![...doc.nameWords, ...doc.categoryWords].includes(type))) continue
    const costs = specific.map(token => tokenCost(token, doc.allWords, costsCache,
      token === tokens.at(-1) && !/\b(?:quan|phuong)\s+\d+/.test(term)))
    if (costs.some(cost => !Number.isFinite(cost))) continue
    const typoCost = costs.reduce((sum,cost) => sum+cost,0)
    // Generic food requests have equal textual priority: position in the name is irrelevant.
    let tier = 3
    if (specific.length) {
      tier = doc.name === term ? 6 : phrase(doc.name, term) ? 5 : specific.every(token => doc.nameWords.includes(token)) ? 4 : typoCost === 0 ? 3 : 1
    }
    const distance = hasLocation && coordinates ? getDistanceKm(effectiveLocation, place.location) : null
    const count = Math.max(0, Number(place.reviewCount) || 0)
    const quality = ((Number(place.rating) || 0) * count + 4 * 20) / (count + 20)
    rows.push({place, tier, typoCost, distance, quality})
  }
  // Typo recovery is a fallback, not padding after exact matches are available.
  const ranked = specific.length && rows.some(row => row.typoCost === 0)
    ? rows.filter(row => row.typoCost === 0) : rows
  ranked.sort((a,b) => b.tier-a.tier || a.typoCost-b.typoCost ||
    ((a.distance ?? Infinity) - (b.distance ?? Infinity) || 0) || b.quality-a.quality || String(a.place.id).localeCompare(String(b.place.id)))
  return ranked.slice(0,limit).map(row => ({...row.place, distanceKm: row.distance}))
}
