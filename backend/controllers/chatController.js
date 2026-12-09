import Restaurant from "../models/Restaurant.js";
import { normalizeSearch, typoDistance } from "../utils/fuzzySearch.js";

const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
const CHAT_NEARBY_RADIUS_KM = 2;
const CHAT_NEARBY_RADIUS_METERS = CHAT_NEARBY_RADIUS_KM * 1000;
const GROQ_MODELS = [...new Set([
  DEFAULT_GROQ_MODEL,
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
  "llama-3.1-8b-instant",
])];
const CHAT_INTENTS = new Set([
  "nearby_search",
  "nearby_page_help",
  "restaurant_lookup",
  "food_search",
  "app_navigation",
  "app_help",
  "location_list",
  "category_list",
  "greeting",
  "out_of_scope",
  "unclear",
]);
const APP_PAGES = [
  { label: "Trang chủ", to: "/", aliases: ["trang chu", "home"] },
  { label: "Khám phá", to: "/explore", aliases: ["kham pha", "bang tin", "feed", "cong dong"] },
  { label: "Gần đây", to: "/nearby", aliases: ["gan day", "ban do", "yum maps", "map", "chi duong"] },
  { label: "Yêu thích", to: "/favorites", aliases: ["yeu thich", "quan da luu", "bai da luu", "favorites"] },
  { label: "Tìm kiếm", to: "/search", aliases: ["tim kiem", "bo loc", "search"] },
  { label: "Trang cá nhân", to: "/user", aliases: ["trang ca nhan", "ho so ca nhan", "tai khoan", "profile"] },
];
const APP_NAVIGATION_CUE = /\b(mo|vao|di toi|toi trang|chuyen toi|chuyen den|truy cap|open|go to)\b/;
const APP_HELP_CUE = /\b(cach|lam sao|o dau|cho nao|nut nao|thanh nao|huong dan|su dung|tim o dau|mo nhu nao)\b/;
const NAME_QUERY_FILLERS = new Set([
  "toi", "minh", "ban", "cho", "hoi", "tim", "kiem", "quan", "nha", "hang",
  "xem", "review", "danh", "gia", "thong", "tin", "ten", "nay", "no", "do",
  "ve", "nao", "giup", "nhe", "nha", "la", "co", "khong", "muon", "biet",
  "dua", "ra", "hay", "liet", "ke", "sach", "nhan", "xet", "bai", "danhgia",
  "restaurant", "the", "nao", "gi", "give", "show", "list", "about", "please", "of",
  "gan", "day", "nhat", "xung", "quanh", "nearby", "near", "me", "vi", "tri", "nguoi",
  // Common branch labels that users often include in parentheses.
  "본점",
]);
const NAME_LOOKUP_CUE = /\b(?:review|danh gia|thong tin|ten quan|xem|nha hang|quan nay)\b/i;
const NAME_WORDS = (value) => normalizeSearch(value).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

async function requestGroq(apiKey, messages, { temperature = 0.1, maxTokens = 120 } = {}) {
  let response = null;
  let data = null;
  try {
    for (const modelName of GROQ_MODELS) {
      response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages,
          temperature,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
        }),
      });
      data = await response.json().catch(() => ({}));
      if (response.ok || response.status !== 404) break;
    }
    return { response, data };
  } catch (error) {
    return { response, data, error };
  }
}

function findAppPage(message) {
  const normalized = normalizeSearch(message);
  return APP_PAGES.find((page) => page.aliases.some((alias) => normalized.includes(alias))) || null;
}

function pageInstructions(page) {
  const instructions = {
    "Trang chủ": "Bạn có thể bấm logo YumPath ở góc trên bên trái hoặc mục “Trang chủ” trên thanh menu.",
    "Khám phá": "Bạn bấm “Khám phá” trên thanh menu đầu trang, nằm giữa “Trang chủ” và “Gần đây”. Đây là bảng tin review và chia sẻ của cộng đồng.",
    "Gần đây": "Bạn bấm “Gần đây” trên thanh menu đầu trang để mở bản đồ. Trong bản đồ, nút định vị ở góc phải xin vị trí hiện tại; bạn có thể tìm quán, lọc loại hình và phạm vi rồi chọn một ghim để xem quán hoặc chỉ đường.",
    "Yêu thích": "Bạn bấm “Yêu thích” trên thanh menu đầu trang. Mục này cần đăng nhập; tại đây có quán đã lưu và bài đã lưu/đã thích.",
    "Tìm kiếm": "Bạn bấm biểu tượng kính lúp ở bên phải thanh menu đầu trang. Trang tìm kiếm có ô từ khóa, sắp xếp và bộ lọc loại hình, khu vực, số sao, ảnh.",
    "Trang cá nhân": "Bạn bấm ảnh đại diện ở góc trên bên phải để mở trang cá nhân. Bạn cần đăng nhập để xem và cập nhật hồ sơ.",
  };
  return instructions[page.label] || `Bạn có thể mở mục “${page.label}” từ thanh điều hướng của YumPath.`;
}

function navigationAnswer(page) {
  return {
    reply: `${pageInstructions(page)} Mình để nút mở trang ngay bên dưới.`,
    restaurants: [],
    navigation: { to: page.to, label: `Mở ${page.label}` },
  };
}

function uniqueDisplayValues(values = []) {
  const unique = new Map();
  for (const value of values) {
    if (typeof value !== "string" || !value.trim()) continue;
    const trimmed = value.trim();
    const key = normalizeSearch(trimmed);
    if (!unique.has(key)) unique.set(key, trimmed);
  }
  return [...unique.values()].sort((a, b) => a.localeCompare(b, "vi"));
}

