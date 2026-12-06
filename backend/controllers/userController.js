import {importedAction, interactionView} from "./reviewInteractionController.js";
import ReviewInteraction from "../models/ReviewInteraction.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Post from "../models/Post.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

// @desc    Update user profile (fullName, bio, avatar, coverImage)
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    const { fullName, bio, removeCoverImage } = req.body;
    if (fullName !== undefined) user.fullName = fullName.trim();
    if (bio !== undefined) user.bio = bio.trim();
    if (removeCoverImage === "true") user.coverImage = "";

    const avatarFile = req.files?.avatar?.[0] || req.file;
    if (avatarFile) {
      const uploadResult = await uploadBufferToCloudinary(avatarFile.buffer, "yumpath/avatars");
      user.avatar = uploadResult.secure_url;
    }

    const coverFile = req.files?.coverImage?.[0];
    if (coverFile) {
      const uploadResult = await uploadBufferToCloudinary(coverFile.buffer, "yumpath/covers");
      user.coverImage = uploadResult.secure_url;
    }

    await user.save();

    const importedSavedCount = await ReviewInteraction.countDocuments({ saves: user._id });

    res.json({
      success: true,
      message: "Cập nhật hồ sơ thành công",
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        avatar: user.avatar,
        coverImage: user.coverImage,
        bio: user.bio,
        role: user.role,
        favoriteRestaurants: user.favoriteRestaurants,
        favoritePosts: user.favoritePosts,
        savedPostsCount: (user.favoritePosts?.length || 0) + importedSavedCount,
      },
    });
  } catch (error) {
    console.error("UpdateProfile error:", error);
    res.status(500).json({ message: error.message || "Lỗi cập nhật hồ sơ" });
  }
};

// @desc    Get user's favorite restaurants and posts
// @route   GET /api/users/favorites
// @access  Private
export const getUserFavorites = async (req, res) => {
  try {
    if (req.query.countsOnly === "true") {
      const [user, importedPostCount] = await Promise.all([
        User.findById(req.user._id).select("favoriteRestaurants favoritePosts").lean(),
        ReviewInteraction.countDocuments({ saves: req.user._id }),
      ]);

      if (!user) {
        return res.status(404).json({ message: "Không tìm thấy người dùng" });
      }

      const [restaurantCount, nativePostCount] = await Promise.all([
        user.favoriteRestaurants?.length
          ? Restaurant.countDocuments({ _id: { $in: user.favoriteRestaurants } })
          : 0,
        user.favoritePosts?.length
          ? Post.countDocuments({ _id: { $in: user.favoritePosts } })
          : 0,
      ]);

      return res.json({
        success: true,
        counts: {
          restaurants: restaurantCount,
          posts: nativePostCount + importedPostCount,
        },
      });
    }

    const [user, savedInteractions] = await Promise.all([
      User.findById(req.user._id)
        .populate({
          path: "favoriteRestaurants",
          select: "name location rating total_reviews image_url source_url district category reviews",
        })
        .populate({
          path: "favoritePosts",
          populate: [
            { path: "author", select: "username fullName avatar" },
            { path: "restaurant", select: "name district category" },
          ],
        })
        .lean(),
      ReviewInteraction.find({ saves: req.user._id }).lean(),
    ]);

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    res.json({
      success: true,
      restaurants: (user.favoriteRestaurants || []).filter(Boolean),
      posts: [...(user.favoritePosts || []).filter(Boolean), ...savedInteractions.map(interactionView)],
    });
  } catch (error) {
    console.error("GetUserFavorites error:", error);
    res.status(500).json({ message: "Lỗi lấy danh sách yêu thích" });
  }
};

