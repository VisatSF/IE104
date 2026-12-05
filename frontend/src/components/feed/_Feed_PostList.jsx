import _Feed_Post from "./_Feed_Post"

export default function _Feed_PostList({ posts, savedIds, onLike, onSave, onComment }) {
	// Hiển thị trạng thái rỗng thay vì dựng danh sách khi chưa có bài viết.
	if (!posts.length) 
	{
		return (
			<div className="px-8 py-16 text-center bg-white/60 
			rounded-3xl border border-dashed border-regal-navy/20"
			>
				<p className="font-heading text-xl font-extrabold text-regal-navy">
					Chưa có bài đăng nào
				</p>
				<p className="mt-2 text-sm text-regal-navy/50 tracking-wider">
					Chia sẻ món ngon đầu tiên với cộng đồng nhé.
				</p>
			</div>
		)
	}
	
	return (
		<div className="flex flex-col gap-6">
			{posts.map((post) => (
				<_Feed_Post
					key={post.id}
					post={post}
					isSaved={savedIds.has(post.id)}
					onLike={onLike}
					onSave={onSave}
					onComment={onComment}
				/>
			))}
		</div>
	)
}
