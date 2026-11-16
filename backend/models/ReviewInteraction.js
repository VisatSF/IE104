import mongoose from "mongoose";
import Post from "./Post.js";
const schema = new mongoose.Schema({
  _id: String,
  snapshot: {type: mongoose.Schema.Types.Mixed, required: true},
  likes: [{type: mongoose.Schema.Types.ObjectId, ref: "User"}],
  saves: [{type: mongoose.Schema.Types.ObjectId, ref: "User"}],
  comments: {type: [Post.schema.path("comments").schema], default: []},
}, {timestamps:true});
schema.index({likes:1});
schema.index({saves:1});
export default mongoose.model("ReviewInteraction",schema);
