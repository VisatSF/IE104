import test from 'node:test';
import assert from 'node:assert/strict';
import Restaurant from '../models/Restaurant.js';
import {getFeaturedRestaurants} from '../controllers/restaurantController.js';
test('featured paginates 12 items with stable sorting and metadata', async t => {
 const records = Array.from({length:29}, (_,i)=>({_id:String(i)}));
 t.mock.method(Restaurant,'countDocuments',async()=>29);
 t.mock.method(Restaurant,'find',()=>{
  let offset=0, size;
  const query={select(){return this},sort(order){assert.equal(order._id,-1);return this},skip(n){offset=n;return this},limit(n){size=n;assert.equal(n,12);return this},lean(){return Promise.resolve(records.slice(offset,offset+size))}};
  return query;
 });
 for(const [page,count,first] of [[1,12,'0'],[2,12,'12'],[3,5,'24'],[4,0,undefined]]) {
  let body;
  await getFeaturedRestaurants({query:{page:String(page),limit:'all'}},{json(value){body=value},status(){throw Error('unexpected error')}});
  assert.equal(body.count,count);assert.equal(body.total,29);assert.equal(body.pages,3);assert.equal(body.restaurants[0]?._id,first);
 }
});
test('featured rejects invalid page before database access', async()=>{
 let code;
 await getFeaturedRestaurants({query:{page:'bad'}},{status(value){code=value;return this},json(){}});
 assert.equal(code,400);
});
