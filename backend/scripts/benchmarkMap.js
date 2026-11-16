import 'dotenv/config';
import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.js';
import { loadMapPayload } from '../controllers/restaurantController.js';
const start = performance.now();
try {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000, autoIndex: false });
  const connected = performance.now();
  for (let run = 1; run <= 2; run++) {
    const before = performance.now();
    const rows = await Restaurant.find({'location.coordinates.0': {$exists: true}}, 'name category district rating total_reviews image_url location').lean();
    console.log(JSON.stringify({run, connectMs: Math.round(connected-start), queryMs: Math.round(performance.now()-before), records: rows.length, bytes: Buffer.byteLength(JSON.stringify(rows))}));
  }
  for (let run = 1; run <= 2; run++) {
    const before = performance.now();
    const payload = await loadMapPayload({$and: [{'location.coordinates.0': {$exists: true}}]});
    console.log(JSON.stringify({payloadRun: run, ms: +(performance.now()-before).toFixed(2), gzipBytes: payload.compressed.length, plainBytes: payload.plain.length}));
  }
} catch (e) { console.log(e.name); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
