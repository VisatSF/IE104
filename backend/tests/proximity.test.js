import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProximity} from '../../frontend/src/utils/proximity.js';
import {parseProximity as serverParse} from '../utils/proximity.js';
import {parseMapNeeds} from '../../frontend/src/utils/reviewSearch.js';
import {placesInRadius} from '../../frontend/src/utils/spatialSearch.js';
import {rankMapPlaces} from '../../frontend/src/utils/mapRanking.js';

test('distance variants retain food terms and convert units consistently', () => {
 for (const [query, radius] of [
 ['quán ăn cách đây 3km',3], ['quán ăn trong bán kính 3 km',3],
 ['quán ăn trong vòng 500m',0.5], ['quán ăn trong phạm vi 1,5 km',1.5],
 ['quán ăn cách mình khoảng 2.5km',2.5], ['quán ăn within 800 meters',0.8],
 ]) {
  const parsed=parseProximity(query);
  assert.equal(parsed.core,'quan an');assert.equal(parsed.radiusKm,radius);
  assert.deepEqual(serverParse(query),parsed);
 }
 for (const query of ['quán ăn gần mình','quán ăn quanh đây','quán ăn xung quanh tôi','quán ăn gần nhất với tôi']) {
  assert.equal(parseProximity(query).core,'quan an');assert.equal(parseProximity(query).nearby,true);
 }
});
test('named places and numeric brands are not distance filters', () => {
 for (const query of ['Phở 24','Coffee 3km','Gần sân bay Tân Sơn Nhất','Quán Ốc Nhất']) {
  assert.equal(parseProximity(query).radiusKm,null);
  assert.equal(parseProximity(query).nearby,false);
 }
 assert.equal(parseProximity('quán ăn trong vòng 0km').invalidRadius,true);
 assert.equal(parseProximity('quán ăn trong vòng 101km').invalidRadius,true);
});
test('radius, food type and review attributes compose without returning far restaurants', () => {
 const needs=parseMapNeeds('quán ăn yên tĩnh cách đây 3km');
 assert.deepEqual(needs.attributes,['quiet']);
 const location={latitude:10.8,longitude:106.7};
 const rows=[
 {id:'near',name:'Cơm nhà',category:'quán ăn',location:{coordinates:[106.701,10.8]}},
 {id:'far',name:'Quán ăn xa',category:'quán ăn',location:{coordinates:[106.8,10.8]}},
 {id:'coffee',name:'Cafe',category:'Cafe',location:{coordinates:[106.7,10.8]}},
 ];
 const result=rankMapPlaces(placesInRadius(rows,location,needs.proximity.radiusKm),needs.core,Infinity,location);
 assert.deepEqual(result.map(row=>row.id),['near']);
 assert.equal(placesInRadius(rows,null,3).length,0);
});

test('spatial grammar composes across arbitrary businesses and word orders', () => {
 const location={latitude:10.8,longitude:106.7};
 for (const business of ['quán nhậu','nhà sách','tạp hóa','shop đồ hiệu','tiệm bánh','quán phở']) {
  const rows=[
   {id:'near',name:business+' A',category:business,location:{coordinates:[106.701,10.8]}},
   {id:'far',name:business+' B',category:business,location:{coordinates:[106.8,10.8]}},
   {id:'unrelated',name:'Khác',category:'Khác',location:{coordinates:[106.701,10.8]}},
  ];
  for (const spatial of ['cách 3km','cách đây 3 km','trong 3km','trong bán kính 3km','cách mình khoảng 3000m','không xa hơn 3 km','tối đa 3km']) {
   for (const query of [business+' '+spatial, spatial+' '+business, 'tìm giúp mình '+business+' '+spatial+' nhé']) {
    const needs=parseMapNeeds(query);
    assert.equal(needs.proximity.radiusKm,3,query);
    assert.deepEqual(serverParse(query),parseProximity(query));
    const found=rankMapPlaces(placesInRadius(rows,location,needs.proximity.radiusKm),needs.core,Infinity,location);
    assert.deepEqual(found.map(row=>row.id),['near'],query);
   }
  }
 }
});