function asksForLocationList(message) {
  const normalized = normalizeSearch(message);
  const original = String(message).toLocaleLowerCase("vi");
  const mentionsArea = /\b(phuong|quan|khu vuc|ward|district)\b/.test(normalized);
  const asksForList = /\b(nhung|cac|liet ke|danh sach|nao trong|trong nay|trong day|bao nhieu)\b/.test(normalized);
  const asksToFindFood = /\b(tim|goi y|quan an|mon an|gan toi|gan day|quanh day)\b/.test(normalized) ||
    /\bquán\b|\bnhà hàng\b/.test(original);
  return mentionsArea && asksForList && !asksToFindFood;
}

function asksForCategoryList(message) {
  const normalized = normalizeSearch(message);
  return /\b(loai hinh|the loai|danh muc|category)\b/.test(normalized) &&
    /\b(nhung|cac|liet ke|danh sach|nao|bao nhieu)\b/.test(normalized);
}

function getApplicationGuide(message) {
  const normalized = normalizeSearch(message);
  if (/\b(ban la ai|ban la gi|ban ten gi|ten ban la gi|ten cua ban la gi|ban la yumai|ban lam gi|ban co the lam gi|who are you|what are you)\b/.test(normalized)) {
    return {
      reply: "Mình là YumAI, trợ lý ẩm thực của YumPath. Mình có thể tìm quán ăn, tra review đang có trong dữ liệu YumPath và hướng dẫn bạn sử dụng các tính năng của ứng dụng.",
      restaurants: [],
    };
  }

  const page = findAppPage(normalized);
  const wantsNavigation = APP_NAVIGATION_CUE.test(normalized);
  const asksHow = APP_HELP_CUE.test(normalized);

  if (page && wantsNavigation) return navigationAnswer(page);

  if (/\b(dang nhap|dang ky|tao tai khoan)\b/.test(normalized)) {
    return {
      reply: "Nút “Đăng nhập” nằm ở góc trên bên phải thanh menu. Bấm nút đó rồi chọn đăng nhập hoặc chuyển sang đăng ký. Bạn cần tài khoản để đăng review, thích/bình luận bài viết và lưu quán.",
      restaurants: [],
    };
  }

  if (/\b(dang xuat|log out|logout)\b/.test(normalized)) {
    return {
      reply: "Mình không đăng xuất thay bạn. Bấm ảnh đại diện ở góc trên bên phải để vào trang cá nhân, rồi chọn “Đăng xuất”.",
      restaurants: [],
      navigation: { to: "/user", label: "Mở Trang cá nhân" },
    };
  }

  if (/\b(viet|dang|tao|chia se)\b/.test(normalized) && /\b(review|bai viet|trai nghiem|danh gia)\b/.test(normalized)) {
    return {
      reply: "Để viết review cho một quán, mở trang chi tiết quán rồi bấm biểu tượng cây bút “Viết review”; bạn có thể nhập nội dung, chọn số sao và thêm ảnh. Bạn cũng có thể vào “Khám phá” để mở khung chia sẻ, gắn quán và đăng bài. Cần đăng nhập để đăng.",
      restaurants: [],
      navigation: { to: "/explore", label: "Mở Khám phá" },
    };
  }

  if (asksHow && /\b(tim quan|loc khu vuc|loc quan|bo loc|sap xep)\b/.test(normalized)) {
    return {
      reply: "Bấm biểu tượng kính lúp ở bên phải thanh menu để mở “Tìm kiếm”. Nhập tên quán, loại hình hoặc khu vực; bên dưới có bộ lọc loại hình, khu vực, số sao và ảnh, cùng lựa chọn sắp xếp.",
      restaurants: [],
      navigation: { to: "/search", label: "Mở Tìm kiếm" },
    };
  }

  if (asksHow && /\b(review|danh gia)\b/.test(normalized)) {
    return {
      reply: "Để xem review, bấm biểu tượng kính lúp ở bên phải thanh menu, tìm tên quán rồi mở kết quả. Trang chi tiết quán có phần “Review từ thực khách”; trên “Khám phá” bạn cũng có thể xem các bài review cộng đồng.",
      restaurants: [],
      navigation: { to: "/search", label: "Tìm quán để xem review" },
    };
  }

  if (/\b(luu|yeu thich|bo luu)\b/.test(normalized) && /\b(quan|bai viet|review|dia diem)\b/.test(normalized)) {
    return {
      reply: "Mình không tự thay đổi danh sách của bạn. Để lưu quán, mở trang chi tiết quán rồi bấm “Lưu quán yêu thích”; để lưu bài viết, bấm biểu tượng dấu trang trên bài. Các thao tác này cần đăng nhập. Danh sách nằm ở mục “Yêu thích” trên thanh menu đầu trang.",
      restaurants: [],
      navigation: { to: "/favorites", label: "Mở Yêu thích" },
    };
  }

  if (/\b(tha tim|like|thich bai|binh luan|comment)\b/.test(normalized)) {
    return {
      reply: "Mình không tự tương tác thay bạn. Trong “Khám phá”, các nút trái tim, bình luận và dấu trang nằm ngay dưới mỗi bài viết. Bạn cần đăng nhập để dùng các thao tác này.",
      restaurants: [],
      navigation: { to: "/explore", label: "Mở Khám phá" },
    };
  }

  if (/\b(chinh sua|sua|cap nhat|doi)\b/.test(normalized) && /\b(ho so|tai khoan|anh dai dien|anh bia|ten hien thi|bio)\b/.test(normalized)) {
    return {
      reply: "Mình không thể sửa hồ sơ thay bạn. Sau khi đăng nhập, bấm ảnh đại diện ở góc trên bên phải, chỉnh thông tin trong phần “Chỉnh sửa thông tin tài khoản”, rồi bấm “Lưu thay đổi”. Ảnh đại diện và ảnh bìa cũng đổi tại trang cá nhân.",
      restaurants: [],
      navigation: { to: "/user", label: "Mở Trang cá nhân" },
    };
  }

  if (/\b(xoa|go bo)\b/.test(normalized) && /\b(bai viet|review|binh luan)\b/.test(normalized)) {
    return {
      reply: "Mình không thể xóa nội dung thay bạn. Giao diện YumPath hiện chưa có nút xóa bài/review trên bảng tin; nếu bạn muốn, mình có thể chỉ cách xem lại bài đã đăng trong “Khám phá”.",
      restaurants: [],
      navigation: { to: "/explore", label: "Mở Khám phá" },
    };
  }

  if (page && asksHow) return navigationAnswer(page);

  const asksWhereIsMenu = /\b(thanh nao|o dau|cho nao|muc nao|mo yumpath|dieu huong|thanh menu)\b/.test(normalized);
  if (asksWhereIsMenu || /\b(cach su dung yumpath|huong dan yumpath|yumpath co nhung gi|trang nay co gi)\b/.test(normalized)) {
    return {
      reply: "Thanh menu nằm ở đầu trang: “Trang chủ”, “Khám phá”, “Gần đây”, “Yêu thích”. Biểu tượng kính lúp bên phải mở “Tìm kiếm”; ảnh đại diện hoặc nút “Đăng nhập” ở góc phải mở tài khoản. Bạn có thể hỏi mình cách dùng riêng từng mục.",
      restaurants: [],
    };
  }

  if (page && (normalized.includes("o dau") || normalized.includes("cho nao"))) return navigationAnswer(page);

  return null;
}

