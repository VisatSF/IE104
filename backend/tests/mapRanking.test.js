import test from 'node:test';
import assert from 'node:assert/strict';
import {rankMapPlaces, isNearbySearch} from '../../frontend/src/utils/mapRanking.js';
test('map returns ten relevant places in deterministic order without mutating source', () => {
 const rows=Array.from({length:20},(_,i)=>({id:String(i),name:`Quán cơm ${i}`,district:'Thủ Đức',category:'Nhà hàng',rating:4+i/100,reviewCount:i}));
 rows.push({id:'unrelated',name:'Pizza',district:'Quận 1',category:'Nhà hàng',rating:5});
 const result=rankMapPlaces(rows,'quán thủ đức',10);
 assert.equal(result.length,10);
 assert.ok(result.every(row=>row.district==='Thủ Đức'));
 assert.equal(result[0].id,'19');
 assert.equal(rows[0].id,'0');
 assert.deepEqual(rankMapPlaces(rows,'zzzzzzzz'),[]);
});
test('exact restaurant name outranks district matches and unrelated POIs', () => {
 const rows=[{id:'1',name:'Bệnh viện Thủ Đức',district:'Thủ Đức',rating:5}, {id:'2',name:'Bún bò',district:'Thủ Đức',rating:4}, {id:'3',name:'Thủ Đức',district:'Quận 1',rating:3}];
 assert.deepEqual(rankMapPlaces(rows,'quán thủ đức').map(p=>p.id),['3','2']);
 assert.equal(rankMapPlaces(rows,'bun bo')[0].id,'2');
});


test('nearby coffee keeps keyword, excludes unrelated food and selects thirty closest matches', () => {
 const location={latitude:10.8,longitude:106.7};
 const rows=Array.from({length:40},(_,i)=>({id:String(i),name:'Tiệm cà phê',district:'Thủ Đức',category:'Cafe',rating:4,location:{coordinates:[106.7+i*0.001,10.8]}}));
 rows.push({id:'noodles',name:'Mì trộn',category:'Quán ăn',location:{coordinates:[106.7,10.8]},rating:5});
 const result=rankMapPlaces(rows,'coffee gần đây',30,location);
 assert.equal(result.length,30);
 assert.equal(result[0].id,'0');
 assert.equal(result[29].id,'29');
 assert.ok(result.every(row=>row.id!=='noodles'));
 assert.equal(result[0].distanceKm,0);
 assert.equal(rows[0].distanceKm,undefined);
});


test('category queries do not favor Coffee prefixes over nearer cafes', () => {
 const loc={latitude:10.8,longitude:106.7};
 const rows=[
  {id:'far',name:'Coffee Huy Hoàng',category:'Nhà hàng',rating:5,location:{coordinates:[106.71,10.8]}},
  {id:'near',name:'Kochi Coffee',category:'Cafe',rating:4,location:{coordinates:[106.701,10.8]}},
  {id:'milk',name:'Trà sữa',category:'Trà sữa',rating:5,location:{coordinates:[106.7,10.8]}},
 ];
 for (const q of ['coffee gần đây','cà phê','cafe near me']) assert.deepEqual(rankMapPlaces(rows,q,30,loc).map(r=>r.id),['near','far']);
});
test('specific brand, district and typo constraints are preserved', () => {
 const rows=[{id:'1',name:'Kochi Coffee',district:'Thủ Đức',category:'Cafe'},{id:'2',name:'Kochi Coffee',district:'Quận 1',category:'Cafe'},{id:'3',name:'Coffee Huy Hoàng',district:'Thủ Đức',category:'Cafe'}];
 assert.deepEqual(rankMapPlaces(rows,'kochi coffee thu duc').map(r=>r.id),['1']);
 assert.deepEqual(rankMapPlaces(rows,'koci coffee thu duc').map(r=>r.id),['1']);
 assert.deepEqual(rankMapPlaces(rows,'coffee quan 1').map(r=>r.id),['2']);
 assert.deepEqual(rankMapPlaces(rows,'sushi thu duc'),[]);
});


test('typo fallback does not pad exact brand results with other brands', () => {
 const rows=[{id:'kochi',name:'Kochi Coffee',category:'Cafe'},{id:'mochi',name:'Mochi Coffee',category:'Cafe'}];
 assert.deepEqual(rankMapPlaces(rows,'kochi coffee').map(p=>p.id),['kochi']);
 assert.equal(rankMapPlaces(rows,'koci coffee')[0].id,'kochi');
});

test('nearest food request ranks distance rather than matching Gan and Nhat in airport restaurant names', () => {
 const loc = {latitude:10.8,longitude:106.7};
 const rows = [
  {id:'airport',name:'NHÀ HÀNG ỚT ĐỎ (Nhà hàng Gần Sân Bay Tân Sơn Nhất)',category:'quán ăn',location:{coordinates:[106.55,10.8]}},
  {id:'near',name:'Cơm nhà',category:'quán ăn',location:{coordinates:[106.701,10.8]}},
  {id:'cafe',name:'Cà phê',category:'Cafe',location:{coordinates:[106.7,10.8]}},
 ];
 for (const query of ['quán ăn gần nhất','quan an gan nhat','tìm quán ăn gần nhất']) {
  assert.equal(isNearbySearch(query), true);
  assert.deepEqual(rankMapPlaces(rows,query,30,loc).map(row=>row.id), ['near','airport']);
 }
 assert.equal(isNearbySearch('nhà hàng gần sân bay Tân Sơn Nhất'), false);
});
