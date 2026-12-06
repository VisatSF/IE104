import ReviewGallery from "./ReviewGallery"
import { useState, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Bookmark, Heart, MapPin, MessageCircle, Send, Utensils } from "lucide-react"
import { useAuth } from "@/context/AuthContext"


export default function _Feed_Post({ post, isSaved = false, onLike, onSave, onComment }) {
	const { user } = useAuth()
	const navigate = useNavigate()
	const commentInput = useRef(null)
	const [commentText, setCommentText] = useState("")
	const [sending, setSending] = useState(false)
	const place = post.place

	// Kiểm tra nội dung trước khi gửi và chỉ xóa ô nhập khi bình luận được lưu.
	const handleComment = async (event) => {
		event.preventDefault()
		if (!commentText.trim() || sending) return
		setSending(true)
		try {
			if (await onComment?.(post.id, commentText.trim())) setCommentText("")
		} finally {
			setSending(false)
		}
	}

	return (
		<article className="w-full min-w-0 bg-white overflow-hidden rounded-3xl border border-regal-navy/10 shadow-lg shadow-regal-navy/5">

			{/* --------------------- USER LEFT + LINK RIGHT (HEADER) --------------------- */}

			<header className="flex items-center justify-between gap-4 p-4">
				<div className="flex min-w-0 items-center gap-3">
					<button
						type="button"
						disabled={!post.authorId}
						onClick={() => navigate(`/users/${post.authorId}`)}
						aria-label={`Xem hồ sơ ${post.author || "Thực khách"}`}
						className="flex items-center justify-center size-11 shrink-0 overflow-hidden
							bg-sandy-brown/70 rounded-full font-extrabold text-sm text-regal-navy
							focus-visible:outline-2 focus-visible:outline-tomato"
					>
                      {post.authorAvatar ? <img src={post.authorAvatar} alt="" className="size-full object-cover" /> : (post.author || "T").charAt(0).toUpperCase()}
                    </button>
                    <div className="min-w-0">
                      <h2 className="text-sm leading-6 text-regal-navy [overflow-wrap:anywhere]">
												{post.authorId ? (
													<Link
														className="font-extrabold hover:underline"
														to={`/users/${post.authorId}`}
													>
														{post.author || "Thực khách"}
													</Link>
												) : (
													<span className="font-extrabold">{post.author || "Thực khách"}</span>
												)}
												{place?.name && (
													<>
														{" "}
														<span className="font-normal text-regal-navy/60">
															đã bày tỏ cảm xúc về
														</span>{" "}
														<Link
															className="font-bold hover:underline"
															to={`/restaurant/${place.id}`}
														>
															{place.name}
														</Link>
													</>
												)}
                      </h2>
						<p className="mt-0.5 text-xs font-medium text-regal-navy/50">
							{post.createdAt || "Vừa chia sẻ"}{post.rating && <> · ★ {String(post.rating).replace(/\s*sao$/, "")}/5</>}
						</p>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-3">
					<button
						type="button"
						onClick={() => navigate(place?.name ? `/nearby?query=${encodeURIComponent(place.name)}&placeId=${encodeURIComponent(place.id)}` : "/nearby")}
						title="Xem trên bản đồ"
						className="flex size-10 items-center justify-center text-regal-navy 
						bg-beige/70 rounded-full cursor-pointer hover:bg-royal-gold"
					>
						<MapPin className="size-4" />
					</button>
					<button
						type="button"
						disabled={!place?.id}
                        onClick={() => place?.id && navigate(`/restaurant/${place.id}`)}
						title="Xem quán ăn"
						className="flex size-10 items-center justify-center text-regal-navy 
						bg-beige/70 rounded-full cursor-pointer hover:bg-royal-gold"
					>
						<Utensils className="size-4" />
					</button>
				</div>
			</header>

			{/* ------------------------------ IMAGE POST ------------------------------ */}

            <ReviewGallery images={post.images?.length ? post.images : (post.image ? [post.image] : [])} placeName={place?.name} />

			{/* ---------------------------------- NỘI DUNG + TƯƠNG TÁC ----------------------------------- */}

			<div className="px-8 py-6">
				<p className="px-2 mb-6 whitespace-pre-wrap [overflow-wrap:anywhere] leading-6 text-regal-navy/70">
					<span className="mr-4 font-extrabold text-regal-navy">
						{post.author || "Thực khách"}
					</span>
					{post.content}
				</p>

				<div className="flex items-center gap-8 mb-6">
					<button
						type="button"
						aria-label={post.liked ? "Bỏ tim" : "Thả tim"}
                        onClick={() => onLike?.(post.id)}
                        disabled={Boolean(post.likePending)}
                        aria-busy={Boolean(post.likePending)}
						aria-pressed={Boolean(post.liked)}
						className={`inline-flex items-center gap-2 text-lg font-bold cursor-pointer 
						${post.liked 
							? "text-tomato" 
							: "text-regal-navy/80 hover:text-tomato"}`}
					>
						<Heart 
							className="size-7" 
							fill={post.liked ? "currentColor" : "none"} 
						/>
						{post.likes || 0}
					</button>

					<button
						type="button"
						aria-label="Viết bình luận"
						onClick={() => commentInput.current?.focus()}
						className="inline-flex items-center gap-2 text-lg font-bold text-regal-navy/70"
					>
						<MessageCircle className="size-7" />
						{post.comments?.length || 0}
					</button>

					<button
						type="button"
						aria-label={isSaved ? "Bỏ lưu bài viết" : "Lưu bài viết"}
                        onClick={() => onSave?.(post.id)}
                        disabled={Boolean(post.savePending)}
                        aria-busy={Boolean(post.savePending)}
						aria-pressed={isSaved}
						className={`ml-auto inline-flex items-center gap-2 text-lg font-bold cursor-pointer 
						${isSaved 
							? "text-royal-gold" 
							: "text-regal-navy/80 hover:text-royal-gold"}`}
					>
						<Bookmark 
							className="size-7" 
							fill={isSaved ? "currentColor" : "none"} 
						/>
						{Math.max(isSaved ? 1 : 0, post.saves || 0)}
					</button>
				</div>



				{post.comments?.length > 0 && (
					<div className="px-2 mt-4 space-y-2 pb-2">
						{post.comments.map((comment, index) => (
							<p 
								key={comment.id || `${post.id}-comment-${index}`} 
								className="leading-5 text-sm text-regal-navy/70 [overflow-wrap:anywhere]">
								<span className="mr-2 font-bold text-regal-navy">
									{comment.authorId ? <Link to={`/users/${comment.authorId}`} className="hover:underline">{comment.author || "Bạn"}</Link> : (comment.author || "Bạn")}
								</span>
								{comment.content}
							</p>
						))}
					</div>
				)}

				{post.interactionError && (
					<p
						role="alert"
						className="mt-4 text-sm text-tomato"
					>
						{post.interactionError}
					</p>
				)}
				<form
					onSubmit={handleComment}
					className="pt-4 mt-8 flex items-center gap-3 border-t border-regal-navy/20"
				>
					{user?.avatar ? (
						<img
							src={user.avatar}
							alt=""
							className="size-8 shrink-0 rounded-full object-cover"
						/>
					) : (
						<span className="flex size-8 shrink-0 items-center justify-center font-extrabold 
						text-xs text-regal-navy bg-royal-gold/60 rounded-full"
						>
							{(user?.fullName || user?.username || "B").charAt(0).toUpperCase()}
						</span>
					)}
					<input
						type="text"
						ref={commentInput}
                        aria-label="Nội dung bình luận"
                        maxLength={5000}
                        value={commentText}
						onChange={(event) => setCommentText(event.target.value)}
						placeholder="Viết bình luận..."
						className="flex-1 min-w-0 text-sm text-regal-navy 
						bg-transparent outline-none placeholder:text-regal-navy/40"
					/>
					<button
						aria-label="Gửi bình luận"
                        type="submit"
						disabled={sending || !commentText.trim()}
						className="flex size-9 items-center justify-center text-white bg-regal-navy  
						rounded-full hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-35"
					>
						<Send className="size-4" />
					</button>
				</form>
			</div>
		
		
		</article>
	)
}