async function getReadOnlyDataAnswer(message) {
  try {
  if (asksForLocationList(message)) {
    const locations = uniqueDisplayValues(await Restaurant.distinct("district"));
    if (!locations.length) {
      return { reply: "Hiện dữ liệu YumPath chưa có khu vực nào để liệt kê.", restaurants: [] };
    }
    return {
      reply: `Các khu vực (trường “Khu vực” trong dữ liệu quán) đang có trên YumPath — ${locations.length} khu vực:\n${locations.map((location) => `• ${location}`).join("\n")}`,
      restaurants: [],
      navigation: { to: "/search", label: "Mở bộ lọc khu vực" },
    };
  }

  if (asksForCategoryList(message)) {
    const categories = uniqueDisplayValues(await Restaurant.distinct("category"));
    return {
      reply: categories.length
        ? `Các loại hình đang có trong dữ liệu YumPath — ${categories.length} loại:\n${categories.map((category) => `• ${category}`).join("\n")}`
        : "Hiện dữ liệu YumPath chưa có loại hình nào để liệt kê.",
      restaurants: [],
      navigation: { to: "/search", label: "Mở bộ lọc loại hình" },
    };
  }

  const normalized = normalizeSearch(message);
  if (/\b(bao nhieu|tong so|so luong)\b/.test(normalized) && /\b(quan an|nha hang|dia diem an uong)\b/.test(normalized)) {
    const count = await Restaurant.countDocuments();
    return { reply: `Hiện YumPath có ${count.toLocaleString("vi-VN")} quán ăn trong dữ liệu.`, restaurants: [] };
  }

  return null;
  } catch (error) {
    console.warn("YumAI read-only data query failed:", error.message);
    return {
      reply: "Mình chưa đọc được dữ liệu YumPath lúc này. Bạn thử lại sau nhé; các câu hỏi cách mở và sử dụng trang vẫn có thể hỏi mình.",
      restaurants: [],
    };
  }
}

function classifyQuestionLocally(message) {
  const normalized = normalizeSearch(message);
  if (/^(hi|hello|chao|xin chao|hey|alo)[!.\s]*$/.test(normalized)) {
    return { intent: "greeting", restaurantQuery: "" };
  }
  const asksProgrammingOrUnrelated = /\b(viet code|code.*python|python.*code|bai tap|giai toan|thoi tiet|chinh tri|dich thuat|viet email)\b/.test(normalized) ||
    (/\bpython\b/.test(normalized) && !/\b(quan|cafe|ca phe|nha hang)\b/.test(normalized));
  if (asksProgrammingOrUnrelated) {
    return { intent: "out_of_scope", restaurantQuery: "" };
  }
  const hasNamedRestaurant = /\p{Lu}{2,}/u.test(message);
  if (hasNamedRestaurant || (!wantsNearby(message) && NAME_LOOKUP_CUE.test(normalized))) {
    return { intent: "restaurant_lookup", restaurantQuery: message };
  }
  if (wantsNearby(message)) return { intent: "nearby_search", restaurantQuery: "" };
  if (/\b(quan|nha hang|mon an|mon ngon|do uong|cafe|ca phe|tra sua|lau|nuong|review|danh gia)\b/.test(normalized)) {
    return { intent: "food_search", restaurantQuery: "" };
  }
  if (/\b(yumpath|trang chu|kham pha|gan day|yeu thich|tim kiem|tai khoan|ho so|review|quan an)\b/.test(normalized)) {
    return { intent: "app_help", restaurantQuery: "" };
  }
  return { intent: "unclear", restaurantQuery: "" };
}

