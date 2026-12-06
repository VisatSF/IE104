import {importedAction} from "./reviewInteractionController.js";
import { attachInteractions } from "./reviewInteractionController.js";
import { importedReviewPost } from "../utils/reviewViews.js";
import { invalidateRestaurantCache } from "./restaurantController.js";
import Restaurant from "../models/Restaurant.js";
import { pagination, pageCount } from "../utils/pagination.js";
import mongoose from "mongoose";
import Post from "../models/Post.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

// @desc    Create a new post with optional Cloudinary images
// @route   POST /api/posts
// @access  Private
export const createPost = async (req, res) => {
  try {
    const { content, rating, restaurantId } = req.body;

    if (typeof content !== "string" || !content.trim() || content.length > 10000) {
      return res.status(400).json({ message: "Nội dung bài viết không được để trống" });
    }

    if (restaurantId && (!mongoose.Types.ObjectId.isValid(restaurantId) || !await Restaurant.exists({_id: restaurantId}))) {
      return res.status(400).json({message: "Nhà hàng được gắn không tồn tại"});
    }
    if (rating !== undefined && (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5)) {
      return res.status(400).json({message: "Đánh giá phải từ 1 đến 5 sao"});
    }
    if ((req.files || []).length > 10) return res.status(400).json({message: "Mỗi review tối đa 10 ảnh"});
    const imageUrls = [];

    // If files are attached via multer
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) =>
        uploadBufferToCloudinary(file.buffer, "yumpath/posts")
      );
      const results = await Promise.all(uploadPromises);
      results.forEach((result) => {
        if (result && result.secure_url) {
          imageUrls.push(result.secure_url);
        }
      });
    }

    const validRestaurant =
      restaurantId && mongoose.Types.ObjectId.isValid(restaurantId)
        ? restaurantId
        : null;

    const post = await Post.create({
      author: req.user._id,
      content: content.trim(),
      rating: Number(rating) || 5,
      restaurant: validRestaurant,
      images: imageUrls,
    });

    if (validRestaurant) {
      invalidateRestaurantCache(validRestaurant);
    }

    const populatedPost = await Post.findById(post._id)
      .populate("author", "username fullName avatar")
      .populate("restaurant", "name district category");

    res.status(201).json({
      success: true,
      message: "Đăng bài viết thành công",
      post: populatedPost,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("CreatePost error:", error);
    res.status(500).json({ message: error.message || "Lỗi khi tạo bài viết" });
  }
};

// @desc    Get all posts (paginated)
// @route   GET /api/posts
// @access  Public (optional auth to identify liked/saved)
export const getPosts = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);
    const sortType = req.query.sort || "newest";

    let sortOptions = { createdAt: -1 };
    if (sortType === "trending") {
      // Trending sort by comments & likes count (we can sort by likes length using aggregation or simple find)
      sortOptions = { "likes.length": -1, createdAt: -1 };
    }

    const totalPosts = await Post.countDocuments();
    let posts;
    if (sortType === "trending") {
      posts = await Post.aggregate([
        { $addFields: { likesCount: { $size: { $ifNull: ["$likes", []] } } } },
        { $sort: { likesCount: -1, createdAt: -1, _id: -1 } },
        ...(limit ? [{ $skip: skip }, { $limit: limit }] : []),
      ]);
      posts = await Post.populate(posts, [
        { path: "author", select: "username fullName avatar" },
        { path: "restaurant", select: "name district category" },
        { path: "comments.user", select: "username fullName avatar" },
      ]);
    } else {
      posts = await Post.find().sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
        .populate("author", "username fullName avatar")
        .populate("restaurant", "name district category")
        .populate("comments.user", "username fullName avatar");
    }

    res.json({
      success: true,
      count: posts.length,
      total: totalPosts,
      page,
      pages: pageCount(totalPosts, limit),
      posts,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetPosts error:", error);
    res.status(500).json({ message: "Lỗi tải danh sách bài viết" });
  }
};

