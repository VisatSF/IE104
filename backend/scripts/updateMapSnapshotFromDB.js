import dotenv from 'dotenv';
dotenv.config();
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../data/mapSnapshot.json.gz');

async function generate() {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 20000,
    connectTimeoutMS: 20000,
  });
  console.log('Connected directly to MongoDB.');

  console.log('Fetching lightweight restaurant list from MongoDB Atlas...');
  const start = Date.now();
  const raw = await Restaurant.find(
    { 'location.coordinates.0': { $exists: true } },
    'name category district rating total_reviews image_url location'
  ).lean();
  console.log(`Fetched ${raw.length} restaurants in ${Date.now() - start} ms.`);

  const badIds = [];
  for (const item of raw) {
    if (!item.image_url || item.image_url.includes('gps-cs-s')) {
      badIds.push(item._id);
    }
  }
  console.log(`Found ${badIds.length} restaurants needing review photo fallback.`);

  const fallbackMap = new Map();
  if (badIds.length > 0) {
    console.log('Fetching reviews only for fallback restaurants in batches...');
    const fallbackStart = Date.now();
    const batchSize = 100;
    for (let i = 0; i < badIds.length; i += batchSize) {
      const slice = badIds.slice(i, i + batchSize);
      const fallbackRows = await Restaurant.find(
        { _id: { $in: slice } },
        'reviews'
      ).lean();
      for (const row of fallbackRows) {
        const reviewImages = (row.reviews || []).flatMap(r => r.images || []).filter(img => typeof img === 'string' && img.trim());
        const workingGrass = reviewImages.find(img => img.includes('grass-cs'));
        if (workingGrass) {
          fallbackMap.set(String(row._id), workingGrass);
        }
      }
    }
    console.log(`Fallback resolved ${fallbackMap.size} valid review photos in ${Date.now() - fallbackStart} ms.`);
  }

  let fixedImages = 0;
  let grassCount = 0;

  const restaurants = raw.map(item => {
    let imageUrl = item.image_url || '';
    if (!imageUrl || imageUrl.includes('gps-cs-s')) {
      const fallback = fallbackMap.get(String(item._id));
      if (fallback) {
        imageUrl = fallback;
        fixedImages++;
      }
    }
    if (imageUrl.includes('grass-cs')) {
      grassCount++;
    }

    return {
      _id: String(item._id),
      id: String(item._id),
      name: item.name || '',
      category: item.category || '',
      district: item.district || '',
      rating: Number(item.rating) || 0,
      total_reviews: Number(item.total_reviews) || 0,
      image_url: imageUrl,
      location: item.location || { type: 'Point', coordinates: [106.7, 10.7] }
    };
  });

  console.log(`Total restaurants in snapshot: ${restaurants.length}`);
  console.log(`Restaurants with working grass-cs images: ${grassCount}`);
  console.log(`Fixed images from reviews: ${fixedImages}`);

  const bros = restaurants.find(r => r.name.includes('BROS KOREA'));
  console.log('BROS KOREA in new snapshot:', JSON.stringify(bros, null, 2));

  const json = JSON.stringify({ success: true, count: restaurants.length, restaurants });
  const plain = Buffer.from(json);
  const compressed = zlib.gzipSync(plain);

  fs.writeFileSync(outPath, compressed);
  console.log('Saved new map snapshot to:', outPath);
  console.log('Plain size:', (plain.length / 1024).toFixed(1), 'KB | Gzip size:', (compressed.length / 1024).toFixed(1), 'KB');
  await mongoose.disconnect();
  process.exit(0);
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
