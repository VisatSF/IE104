import 'dotenv/config';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Restaurant from '../models/Restaurant.js';
import User from '../models/User.js';
import ReviewInteraction from '../models/ReviewInteraction.js';
try {
 await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,serverSelectionTimeoutMS:10000});
 for (const model of [Post,Restaurant,User,ReviewInteraction]) {
  const indexes=await model.collection.indexes();
  console.log(model.modelName,JSON.stringify(indexes.map(i=>({key:i.key,unique:i.unique}))));
 }
 const plan=await Post.find().select('_id').sort({createdAt:-1,_id:-1}).explain('executionStats');
 console.log('Post plan',JSON.stringify({returned:plan.executionStats.nReturned,examined:plan.executionStats.totalDocsExamined,ms:plan.executionStats.executionTimeMillis,plan:plan.queryPlanner.winningPlan}));
} finally {await mongoose.disconnect();}
