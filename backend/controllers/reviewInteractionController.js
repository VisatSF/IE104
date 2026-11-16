import ReviewInteraction from "../models/ReviewInteraction.js";
import Restaurant from "../models/Restaurant.js";
import Post from "../models/Post.js";
import {importedReviewPost} from "../utils/reviewViews.js";
export const interactionView = row => ({...row.snapshot, likes:row.likes, saves:row.saves, comments:row.comments});
export async function loadInteractions(ids) {
 if (!ids.length) return [];
 return ReviewInteraction.find({_id:{$in:ids}}).populate("comments.user","username fullName avatar").lean();
}
export async function attachInteractions(posts, loadedRows) {
 const ids=posts.filter(p=>String(p._id).startsWith("imported:")).map(p=>p._id);
 if(!ids.length) return posts;
 const rows=loadedRows ?? await loadInteractions(ids);
 const byId=new Map(rows.map(row=>[row._id,row]));
 return posts.map(post=>byId.has(post._id)?{...post,likes:byId.get(post._id).likes,saves:byId.get(post._id).saves,comments:byId.get(post._id).comments}:post);
}
async function ensureReview(id) {
 const match=/^imported:([a-f0-9]{24}):(0|[1-9]\d*)$/i.exec(id);
 if(!match) throw Object.assign(new Error("Review không hợp lệ"),{status:400});
 if(await ReviewInteraction.exists({_id:id})) return;
 const restaurant=await Restaurant.findById(match[1]).select("name district category reviews").lean();
 const review=restaurant?.reviews?.[Number(match[2])];
 if(!review) throw Object.assign(new Error("Không tìm thấy review"),{status:404});
 try {await ReviewInteraction.updateOne({_id:id},{$setOnInsert:{snapshot:importedReviewPost(restaurant,review,Number(match[2])),likes:[],saves:[],comments:[]}},{upsert:true});}
 catch(error) {if(error.code!==11000) throw error;}
}
export async function importedAction(req,res,field) {
 try {
  const content=req.body?.content;
  if(field==="comments" && (typeof content!=="string" || !content.trim() || content.trim().length>5000)) return res.status(400).json({message:"Bình luận cần có từ 1 đến 5.000 ký tự"});
  if (!/^imported:([a-f0-9]{24}):(0|[1-9]\d*)$/i.test(req.params.id)) return res.status(400).json({message:"Review không hợp lệ"});
  const uid=req.user._id;
  const update=field==="comments" ? {$push:{comments:{user:uid,content:content.trim()}}} : [{$set:{[field]:{$cond:[{$in:[uid,{$ifNull:["$"+field,[]]}]},{$setDifference:["$"+field,[uid]]},{$setUnion:[{$ifNull:["$"+field,[]]},[uid]]}]}}}];
  const apply = () => ReviewInteraction.findByIdAndUpdate(req.params.id,update,{new:true}).populate("comments.user","username fullName avatar").lean();
  let row = await apply();
  if (!row) {
    await ensureReview(req.params.id);
    row = await apply();
  }
  res.json({success:true,isLiked:row.likes.some(id=>String(id)===String(uid)),likesCount:row.likes.length,isFavorited:row.saves.some(id=>String(id)===String(uid)),savesCount:row.saves.length,comments:row.comments});
 } catch(error) {res.status(error.status||500).json({message:error.status?error.message:"Không lưu được tương tác. Vui lòng thử lại."});}
}
export async function getActivity(req,res) {
 try {
  const field=req.query.kind==="liked"?"likes":"saves";
  const [native,imported]=await Promise.all([
   Post.find({[field]:req.user._id}).sort({createdAt:-1}).populate("author","username fullName avatar").populate("restaurant","name district category").populate("comments.user","username fullName avatar").lean(),
   ReviewInteraction.find({[field]:req.user._id}).sort({updatedAt:-1}).populate("comments.user","username fullName avatar").lean()
  ]);
  res.json({success:true,posts:[...native,...imported.map(interactionView)],hasMore:false});
 } catch {res.status(500).json({message:"Không tải được bài viết đã tương tác"});}
}
