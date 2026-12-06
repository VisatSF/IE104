import { rememberRestaurant } from "@/utils/feedPreferences"
import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { postAPI, userAPI } from "@/services/api"
import { useAuth } from "@/context/AuthContext"

export const useFeed = (activity = null) => {
	const { user, isAuthenticated, openLoginModal, updateUser } = useAuth()
	const userRef = useRef(user)
    userRef.current = user
    const pending = useRef(new Set())
	const [posts, setPosts] = useState([])
	const [loading, setLoading] = useState(true)
    const [reviewPage, setReviewPage] = useState(1)
    const [hasMore, setHasMore] = useState(false)
    const [feedError, setFeedError] = useState("")
    const requestVersion = useRef(0)
    const feedSession = useRef(null)
    const loadingMore = useRef(false)
	const savedPostIds = useMemo(() => new Set(posts.filter(p => p.saved).map(p => p.id)), [posts])

	// Fetch posts from API
	const fetchPosts = useCallback(async (page = 1) => {
        const version = ++requestVersion.current
        if (page === 1) feedSession.current = null
		try {
			setLoading(true)
			setFeedError("")
            const res = activity ? await postAPI.getActivity(activity) : await postAPI.getExplore({page, session:feedSession.current || undefined})
            const user = userRef.current
            if (version !== requestVersion.current) return
            feedSession.current = res.data.session
            setReviewPage(page)
            setHasMore(Boolean(res.data.hasMore))

			if (res.data?.success && res.data.posts?.length > 0) {
				const formattedPosts = res.data.posts.map((p) => {
					const isLiked = user && p.likes?.some((id) => String(id) === String(user._id))
					const isSaved = user && p.saves?.some((id) => String(id) === String(user._id))
					const savesCount = p.saves?.length !== undefined 
						? p.saves.length 
						: (isSaved ? 1 : 0)
					return {
						id: String(p._id),
                        source: p.source,
						author: p.author?.fullName || p.author?.username || "Thực khách",
						authorAvatar: p.author?.avatar,
                        authorId: p.author?._id ? String(p.author._id) : null,
						createdAt: p.source === "restaurant-review" ? (p.relative_time || "Review từ thực khách") : new Date(p.createdAt).toLocaleDateString("vi-VN"),
						content: p.content,
						image: p.images?.[0] || "",
						images: p.images || [],
						rating: p.rating,
						place: p.restaurant
							? {
									id: String(p.restaurant._id),
									name: p.restaurant.name,
									district: p.restaurant.district,
									category: p.restaurant.category,
							  }
							: null,
						liked: !!isLiked,
                        saved: !!isSaved,
						likes: p.likes?.length || 0,
						saves: Math.max(isSaved ? 1 : 0, savesCount),
						comments: (p.comments || []).map((c) => ({
							id: String(c._id),
							authorId: c.user?._id ? String(c.user._id) : null,
                            author: c.user?.fullName || c.user?.username || "Người dùng",
							content: c.content,
							createdAt: c.createdAt,
						})),
					}
				})
                setPosts(previous => {
                  const retained = page === 1 ? [] : previous
                  const retainedIds = new Set(retained.map(post => post.id))
                  return [...retained, ...formattedPosts.filter(post => !retainedIds.has(post.id))]
                })
			} else {
                if (page === 1) setPosts([])
			}
		} catch (err) {
			if (version === requestVersion.current) setFeedError(err.response?.data?.message || "Không tải được review. Vui lòng thử lại.")
            console.warn("Lỗi tải bài viết từ API:", err.message)
		} finally {
			if (version === requestVersion.current) setLoading(false)
		}
	}, [activity])

	useEffect(() => {
		if (!user) return
		setPosts((previous) =>
			previous.map((p) => {
				const isLiked = p.likes?.some ? p.likes.some((id) => String(id) === String(user._id)) : p.liked
				const isSaved = p.saves?.some ? p.saves.some((id) => String(id) === String(user._id)) : p.saved
				return { ...p, liked: !!isLiked, saved: !!isSaved }
			})
		)
	}, [user?._id])

	useEffect(() => {
		fetchPosts()
	}, [fetchPosts])

    const interact = async (postId, kind, content) => {
        if (!isAuthenticated) {openLoginModal(); return false}
        const key = `${postId}:${kind}`
        if (pending.current.has(key)) return false
        pending.current.add(key)
        const original = posts.find(post => post.id === postId)
        const fields = kind === "like" ? ["liked", "likes"] : kind === "save" ? ["saved", "saves"] : null
        const rollback = fields && original ? Object.fromEntries(fields.map(field => [field, original[field]])) : {}
        const pendingField = `${kind}Pending`
        setPosts(previous => previous.map(post => post.id !== postId ? post : {
            ...post,
            ...(fields ? {[fields[0]]: !post[fields[0]], [fields[1]]: Math.max(0, (post[fields[1]] || 0) + (post[fields[0]] ? -1 : 1))} : {}),
            [pendingField]: true, interactionError: "",
        }))
        try {
            const res = kind === "like" ? await postAPI.toggleLike(postId)
                : kind === "save" ? await userAPI.toggleFavoritePost(postId)
                : await postAPI.addComment(postId, {content})
            const data = res.data
            const shouldRemove =
                (activity === "saved" && kind === "save" && !data.isFavorited) ||
                (activity === "liked" && kind === "like" && !data.isLiked)
            setPosts(previous => shouldRemove
                ? previous.filter(post => post.id !== postId)
                : previous.map(post => post.id !== postId ? post : {
                    ...post,
                    ...(kind === "like" ? {liked:data.isLiked, likes:data.likesCount} : {}),
                    ...(kind === "save" ? {saved:data.isFavorited, saves:data.savesCount} : {}),
                    ...(kind === "comment" ? {comments:(data.comments || []).map(c => ({id:String(c._id),authorId:c.user?._id,author:c.user?.fullName || c.user?.username || "Người dùng",content:c.content,createdAt:c.createdAt}))} : {}),
                    [pendingField]: false,
                    interactionError:"",
                })
            )
            if (kind === "save" && user) {
                const currentCount = user.savedPostsCount ?? (user.favoritePosts?.length || 0)
                const nextCount = typeof data.isFavorited === "boolean"
                    ? Math.max(0, currentCount + (data.isFavorited ? 1 : -1))
                    : currentCount
                updateUser({
                    ...user,
                    ...(Array.isArray(data.favoritePosts) ? { favoritePosts: data.favoritePosts } : {}),
                    savedPostsCount: nextCount,
                })
            }
            rememberRestaurant(posts.find(post => post.id === postId)?.place?.id)
            return true
        } catch (error) {
            setPosts(previous => previous.map(post => post.id === postId ? {...post,...rollback,[pendingField]:false,interactionError:error.response?.data?.message || "Không lưu được tương tác. Vui lòng thử lại."} : post))
            return false
        } finally {pending.current.delete(key)}
    }
    const handleLike = postId => interact(postId,"like")
    const handleSave = postId => interact(postId,"save")
    const handleComment = (postId,content) => interact(postId,"comment",content)

	const handleCreatePost = async ({ content, files = [], restaurantId, rating }) => {
		if (!isAuthenticated) {
			openLoginModal()
			return
		}

		const formData = new FormData()
		formData.append("content", content)
        files.forEach(file => formData.append("images", file))
        if (restaurantId) formData.append("restaurantId", restaurantId)
        formData.append("rating", String(rating || 5))

		const res = await postAPI.createPost(formData)
		if (res.data?.success && res.data.post) {
			const p = res.data.post
			const newPostItem = {
				id: String(p._id),
                        source: p.source,
				author: p.author?.fullName || p.author?.username || "Bạn",
				authorAvatar: p.author?.avatar,
                        authorId: p.author?._id ? String(p.author._id) : null,
				createdAt: "Vừa xong",
				content: p.content,
				image: p.images?.[0] || "",
				images: p.images || [],
				rating: p.rating,
				place: p.restaurant
					? {
							id: String(p.restaurant._id),
							name: p.restaurant.name,
							district: p.restaurant.district,
							category: p.restaurant.category,
					  }
					: null,
				liked: false,
				likes: 0,
				saves: 0,
				comments: [],
			}
			setPosts((currentPosts) => [newPostItem, ...currentPosts])
			return newPostItem
		}
	}

	return {
		posts,
        hasMore, feedError, loadMore: async () => { if (loadingMore.current || loading || !hasMore) return; loadingMore.current = true; try { await fetchPosts(reviewPage + 1) } finally { loadingMore.current = false } },
		loading,
		savedIds: savedPostIds,
		handleLike,
		handleSave,
		handleComment,
		handleCreatePost,
		refreshFeed: fetchPosts,
	}
}