async function classifyQuestion(apiKey, message, history) {
  const messages = [
    {
      role: "system",
      content: [
        "Đọc TOÀN BỘ câu hiện tại và ngữ cảnh hội thoại ngắn trước khi phân loại. Không quyết định chỉ vì thấy riêng một từ như 'gần đây'.",
        "Phân loại vào đúng một intent:",
        "- nearby_search: người dùng muốn tìm/gợi ý quán quanh vị trí hiện tại hoặc khu vực gần họ.",
        "- nearby_page_help: người dùng hỏi cách mở/đi tới mục hoặc trang 'Gần đây' của ứng dụng.",
        "- restaurant_lookup: hỏi thông tin/review về một quán cụ thể; nếu tên đã được nhắc ở lịch sử thì dùng tên đó.",
        "- food_search: tìm quán, món, loại ẩm thực hoặc gợi ý ăn uống nói chung.",
        "- app_navigation: yêu cầu mở hoặc đi tới bất kỳ trang nào trên YumPath (Trang chủ, Khám phá, Gần đây, Yêu thích, Tìm kiếm, Trang cá nhân).",
        "- app_help: hỏi cách dùng tính năng hoặc vị trí nút/thanh menu trên YumPath; trả lời hướng dẫn, không tự thao tác thay người dùng.",
        "- location_list: hỏi danh sách phường/quận/khu vực có trong dữ liệu YumPath.",
        "- category_list: hỏi các loại hình quán có trong dữ liệu YumPath.",
        "- greeting: chỉ chào hỏi xã giao.",
        "- out_of_scope: nội dung không liên quan ẩm thực hoặc cách dùng YumPath.",
        "- unclear: chưa đủ thông tin để biết người dùng muốn gì.",
        "Trả JSON hợp lệ duy nhất: {\"intent\":\"...\",\"restaurantQuery\":\"tên quán cần tra nếu có, nếu không để trống\"}.",
        "Đọc nguyên câu hỏi cùng lịch sử trước khi chọn; 'quán gần đây' là tìm quán còn 'mở mục Gần đây' là điều hướng.",
        "Các thao tác như đăng bài, lưu quán, thích/bình luận hoặc sửa hồ sơ chỉ được hướng dẫn để người dùng tự làm; không được tuyên bố đã làm thay.",
      ].join("\n"),
    },
    ...history
      .filter((item) => item && typeof item.text === "string" && item.text.trim())
      .slice(-5)
      .map((item) => ({
        role: item.role === "model" ? "assistant" : "user",
        content: item.text.trim().slice(0, 300),
      })),
    { role: "user", content: message },
  ];

  const result = await requestGroq(apiKey, messages, { temperature: 0, maxTokens: 100 });
  if (result.error || !result.response?.ok) return { error: result.error, response: result.response, data: result.data };

  try {
    const parsed = JSON.parse(result.data?.choices?.[0]?.message?.content || "{}");
    const intent = CHAT_INTENTS.has(parsed.intent) ? parsed.intent : "unclear";
    return {
      intent,
      restaurantQuery: typeof parsed.restaurantQuery === "string" ? parsed.restaurantQuery.trim().slice(0, 160) : "",
    };
  } catch {
    return { intent: "unclear", restaurantQuery: "" };
  }
}

let restaurantNameRows = null;
let restaurantNameRowsExpires = 0;
let restaurantNameRowsPromise = null;

function extractRestaurantNameQuery(message) {
  const withoutParenthetical = String(message).replace(/\([^)]*\)/g, " ");
  const tokens = NAME_WORDS(withoutParenthetical).filter(
    (token) => token.length > 1 && !/^\d+$/.test(token) && !NAME_QUERY_FILLERS.has(token)
  );
  return tokens.join(" ");
}

function getRequestedReviewCount(message) {
  const normalized = normalizeSearch(message);
  const match = normalized.match(/\b(\d{1,3})\s*(?:reviews?|danh gia|nhan xet)\b/);
  if (!match) return 0;
  const count = Number(match[1]);
  return count > 0 ? Math.min(count, 10) : 0;
}

function formatRequestedReviews(restaurant, requestedCount) {
  const reviews = (restaurant.reviews || [])
    .filter((review) => typeof review.content === "string" && review.content.trim())
    .slice(0, requestedCount);
  const location = restaurant.district ? ` ở ${restaurant.district}` : "";

  if (!reviews.length) {
    return `Mình tìm thấy ${restaurant.name}${location}, nhưng YumPath hiện chưa lưu nội dung review cho quán này.`;
  }

  const reviewList = reviews.map((review, index) => {
    const reviewer = review.reviewer_name?.trim();
    const rating = review.rating?.trim();
    const details = [reviewer, rating].filter(Boolean).join(" · ");
    const content = review.content.trim();
    const excerpt = content.length > 500 ? `${content.slice(0, 497).trimEnd()}...` : content;
    return `${index + 1}. ${details ? `${details}\n` : ""}${excerpt}`;
  });
  const countNote = reviews.length < requestedCount
    ? `YumPath hiện chỉ có ${reviews.length} review với nội dung để hiển thị.`
    : `Đây là ${reviews.length} review đang có trong YumPath.`;

  return `${countNote} của ${restaurant.name}${location} (đánh giá chung ${Number(restaurant.rating || 0).toFixed(1)} sao):\n\n${reviewList.join("\n\n")}`;
}

