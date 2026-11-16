import test from 'node:test';
import assert from 'node:assert/strict';
import { pagination, pageCount } from '../utils/pagination.js';
test('default and all return every match without skipping', () => {
 for (const limit of [undefined, 'all', '0', 0]) assert.deepEqual(pagination({limit,page:3}), {limit:0,page:1,skip:0});
});
test('explicit pagination has no old cap and preserves offsets', () => {
 assert.deepEqual(pagination({limit:'6791',page:'2'}),{limit:6791,page:2,skip:6791});
 assert.deepEqual(pagination({limit:'12',page:'3'}),{limit:12,page:3,skip:24});
});
test('bad pagination rejected', () => {
 for(const limit of ['bad','',-1,1.5,{},[],Infinity]) assert.throws(()=>pagination({limit}),{status:400});
 assert.throws(()=>pagination({limit:12,page:0}),{status:400});
});
test('metadata remains finite for all and empty results', () => {
 assert.equal(pageCount(6791,0),1);assert.equal(pageCount(0,0),0);assert.equal(pageCount(25,12),3);
});
