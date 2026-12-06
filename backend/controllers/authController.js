import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import ReviewInteraction from "../models/ReviewInteraction.js";

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "30d",
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Chưa kết nối được tới MongoDB Atlas. Vui lòng kiểm tra lại MONGO_URI trong file backend/.env!",
      });
    }

    const { username, email, password, fullName } = req.body;

    if (!username || typeof username !== "string" || !username.trim()) {
      return res.status(400).json({ message: "Vui lòng nhập tên đăng nhập" });
    }
    if (username.trim().length < 3) {
      return res.status(400).json({ message: "Tên đăng nhập phải có ít nhất 3 ký tự" });
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Email không hợp lệ" });
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
    }
    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ message: "Mật khẩu không được vượt quá 72 bytes" });
    }

    const userExists = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.trim() }],
    });

    if (userExists) {
      return res.status(400).json({
        message: userExists.email === email.toLowerCase()
          ? "Email này đã được sử dụng"
          : "Tên đăng nhập này đã được sử dụng",
      });
    }

    const user = await User.create({
      username: username.trim(),
      email: email.toLowerCase(),
      password,
      fullName: fullName || username.trim(),
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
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
        savedPostsCount: 0,
      },
      token,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: error.message || "Lỗi máy chủ khi đăng ký" });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Chưa kết nối được tới MongoDB Atlas. Vui lòng kiểm tra lại MONGO_URI trong file backend/.env!",
      });
    }

    const { loginId, password } = req.body;

    if (typeof loginId !== "string" || !loginId.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Vui lòng nhập tài khoản (email hoặc username) và mật khẩu" });
    }

    // Allow login by email or username
    const user = await User.findOne({
      $or: [
        { email: loginId.toLowerCase() },
        { username: loginId.trim() },
      ],
    }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Tài khoản hoặc mật khẩu không chính xác" });
    }

    const [token, importedSavedCount] = await Promise.all([
      generateToken(user._id),
      ReviewInteraction.countDocuments({ saves: user._id }),
    ]);

    res.json({
      success: true,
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
      token,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: error.message || "Lỗi máy chủ khi đăng nhập" });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    const [user, importedSavedCount] = await Promise.all([
      req.user.populate([
        { path: "favoriteRestaurants", select: "name location rating total_reviews image_url source_url district category" },
        { path: "favoritePosts", select: "author content rating images restaurant createdAt" },
      ]),
      ReviewInteraction.countDocuments({ saves: req.user._id }),
    ]);

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    const userObj = user.toObject();
    userObj.savedPostsCount = (userObj.favoritePosts?.filter(Boolean).length || 0) + importedSavedCount;

    res.json({
      success: true,
      user: userObj,
    });
  } catch (error) {
    console.error("GetMe error:", error);
    res.status(500).json({ message: "Lỗi lấy thông tin người dùng" });
  }
};
