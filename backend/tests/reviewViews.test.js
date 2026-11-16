import test from 'node:test';
import assert from 'node:assert/strict';
import {importedReviewPost,postRestaurantReview} from '../utils/reviewViews.js';
import Restaurant from '../models/Restaurant.js';
import Post from '../models/Post.js';
import {getRestaurantById} from '../controllers/restaurantController.js';
import {getRestaurantReviewFeed} from '../controllers/postController.js';

test('original review content, all images, name and restaurant survive Explore projection',()=>{
 const restaurant={_id:'abc',name:'Quán A',district:'Thủ Đức',category:'Cafe'};
 const review={reviewer_name:'Draco',content:'Nội dung\n  nguyên bản!',images:Array.from({length:12},(_,i)=>`image-${i}`),rating:'3 sao',relative_time:'một tháng trước'};
 const projected=importedReviewPost(restaurant,review,7);
 assert.equal(projected.content,review.content);assert.deepEqual(projected.images,review.images);
 assert.equal(projected.author.fullName,'Draco');assert.equal(projected.author._id,undefined);
 assert.equal(projected.restaurant._id,'abc');assert.equal(projected._id,'imported:abc:7');
 assert.equal(projected.relative_time,review.relative_time);
});
test('restaurant reads linked posts without persisting a second copy',async t=>{
 const original={reviewer_name:'Original',content:'Old',images:['old']};
 const post={_id:'p1',author:{_id:'u1',fullName:'Khoa'},content:'New\nreview',images:['one','two'],rating:5,createdAt:new Date('2026-11-12')};
 t.mock.method(Restaurant,'findById',()=>({lean:async()=>({_id:'r1',reviews:[original]})}));
 t.mock.method(Post,'find',query=>{assert.equal(query.restaurant,'r1');return {select(){return this},sort(){return this},populate(){return this},lean:async()=>[post]}});
 let body;await getRestaurantById({params:{id:'r1'}},{json(value){body=value},status(){throw Error('unexpected')}});
 assert.equal(body.restaurant.reviews.length,2);assert.deepEqual(body.restaurant.reviews[1],original);
 assert.deepEqual(body.restaurant.reviews[0],postRestaurantReview(post));
 assert.equal(body.restaurant.reviews[0].content,post.content);assert.deepEqual(body.restaurant.reviews[0].images,post.images);
});
test('Explore paginates all source reviews and rejects invalid page',async t=>{
 t.mock.method(Restaurant,'aggregate',async pipeline=>{
 assert.ok(pipeline.some(stage=>stage.$skip===20));
 const sortIndex = pipeline.findIndex(stage=>stage.$sort);
 assert.equal(pipeline[sortIndex-1].$project.reviews,undefined, 'sort must not carry heavy review arrays');
 assert.ok(pipeline.findIndex(stage=>stage.$lookup)>sortIndex, 'load review bodies only after sorting lightweight IDs');
 return Array.from({length:21},(_,i)=>({_id:'r1',name:'A',reviewIndex:20+i,reviews:{content:String(i),images:[]}}));
 });
 let body;await getRestaurantReviewFeed({query:{page:'2'}},{json(value){body=value},status(){throw Error('unexpected')}});
 assert.equal(body.posts.length,20);assert.equal(body.hasMore,true);assert.equal(body.posts[0]._id,'imported:r1:20');
 let status;await getRestaurantReviewFeed({query:{page:'bad'}},{status(code){status=code;return this},json(){}});assert.equal(status,400);
});
