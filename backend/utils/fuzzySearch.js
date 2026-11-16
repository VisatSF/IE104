export const normalizeSearch = (value = "") => String(value).toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();

export function levenshtein(a, b, max = Infinity) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j-1]+1, row[j]+1, row[j-1]+(a[i-1] === b[j-1] ? 0 : 1));
    if (Math.min(...next) > max) return max + 1;
    row = next;
  }
  return row[b.length];
}

// Adjacent swapped letters count as one typo; ordinary Levenshtein remains unchanged.
export function typoDistance(a, b, max = Infinity) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previousPrevious = null;
  let previous = Array.from({length:b.length + 1}, (_, i) => i);
  for (let i=1; i<=a.length; i++) {
    const row = [i];
    let minimum = i;
    for (let j=1; j<=b.length; j++) {
      row[j] = Math.min(row[j-1]+1, previous[j]+1, previous[j-1]+(a[i-1]===b[j-1]?0:1));
      if (i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) row[j]=Math.min(row[j],previousPrevious[j-2]+1);
      minimum = Math.min(minimum,row[j]);
    }
    if (minimum>max) return max+1;
    previousPrevious=previous; previous=row;
  }
  return previous[b.length];
}
export const searchAliases = value => normalizeSearch(value)
  .replace(/\b(ca phe|caphe|cafe|coffee)\b/g,"coffee")
  .replace(/\b(milk tea|milktea|tra sua)\b/g,"milktea")
  .replace(/\b(barbecue|bbq|do nuong)\b/g,"nuong")
  .replace(/\b(hotpot|hot pot)\b/g,"lau");
const tokenize = value => value.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const sourceCache = new Map();
function searchDocument(text) {
  if(sourceCache.has(text)) return sourceCache.get(text);
  const source=normalizeSearch(text), alias=searchAliases(source);
  const doc={source, words:tokenize(source), alias, aliasWords:tokenize(alias)};
  if(sourceCache.size>=8192) sourceCache.delete(sourceCache.keys().next().value);
  sourceCache.set(text,doc);
  return doc;
}
export function createFuzzyMatcher(query) {
  const search=normalizeSearch(query), tokens=tokenize(search), aliases=tokenize(searchAliases(search));
  const costs=new Map();
  const matches=(words, terms)=>terms.length>0 && terms.every(token=>{
    const tolerance=token.length<4 ? 0 : token.length<8 ? 1 : 2;
    return words.some(word=>{
      if(word.includes(token)) return true;
      if(!tolerance || Math.abs(word.length-token.length)>tolerance) return false;
      const key=token+"\0"+word;
      if(!costs.has(key)) costs.set(key,typoDistance(word,token,tolerance)<=tolerance);
      return costs.get(key);
    });
  });
  return text=>{
    const doc=searchDocument(String(text));
    if(doc.source.includes(search)) return true;
    if(search.length>200) return false;
    return matches(doc.words,tokens) || matches(doc.aliasWords,aliases);
  };
}
export function fuzzyMatch(text,query) { return createFuzzyMatcher(query)(text); }
