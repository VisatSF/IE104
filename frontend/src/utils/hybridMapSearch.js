export function rankReviewMatches(places, profiles, attributes, location, limit = 30) {
  const byId = new Map(profiles.map(row => [String(row.id), row.signals]));
  const rows = [];
  
  // Adaptive distance decay lambda based on requested review attributes:
  // Destination vibe queries (cozy, view, romantic) have slower decay (lambda ~ 0.08, travel further)
  // Everyday convenience/work queries (quiet, outlets, affordable) decay faster (lambda = 0.2, near is preferred)
  const isDestination = attributes.some(attr => ["cozy", "view"].includes(attr));
  const decayLambda = isDestination ? 0.08 : 0.2; // 0.2 = 1/5

  for (let index = 0; index < places.length; index++) {
    const place = places[index];
    const signals = byId.get(String(place.id));
    if (!signals || !attributes.every(id => signals[id])) continue;
    const count = Math.max(0, Number(place.reviewCount) || 0);
    const quality = ((Number(place.rating) || 0) * count + 4 * 20) / (count + 20);
    
    // Lexical candidates are already ranked. Contextual searches balance those
    // ranks with distance decay and smoothed ratings; hard filters run beforehand.
    const lexical = 1 + 1 / (1 + index);
    const distance = location && Number.isFinite(place.distanceKm) ? Math.exp(-place.distanceKm * decayLambda) : 1;
    const score = lexical * distance * Math.log1p(quality);
    rows.push({
      place: {
        ...place,
        reviewEvidence: attributes.map(id => ({ attribute: id, ...signals[id] }))
      },
      score
    });
  }
  return rows.sort((a, b) => b.score - a.score || String(a.place.id).localeCompare(String(b.place.id))).slice(0, limit).map(row => row.place);
}