function notFoundRestaurantReply(query) {
  return `Mình chưa tìm thấy “${query}” trong dữ liệu YumPath. YumPath hiện lưu review theo từng quán ăn; nếu bạn muốn xem review của một quán nằm trong địa điểm này, gửi tên quán cụ thể nhé.`;
}

function scoreRestaurantName(query, name) {
  const queryWords = NAME_WORDS(query);
  const nameWords = NAME_WORDS(name);
  if (!queryWords.length || !nameWords.length) return null;

  let exactWords = 0;
  let matchedWords = 0;
  let totalSimilarity = 0;

  for (const queryWord of queryWords) {
    const maxDistance = queryWord.length < 4 ? 0 : queryWord.length < 8 ? 1 : 2;
    let bestDistance = maxDistance + 1;
    for (const nameWord of nameWords) {
      const distance = typoDistance(nameWord, queryWord, maxDistance);
      if (distance < bestDistance) bestDistance = distance;
      if (bestDistance === 0) break;
    }
    if (bestDistance <= maxDistance) {
      matchedWords += 1;
      totalSimilarity += 1 - bestDistance / queryWord.length;
      if (bestDistance === 0) exactWords += 1;
    }
  }

  if (matchedWords === 0) return null;
  return {
    exactWords,
    coverage: matchedWords / queryWords.length,
    score: totalSimilarity / queryWords.length,
  };
}

async function getRestaurantNameRows() {
  if (restaurantNameRows && Date.now() < restaurantNameRowsExpires) {
    return restaurantNameRows;
  }
  if (!restaurantNameRowsPromise) {
    restaurantNameRowsPromise = Restaurant.find({}, "name rating total_reviews")
      .lean()
      .then((rows) => {
        restaurantNameRows = rows;
        restaurantNameRowsExpires = Date.now() + 10 * 60 * 1000;
        return rows;
      })
      .finally(() => {
        restaurantNameRowsPromise = null;
      });
  }
  return restaurantNameRowsPromise;
}

async function findNameLookup(message, force = false) {
  const query = extractRestaurantNameQuery(message);
  const queryWords = NAME_WORDS(query);
  const hasUppercaseName = /\p{Lu}{2,}/u.test(message);
  const hasLookupCue = NAME_LOOKUP_CUE.test(normalizeSearch(message));
  const looksLikeNameLookup = force
    ? queryWords.length > 0
    :
    (queryWords.length >= 2 && (hasLookupCue || hasUppercaseName)) ||
    (queryWords.length === 1 && queryWords[0].length >= 4 && (hasLookupCue || hasUppercaseName));

  if (!looksLikeNameLookup) return null;

  const rows = await getRestaurantNameRows();
  const ranked = rows
    .map((row) => ({ row, match: scoreRestaurantName(query, row.name || "") }))
    .filter((item) => item.match)
    .sort(
      (a, b) =>
        b.match.coverage - a.match.coverage ||
        b.match.score - a.match.score ||
        b.match.exactWords - a.match.exactWords ||
        (b.row.total_reviews || 0) - (a.row.total_reviews || 0)
    );

  const exact = ranked.find((item) => item.match.exactWords === queryWords.length);
  if (exact) return { type: "exact", query, restaurantId: exact.row._id };

  const suggestions = ranked
    .filter((item) => item.match.coverage >= 0.66 && item.match.score >= 0.6)
    .slice(0, 4);
  if (suggestions.length > 0) {
    return {
      type: "suggestion",
      query,
      restaurantIds: suggestions.map((item) => item.row._id),
    };
  }

  return { type: "not_found", query };
}

const STOP_WORDS = new Set([
  "tôi", "mình", "bạn", "cho", "hỏi", "tìm", "kiếm", "quán", "ăn", "nhà", "hàng",
  "nào", "ngon", "ở", "đâu", "gần", "đây", "có", "không", "được", "với", "và",
  "là", "của", "các", "những", "một", "vài", "gợi", "ý", "giúp", "nhé", "nha",
  "ạ", "đi", "chơi", "noel", "giáng", "sinh", "ẩm", "thực", "món", "đồ", "uống",
  "muốn", "cần", "xem", "top", "nhất", "hay", "về", "trong", "khu", "vực", "giá"
]);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractKeywords(text) {
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return [...new Set(cleaned)].slice(0, 6);
}

function wantsNearby(text) {
  return /(gần đây|quanh đây|gần nhất|gần mình|gần tôi|gần vị trí|vị trí hiện tại|nearby|near me|near my location|xung quanh)/i.test(text);
}

