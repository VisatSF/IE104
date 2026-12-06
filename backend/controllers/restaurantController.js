import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchIntent, classifyFoodType } from "../utils/searchIntent.js";
import Post from "../models/Post.js";
import mongoose from "mongoose";
import { postRestaurantReview } from "../utils/reviewViews.js";
import { createFuzzyMatcher, normalizeSearch } from "../utils/fuzzySearch.js";
import { pagination, pageCount } from "../utils/pagination.js";
import Restaurant from "../models/Restaurant.js";
import { createAsyncCache } from "../utils/asyncCache.js";
import { withTimeout } from "../utils/withTimeout.js";
import { startRefreshLoop } from "../utils/refreshLoop.js";
import { createHash } from "node:crypto";
import { gzip, gunzip, gunzipSync } from "node:zlib";
import { promisify } from "node:util";
const compress = promisify(gzip);
const decompress = promisify(gunzip);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.resolve(__dirname, "../data/mapSnapshot.json.gz");

const etag = (body) => '"' + createHash("sha256").update(body).digest("base64url") + '"';

function loadDiskSnapshot() {
  try {
    if (fs.existsSync(SNAPSHOT_PATH)) {
      const compressed = fs.readFileSync(SNAPSHOT_PATH);
      const plain = gunzipSync(compressed);
      return { plain, compressed, plainEtag: etag(plain), gzipEtag: etag(compressed) };
    }
  } catch (err) {
    console.warn("Could not read map snapshot:", err.message);
  }
  return null;
}

