import {readFileSync} from "node:fs";
import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
import {normalizeSearch,levenshtein,createFuzzyMatcher} from "../utils/fuzzySearch.js";
const data=JSON.parse(readFileSync(new URL("../../Reviews.Review_Final_fixed.json",import.meta.url),"utf8").replace(/^\uFEFF/,""));
const rows=Array.isArray(data)?data: data.restaurants;
const texts=rows.map(r=>`${r.name} ${r.category} ${r.district}`);
function before(text,query){
 const source=normalizeSearch(text),search=normalizeSearch(query);
 if(source.includes(search)) return true;
 const words=source.split(/[^\p{L}\p{N}]+/u).filter(Boolean),tokens=search.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 return tokens.length>0 && tokens.every(token=>{const max=token.length<4?0:token.length<8?1:2;return words.some(word=>word.includes(token)||levenshtein(word,token,max)<=max)});
}
const queries=["kochi coffee","thu duc","bun bo hue","pizza","koci coffee","cofefe"];
const measurements=[];
for(const query of queries){
 let start=performance.now();const old=texts.map((t,i)=>before(t,query)?i:-1).filter(i=>i>=0);const oldMs=performance.now()-start;
 const matches=createFuzzyMatcher(query);start=performance.now();const next=texts.map((t,i)=>matches(t)?i:-1).filter(i=>i>=0);const newMs=performance.now()-start;
 const ids=new Set(next);assert.ok(old.every(i=>ids.has(i)),"existing result lost: "+query);
 measurements.push({query,beforeMs:+oldMs.toFixed(1),afterMs:+newMs.toFixed(1),beforeCount:old.length,afterCount:next.length});
}
console.log(JSON.stringify({records:rows.length,measurements},null,2));
