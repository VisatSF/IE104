import 'dotenv/config';
import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.js';
try {
 await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,serverSelectionTimeoutMS:5000});
 const rows=await Restaurant.aggregate([
 {$match:{'reviews.0':{$exists:true}}},
 {$project:{name:1,category:1,district:1,reviews:1,preferred:{$cond:[{$in:['$_id',[]]},1,0]}}},
 {$sort:{preferred:-1,_id:1}},
 {$unwind:{path:'$reviews',includeArrayIndex:'reviewIndex'}},{$skip:0},{$limit:21}]);
 console.log('OK',rows.length);
} catch(e) {console.log(JSON.stringify({name:e.name,code:e.code,message:e.message}));}
finally {await mongoose.disconnect();}
