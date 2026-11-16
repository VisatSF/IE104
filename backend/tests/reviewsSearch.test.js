import test from 'node:test';
import assert from 'node:assert/strict';
import { fuzzyMatch, levenshtein } from '../utils/fuzzySearch.js';
import { fuzzyMatch as mapMatch } from '../../frontend/src/utils/fuzzySearch.js';
import { rankReviews } from '../../frontend/src/utils/feedPreferences.js';
import Post from '../models/Post.js';
import Restaurant from '../models/Restaurant.js';
import { createPost } from '../controllers/postController.js';

test('Search and Maps agree on Vietnamese, typos, short names and nonmatches', () => {
  for (const [name, query, expected] of [
    ['Bún bò Huế','bun bo hue',true], ['Pizza Hut','piza hut',true],
    ['Nhà hàng Đỏ','nha hang do',true], ['BROS KOREA 1980s','korea',true],
    ['Pizza Hut','sushi',false], ['Bún bò','ba',false], ['Pizza Hut','!!!',false]
  ]) {
    assert.equal(fuzzyMatch(name, query), expected, query);
    assert.equal(mapMatch(name, query), expected, query);
  }
  assert.equal(levenshtein('kitten','sitting'),3);
});

test('recommendations prioritize relevant restaurants and shuffle cold-start reviews without loss', () => {
  const posts = [{id:'a',place:{id:'r1'}},{id:'b',place:null},{id:'c',place:{id:'r2'}}];
  const values = [0.9,0.1,0.5];
  let i=0;
  assert.deepEqual(rankReviews(posts,[],()=>values[i++]).map(p=>p.id),['b','c','a']);
  assert.equal(rankReviews(posts,['r2'],()=>0.5)[0].id,'c');
  assert.deepEqual(posts.map(p=>p.id),['a','b','c']);
});

test('review schema accepts ten images and rejects eleven', () => {
  const data={author:'507f1f77bcf86cd799439011',content:'Review',images:Array(10).fill('https://example.com/photo.jpg')};
  assert.equal(new Post(data).validateSync(),undefined);
  assert.ok(new Post({...data,images:[...data.images,'extra']}).validateSync().errors.images);
});

test('invalid restaurant tag and excess images are rejected before uploading', async t => {
  t.mock.method(Restaurant,'exists',async()=>null);
  for (const body of [{content:'Review',restaurantId:'bad'},{content:'Review',restaurantId:'507f1f77bcf86cd799439011'}]) {
    let status;
    await createPost({body,files:[]},{status(code){status=code;return this},json(){}});
    assert.equal(status,400);
  }
  let status;
  await createPost({body:{content:'Review'},files:Array(11).fill({})},{status(code){status=code;return this},json(){}});
  assert.equal(status,400);
});
