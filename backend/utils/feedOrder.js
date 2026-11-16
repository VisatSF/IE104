export function shuffledIndices(size, random = Math.random) {
  const order = Uint32Array.from({length:size}, (_, i) => i);
  for (let i=size-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [order[i],order[j]]=[order[j],order[i]]; }
  return order;
}
export function reviewReference(catalog, ordinal) {
  let low=0, high=catalog.length-1;
  while(low<high) {const middle=(low+high)>>1; if(ordinal<catalog[middle].end) high=middle; else low=middle+1;}
  const entry=catalog[low];
  return {id:entry.id,index:ordinal-(low ? catalog[low-1].end : 0)};
}

// Select only photo reviews, then shuffle once per browsing session.
// Keep original ordinals so IDs and saved interactions remain unchanged.
export function photoReviewOrder(rows, random = Math.random) {
  const eligible = [];
  let offset = 0;
  for (const row of rows) {
    for (const index of new Set(row.photoIndices || [])) {
      if (Number.isInteger(index) && index >= 0 && index < row.count) eligible.push(offset + index);
    }
    offset += row.count;
  }
  return shuffledIndices(eligible.length, random).map(index => eligible[index]);
}
