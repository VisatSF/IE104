import { Heart, MessageCircle, Bookmark, TrendingUp } from "lucide-react"

const engagement = (post) => (post.likes || 0) + (post.comments?.length || 0) + (post.saves || 0)

export default function _Feed_TrendPost({ posts, onSelectPost }) {
	// Xếp hạng theo tổng lượt tương tác và chỉ giữ ba bài nổi bật nhất.
	const trendingPosts = [...posts]
		.sort((first, second) => engagement(second) - engagement(first))
		.slice(0, 3)

	return (
		<section className="px-8 py-6 rounded-3xl border bg-white 
		border-regal-navy/10 shadow-lg shadow-regal-navy/5"
		>
			

			<div className="mb-6 px-2 flex items-center gap-4">
				<span className="flex items-center justify-center size-9 
				text-tomato bg-tomato/10 rounded-xl"
				>
					<TrendingUp className="size-5" />
				</span>
				<h2 className="font-heading text-lg font-extrabold text-regal-navy">
					Bài đăng xu hướng
				</h2>
			</div>
			
			<div className="flex flex-col divide-y divide-regal-navy/20">
				{trendingPosts.map((post, index) => (
					
					<button
						key={post.id}
						type="button"
						onClick={() => onSelectPost(post)}
						className="flex items-center gap-4 py-2 px-3 text-left 
						cursor-pointer hover:bg-beige/60"
					>
						<span className="flex size-8 shrink-0 items-center justify-center 
						font-extrabold text-xs text-regal-navy rounded-full bg-royal-gold/70"
						>
							{(post.author || "T").charAt(0).toUpperCase()}
						</span>

						<span className="min-w-0 flex-1">
							<span className="block truncate font-semibold 
							tracking-wide text-[10px] text-regal-navy"
							>
								{post.content || "Ảnh món ngon"}
							</span>
							<span className="mt-1 flex items-center gap-3 
							font-semibold text-[10px] text-regal-navy/40"
							>
								<span className="inline-flex items-center gap-1">
									<Heart className="size-2.5" />
									{post.likes || 0}
								</span>
								<span className="inline-flex items-center gap-1">
									<MessageCircle className="size-2.5" />
									{post.comments?.length || 0}
								</span>
								<span className="inline-flex items-center gap-1">
									<Bookmark className="size-2.5" />
									{post.saves || 0}
								</span>
							</span>
						</span>

						<span className="self-start font-extrabold text-xs text-tomato">
							#{index + 1}
						</span>
					</button>
				))}
				{!trendingPosts.length && 
					<p className="py-3 text-sm text-regal-navy/50">
						Chưa có bài đăng thịnh hành.
					</p>
				}
			</div>

			
		</section>
	)
}
