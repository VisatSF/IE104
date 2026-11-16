import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jsonPath = path.resolve(__dirname, '../../Reviews.Review_Final_fixed.json');
const outDir = path.resolve(__dirname, '../data');
const outPath = path.join(outDir, 'mapSnapshot.json.gz');

if (fs.existsSync(jsonPath)) {
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const restaurants = raw.map(item => ({
    _id: String(item._id?.$oid || item._id),
    name: item.name || '',
    category: item.category || '',
    district: item.district || '',
    rating: Number(item.rating) || 0,
    total_reviews: Number(item.total_reviews) || 0,
    image_url: item.image_url || '',
    location: item.location || { type: 'Point', coordinates: [106.7, 10.7] }
  }));
  const json = JSON.stringify({ success: true, count: restaurants.length, restaurants });
  const plain = Buffer.from(json);
  const compressed = zlib.gzipSync(plain);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, compressed);
  console.log('Saved map snapshot to:', outPath);
  console.log('Plain size:', (plain.length / 1024).toFixed(1), 'KB | Gzip size:', (compressed.length / 1024).toFixed(1), 'KB');
}
