import dotenv from 'dotenv';
dotenv.config();
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../data/photoCountsSnapshot.json.gz');

async function generate() {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 20000,
    connectTimeoutMS: 20000,
  });
  console.log('Connected to MongoDB. Running photo review counts aggregation...');
  const start = Date.now();
  const result = await Restaurant.aggregate([
    {
      "$match": {
        "reviews.0": {
          "$exists": true
        }
      }
    },
    {
      "$project": {
        "count": {
          "$size": "$reviews"
        },
        "photoIndices": {
          "$filter": {
            "input": {
              "$range": [
                0,
                {
                  "$size": "$reviews"
                }
              ]
            },
            "as": "index",
            "cond": {
              "$let": {
                "vars": {
                  "review": {
                    "$arrayElemAt": [
                      "$reviews",
                      "$$index"
                    ]
                  }
                },
                "in": {
                  "$gt": [
                    {
                      "$size": {
                        "$filter": {
                          "input": {
                            "$ifNull": [
                              "$$review.images",
                              []
                            ]
                          },
                          "as": "image",
                          "cond": {
                            "$and": [
                              {
                                "$eq": [
                                  {
                                    "$type": "$$image"
                                  },
                                  "string"
                                ]
                              },
                              {
                                "$ne": [
                                  "$$image",
                                  ""
                                ]
                              }
                            ]
                          }
                        }
                      }
                    },
                    0
                  ]
                }
              }
            }
          }
        }
      }
    },
    {
      "$sort": {
        "_id": 1
      }
    }
  ]);
  console.log(`Aggregation took ${Date.now() - start} ms. Result count: ${result.length}`);

  const json = JSON.stringify(result);
  const plain = Buffer.from(json);
  const compressed = zlib.gzipSync(plain);

  fs.writeFileSync(outPath, compressed);
  console.log('Saved photo counts snapshot to:', outPath);
  console.log('Plain size:', (plain.length / 1024).toFixed(1), 'KB | Gzip size:', (compressed.length / 1024).toFixed(1), 'KB');

  await mongoose.disconnect();
  process.exit(0);
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
