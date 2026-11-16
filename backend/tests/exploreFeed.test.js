process.env.NODE_ENV = 'test';
import ReviewInteraction from "../models/ReviewInteraction.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import {shuffledIndices,reviewReference,photoReviewOrder} from '../utils/feedOrder.js';
import {getExploreFeed} from '../controllers/exploreController.js';
import Post from '../models/Post.js';
import Restaurant from '../models/Restaurant.js';
test('shuffle visits every review exactly once, including many reviews of the same restaurant',()=>{
 const order=shuffledIndices(100,()=>0.25);
 assert.equal(new Set(order).size,100);
 assert.notDeepEqual(Array.from(order),Array.from({length:100},(_,i)=>i));
 assert.deepEqual(reviewReference([{id:'a',end:40},{id:'b',end:100}],39),{id:'a',index:39});
 assert.deepEqual(reviewReference([{id:'a',end:40},{id:'b',end:100}],40),{id:'b',index:0});
});
test('feed prepends user posts then serves twenty random photo reviews without text-only reviews',async t=>{
 t.mock.method(ReviewInteraction,'find',()=>({populate(){return this},lean:async()=>[]}));
 const native=Array.from({length:3},(_,i)=>({_id:'post'+i,content:'Native'}));
 t.mock.method(Post,'find',query=>({select(){return this},sort(){return this},populate(){return this},lean:async()=> query ? native.filter(p=>query._id.$in.includes(p._id)) : native}));
 t.mock.method(Restaurant,'aggregate',async pipeline=>pipeline[0].$match._id
   ? [{_id:'000000000000000000000001',name:'A',selectedReviews:pipeline[1].$project.selectedReviews.$map.input.$switch.branches[0].then.map(index=>({index,review:{content:'Review '+index,images:['img'+index]}}))}]
   : [{_id:'000000000000000000000001',count:40,photoIndices:Array.from({length:25},(_,i)=>i)}]);
 t.mock.method(Restaurant,'find',()=>({select(){return this},lean:async()=>[{_id:'000000000000000000000001',name:'A',reviews:Array.from({length:40},(_,i)=>({content:'Review '+i,images:i<25?['img'+i]:[]}))}]}));
 let session;const seen=new Set();
 for(const [page,count] of [[1,23],[2,5],[3,0]]) {
 let body;
 await getExploreFeed({query:{page,session}},{json(value){body=value},status(code){throw Error(String(code))}});
 session=body.session;assert.equal(body.posts.length,count);
 if(page===1) assert.deepEqual(body.posts.slice(0,3).map(p=>p._id),native.map(p=>p._id));
 for(const post of body.posts) {
   assert.ok(!seen.has(post._id));
   if(post.source === "restaurant-review") {
     const ordinal=Number(post._id.split(":").at(-1));
     assert.ok(ordinal<25,"text-only review must never enter this feed");
     assert.ok(post.images.length>0);
   }
   seen.add(post._id);
 }
 assert.equal(body.hasMore,page<2);
 }
 assert.equal(seen.size,28);
});

test('only photo reviews enter the random pool, keeping original IDs',()=>{
 const rows=[{count:4,photoIndices:[1,3]},{count:3,photoIndices:[0]}];
 const order=Array.from(photoReviewOrder(rows,()=>0.25));
 assert.deepEqual([...order].sort((a,b)=>a-b),[1,3,4]);
 assert.equal(new Set(order).size,3);
 assert.notDeepEqual(order,[1,3,4]);
 assert.deepEqual(Array.from(photoReviewOrder([])),[]);
 assert.deepEqual(Array.from(photoReviewOrder([{count:20,photoIndices:[]}])),[]);
});
