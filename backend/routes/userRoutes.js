import express from "express";
import {
  updateProfile,
  getPublicProfile,
  getUserFavorites,
  toggleFavoriteRestaurant,
  toggleFavoritePost,
} from "../controllers/userController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { uploadImages } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.get("/public/:id", getPublicProfile);

router.use(protect); // Private account routes require authentication

router.put("/profile", uploadImages.single("avatar"), updateProfile);
router.get("/favorites", getUserFavorites);
router.post("/favorites/restaurant/:id", toggleFavoriteRestaurant);
router.post("/favorites/post/:id", toggleFavoritePost);

export default router;
