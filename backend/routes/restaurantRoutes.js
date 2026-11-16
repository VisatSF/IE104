import {getMapReviewSignals} from "../controllers/mapSignalsController.js";
import express from "express";
import {
  getRestaurants,
  getRestaurantTags,
  getFeaturedRestaurants,
  getRestaurantById,
  getNearbyRestaurants,
  getFilterMeta,
  getMapRestaurants,
} from "../controllers/restaurantController.js";

const router = express.Router();

router.get("/", getRestaurants);
router.get("/tags", getRestaurantTags);
router.get("/featured", getFeaturedRestaurants);
router.get("/meta/filters", getFilterMeta);
router.get("/map/review-signals", getMapReviewSignals);
router.get("/map", getMapRestaurants);
router.get("/nearby", getNearbyRestaurants);
router.get("/:id", getRestaurantById);

export default router;
