import {rankMapPlaces} from "../../frontend/src/utils/mapRanking.js";
import test from "node:test";
import assert from "node:assert/strict";
import {parseMapNeeds,extractReviewSignals} from "../utils/reviewSearch.js";
import {parseMapNeeds as clientParse} from "../../frontend/src/utils/reviewSearch.js";
import {rankReviewMatches} from "../../frontend/src/utils/hybridMapSearch.js";
import {getMapReviewSignals} from "../controllers/mapSignalsController.js";
import Restaurant from "../models/Restaurant.js";
import Post from "../models/Post.js";
test("query separates context and area and does not invent price/opening-hours filters",()=>{
 const query="quán cà phê yên tĩnh có ổ cắm mở xuyên đêm ở q1";
 const parsed=parseMapNeeds(query);
 assert.deepEqual(parsed.attributes,["quiet","outlets"]);
 assert.equal(parsed.core,"quan ca phe o q1");
 assert.equal(parsed.unsupported.length,1);
 assert.deepEqual(parsed,clientParse(query));
 assert.equal(parseMapNeeds("quán ăn dưới 100k").unsupported.length,1);
 assert.deepEqual(parseMapNeeds("cafe không có ổ cắm").attributes,[]);
});
test("review evidence preserves source and rejects negative and hypothetical amenity mentions",()=>{
 assert.deepEqual(extractReviewSignals([{content:"Không có ổ cắm. Không yên tĩnh. Mong có ổ cắm."}]),{});
 const signals=extractReviewSignals([{reviewer_name:"Lan",content:"Không gian yên tĩnh. Có ổ cắm cạnh bàn."}]);
 assert.equal(signals.quiet.author,"Lan");
 assert.equal(signals.outlets.text,"Có ổ cắm cạnh bàn");
});
test("hybrid results require all requested evidence and do not cap radius results",()=>{
 const places=Array.from({length:40},(_,i)=>({id:String(i),rating:4.5,reviewCount:100,distanceKm:i/10}));
 const profiles=places.map(p=>({id:p.id,signals:{quiet:{text:"Yên tĩnh"},outlets:{text:"Có ổ cắm"}}}));
 profiles[0].signals={quiet:{text:"Yên tĩnh"}};
 const result=rankReviewMatches(places,profiles,["quiet","outlets"],{},Infinity);
 assert.equal(result.length,39);assert.equal(result[0].id,"1");assert.equal(result[0].reviewEvidence.length,2);
 assert.equal(rankReviewMatches(places,profiles,["quiet"],null,30).length,30);
});
test("signals API includes both imported and native reviews without exposing user or review images",async t=>{
 t.mock.method(Restaurant,"find",()=>({select(){return this},lean:async()=>[{_id:"r1",reviews:[{reviewer_name:"Lan",content:"Yên tĩnh",images:["private"]}]}]}));
 t.mock.method(Post,"find",()=>({select(){return this},lean:async()=>[{restaurant:"r2",content:"Có ổ cắm"}]}));
 let body;await getMapReviewSignals({}, {set(){},json(value){body=value},status(code){throw Error(String(code))}});
 assert.equal(body.profiles.length,2);
 assert.equal(body.profiles[1].signals.outlets.text,"Có ổ cắm");
 assert.ok(!JSON.stringify(body).includes("private"));
});

test("cheap product reviews do not turn a clearly named advertising business into a food result",()=>{
 const rows=[{id:"sign",name:"Bảng hiệu quảng cáo Phạm Gia",category:"Nhà hàng",rating:5}];
 assert.deepEqual(rankMapPlaces(rows,"quán ăn"),[]);
 assert.equal(rankMapPlaces(rows,"Bảng hiệu quảng cáo Phạm Gia")[0].id,"sign");
});
