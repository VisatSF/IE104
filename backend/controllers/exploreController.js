import {attachInteractions, loadInteractions} from "./reviewInteractionController.js";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { gzip, gunzip, gunzipSync } from "node:zlib";
import mongoose from "mongoose";
import Restaurant from "../models/Restaurant.js";
import Post from "../models/Post.js";
import { importedReviewPost } from "../utils/reviewViews.js";
import { photoReviewOrder, reviewReference } from "../utils/feedOrder.js";
import { pagination } from "../utils/pagination.js";

const compress = promisify(gzip);
const decompress = promisify(gunzip);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.resolve(__dirname, "../data/photoCountsSnapshot.json.gz");

const sessions = new Map();
const lifetime = 30 * 60 * 1000;

let cachedPhotoCounts = null;
let photoCountsExpires = 0;
let photoCountsPromise = null;

function loadDiskSnapshot() {
  try {
    if (fs.existsSync(SNAPSHOT_PATH)) {
      const compressed = fs.readFileSync(SNAPSHOT_PATH);
      const plain = gunzipSync(compressed);
      return JSON.parse(plain.toString("utf8"));
    }
  } catch (err) {
    console.warn("Could not read photo counts snapshot:", err.message);
  }
  return null;
}

function saveDiskSnapshot(data) {
  try {
    const dir = path.dirname(SNAPSHOT_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const plain = Buffer.from(JSON.stringify(data));
    compress(plain).then(compressed => {
      fs.writeFile(SNAPSHOT_PATH, compressed, () => {});
    }).catch(() => {});
  } catch {}
}

export function warmupExploreCache() {
  if (cachedPhotoCounts) return;
  try {
    const snapshot = loadDiskSnapshot();
    if (snapshot && Array.isArray(snapshot) && snapshot.length > 0) {
      cachedPhotoCounts = snapshot;
      photoCountsExpires = Date.now() + lifetime;
      console.log("Explore photo counts cache preloaded from snapshot.");
    }
  } catch (err) {
    console.warn("Failed to warmup explore cache:", err.message);
  }
}

async function fetchPhotoReviewCounts() {
  if (cachedPhotoCounts && Date.now() < photoCountsExpires) {
    return cachedPhotoCounts;
  }
  if (photoCountsPromise) {
    return photoCountsPromise;
  }

  photoCountsPromise = (async () => {
    try {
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
      cachedPhotoCounts = result;
      photoCountsExpires = Date.now() + lifetime;
      if (result && result.length > 0 && process.env.NODE_ENV !== 'test' && result.every(row => /^[a-f0-9]{24}$/i.test(String(row._id)))) {
        saveDiskSnapshot(result);
      }
      return result;
    } finally {
      photoCountsPromise = null;
    }
  })();

  return photoCountsPromise;
}

export async function getExploreFeed(req,res) {
 try {
  const {page,skip}=pagination({page:req.query.page,limit:20});
  let token=req.query.session, session=token && sessions.get(token);
  if(token && (!session || session.expires<Date.now())) return res.status(410).json({message:"Phiên bảng tin đã hết hạn. Hãy tải lại bảng tin."});
  if(!session) {
    const [native,counts]=await Promise.all([
      Post.find().select("_id").sort({createdAt:-1,_id:-1}).lean(),
      fetchPhotoReviewCounts(),
    ]);
    let total=0;
    const catalog=counts.map(row=>({id:String(row._id),end:total+=row.count}));
    session={native:native.map(row=>row._id),catalog,order:photoReviewOrder(counts),expires:Date.now()+lifetime};
    token=randomUUID();
    for(const [key,value] of sessions) if(value.expires<Date.now()) sessions.delete(key);
    if(sessions.size>=16) sessions.delete(sessions.keys().next().value);
    sessions.set(token,session);
  }
  const nativeIds=page===1 ? session.native : [];
  const refs=Array.from(session.order.slice(skip,skip+20),n=>reviewReference(session.catalog,n));
  const [posts,restaurants,interactions]=await Promise.all([
    nativeIds.length
      ? Post.find({_id:{$in:nativeIds}}).populate("author","username fullName avatar").populate("restaurant","name district category").populate("comments.user","username fullName avatar").lean()
      : [],
    refs.length ? fetchSelectedReviews(refs) : [],
    loadInteractions(refs.map(ref => `imported:${ref.id}:${ref.index}`)),
  ]);
  const byPost=new Map(posts.map(post=>[String(post._id),post]));
  const byRestaurant=new Map(restaurants.map(row=>[String(row._id),row]));
  const result=nativeIds.map(id=>byPost.get(String(id))).filter(Boolean);
  for (const ref of refs) {
    const restaurant = byRestaurant.get(ref.id);
    const review = restaurant?.selectedReviews?.find(item => item.index === ref.index)?.review;
    if (review) result.push(importedReviewPost(restaurant, review, ref.index));
  }
  res.json({success:true,session:token,page,hasMore:skip+20<session.order.length,posts:await attachInteractions(result, interactions)});
 } catch(error) {
  console.error("Explore feed error:",error.message);
  res.status(error.status||500).json({message:error.status===400?error.message:"Không tải được bảng tin"});
 }
}

// Return only the requested reviews, retaining their original indices and every field.
export async function fetchSelectedReviews(refs) {
  const grouped = new Map();
  for (const {id, index} of refs) {
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(index);
  }
  return Restaurant.aggregate([
    {$match: {_id: {$in: [...grouped.keys()].map(id => new mongoose.Types.ObjectId(id))}}},
    {$project: {name: 1, district: 1, category: 1, selectedReviews: {
      $map: {
        input: {$switch: {branches: [...grouped].map(([id, indices]) => ({
          case: {$eq: ["$_id", new mongoose.Types.ObjectId(id)]}, then: indices
        })), default: []}},
        as: "index",
        in: {index: "$$index", review: {$arrayElemAt: ["$reviews", "$$index"]}}
      }
    }}}
  ]);
}
