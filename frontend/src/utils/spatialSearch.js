import {getDistanceKm} from "./mapHelper.js";
const indexes = new WeakMap();
function indexFor(places) {
  let index = indexes.get(places);
  if (index) return index;
  index=places.flatMap((place,ordinal)=>{
    const c=place.location?.coordinates;
    return Array.isArray(c) && c.length===2 && c.every(Number.isFinite) && Math.abs(c[0])<=180 && Math.abs(c[1])<=90 ? [{place,ordinal,lat:c[1],lng:c[0]}] : [];
  }).sort((a,b)=>a.lat-b.lat);
  indexes.set(places,index);
  return index;
}
// Latitude index + conservative spherical bounding box, followed by exact distance.
// The final distance check is necessary; the box never replaces the circle.
export function placesInRadius(places, location, radiusKm) {
  if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude) || Math.abs(location.latitude)>90 || Math.abs(location.longitude)>180 || !Number.isFinite(radiusKm) || radiusKm<0) return [];
  const index=indexFor(places), angular=radiusKm/6371, degrees=180/Math.PI;
  const latSpan=angular*degrees;
  const south=Math.max(-90,location.latitude-latSpan),north=Math.min(90,location.latitude+latSpan);
  const lngSpan=south<=-90 || north>=90 ? 180 : Math.asin(Math.min(1,Math.sin(angular)/Math.cos(location.latitude/degrees)))*degrees;
  let low=0,high=index.length;
  while(low<high) {const mid=(low+high)>>1; if(index[mid].lat<south-1e-10) low=mid+1; else high=mid;}
  const found=[];
  for(let i=low;i<index.length && index[i].lat<=north+1e-10;i++) {
    const item=index[i];
    const delta=Math.abs(((item.lng-location.longitude+540)%360)-180);
    if(delta>lngSpan+1e-10) continue;
    if(getDistanceKm(location,item.place.location)<=radiusKm) found.push(item);
  }
  return found.sort((a,b)=>a.ordinal-b.ordinal).map(row=>row.place);
}
