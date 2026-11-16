import test from "node:test";
import assert from "node:assert/strict";
import {rankMapPlaces} from "../../frontend/src/utils/mapRanking.js";
import {placesInRadius} from "../../frontend/src/utils/spatialSearch.js";
import {getDistanceKm} from "../../frontend/src/utils/mapHelper.js";
import {searchIntent} from "../utils/searchIntent.js";
test("Vietnamese area abbreviations are normalized without mixing district numbers",()=>{
 const rows=[{id:"a",name:"Kochi Coffee",category:"Cafe",district:"Quận 1"},{id:"b",name:"Kochi Coffee",category:"Cafe",district:"Quận 10"},{id:"c",name:"Coffee 1",category:"Cafe",district:"Quận 2"}];
 for(const q of ["cà phê q1","cafe q.1","coffee ở q 1"]) assert.deepEqual(rankMapPlaces(rows,q).map(p=>p.id),["a"],q);
 assert.equal(searchIntent("quán ăn p.12").term,"phuong 12");
});
test("partial final names are recovered but exact names and numbers take precedence",()=>{
 const rows=[{id:"a",name:"Bros Korea",category:"Nhà hàng"},{id:"b",name:"Bros Korean",category:"Nhà hàng"}];
 assert.deepEqual(new Set(rankMapPlaces(rows,"bros kor").map(p=>p.id)),new Set(["a","b"]));
 assert.deepEqual(rankMapPlaces(rows,"bros korea").map(p=>p.id),["a"]);
 assert.equal(rankMapPlaces([{id:"1",name:"Cafe 1980",category:"Cafe"}],"cafe 1981").length,0);
});
test("spatial index matches exhaustive exact distances including dateline, poles and boundaries",()=>{
 let seed=42; const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
 const centers=[{latitude:10.88,longitude:106.8},{latitude:0,longitude:179.99},{latitude:89.99,longitude:30}];
 for(const center of centers) {
 const rows=Array.from({length:1000},(_,id)=>({id,location:{coordinates:[((center.longitude+(rand()-.5)*2+540)%360)-180,Math.max(-90,Math.min(90,center.latitude+(rand()-.5)*2))]}}));
 rows.push({id:"center",location:{coordinates:[center.longitude,center.latitude]}});
 for(const radius of [0,1,3,4,5,10,50]) {
 const expected=rows.filter(p=>getDistanceKm(center,p.location)<=radius).map(p=>p.id);
 assert.deepEqual(placesInRadius(rows,center,radius).map(p=>p.id),expected);
 }
 }
 assert.deepEqual(placesInRadius([],null,5),[]);
});
