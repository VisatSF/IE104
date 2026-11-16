import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestTags, tagNameKey} from '../../frontend/src/utils/tagSuggestions.js';
test('tag suggestions update from first letter, ignore @, spaces and accents, and only match names', () => {
  const index = [
    {_id:'unrelated-id',name:'BROS KOREA 1980s',district:'Quận 1'},
    {_id:'BrosKoerea',name:'Pizza',district:'BrosKoerea'},
    {_id:'3',name:'Bún bò',district:'Quận 3'},
  ].map(row=>({...row,searchName:tagNameKey(row.name)}));
  assert.equal(suggestTags(index,'@B').length,2);
  assert.equal(suggestTags(index,'@Br')[0].name,'BROS KOREA 1980s');
  assert.equal(suggestTags(index,'@BrosKorea')[0].name,'BROS KOREA 1980s');
  assert.equal(suggestTags(index,'@bun')[0].name,'Bún bò');
  assert.equal(suggestTags(index,'@BrosKoerea').length,0);
  assert.equal(suggestTags(index,'@').length,0);
  assert.equal(suggestTags(index,'unrelated-id').length,0);
});
