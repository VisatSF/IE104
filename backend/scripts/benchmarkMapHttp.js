import 'dotenv/config';
import mongoose from 'mongoose';
import express from 'express';
import http from 'node:http';
import { getMapRestaurants, loadMapPayload } from '../controllers/restaurantController.js';
const query = {$and: [{'location.coordinates.0': {$exists:true}}]};
let server;
try {
  await mongoose.connect(process.env.MONGO_URI, {autoIndex:false, serverSelectionTimeoutMS:5000});
  await loadMapPayload(query);
  const app = express(); app.get('/map', getMapRestaurants);
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  let etag;
  const request = () => new Promise((resolve, reject) => {
    const start = performance.now();
    http.get({hostname:'127.0.0.1', port:server.address().port, path:'/map', headers:{'Accept-Encoding':'gzip', ...(etag ? {'If-None-Match':etag} : {})}}, res => {
      let bytes=0; res.on('data', b => bytes+=b.length);
      res.on('end', () => {etag=res.headers.etag; resolve({status:res.statusCode, ms:+(performance.now()-start).toFixed(2), bytes});});
    }).on('error',reject);
  });
  console.log('Warm HTTP', await request());
  const refresh = loadMapPayload(query, 0, {refresh:true});
  console.log('HTTP during database refresh', await request());
  await refresh;
  console.log('HTTP after refresh', await request());
} finally { if(server) server.close(); await mongoose.disconnect(); }