async function findRelevantRestaurants(message, userLocation, forceNearby = false) {
  const keywords = extractKeywords(message);
  const projection = {
    name: 1,
    category: 1,
    district: 1,
    rating: 1,
    total_reviews: 1,
    image_url: 1,
    location: 1,
    reviews: { $slice: 2 },
  };

  const hasValidCoords =
    userLocation &&
    Number.isFinite(Number(userLocation.lat)) &&
    Number.isFinite(Number(userLocation.lng));

  let restaurants = [];

  if ((forceNearby || wantsNearby(message)) && hasValidCoords) {
    const lat = Number(userLocation.lat);
    const lng = Number(userLocation.lng);

    const geoQuery = {
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [lng, lat] },
          $maxDistance: CHAT_NEARBY_RADIUS_METERS,
        },
      },
    };

    if (keywords.length > 0) {
      const regexList = keywords.map((k) => new RegExp(escapeRegex(k), "i"));
      geoQuery.$or = [
        { name: { $in: regexList } },
        { category: { $in: regexList } },
        { district: { $in: regexList } },
      ];
    }

    return Restaurant.find(geoQuery, projection).limit(4).lean();
  }

  if (restaurants.length === 0 && keywords.length > 0) {
    const regexList = keywords.map((k) => new RegExp(escapeRegex(k), "i"));
    restaurants = await Restaurant.find(
      {
        $or: [
          { name: { $in: regexList } },
          { category: { $in: regexList } },
          { district: { $in: regexList } },
          { "reviews.content": { $in: regexList } },
        ],
      },
      projection
    )
      .sort({ rating: -1, total_reviews: -1 })
      .limit(6)
      .lean();
  }

  // Fallback to top-rated restaurants so the AI always has real YumPath data
  if (restaurants.length === 0) {
    restaurants = await Restaurant.find({}, projection)
      .sort({ rating: -1, total_reviews: -1 })
      .limit(6)
      .lean();
  }

  return restaurants;
}

function formatRestaurantsForPrompt(restaurants) {
  return restaurants.map((r) => ({
    id: String(r._id),
    name: r.name,
    category: r.category || "Chưa phân loại",
    district: r.district || "TP.HCM",
    rating: r.rating ?? 0,
    total_reviews: r.total_reviews ?? 0,
    sample_reviews: (r.reviews || [])
      .map((rv) => (rv.content || "").slice(0, 140))
      .filter(Boolean),
  }));
}

function formatRestaurantsForClient(restaurants) {
  return restaurants.slice(0, 4).map((r) => ({
    _id: r._id,
    name: r.name,
    category: r.category || "",
    district: r.district || "",
    rating: r.rating ?? 0,
    total_reviews: r.total_reviews ?? 0,
    image_url: r.image_url || "",
  }));
}

