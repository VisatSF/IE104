import 'dotenv/config';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
try {
 await mongoose.connect(process.env.MONGO_URI,{autoIndex:false,serverSelectionTimeoutMS:10000});
 console.log(await Post.collection.createIndex({createdAt:-1,_id:-1}));
} finally {await mongoose.disconnect();}
