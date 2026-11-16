import Restaurant from "../models/Restaurant.js";
import Post from "../models/Post.js";
import {createAsyncCache} from "../utils/asyncCache.js";
import {extractReviewSignals} from "../utils/reviewSearch.js";
const cached=createAsyncCache({ttl:15 * 60 * 1000,maxEntries:1});
export async function getMapReviewSignals(req,res) {
 try {
  const profiles=await cached("signals",async()=>{
   const [restaurants,posts]=await Promise.all([
    Restaurant.find({"reviews.0":{$exists:true}}).select("reviews.content reviews.reviewer_name").lean(),
    Post.find({restaurant:{$ne:null}}).select("restaurant content").lean(),
   ]);
   const extra=new Map();
   for(const post of posts) {const id=String(post.restaurant);if(!extra.has(id))extra.set(id,[]);extra.get(id).push(post);}
   const rows=[];
   for(const row of restaurants) {
    const id=String(row._id),signals=extractReviewSignals([...(row.reviews || []),...(extra.get(id)||[])]);
    if(Object.keys(signals).length) rows.push({id,signals});
    extra.delete(id);
   }
   for(const [id,reviews] of extra) {const signals=extractReviewSignals(reviews);if(Object.keys(signals).length)rows.push({id,signals});}
   return rows;
  });
  res.set("Cache-Control","private, max-age=30");
  res.json({success:true,profiles});
 } catch(error) {console.error("Map review signals:",error.message);res.status(500).json({message:"Chưa tải được thông tin từ review. Vui lòng thử lại."});}
}
