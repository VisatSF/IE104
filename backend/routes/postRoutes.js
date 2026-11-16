import {getActivity} from "../controllers/reviewInteractionController.js";
import { getExploreFeed } from "../controllers/exploreController.js";
import express from "express";
import {
  createPost,
  getRestaurantReviewFeed,
  getPosts,
  getPostById,
  toggleLikePost,
  addComment,
  deletePost,
} from "../controllers/postController.js";
import { protect, optionalAuth } from "../middlewares/authMiddleware.js";
import { uploadImages } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.get("/activity", protect, getActivity);
router.get("/explore", getExploreFeed);
router.get("/", optionalAuth, getPosts);
router.get("/restaurant-reviews", getRestaurantReviewFeed);
router.get("/:id", optionalAuth, getPostById);

router.post("/", protect, uploadImages.array("images", 10), createPost);
router.post("/:id/like", protect, toggleLikePost);
router.post("/:id/comment", protect, addComment);
router.delete("/:id", protect, deletePost);

export default router;
