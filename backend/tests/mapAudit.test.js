import test from 'node:test';
import assert from 'node:assert/strict';
import {formatMapPlaces,getFoodType} from '../../frontend/src/utils/mapHelper.js';
import {mapSearchTerm,isNearbySearch,rankMapPlaces} from '../../frontend/src/utils/mapRanking.js';
test('map category labels agree with filter choices',()=>{
 assert.equal(getFoodType('Tiệm bánh kem'),'Đồ ngọt');
 assert.equal(getFoodType('Cà phê'),'Nước uống');
 assert.equal(getFoodType('Bún bò'),'Đồ ăn');
});
test('invalid coordinates cannot reach the map renderer',()=>{
 const make=coordinates=>({name:'Cafe',location:{coordinates}});
 assert.equal(formatMapPlaces([make([106,10]),make([181,10]),make([106,91]),make([null,10]),make(['',10]),make(['106','10'])]).length,2);
});
test('nearby aliases preserve the actual food keyword',()=>{
 for(const query of ['coffee gần đây','cafe gần tôi','cà phê quanh đây','coffee near me']) {
  assert.equal(isNearbySearch(query),true);
  assert.equal(mapSearchTerm(query),'coffee');
 }
});
test('missing location never fabricates distance',()=>{
 const rows=[{id:'1',name:'Coffee',category:'Cafe',location:{coordinates:[106,10]}}];
 assert.equal(rankMapPlaces(rows,'coffee gần đây')[0].distanceKm,null);
});