// @desc    Toggle favorite restaurant for current user
// @route   POST /api/users/favorites/restaurant/:id
// @access  Private
export const toggleFavoriteRestaurant = async (req, res) => {
  try {
    const restaurantId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({ message: "ID quán ăn không hợp lệ" });
    }
    const restaurant = await Restaurant.exists({ _id: restaurantId });

    if (!restaurant) {
      return res.status(404).json({ message: "Không tìm thấy quán ăn" });
    }

    const user = await User.findById(req.user._id);
    const isFavorited = user.favoriteRestaurants.some(
      (id) => id.toString() === restaurantId.toString()
    );

    if (isFavorited) {
      user.favoriteRestaurants = user.favoriteRestaurants.filter(
        (id) => id.toString() !== restaurantId.toString()
      );
    } else {
      user.favoriteRestaurants.push(restaurantId);
    }

    await user.save();

    res.json({
      success: true,
      isFavorited: !isFavorited,
      message: !isFavorited ? "Đã thêm vào danh sách yêu thích" : "Đã bỏ khỏi danh sách yêu thích",
      favoriteRestaurants: user.favoriteRestaurants,
    });
  } catch (error) {
    console.error("ToggleFavoriteRestaurant error:", error);
    res.status(500).json({ message: "Lỗi xử lý yêu thích quán ăn" });
  }
};

// @desc    Toggle favorite post for current user
// @route   POST /api/users/favorites/post/:id
// @access  Private
export const toggleFavoritePost = async (req, res) => {
  if(req.params.id.startsWith("imported:")) return importedAction(req,res,"saves");
  try {
    const postId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "ID bài viết không hợp lệ" });
    }
    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({ message: "Không tìm thấy bài viết" });
    }

    const user = await User.findById(req.user._id);
    const userIdStr = req.user._id.toString();
    const isFavorited = user.favoritePosts.some(
      (id) => id.toString() === postId.toString()
    );

    if (isFavorited) {
      user.favoritePosts = user.favoritePosts.filter(
        (id) => id.toString() !== postId.toString()
      );
      post.saves = (post.saves || []).filter(
        (id) => id.toString() !== userIdStr
      );
    } else {
      user.favoritePosts.push(postId);
      if (!post.saves) post.saves = [];
      if (!post.saves.some((id) => id.toString() === userIdStr)) {
        post.saves.push(req.user._id);
      }
    }

    await Promise.all([user.save(), post.save()]);

    res.json({
      success: true,
      isFavorited: !isFavorited,
      savesCount: post.saves.length,
      message: !isFavorited ? "Đã lưu bài viết" : "Đã bỏ lưu bài viết",
      favoritePosts: user.favoritePosts,
    });
  } catch (error) {
    console.error("ToggleFavoritePost error:", error);
    res.status(500).json({ message: "Lỗi xử lý lưu bài viết" });
  }
};

// Public profile: explicitly allow only basic display information and aggregate counts.
export const getPublicProfile = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({message: "ID người dùng không hợp lệ"});
  try {
    const user = await User.findById(req.params.id).select("fullName avatar coverImage bio createdAt favoriteRestaurants favoritePosts").lean();
    if (!user) return res.status(404).json({message: "Không tìm thấy người dùng"});
    const [favoriteRestaurantsCount, nativePostCount, importedPostCount] = await Promise.all([
      user.favoriteRestaurants?.length ? Restaurant.countDocuments({ _id: { $in: user.favoriteRestaurants } }) : 0,
      user.favoritePosts?.length ? Post.countDocuments({ _id: { $in: user.favoritePosts } }) : 0,
      ReviewInteraction.countDocuments({ saves: user._id }),
    ]);
    const {_id, fullName, avatar, coverImage, bio, createdAt} = user;
    res.json({
      success: true,
      user: {
        _id,
        fullName,
        avatar,
        coverImage: coverImage || "",
        bio,
        createdAt,
        favoriteRestaurantsCount,
        savedPostsCount: nativePostCount + importedPostCount,
      },
    });
  } catch {
    res.status(500).json({message: "Không tải được hồ sơ người dùng"});
  }
};
