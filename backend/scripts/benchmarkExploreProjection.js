import 'dotenv/config';
import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.js';
import {fetchSelectedReviews} from '../controllers/exploreController.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
try {
 await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,serverSelectionTimeoutMS:8000});
 const sample=await Restaurant.find({'reviews.images.0':{$exists:true}}).select('_id').limit(20).lean();
 const refs=sample.map(r=>({id:String(r._id),index:0}));
 assert.ok(refs.length > 0);
 let start=performance.now();
 const before=await Restaurant.find({_id:{$in:refs.map(r=>r.id)}}).select('name district category reviews').lean();
 const beforeMs=Math.round(performance.now()-start);
 start=performance.now();
 const after=await fetchSelectedReviews(refs);
 assert.equal(after.length, refs.length);
 for(const row of after) for(const item of row.selectedReviews) assert.deepEqual(item.review,before.find(r=>String(r._id)===String(row._id)).reviews[item.index]);
 console.log(JSON.stringify({reviews:refs.length,beforeMs,afterMs:Math.round(performance.now()-start),beforeBytes:Buffer.byteLength(JSON.stringify(before)),afterBytes:Buffer.byteLength(JSON.stringify(after)),equal:true}));
} catch(e) {console.error(e.name,e.code || '',e.message);process.exitCode=1;}
finally {await mongoose.disconnect();}
