import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useFeed } from "@/hooks/useFeed"
import { restaurantAPI } from "@/services/api"
import _Feed_CreatePost from "@/components/feed/_Feed_CreatePost"
import _Feed_PopularRestaurantFeed from "@/components/feed/_Feed_PopularRestaurant"
import _Feed_Post from "@/components/feed/_Feed_Post"
import _Feed_PostList from "@/components/feed/_Feed_PostList"
import _Feed_TrendPost from "@/components/feed/_Feed_TrendPost"

export default function FeedPage() {
  // Lấy dữ liệu bài viết và các thao tác từ hook quản lý bảng tin.
  const {
    posts,
    loading,
    hasMore,
    loadMore,
    feedError,
    refreshFeed,
    savedIds,
    handleLike,
    handleSave,
    handleComment,
    handleCreatePost,
  } = useFeed()

  // Theo dõi điểm cuối danh sách và lưu trạng thái của các khối trong trang.
  const moreTrigger = useRef(null)
  const [popularRestaurants, setPopularRestaurants] = useState([])
  const [selectedPostId, setSelectedPostId] = useState(null)

  // Tìm bài viết đang được chọn để hiển thị trong cửa sổ xem nhanh.
  const selectedPost = posts.find((post) => post.id === selectedPostId) || null

  // Chọn bài viết để mở cửa sổ xem nhanh.
  const handleSelectPost = (post) => setSelectedPostId(post.id)

  // Đóng cửa sổ xem nhanh khi người dùng bấm lên lớp phủ bên ngoài bài viết.
  const handleModalMouseDown = (event) => {
    if (event.target === event.currentTarget) setSelectedPostId(null)
  }

  // Tải thêm bài viết khi điểm cuối danh sách đi vào vùng quan sát.
  useEffect(() => {
    const element = moreTrigger.current
    if (!element || loading || !hasMore || feedError) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore()
      },
      { rootMargin: "400px" }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [loading, hasMore, feedError, loadMore])

  // Lấy danh sách quán nổi bật để hiển thị ở cột bên cạnh.
  useEffect(() => {
    const fetchPopular = async () => {
      try {
        const res = await restaurantAPI.getFeatured()
        if (res.data?.success && res.data.restaurants) {
          setPopularRestaurants(res.data.restaurants)
        }
      } catch (err) {
        console.warn("Lỗi tải quán đề xuất:", err.message)
      }
    }

    fetchPopular()
  }, [])

  return (
    <section className="flex items-start gap-8 max-w-6xl mx-auto px-8 py-10">
      <div className="flex flex-2 min-w-0 flex-col gap-6">
        <div className="my-2">
          <p className="mb-2 font-extrabold tracking-widest uppercase text-xs text-tomato">
            HCMC food community
          </p>
          <h1 className="font-heading font-extrabold text-3xl text-regal-navy">
            Ăn ngon, kể nhau nghe.
          </h1>
        </div>

        <_Feed_CreatePost
          onCreate={handleCreatePost}
        />
        {(posts.length > 0 || (!loading && !feedError)) && (
          <_Feed_PostList
            posts={posts}
            savedIds={savedIds}
            onLike={handleLike}
            onSave={handleSave}
            onComment={handleComment}
          />
        )}
        {feedError && (
          <p
            role="alert"
            className="text-sm text-tomato"
          >
            {feedError}{" "}
            <button
              className="underline"
              onClick={refreshFeed}
            >
              Thử lại
            </button>
          </p>
        )}
        {loading && (
          <p
            role="status"
            className="text-center text-regal-navy"
          >
            Đang tải review…
          </p>
        )}
        <div
          ref={moreTrigger}
          aria-hidden="true"
          className="h-1"
        />
        {hasMore && (
          <button
            disabled={loading}
            onClick={loadMore}
            className="px-5 py-3 font-semibold text-regal-navy bg-white rounded-xl disabled:opacity-40"
          >
            {loading ? "Đang tải thêm…" : "Tải thêm review"}
          </button>
        )}
      </div>

      <aside className="sticky top-32 flex flex-1 flex-col gap-5 min-w-0">
        <_Feed_TrendPost
          posts={posts}
          onSelectPost={handleSelectPost}
        />
        <_Feed_PopularRestaurantFeed restaurants={popularRestaurants} />
      </aside>

      {selectedPost && createPortal(
        <div
          role="presentation"
          onMouseDown={handleModalMouseDown}
          className="fixed inset-0 flex items-center justify-center p-8 bg-regal-navy/50 z-250 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] max-w-2xl w-full rounded-3xl overflow-y-auto scrollbar-none
            overscroll-contain"
          >
            <_Feed_Post
              post={selectedPost}
              isSaved={savedIds.has(selectedPost.id)}
              onLike={handleLike}
              onSave={handleSave}
              onComment={handleComment}
            />
          </div>
        </div>,
        document.body
      )}
    </section>
  )
}
