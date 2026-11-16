import { normalizeSearch } from "./fuzzySearch.js"
export const tagNameKey = value => normalizeSearch(value).replace(/^@+/, "").replace(/\s+/g, "")
export function suggestTags(index, query) {
  const term = tagNameKey(query)
  if (!term) return []
  return index.filter(row => row.searchName.includes(term))
    .sort((a, b) => Number(b.searchName.startsWith(term)) - Number(a.searchName.startsWith(term)) || a.name.localeCompare(b.name, "vi"))
    .slice(0, 8)
}
