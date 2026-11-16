export function importedReviewPost(restaurant, review, index) {
  return {
    _id: `imported:${restaurant._id}:${index}`, source: "restaurant-review",
    author: {fullName: review.reviewer_name || "Thực khách"},
    restaurant: {_id: restaurant._id, name: restaurant.name, district: restaurant.district, category: restaurant.category},
    content: review.content || "", images: review.images || [], rating: review.rating,
    relative_time: review.relative_time || "", likes: [], saves: [], comments: [],
  };
}
export function postRestaurantReview(post) {
  return {
    postId: post._id, userId: post.author?._id,
    reviewer_name: post.author?.fullName || post.author?.username || "Thực khách",
    rating: `${post.rating} sao`, content: post.content, images: post.images || [],
    relative_time: new Date(post.createdAt).toLocaleDateString("vi-VN"),
  };
}
