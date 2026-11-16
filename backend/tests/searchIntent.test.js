import test from "node:test";
import assert from "node:assert/strict";
import {searchIntent,classifyFoodType} from "../utils/searchIntent.js";
import {searchIntent as clientIntent} from "../../frontend/src/utils/searchIntent.js";
import {rankMapPlaces} from "../../frontend/src/utils/mapRanking.js";
const rows=[
 {id:"food",name:"Bún bò Huế",category:"quán ăn",district:"Thủ Đức",rating:4},
 {id:"bread",name:"Bánh mì Minh",category:"bánh mì",district:"Thủ Đức",rating:4},
 {id:"an",name:"Chị An",category:"quán chè",district:"Thủ Đức",rating:5},
 {id:"bakery",name:"Bakery Hồng Ân",category:"bakery",district:"Thủ Đức",rating:5},
 {id:"coffee",name:"Kochi Coffee",category:"quán cafe",district:"Quận 1",rating:5},
 {id:"other",name:"Bún bò Huế",category:"quán ăn",district:"Quận 1",rating:4},
];
test("food intent does not retrieve a person named An or unrelated desserts",()=>{
 for(const q of ["quán ăn","quan an","tìm quán ăn gần đây","nhà hàng","đồ ăn"]) {
 assert.deepEqual(new Set(rankMapPlaces(rows,q).map(p=>p.id)),new Set(["food","bread","other"]),q);
 assert.deepEqual(searchIntent(q),clientIntent(q));
 }
 assert.deepEqual(new Set(rankMapPlaces(rows,"quán ăn ở thủ đức").map(p=>p.id)),new Set(["food","bread"]));
 assert.deepEqual(rankMapPlaces(rows,"quán ăn bún bò thủ đức").map(p=>p.id),["food"]);
});
test("specific names survive and explicit conflicting filters are not overridden",()=>{
 assert.deepEqual(rankMapPlaces(rows,"Chị An").map(p=>p.id),["an"]);
 assert.deepEqual(rankMapPlaces(rows.filter(p=>classifyFoodType(p.category)==="Đồ ngọt"),"quán ăn"),[]);
 assert.deepEqual(rankMapPlaces(rows,"quán nước").map(p=>p.id),["coffee"]);
 assert.equal(classifyFoodType("restaurant"),"Đồ ăn");
 assert.equal(classifyFoodType("bánh mì"),"Đồ ăn");
 assert.equal(classifyFoodType("bánh kem"),"Đồ ngọt");
});

test("location connectors work without deleting words inside restaurant names",()=>{
 assert.deepEqual(rankMapPlaces(rows,"cà phê ở quận 1").map(p=>p.id),["coffee"]);
 assert.deepEqual(rankMapPlaces(rows,"bún bò tại thủ đức").map(p=>p.id),["food"]);
 assert.deepEqual(searchIntent("cà phê ở quận 1"),clientIntent("cà phê ở quận 1"));
});
test("typo in a food request keeps nearest-first category ranking, exact brand is preserved",()=>{
 const location={latitude:10.8,longitude:106.7};
 const cafes=[
 {id:"far",name:"Coffee House",category:"Cafe",location:{coordinates:[106.72,10.8]}},
 {id:"near",name:"Tiệm Mây",category:"Cafe",location:{coordinates:[106.701,10.8]}},
 ];
 for(const q of ["coffee gần đây","cofefe gần đây","cofee gần đây"]) assert.deepEqual(rankMapPlaces(cafes,q,30,location).map(p=>p.id),["near","far"],q);
 cafes.push({id:"brand",name:"Cofefe",category:"Nhà hàng",location:{coordinates:[106.73,10.8]}});
 assert.deepEqual(rankMapPlaces(cafes,"Cofefe",30,location).map(p=>p.id),["brand"]);
});

test("mislabeled public institutions do not enter broad food results, exact lookup stays available",()=>{
 const institution={id:"institution",name:"VNUHCM Student Cultural House",category:"nhà hàng"};
 assert.ok(!rankMapPlaces([...rows,institution],"quán ăn").some(p=>p.id==="institution"));
 assert.deepEqual(rankMapPlaces([institution],institution.name).map(p=>p.id),["institution"]);
});
