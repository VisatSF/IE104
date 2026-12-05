import { useFeed } from "@/hooks/useFeed"
import Post from "./_Feed_Post"
export default function ActivityFeed({ kind }) {
    const {
        posts,
        loading,
        feedError,
        savedIds,
        handleLike,
        handleSave,
        handleComment,
        refreshFeed,
    } = useFeed(kind)

    // Chuyển trạng thái tải/lỗi và các thao tác của hook xuống giao diện danh sách.
    return (
        <section className="mx-auto max-w-3xl space-y-6">
            {loading && <p role="status">Đang tải bài viết...</p>}
            {feedError && (
                <p role="alert">
                    {feedError}{" "}
                    <button
                        type="button"
                        onClick={refreshFeed}
                    >
                        Thử lại
                    </button>
                </p>
            )}
            {!loading && !feedError && !posts.length && (
                <p className="p-8 text-center bg-white rounded-3xl">
                    {kind === "liked" ? "Bạn chưa tim bài viết nào." : "Bạn chưa lưu bài viết nào."}
                </p>
            )}
            {posts.map(post => (
                <Post
                    key={post.id}
                    post={post}
                    isSaved={savedIds.has(post.id)}
                    onLike={handleLike}
                    onSave={handleSave}
                    onComment={handleComment}
                />
            ))}
        </section>
    )
}
