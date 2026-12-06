import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import Restaurant from '../models/Restaurant.js';
import Post from '../models/Post.js';
import ReviewInteraction from '../models/ReviewInteraction.js';
import {getPublicProfile} from '../controllers/userController.js';
const response = () => ({code:200, body:null,status(code){this.code=code;return this},json(body){this.body=body;return this}});
test('public profile exposes only allowed basic fields and counts without username', async t => {
  t.mock.method(User,'findById',()=>({select(fields){assert.equal(fields,'fullName avatar coverImage bio createdAt favoriteRestaurants favoritePosts');return this},lean:async()=>({_id:'507f1f77bcf86cd799439011',username:'khoa',fullName:'Khoa',avatar:'photo',coverImage:'cover',bio:'Hello',createdAt:'2026-01-01',email:'private@example.com',password:'secret',role:'admin',favoriteRestaurants:['r1'],favoritePosts:['private']})}));
  t.mock.method(Restaurant,'countDocuments',async()=>1);
  t.mock.method(Post,'countDocuments',async()=>1);
  t.mock.method(ReviewInteraction,'countDocuments',async()=>2);
  const res=response(); await getPublicProfile({params:{id:'507f1f77bcf86cd799439011'}},res);
  assert.equal(res.code,200);
  assert.deepEqual(Object.keys(res.body.user).sort(),['_id','avatar','bio','coverImage','createdAt','favoriteRestaurantsCount','fullName','savedPostsCount']);
  assert.equal(res.body.user.favoriteRestaurantsCount,1);
  assert.equal(res.body.user.savedPostsCount,3);
});
test('invalid and missing profiles return meaningful status', async t => {
  const invalid=response(); await getPublicProfile({params:{id:'bad'}},invalid);assert.equal(invalid.code,400);
  t.mock.method(User,'findById',()=>({select(){return this},lean:async()=>null}));
  const missing=response(); await getPublicProfile({params:{id:'507f1f77bcf86cd799439011'}},missing);assert.equal(missing.code,404);
});
