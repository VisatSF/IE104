import test from 'node:test';
import assert from 'node:assert/strict';
import {rankMapPlaces} from '../../frontend/src/utils/mapRanking.js';
import {radiusBounds,createRadiusFeature,getDistanceKm} from '../../frontend/src/utils/mapHelper.js';
test('radius search keeps every matching place, not just the nearest thirty',()=>{
 const location={latitude:10.8,longitude:106.7};
 const rows=Array.from({length:120},(_,i)=>({id:String(i),name:'Coffee '+i,category:'Cafe',location:{coordinates:[106.7+i*0.0001,10.8]}}));
 rows.push({id:'outside',name:'Coffee far',category:'Cafe',location:{coordinates:[107.7,10.8]}});
 const inside=rows.filter(row=>getDistanceKm(location,row.location)<=5);
 assert.equal(rankMapPlaces(inside,'coffee',Infinity,location).length,120);
 assert.equal(rankMapPlaces(inside,'coffee',30,location).length,30);
});
test('radius camera bounds include the full radar even without results',()=>{
 const location={latitude:10.8,longitude:106.7};
 for(const radius of [3000,5000,10000]) {
 const [[west,south],[east,north]]=radiusBounds(location,radius);
 assert.ok(west<location.longitude && east>location.longitude && south<location.latitude && north>location.latitude);
 for(const [lng,lat] of createRadiusFeature(location,radius).geometry.coordinates[0]) assert.ok(lng>=west && lng<=east && lat>=south && lat<=north);
 }
});