// @desc    Get single post by ID
// @route   GET /api/posts/:id
// @access  Public
export const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("author", "username fullName avatar")
      .populate("restaurant", "name district category")
      .populate("comments.user", "username fullName avatar");

    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    res.json({
      success: true,
      post,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetPostById error:", error);
    res.status(500).json({ message: "Lỗi tải thông tin bài viết" });
  }
};

// @desc    Toggle like on a post
// @route   POST /api/posts/:id/like
// @access  Private
export const toggleLikePost = async (req, res) => {
  if(req.params.id.startsWith("imported:")) return importedAction(req,res,"likes");
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    const userId = req.user._id;
    const isLiked = post.likes.some((id) => id.toString() === userId.toString());

    if (isLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId.toString());
    } else {
      post.likes.push(userId);
    }

    await post.save();

    res.json({
      success: true,
      isLiked: !isLiked,
      likesCount: post.likes.length,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("ToggleLikePost error:", error);
    res.status(500).json({ message: "Lỗi tương tác bài viết" });
  }
};

// @desc    Add comment to a post
// @route   POST /api/posts/:id/comment
// @access  Private
export const addComment = async (req, res) => {
  if(req.params.id.startsWith("imported:")) return importedAction(req,res,"comments");
  try {
    const { content } = req.body;
    if (typeof content !== "string" || !content.trim() || content.length > 10000) {
      return res.status(400).json({ message: "Vui lòng nhập nội dung bình luận" });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    const newComment = {
      user: req.user._id,
      content: content.trim(),
      createdAt: new Date(),
    };

    post.comments.push(newComment);
    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate("comments.user", "username fullName avatar");

    res.status(201).json({
      success: true,
      comments: updatedPost.comments,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("AddComment error:", error);
    res.status(500).json({ message: "Lỗi gửi bình luận" });
  }
};

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private (Owner or Admin)
export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    if (
      post.author.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Bạn không có quyền xóa bài viết này" });
    }

    await post.deleteOne();
    if (post.restaurant) invalidateRestaurantCache(post.restaurant);

    res.json({
      success: true,
      message: "Đã xóa bài viết thành công",
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("DeletePost error:", error);
    res.status(500).json({ message: "Lỗi xóa bài viết" });
  }
};

// Read original reviews directly: no migration, duplicated content or invented users.
export const getRestaurantReviewFeed = async (req, res) => {
  try {
    const {page, skip} = pagination({page: req.query.page, limit: 20});
    const preferred = String(req.query.restaurants || "").split(",").filter(id => mongoose.Types.ObjectId.isValid(id)).slice(0,20).map(id => new mongoose.Types.ObjectId(id));
    const rows = await Restaurant.aggregate([
      {$match: {"reviews.0": {$exists:true}}},
      // Sort only lightweight IDs; review text/images previously exceeded MongoDB's 32 MB sort limit.
      {$project: {_id:1, preferred: {$cond:[{$in:["$_id",preferred]},1,0]}}},
      {$sort: {preferred:-1, _id:1}},
      {$lookup: {from:Restaurant.collection.name, localField:"_id", foreignField:"_id", pipeline:[
        {$project:{name:1, category:1, district:1, reviews:1}},
      ], as:"restaurant"}},
      {$unwind:"$restaurant"},
      {$unwind: {path:"$restaurant.reviews", includeArrayIndex:"reviewIndex"}},
      {$skip:skip}, {$limit:21},
      {$project:{_id:1, name:"$restaurant.name", category:"$restaurant.category", district:"$restaurant.district", reviews:"$restaurant.reviews", reviewIndex:1}},
    ]);
    const posts = await attachInteractions(rows.slice(0,20).map(row => importedReviewPost(row,row.reviews,row.reviewIndex)));
    res.json({success:true, page, hasMore:rows.length>20, posts});
  } catch(error) {
    console.error("GetRestaurantReviewFeed error:", error.code, error.message);
    res.status(error.status || 500).json({message: error.status===400 ? error.message : "Không tải được review của thực khách"});
  }
};
