import { createInflightReads } from "../utils/inflight.js";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// Automatically attach token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("yumpath-token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token expiry
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token if invalid or expired
      localStorage.removeItem("yumpath-token");
      localStorage.removeItem("yumpath-user");
    }
    return Promise.reject(error);
  }
);

const shareRead = createInflightReads();
function readOnce(path, params) {
  const key=JSON.stringify([localStorage.getItem("yumpath-token") || "",path,params || null]);
  return shareRead(key,()=>api.get(path,{params}));
}

// Auth APIs
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => readOnce("/auth/me"),
};

// User APIs
export const userAPI = {
  getPublicProfile: (id) => readOnce(`/users/public/${encodeURIComponent(id)}`),
  updateProfile: (formData) =>
    api.put("/users/profile", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  getFavorites: () => readOnce("/users/favorites"),
  getFavoriteCounts: () => readOnce("/users/favorites", { countsOnly: true }),
  toggleFavoriteRestaurant: (restaurantId) =>
    api.post(`/users/favorites/restaurant/${restaurantId}`),
  toggleFavoritePost: (postId) =>
    api.post(`/users/favorites/post/${postId}`),
};

// Restaurant APIs
let mapRequest = null;
let mapResponse = null;
let mapExpires = 0;
function getMap(params) {
  if (params && Object.keys(params).length) return readOnce("/restaurants/map", params);
  if (mapResponse && Date.now() < mapExpires) return Promise.resolve(mapResponse);
  if (mapRequest) return mapRequest;
  mapRequest = api.get("/restaurants/map").then(response => {
    mapResponse = response;
    mapExpires = Date.now() + 30000;
    return response;
  }).finally(() => { mapRequest = null; });
  return mapRequest;
}
let tagRequest = null;
let tagResponse = null;
let tagExpires = 0;
function getTags() {
  if (tagResponse && Date.now() < tagExpires) return Promise.resolve(tagResponse);
  if (tagRequest) return tagRequest;
  tagRequest = api.get("/restaurants/tags").then(response => {
    tagResponse = response;
    tagExpires = Date.now() + 60000;
    return response;
  }).finally(() => { tagRequest = null; });
  return tagRequest;
}
export const restaurantAPI = {
  getMapReviewSignals: () => readOnce("/restaurants/map/review-signals"),
  getTags,
  getRestaurants: (params) => readOnce("/restaurants", params),
  getFeatured: (page = 1) => readOnce("/restaurants/featured", { page }),
  getById: (id) => readOnce(`/restaurants/${id}`),
  getMap,
  getNearby: (params) => readOnce("/restaurants/nearby", params),
  getFilterMeta: () => readOnce("/restaurants/meta/filters"),
};

// Post APIs
export const postAPI = {
  getActivity: (kind) => readOnce("/posts/activity", {kind}),
  getExplore: (params) => readOnce("/posts/explore", params),
  getRestaurantReviews: (params) => readOnce("/posts/restaurant-reviews", params),
  createPost: (formData) =>
    api.post("/posts", formData, {
      timeout: 120000,
      headers: { "Content-Type": "multipart/form-data" },
    }),
  getPosts: (params) => readOnce("/posts", params),
  getById: (id) => readOnce(`/posts/${id}`),
  toggleLike: (id) => api.post(`/posts/${id}/like`),
  addComment: (id, data) => api.post(`/posts/${id}/comment`, data),
  deletePost: (id) => api.delete(`/posts/${id}`),
};

// AI Chatbot API
export const chatAPI = {
  sendMessage: (payload) => api.post("/chat", payload, { timeout: 45000 }),
};

export default api;