export const chatWithAI = async (req, res) => {
  try {
    const rawMessage = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!rawMessage) {
      return res.status(400).json({ message: "Vui lòng nhập nội dung câu hỏi." });
    }
    if (rawMessage.length > 500) {
      return res.status(400).json({ message: "Câu hỏi tối đa 500 ký tự." });
    }

    const confirmation = req.body?.restaurantConfirmation;
    if (confirmation?.action === "reject") {
      return res.json({
        reply: "Không sao nhé. Bạn nhập lại tên quán hoặc thêm khu vực/chi nhánh để mình tìm chính xác hơn.",
        restaurants: [],
      });
    }

    if (confirmation?.action === "accept") {
      if (!/^[a-f\d]{24}$/i.test(String(confirmation.restaurantId || ""))) {
        return res.status(400).json({ message: "Mã quán không hợp lệ." });
      }

      const restaurant = await Restaurant.findById(confirmation.restaurantId, {
        name: 1,
        category: 1,
        district: 1,
        rating: 1,
        total_reviews: 1,
        image_url: 1,
        reviews: { $slice: 3 },
      }).lean();

      if (!restaurant) {
        return res.status(404).json({ message: "Quán này không còn trong dữ liệu YumPath." });
      }

      const reviewLines = (restaurant.reviews || [])
        .map((review) => (review.content || "").trim())
        .filter(Boolean)
        .slice(0, 3);
      const reviewSummary = reviewLines.length
        ? `\nMột vài nhận xét trên YumPath:\n${reviewLines.map((review) => `• ${review.slice(0, 180)}`).join("\n")}`
        : "\nYumPath hiện chưa lưu nội dung review cụ thể cho quán này.";

      return res.json({
        reply: `Đúng rồi, đây là ${restaurant.name}${restaurant.district ? ` ở ${restaurant.district}` : ""}. Quán được đánh giá ${Number(restaurant.rating || 0).toFixed(1)} sao từ ${Number(restaurant.total_reviews || 0)} lượt đánh giá.${reviewSummary}`,
        restaurants: formatRestaurantsForClient([restaurant]),
      });
    }

    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const providedNearbyIntent = req.body?.intent === "nearby_search";

    // Answer site navigation, usage guides, and database-backed option lists directly.
    // These common questions should not fail just because the language model is unavailable.
    const dataAnswer = await getReadOnlyDataAnswer(rawMessage);
    if (dataAnswer) return res.json(dataAnswer);

    const appAnswer = getApplicationGuide(rawMessage);
    if (appAnswer) return res.json(appAnswer);

    const apiKey = process.env.GROQ_API_KEY?.trim();
    let classification = providedNearbyIntent
      ? { intent: "nearby_search", restaurantQuery: "" }
      : apiKey
        ? await classifyQuestion(apiKey, rawMessage, history)
        : classifyQuestionLocally(rawMessage);

    // If Groq times out, returns invalid JSON, or is temporarily unavailable,
    // keep routing supported short questions through local rules.
    if (classification.error || !classification.intent || classification.intent === "unclear") {
      classification = classifyQuestionLocally(rawMessage);
    }

    const { intent, restaurantQuery } = classification;
    if (!apiKey && !providedNearbyIntent && !["greeting", "out_of_scope", "app_help", "app_navigation", "location_list", "category_list", "nearby_search", "unclear"].includes(intent)) {
      return res.status(503).json({ message: "YumAI chưa được cấu hình trên máy chủ. Mình vẫn có thể chỉ cách dùng các mục YumPath." });
    }

    if (intent === "app_navigation" || intent === "app_help") {
      const fallbackPage = findAppPage(rawMessage);
      return res.json(fallbackPage
        ? navigationAnswer(fallbackPage)
        : {
            reply: "Thanh menu nằm ở đầu trang: “Trang chủ”, “Khám phá”, “Gần đây”, “Yêu thích”. Biểu tượng kính lúp bên phải mở “Tìm kiếm”; ảnh đại diện ở góc phải mở trang cá nhân. Mình chỉ hướng dẫn thao tác để bạn tự thực hiện.",
            restaurants: [],
          });
    }

    if (intent === "nearby_page_help") {
      return res.json({
        reply: "Bạn nhấn mục “Gần đây” trên thanh menu phía trên để mở bản đồ. Muốn xem quán quanh vị trí của mình, bật định vị và cho phép YumPath truy cập vị trí nhé.",
        restaurants: [],
        navigation: { to: "/nearby", label: "Mở mục Gần đây" },
      });
    }
    if (intent === "greeting") {
      return res.json({
        reply: "Chào bạn! Mình có thể tìm quán, tra khu vực trong dữ liệu và chỉ bạn cách dùng các mục trên YumPath. Bạn muốn xem gì?",
        restaurants: [],
      });
    }
    if (intent === "out_of_scope") {
      return res.json({
        reply: "Mình chỉ hỗ trợ tìm quán, tra dữ liệu công khai và hướng dẫn cách dùng YumPath nhé.",
        restaurants: [],
      });
    }
    if (intent === "unclear") {
      return res.json({
        reply: "Bạn có thể hỏi về quán/review, danh sách khu vực có trong YumPath, hoặc cách mở và sử dụng các mục trên thanh menu.",
        restaurants: [],
      });
    }

    if (intent === "location_list" || intent === "category_list") {
      const answer = await getReadOnlyDataAnswer(rawMessage);
      if (answer) return res.json(answer);
    }

    const userLocation = req.body?.userLocation || null;
    const isNearbyRequest = intent === "nearby_search";
    const hasValidLocation =
      userLocation &&
      Number.isFinite(Number(userLocation.lat)) &&
      Number.isFinite(Number(userLocation.lng));

    if (isNearbyRequest && !hasValidLocation) {
      if (!providedNearbyIntent) {
        return res.json({ needsLocation: true, intent: "nearby_search" });
      }
      return res.json({
        reply: "Mình chưa lấy được vị trí của bạn. Bạn bật quyền vị trí hoặc nhập quận/phường để mình tìm quán gần đó nhé.",
        restaurants: [],
      });
    }

    if (isNearbyRequest) {
      const nearbyRestaurants = await findRelevantRestaurants(rawMessage, userLocation, true);
      if (nearbyRestaurants.length === 0) {
        return res.json({
          reply: `Mình chưa tìm được quán phù hợp trong bán kính ${CHAT_NEARBY_RADIUS_KM} km. Bạn thử đổi khu vực hoặc tìm theo tên quận nhé.`,
          restaurants: [],
        });
      }

      return res.json({
        reply: `Đây là ${nearbyRestaurants.length} quán gần vị trí của bạn nhất trong bán kính ${CHAT_NEARBY_RADIUS_KM} km:`,
        restaurants: formatRestaurantsForClient(nearbyRestaurants),
      });
    }

    const nameLookup = intent === "restaurant_lookup"
      ? await findNameLookup(restaurantQuery || rawMessage, true)
      : null;
    const requestedReviewCount = getRequestedReviewCount(rawMessage);
    if (intent === "restaurant_lookup" && !nameLookup) {
      return res.json({
        reply: "Bạn cho mình tên quán muốn xem review nhé, mình sẽ tìm trong dữ liệu YumPath.",
        restaurants: [],
      });
    }
    if (nameLookup?.type === "not_found") {
      return res.json({
        reply: notFoundRestaurantReply(nameLookup.query),
        restaurants: [],
      });
    }

    if (nameLookup?.type === "suggestion") {
      const candidates = await Restaurant.find({ _id: { $in: nameLookup.restaurantIds } }, {
        name: 1,
        category: 1,
        district: 1,
        rating: 1,
        total_reviews: 1,
        image_url: 1,
      }).lean();
      const candidatesById = new Map(candidates.map((candidate) => [String(candidate._id), candidate]));
      const orderedCandidates = nameLookup.restaurantIds
        .map((id) => candidatesById.get(String(id)))
        .filter(Boolean);

      if (orderedCandidates.length > 0) {
        return res.json({
          reply: `Có phải bạn đang nói đến quán “${orderedCandidates[0].name}” không? Nếu chưa đúng, chọn một trong các quán có tên gần giống bên dưới nhé.`,
          restaurants: formatRestaurantsForClient(orderedCandidates),
          clarification: { type: "restaurant_name" },
        });
      }

      return res.json({
        reply: "Mình chưa tìm thấy quán khớp với tên bạn nhập trong dữ liệu YumPath. Bạn kiểm tra lại tên hoặc gửi thêm khu vực/chi nhánh nhé.",
        restaurants: [],
      });
    }

    const matchedRestaurants = nameLookup?.type === "exact"
      ? await Restaurant.find({ _id: nameLookup.restaurantId }, {
          name: 1,
          category: 1,
          district: 1,
          rating: 1,
          total_reviews: 1,
          image_url: 1,
          location: 1,
          reviews: { $slice: requestedReviewCount || 2 },
        }).lean()
      : await findRelevantRestaurants(rawMessage, userLocation);

    if (requestedReviewCount > 0 && nameLookup?.type === "exact" && matchedRestaurants[0]) {
      return res.json({
        reply: formatRequestedReviews(matchedRestaurants[0], requestedReviewCount),
        restaurants: formatRestaurantsForClient(matchedRestaurants),
      });
    }

    const contextData = formatRestaurantsForPrompt(matchedRestaurants);

    const systemInstruction = [
      "Bạn là YumAI — trợ lý của ứng dụng YumPath, hỗ trợ tìm kiếm quán ăn, món ngon, đồ uống, review và giải thích cách dùng các trang trong ứng dụng.",
      "PHẠM VI HOẠT ĐỘNG NGHIÊM NGẶT:",
      "- Hỗ trợ tìm quán, món ăn, review, dữ liệu khu vực/loại hình có trong YumPath và hướng dẫn mở hoặc sử dụng các trang/tính năng của ứng dụng.",
      "- Với câu hỏi ngoài ẩm thực và YumPath (ví dụ: viết code, giải toán, dịch thuật, tin tức/thời tiết), trả lời ngắn rằng bạn chỉ hỗ trợ nội dung YumPath.",
      "- Chỉ trả lời và hướng dẫn. Không tự đăng bài/review, lưu quán, thích, bình luận, cập nhật hồ sơ, hoặc tuyên bố đã làm các thao tác đó thay người dùng.",
      "",
      "QUY TẮC DỮ LIỆU:",
      "1. CHỈ được gợi ý các quán ăn có trong DỮ LIỆU MONGODB bên dưới. TUYỆT ĐỐI KHÔNG tự bịa thêm tên quán, địa chỉ hay điểm đánh giá không có trong dữ liệu.",
      "2. Nếu câu hỏi thuộc phạm vi ăn uống nhưng dữ liệu chưa có quán khớp hoàn toàn, hãy nói thật là dữ liệu hiện tại chưa có quán đúng hệt yêu cầu, rồi gợi ý quán gần phù hợp nhất trong danh sách hoặc khuyên họ tìm thêm trên mục Khám phá / Bản đồ của YumPath.",
      "3. Nếu người dùng hỏi cách dùng trang, hãy nêu tên mục/nút và vị trí của nó trên giao diện. Không giả định đang thao tác thay người dùng.",
      "4. Nếu câu hỏi NGOÀI phạm vi ẩm thực/YumPath, đặt inScope = false và từ chối ngắn gọn, lịch sự.",
      "",
      "ĐỊNH DẠNG TRẢ VỀ: Luôn trả về đúng 1 JSON object hợp lệ với 2 trường:",
      "- inScope (boolean): true nếu câu hỏi liên quan đến ăn uống/quán ăn/YumPath (hoặc chào hỏi ngắn), false nếu ngoài phạm vi.",
      "- reply (string): câu trả lời tiếng Việt ngắn gọn, thân thiện (3-6 câu hoặc gạch đầu dòng), nêu rõ tên quán, khu vực (district) và số sao (rating) khi gợi ý quán.",
      "",
      `DỮ LIỆU QUÁN ĂN TỪ MONGODB:\n${JSON.stringify(contextData, null, 2)}`,
    ].join("\n");

    const messages = [
      { role: "system", content: systemInstruction },
      ...history
        .filter((item) => item && typeof item.text === "string" && item.text.trim())
        .map((item) => ({
          role: item.role === "model" ? "assistant" : "user",
          content: item.text.trim().slice(0, 500),
        })),
      { role: "user", content: rawMessage },
    ];

    const groqResult = await requestGroq(apiKey, messages, { temperature: 0.4, maxTokens: 600 });
    const groqRes = groqResult.response;
    const groqData = groqResult.data;

    if (groqResult.error || !groqRes?.ok) {
      const groqStatus = groqRes?.status;
      console.error("YumAI API Error:", groqStatus, groqData, groqResult.error);
      const isQuota = groqStatus === 429;
      return res.status(isQuota ? 429 : 502).json({
        message: isQuota
          ? "YumAI đang hơi quá tải lượt hỏi, bạn thử lại sau vài giây nhé!"
          : "Không thể kết nối tới YumAI lúc này, vui lòng thử lại sau.",
      });
    }

    const rawText = groqData?.choices?.[0]?.message?.content?.trim() || "";

    let inScope = true;
    let replyText = "";

    try {
      const cleanedJson = rawText
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const parsed = JSON.parse(cleanedJson);
      if (typeof parsed?.inScope === "boolean") {
        inScope = parsed.inScope;
      }
      if (typeof parsed?.reply === "string" && parsed.reply.trim()) {
        replyText = parsed.reply.trim();
      }
    } catch {
      replyText = rawText;
    }

    if (!replyText) {
      replyText =
        "Mình chưa tìm được câu trả lời phù hợp, bạn thử hỏi cụ thể hơn về món ăn hoặc quận bạn muốn tìm nhé!";
    }

    const isGreetingOnly = /^(hi|hello|chào|xin chào|hey|alo)[!.\s]*$/i.test(rawMessage);

    return res.json({
      reply: replyText,
      restaurants:
        inScope && !isGreetingOnly ? formatRestaurantsForClient(matchedRestaurants) : [],
    });
  } catch (error) {
    console.error("Chat Controller Error:", error);
    return res.status(500).json({
      message: "Có lỗi xảy ra khi xử lý câu hỏi của bạn.",
    });
  }
};
