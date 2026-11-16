function storageKey() {
  try { return `yumpath-recent-${JSON.parse(localStorage.getItem("yumpath-user") || "null")?._id || "guest"}` } catch { return "yumpath-recent-guest" }
}
export function recentRestaurants() {
  try { const value = JSON.parse(localStorage.getItem(storageKey()) || "[]"); return Array.isArray(value) ? value.slice(0, 20) : [] } catch { return [] }
}
export function rememberRestaurant(id) {
  if (!id) return
  try { localStorage.setItem(storageKey(), JSON.stringify([String(id), ...recentRestaurants().filter(value => value !== String(id))].slice(0,20))) } catch { /* storage can be unavailable */ }
}
export function rankReviews(posts, preferredIds, random = Math.random) {
  const weights = new Map(preferredIds.map((id, index) => [String(id), preferredIds.length - index]))
  return posts.map(post => ({post, score: weights.get(String(post.place?.id)) || 0, random: random()}))
    .sort((a,b) => b.score-a.score || a.random-b.random).map(item => item.post)
}
