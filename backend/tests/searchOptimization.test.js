import test from "node:test";
import assert from "node:assert/strict";
import {createFuzzyMatcher,typoDistance} from "../utils/fuzzySearch.js";
import {createFuzzyMatcher as clientMatcher} from "../../frontend/src/utils/fuzzySearch.js";
import {rankMapPlaces} from "../../frontend/src/utils/mapRanking.js";
import {createInflightReads} from "../../frontend/src/utils/inflight.js";
test("transposed letters and synonyms are understood on server and client",()=>{
 for(const [query,text,want] of [["cofefe","Kochi Coffee",true],["pizaz","Pizza Hut",true],["coffee","Tiệm cà phê",true],["milk tea","Trà sữa",true],["koci thu duc","Kochi Coffee Thủ Đức",true],["sushi","Kochi Coffee",false],["pizaz quan 1","Pizza Hut Quận 2",false]]) {
  assert.equal(createFuzzyMatcher(query)(text),want,query);
  assert.equal(clientMatcher(query)(text),want,query);
 }
 assert.equal(typoDistance("coffee","cofefe",1),1);
});
test("map recovers swapped brand letters without relaxing explicit district",()=>{
 const rows=[{id:"a",name:"Kochi Coffee",category:"Cafe",district:"Quận 1"},{id:"b",name:"Kochi Coffee",category:"Cafe",district:"Quận 2"},{id:"c",name:"Mochi Coffee",category:"Cafe",district:"Quận 1"}];
 assert.deepEqual(rankMapPlaces(rows,"kohci coffee quan 1").map(p=>p.id),["a"]);
 assert.deepEqual(rankMapPlaces(rows,"kochi coffee quan 1").map(p=>p.id),["a"]);
});
test("concurrent reads share work, but resolved data is never reused as a stale cache",async()=>{
 const read=createInflightReads(); let calls=0;
 const load=async()=>++calls;
 const [a,b]=await Promise.all([read("user-a:places",load),read("user-a:places",load)]);
 assert.equal(a,1);assert.equal(b,1);assert.equal(calls,1);
 await read("user-a:places",load);assert.equal(calls,2);
 await Promise.all([read("user-a:places",load),read("user-b:places",load)]);assert.equal(calls,4);
 await assert.rejects(read("failure",()=>{throw Error("offline")}));
 assert.equal(await read("failure",()=>"recovered"),"recovered");
});