function saveDiskSnapshot(compressed) {
  try {
    const dir = path.dirname(SNAPSHOT_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFile(SNAPSHOT_PATH, compressed, () => {});
  } catch {}
}

const mapCache = createAsyncCache({ loadTimeoutMs: 30000, ttl: 600000 });
const searchCache = createAsyncCache({ loadTimeoutMs: 8000, ttl: 600000 });
const searchTotalCache = createAsyncCache({ ttl: 60000, maxEntries: 128 });
const featuredCache = createAsyncCache({ ttl: 600000, maxEntries: 64 });
let featuredTotalCache = { value: 0, expires: 0 };
const detailCache = createAsyncCache({ ttl: 300000, maxEntries: 500 });

export function invalidateRestaurantCache(id) {
  searchTotalCache.clear();
  if (id) {
    detailCache.delete(String(id));
  }
}

export function warmupMapCache() {
  try {
    const snapshot = loadDiskSnapshot();
    if (snapshot) {
      const defaultQueryKey = JSON.stringify({
        query: { $and: [{ "location.coordinates.0": { $exists: true } }] },
        limit: 0
      });
      mapCache.set("default", snapshot, 600000);
      mapCache.set(defaultQueryKey, snapshot, 600000);
      console.log("Map cache preloaded from snapshot.");
    }
  } catch (err) {
    console.warn("Failed to warmup map cache:", err.message);
  }
}

const DISTRICT_PREFIX_RE = /^(?:quan\s+(?!\d+\b)|phuong\s+(?!\d+\b)|xa\s+|thi tran\s+|khu vuc\s+)(.+)$/;
const VENUE_PREFIX_RE = /^(?:quan|tiem|nha hang)\s+(.+)$/;
const KNOWN_DISTRICT_AFTER_QUAN = /^(?:\d+|binh thanh|binh tan|go vap|phu nhuan|tan binh|tan phu|thu duc)\b/;

async function fuzzyIds(term) {
  if (term.length > 200) return [];
  let rows;
  try {
    rows = await searchCache("names", () => Restaurant.find({}, "name category district").lean());
  } catch {
    const snap = loadDiskSnapshot();
    if (snap) {
      try {
        const parsed = JSON.parse(snap.plain.toString());
        rows = parsed.restaurants || [];
      } catch {
        rows = [];
      }
    } else {
      rows = [];
    }
  }
  const intent = searchIntent(term);
  const normalizedRaw = normalizeSearch(term);

  // Nếu người dùng nhập đúng tên một loại hình (vd: "quán nhậu", "quán chay", "nhà hàng", "đồ ăn nhanh", "ăn vặt"),
  // trả về đúng các quán thuộc loại hình đó (tương đương ?category=...) thay vì dính kết quả fuzzy sai lệch.
  if (normalizedRaw.length >= 3) {
    const exactCategoryRows = rows.filter((row) => {
      if (!row.category) return false;
      const cat = normalizeSearch(row.category);
      return cat === normalizedRaw || cat.split("/").some((part) => part.trim() === normalizedRaw);
    });
    if (exactCategoryRows.length > 0) {
      return exactCategoryRows.map((row) => row._id);
    }
  }

  // Nếu người dùng nhập đúng tên một khu vực (vd: "quận 1", "gò vấp", "phường gò vấp", "thủ đức"),
  // trả về đúng các quán thuộc khu vực đó (tương đương ?district=...).
  const districtMatch = intent.term.match(DISTRICT_PREFIX_RE);
  const districtCore = districtMatch ? districtMatch[1].trim() : "";
  if (normalizedRaw.length >= 3) {
    const exactDistrictRows = rows.filter((row) => {
      if (!row.district) return false;
      const dist = normalizeSearch(row.district);
      return (
        dist === normalizedRaw ||
        (districtCore && (dist === districtCore || dist === `phuong ${districtCore}` || dist === `xa ${districtCore}`))
      );
    });
    if (exactDistrictRows.length > 0) {
      return exactDistrictRows.map((row) => row._id);
    }
  }

  const matches = createFuzzyMatcher(intent.term);
  const districtCoreMatcher = districtCore ? createFuzzyMatcher(districtCore) : null;

  const venueMatch = intent.term.match(VENUE_PREFIX_RE);
  const isDistrictQuan = /^quan\s+/.test(intent.term) && KNOWN_DISTRICT_AFTER_QUAN.test(intent.term.replace(/^quan\s+/, ""));
  const venueCore = venueMatch && !isDistrictQuan ? venueMatch[1].trim() : "";
  const venueCoreTokens = venueCore.split(/\s+/).filter(Boolean);

  return rows.filter((row) => {
    if (intent.foodType && classifyFoodType(row.category) !== intent.foodType) {
      return false;
    }
    const combined = `${row.name} ${row.category} ${row.district}`;
    if (matches(combined)) return true;
    if (districtCoreMatcher && row.district && districtCoreMatcher(row.district)) return true;
    if (venueCoreTokens.length > 0) {
      const normalizedCombined = normalizeSearch(combined);
      const words = normalizedCombined.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
      if (venueCoreTokens.every((t) => words.includes(t))) return true;
    }
    return false;
  }).map((row) => row._id);
}

// @desc    Get restaurants with search, filters, pagination and sorting
// @route   GET /api/restaurants
// @access  Public
export const getRestaurants = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);

    const { q, search, district, category, minRating, sort, hasPhotos } = req.query;
    const andConditions = [];

    // Search text by name, district, or category
    const searchTerm = q || search;
    if (searchTerm && searchTerm.trim()) {
      const regex = new RegExp(searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const ids = await fuzzyIds(searchTerm.trim());
      andConditions.push(searchIntent(searchTerm).foodType ? { _id: { $in: ids } } : { $or: [{ name: regex }, { district: regex }, { category: regex }, { _id: { $in: ids } }] });
    }

    // Filter by district (supports comma-separated string or array)
    if (district) {
      const districts = Array.isArray(district) ? district : district.split(",").map((d) => d.trim()).filter(Boolean);
      if (districts.length > 0) {
        andConditions.push({ district: { $in: districts } });
      }
    }

    // Filter by category (supports comma-separated string or array)
    if (category) {
      const categories = Array.isArray(category) ? category : category.split(",").map((c) => c.trim()).filter(Boolean);
      if (categories.length > 0) {
        andConditions.push({ category: { $in: categories } });
      }
    }

    // Filter by min rating
    if (minRating && Number(minRating) > 0) {
      andConditions.push({ rating: { $gte: Number(minRating) } });
    }

    // Filter restaurants that have review photos or image_url
    if (hasPhotos === "true" || hasPhotos === true) {
      andConditions.push({
        $or: [
          { image_url: { $exists: true, $ne: "" } },
          { "reviews.images.0": { $exists: true } },
        ],
      });
    }

    const query = andConditions.length > 0 ? { $and: andConditions } : {};

    // Sorting
    let sortOption = { rating: -1, total_reviews: -1 };
    if (sort === "reviews") {
      sortOption = { total_reviews: -1, rating: -1 };
    } else if (sort === "name") {
      sortOption = { name: 1 };
    } else if (sort === "rating") {
      sortOption = { rating: -1, total_reviews: -1 };
    }

    const countKey = JSON.stringify(query, (_key, value) =>
      value instanceof RegExp ? value.toString() : value
    );
    const [total, restaurants] = await Promise.all([
      searchTotalCache(countKey, () => Restaurant.countDocuments(query)),
      Restaurant.find(query).sort(sortOption).skip(skip).limit(limit),
    ]);

    res.json({
      success: true,
      count: restaurants.length,
      total,
      page,
      pages: pageCount(total, limit),
      restaurants,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetRestaurants error:", error);
    res.status(500).json({ message: "Lỗi tải danh sách quán ăn" });
  }
};

// @desc    Get lightweight restaurants for Mapbox
// @route   GET /api/restaurants/map
// @access  Public
export const getMapRestaurants = async (req, res) => {
  try {
    const { q, search, district, category, minRating } = req.query;
    const andConditions = [];

    const searchTerm = q || search;
    if (searchTerm && searchTerm.trim()) {
      const regex = new RegExp(searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const ids = await fuzzyIds(searchTerm.trim());
      andConditions.push(searchIntent(searchTerm).foodType ? { _id: { $in: ids } } : { $or: [{ name: regex }, { district: regex }, { category: regex }, { _id: { $in: ids } }] });
    }

    if (district) {
      const districts = Array.isArray(district) ? district : district.split(",").map((d) => d.trim()).filter(Boolean);
      if (districts.length > 0) andConditions.push({ district: { $in: districts } });
    }

    if (category) {
      const categories = Array.isArray(category) ? category : category.split(",").map((c) => c.trim()).filter(Boolean);
      if (categories.length > 0) andConditions.push({ category: { $in: categories } });
    }

    if (minRating && Number(minRating) > 0) {
      andConditions.push({ rating: { $gte: Number(minRating) } });
    }

    // Require valid coordinates
    andConditions.push({ "location.coordinates.0": { $exists: true } });

    const query = andConditions.length > 0 ? { $and: andConditions } : {};
    const { limit } = pagination(req.query);

    const payload = await withTimeout(loadMapPayload(query, limit), 8000);
    res.vary("Accept-Encoding");
    res.set("Cache-Control", "private, max-age=30");
    res.type("application/json");
    if (req.acceptsEncodings("gzip")) {
      res.set("Content-Encoding", "gzip");
      res.set("ETag", payload.gzipEtag);
      return res.send(payload.compressed);
    }
    res.set("ETag", payload.plainEtag);
    return res.send(payload.plain);
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetMapRestaurants error:", error);
    if (error.code === 'CACHE_LOAD_TIMEOUT' || error.code === 50 || /Mongo.*(Network|Selection|Timeout)/.test(error.name)) {
      res.set("Retry-After", "2");
      return res.status(503).json({ message: "Dữ liệu bản đồ đang phản hồi chậm. Vui lòng thử lại." });
    }
    res.status(500).json({ message: "Lỗi tải dữ liệu bản đồ" });
  }
};

// @desc    Get featured restaurants for Home page
// @route   GET /api/restaurants/featured
// @access  Public
export const getFeaturedRestaurants = async (req, res) => {
  try {
    const { page, limit, skip } = pagination({ page: req.query.page, limit: 12 });
    const cacheKey = `${page}:${limit}:${skip}`;
    const ifNoneMatch = req.headers?.["if-none-match"];

    const filter = {
      image_url: { $exists: true, $ne: "" },
      rating: { $gte: 4 },
    };

    const loadFeatured = async () => {
      let total;
      let restaurants;
      if (featuredTotalCache.expires > Date.now() && featuredTotalCache.value > 0) {
        total = featuredTotalCache.value;
        restaurants = await Restaurant.find(filter)
          .select("name category district rating total_reviews image_url location")
          .sort({ total_reviews: -1, rating: -1, _id: -1 })
          .skip(skip)
          .limit(limit)
          .lean();
      } else {
        const [cnt, docs] = await Promise.all([
          Restaurant.countDocuments(filter),
          Restaurant.find(filter)
            .select("name category district rating total_reviews image_url location")
            .sort({ total_reviews: -1, rating: -1, _id: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        ]);
        total = cnt;
        restaurants = docs;
        featuredTotalCache = { value: total, expires: Date.now() + 1800000 };
      }

      const payload = {
        success: true,
        page, total, pages: pageCount(total, limit), count: restaurants.length,
        restaurants,
      };
      const payloadEtag = etag(JSON.stringify(payload));
      return { payload, etag: payloadEtag };
    };

    const result = await featuredCache(cacheKey, loadFeatured);

    if (ifNoneMatch && ifNoneMatch === result.etag) {
      res.set?.("ETag", result.etag);
      res.set?.("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
      return res.status(304).end();
    }

    res.set?.("ETag", result.etag);
    res.set?.("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return res.json(result.payload);
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetFeaturedRestaurants error:", error);
    res.status(500).json({ message: "Lỗi tải quán ăn nổi bật" });
  }
};

// @desc    Get single restaurant by ID
// @route   GET /api/restaurants/:id
// @access  Public
export const getRestaurantById = async (req, res) => {
  try {
    const id = String(req.params.id);
    const ifNoneMatch = req.headers?.["if-none-match"];

    const loadDetail = async () => {
      const [restaurant, linkedPosts] = await Promise.all([
        Restaurant.findById(id).lean(),
        Post.find({ restaurant: id })
          .select("author content images rating createdAt")
          .sort({ createdAt: -1, _id: -1 })
          .populate("author", "username fullName")
          .lean(),
      ]);
      if (!restaurant) return null;
      restaurant.reviews = [...linkedPosts.map(postRestaurantReview), ...(restaurant.reviews || [])];

      const payload = { success: true, restaurant };
      const payloadEtag = etag(JSON.stringify(payload));
      return { payload, etag: payloadEtag };
    };

    const result = await detailCache(id, loadDetail);
    if (!result) {
      return res.status(404).json({ message: "Không tìm thấy quán ăn" });
    }

    if (ifNoneMatch && ifNoneMatch === result.etag) {
      res.set?.("ETag", result.etag);
      res.set?.("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
      return res.status(304).end();
    }

    res.set?.("ETag", result.etag);
    res.set?.("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return res.json(result.payload);
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetRestaurantById error:", error);
    res.status(500).json({ message: "Lỗi tải chi tiết quán ăn" });
  }
};

// @desc    Get nearby restaurants using GeoJSON coordinates
// @route   GET /api/restaurants/nearby
// @access  Public
export const getNearbyRestaurants = async (req, res) => {
  try {
    const { lng, lat, radiusKm = 5 } = req.query;
    const { limit } = pagination(req.query);

    if (!lng || !lat) {
      return res.status(400).json({ message: "Vui lòng cung cấp tọa độ lng và lat" });
    }

    const longitude = Number(lng);
    const latitude = Number(lat);
    const radiusMeters = Number(radiusKm) * 1000;
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude) ||
        longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90 ||
        !Number.isFinite(radiusMeters) || radiusMeters <= 0 || radiusMeters > 100000) {
      return res.status(400).json({ message: "Tọa độ hoặc bán kính không hợp lệ (tối đa 100 km)" });
    }

    const restaurants = await Restaurant.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
          $maxDistance: radiusMeters,
        },
      },
    }).limit(limit);

    res.json({
      success: true,
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetNearbyRestaurants error:", error);
    res.status(500).json({ message: "Lỗi tìm kiếm quán ăn lân cận" });
  }
};

// @desc    Get distinct categories and districts for filtering
// @route   GET /api/restaurants/meta/filters
// @access  Public
export const getFilterMeta = async (req, res) => {
  try {
    const [categories, districts] = await Promise.all([
      Restaurant.distinct("category"),
      Restaurant.distinct("district"),
    ]);

    res.json({
      success: true,
      categories: categories.filter(Boolean).sort((a, b) => a.localeCompare(b, "vi")),
      districts: districts.filter(Boolean).sort((a, b) => a.localeCompare(b, "vi")),
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("GetFilterMeta error:", error);
    res.status(500).json({ message: "Lỗi lấy thông tin bộ lọc" });
  }
};

export async function loadMapPayload(query, limit = 0, options = {}) {
    const cacheKey = JSON.stringify({ query, limit }, (_key, value) =>
      value instanceof RegExp ? { pattern: value.source, flags: value.flags } : value);
    return mapCache(cacheKey, async () => {
      let restaurants;
      const isDefault = !limit && JSON.stringify(query) === JSON.stringify({ $and: [{ "location.coordinates.0": { $exists: true } }] });
      try {
        const queryPromise = Restaurant.find(
          query,
          "name category district rating total_reviews image_url location"
        )
          // The map does not need popularity ordering: render every matching point.
          .limit(limit)
          .maxTimeMS(20000)
          .setOptions({ timeoutMS: 25000 })
          .lean();

        // If the query takes longer than 1.2s (e.g. slow Atlas cold read), fall back to disk snapshot
        if (isDefault) {
          let timer;
          const slowTimeout = new Promise((_, reject) => {
            timer = setTimeout(() => {
              const err = new Error("Database read slow; falling back to snapshot");
              err.code = "DB_SLOW";
              reject(err);
            }, 1200);
          });
          try {
            restaurants = await Promise.race([queryPromise, slowTimeout]);
          } finally {
            clearTimeout(timer);
          }
        } else {
          restaurants = await queryPromise;
        }
      } catch (err) {
        if (isDefault) {
          const snapshot = await loadDiskSnapshot();
          if (snapshot) return snapshot;
        }
        throw err;
      }
      const json = JSON.stringify({ success: true, count: restaurants.length, restaurants });
      const plain = Buffer.from(json);
      const compressed = await compress(plain);
      if (isDefault && restaurants.length > 0 && !restaurants[0]?.name?.startsWith('Restaurant ') && process.env.NODE_ENV !== 'test') {
        saveDiskSnapshot(compressed);
      }
      return { plain, compressed, plainEtag: etag(plain), gzipEtag: etag(compressed) };
    }, options);
}

// Refresh before TTL, preserving the existing freshness bound.
let stopMapRefresh;
export function startMapRefresh() {
  if (stopMapRefresh) return;
  stopMapRefresh = startRefreshLoop({
    interval: 180000,
    isReady: () => mongoose.connection.readyState === 1,
    load: () => loadMapPayload(
      { $and: [{ "location.coordinates.0": { $exists: true } }] }, 0, { refresh: true }
    ),
    onError: (error, delay) => console.warn('Map refresh failed', {
      name: error.name, code: error.code,
      message: error.message, retryInSeconds: delay / 1000,
    }),
  });
}

// Small name-only index for instant client-side tag suggestions.
export const getRestaurantTags = async (_req, res) => {
  try {
    let restaurants;
    try {
      restaurants = await searchCache("tag-names", () => Restaurant.find({}, "name district").lean());
    } catch {
      const snap = loadDiskSnapshot();
      if (snap) {
        const parsed = JSON.parse(snap.plain.toString());
        restaurants = (parsed.restaurants || []).map(r => ({ _id: r._id, name: r.name, district: r.district }));
      } else {
        throw new Error("Cannot load tag names");
      }
    }
    res.set("Cache-Control", "private, max-age=60");
    res.json({ success: true, restaurants });
  } catch {
    res.status(500).json({ message: "Không tải được gợi ý nhà hàng" });
  }
};

export function hasFreshRestaurantResponse(req) {
  if (req.method !== "GET") return false;
  try {
    if (req.path === "/featured") {
      const { page, limit, skip } = pagination({ page: req.query.page, limit: 12 });
      return featuredCache.has(`${page}:${limit}:${skip}`);
    }
    if (req.path === "/map" && !["q", "search", "district", "category", "minRating"].some(key => req.query[key])) {
      const { limit } = pagination(req.query);
      return mapCache.has(JSON.stringify({ query: { $and: [{ "location.coordinates.0": { $exists: true } }] }, limit }));
    }
  } catch { return false; }
  return false;
}
