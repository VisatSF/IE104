import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import ReviewInteraction from "../models/ReviewInteraction.js";
import Restaurant from "../models/Restaurant.js";
import Post from "../models/Post.js";
import {importedAction,attachInteractions,getActivity} from "../controllers/reviewInteractionController.js";
const id="imported:6aad641d6bc1f690305d9657:0";
const chain=value=>({populate(){return this},sort(){return this},lean:async()=>value});
function response(){return {code:200,status(code){this.code=code;return this},json(body){this.body=body}}}
test("rejects malformed review IDs and empty comments before writing",async()=>{
 for(const [reviewId,field,content,code] of [["imported:bad:0","likes","",400],[id,"comments","   ",400]]) {
 const res=response();await importedAction({params:{id:reviewId},body:{content}},res,field);assert.equal(res.code,code);
 }
});
test("first interaction preserves original review and atomically toggles membership",async t=>{
 const uid=new mongoose.Types.ObjectId(); const snapshot={_id:id,author:{fullName:"Original"},images:["one","two"],content:"Exact text"};
 t.mock.method(ReviewInteraction,"exists",async()=>false);
 t.mock.method(Restaurant,"findById",()=>({select(){return this},lean:async()=>({_id:"6aad641d6bc1f690305d9657",name:"Cafe",reviews:[{reviewer_name:"Original",images:snapshot.images,content:snapshot.content}]})}));
 let inserted,update;
 t.mock.method(ReviewInteraction,"updateOne",async(query,value)=>{inserted=value.$setOnInsert});
 t.mock.method(ReviewInteraction,"findByIdAndUpdate",(key,value)=>{assert.equal(key,id);update=value;return chain(inserted ? {likes:[uid],saves:[],comments:[]} : null)});
 const res=response();await importedAction({params:{id},user:{_id:uid}},res,"likes");
 assert.deepEqual(inserted.snapshot.images,snapshot.images);assert.equal(inserted.snapshot.content,snapshot.content);assert.equal(inserted.snapshot.author.fullName,"Original");
 assert.ok(update[0].$set.likes.$cond);assert.equal(res.body.likesCount,1);assert.equal(res.body.isLiked,true);
});
test("feed restores stored counts and populated comments without changing original content",async t=>{
 const comment={_id:"c",user:{_id:"u",fullName:"User"},content:"Reply"};
 t.mock.method(ReviewInteraction,"find",()=>chain([{_id:id,likes:["u"],saves:["u"],comments:[comment]}]));
 const posts=await attachInteractions([{_id:id,content:"Original",images:["img"]},{_id:"native"}]);
 assert.equal(posts[0].likes.length,1);assert.equal(posts[0].saves.length,1);assert.deepEqual(posts[0].comments,[comment]);assert.equal(posts[0].content,"Original");assert.equal(posts[1]._id,"native");
});
test("liked and saved activity includes both native posts and original review snapshots",async t=>{
 for(const kind of ["liked","saved"]) {
 const field=kind==="liked"?"likes":"saves";
 const nativeMock=t.mock.method(Post,"find",query=>{assert.deepEqual(query,{[field]:"u"});return chain([{_id:"native"}])});
 const importedMock=t.mock.method(ReviewInteraction,"find",query=>{assert.deepEqual(query,{[field]:"u"});return chain([{snapshot:{_id:id,content:"Original"},likes:["u"],saves:["u"],comments:[]}])});
 const res=response();await getActivity({query:{kind},user:{_id:"u"}},res);
 assert.deepEqual(res.body.posts.map(p=>p._id),["native",id]);nativeMock.mock.restore();importedMock.mock.restore();
 }
});

test("existing interactions toggle with one update and no existence or source read", async t => {
 const uid = new mongoose.Types.ObjectId();
 t.mock.method(ReviewInteraction, "exists", () => { throw new Error("unnecessary existence read") });
 t.mock.method(Restaurant, "findById", () => { throw new Error("unnecessary source read") });
 let calls = 0;
 t.mock.method(ReviewInteraction, "findByIdAndUpdate", () => { calls++; return chain({likes:[],saves:[uid],comments:[]}) });
 const res = response();
 await importedAction({params:{id},user:{_id:uid}}, res, "saves");
 assert.equal(res.code, 200);
 assert.equal(res.body.isFavorited, true);
 assert.equal(calls, 1);
});
