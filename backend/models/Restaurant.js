import mongoose from "mongoose";

const reviewSubSchema = new mongoose.Schema(
  {
    reviewer_name: { type: String, default: "" },
    rating: { type: String, default: "5 sao" },
    relative_time: { type: String, default: "" },
    content: { type: String, default: "" },
    images: { type: [String], default: [] },
  },
  { _id: false }
);

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    rating: {
      type: Number,
      default: 0,
    },
    total_reviews: {
      type: Number,
      default: 0,
    },
    image_url: {
      type: String,
      default: "",
    },
    source_url: {
      type: String,
      default: "",
    },
    district: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      default: "",
    },
    reviews: {
      type: [reviewSubSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    autoIndex: false,
  }
);

// Indexes
restaurantSchema.index({ location: "2dsphere" });
restaurantSchema.index({ "location.coordinates.0": 1 });
restaurantSchema.index({ "reviews.0": 1 });
restaurantSchema.index({ name: "text", category: "text", district: "text" });
restaurantSchema.index({ district: 1 });
restaurantSchema.index({ category: 1 });
restaurantSchema.index({ rating: -1 });
restaurantSchema.index({ total_reviews: -1 });

// Match the complete sort patterns, avoiding blocking in-memory sorts.
restaurantSchema.index({ total_reviews: -1, rating: -1, _id: -1 });
restaurantSchema.index({ rating: -1, total_reviews: -1 });
restaurantSchema.index({ rating: -1, total_reviews: -1, image_url: 1 });
restaurantSchema.index({ name: 1 });

export default mongoose.model("Restaurant", restaurantSchema);
