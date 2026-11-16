import ActivityFeed from "@/components/feed/ActivityFeed"
import { useState, useEffect } from "react"
import { useAuth } from "@/context/AuthContext"
import { userAPI } from "@/services/api"
import _Favourite_CardDetail from "@/components/favourite/_Favourite_CardDetail"
import _Favourite_CardList from "@/components/favourite/_Favourite_CardList"
import _Favourite_Header from "@/components/favourite/_Favourite_Header"
import { Lock, Loader2 } from "lucide-react"

export default function FavouritePage() {
	const { user, isAuthenticated, openLoginModal, toggleRestaurantFavorite, togglePostFavorite } = useAuth()
	const [activity, setActivity] = useState("restaurants")
	const [filter, setFilter] = useState("restaurant")
	const [selectedKey, setSelectedKey] = useState(null)
	const [loading, setLoading] = useState(false)
	const [favoriteRestaurants, setFavoriteRestaurants] = useState([])
	const [favoritePosts, setFavoritePosts] = useState([])

	// Load user favorites from backend API when authenticated
	useEffect(() => {
		if (!isAuthenticated) return

		const fetchFavorites = async () => {
			try {
				setLoading(true)
				const res = await userAPI.getFavorites()
				if (res.data?.success) {
					// Format restaurants
					const formattedRestaurants = (res.data.restaurants || []).filter(Boolean).map((resItem) => {
						const images = [
							resItem.image_url,
							...(resItem.reviews || []).flatMap((r) => r.images || []),
						].filter(Boolean)

						return {
							id: String(resItem._id),
							kind: "restaurant",
							name: resItem.name,
							address: resItem.district || "TP. Hồ Chí Minh",
							category: resItem.category || "Quán ăn",
							image: resItem.image_url || images[0] || "",
							images,
							rating: Number(resItem.rating) || 0,
							description:
								resItem.reviews?.find((r) => r.content)?.content ||
								"Quán ăn được bạn thêm vào danh sách yêu thích.",
							restaurant: resItem,
						}
					})

					// Format posts
					const formattedPosts = (res.data.posts || []).filter(Boolean).map((postItem) => {
						return {
							id: String(postItem._id),
							kind: "post",
							name: postItem.restaurant?.name || postItem.author?.fullName || "Bài viết đã lưu",
							address: postItem.restaurant?.district || "TP. Hồ Chí Minh",
							category: postItem.restaurant?.category || "Bài viết cộng đồng",
							image: postItem.images?.[0] || "",
							images: postItem.images || [],
							rating: Number(postItem.rating) || 5,
							description: postItem.content || "",
							author: postItem.author?.fullName || postItem.author?.username || "Thực khách",
							restaurant: postItem.restaurant,
							post: postItem,
						}
					})

					setFavoriteRestaurants(formattedRestaurants)
					setFavoritePosts(formattedPosts)
				}
			} catch (err) {
				console.warn("Lỗi tải danh sách yêu thích:", err.message)
			} finally {
				setLoading(false)
			}
		}

		fetchFavorites()
	}, [isAuthenticated, user?.favoriteRestaurants?.length, user?.favoritePosts?.length])

	if (!isAuthenticated) {
		return (
			<main className="max-w-2xl mx-auto px-4 py-24 text-center">
				<div className="p-8 bg-white rounded-3xl shadow-xl border border-regal-navy/10">
					<div className="inline-flex size-16 items-center justify-center rounded-2xl bg-royal-gold/30 text-regal-navy mb-4">
						<Lock className="size-8 text-tomato" />
					</div>
					<h1 className="text-3xl font-extrabold text-regal-navy">
						Danh sách Yêu thích
					</h1>
					<p className="mt-3 text-sm text-regal-navy/70 leading-relaxed">
						Chức năng lưu quán ăn và bài viết yêu thích chỉ dành cho thành viên. Đăng nhập ngay để đồng bộ và không bỏ lỡ những địa điểm ẩm thực tuyệt vời!
					</p>
					<button
						type="button"
						onClick={openLoginModal}
						className="mt-6 px-8 py-3.5 text-sm font-bold text-white bg-regal-navy hover:bg-tomato rounded-full shadow-lg transition-all cursor-pointer"
					>
						Đăng nhập hoặc Đăng ký ngay
					</button>
				</div>
			</main>
		)
	}

	const counts = {
		restaurant: favoriteRestaurants.length,
		post: favoritePosts.length,
	}

	const selectedItem = [...favoriteRestaurants, ...favoritePosts].find(
		(item) => `${item.kind}:${item.id}` === selectedKey
	)

	const handleToggleFavorite = async (item) => {
		if (item.kind === "restaurant") {
			await toggleRestaurantFavorite(item.id)
			setFavoriteRestaurants((prev) => prev.filter((r) => r.id !== item.id))
		} else {
			await togglePostFavorite(item.id)
			setFavoritePosts((prev) => prev.filter((p) => p.id !== item.id))
		}
		setSelectedKey((currentKey) =>
			currentKey === `${item.kind}:${item.id}` ? null : currentKey
		)
	}

	return (
		<main className="max-w-7xl mx-auto px-8 pt-8 pb-12">
			<_Favourite_Header counts={counts} />
            <nav className="mb-6 flex flex-wrap gap-3" aria-label="Bài viết yêu thích">
              {[["restaurants","Quán đã lưu"],["saved","Bài đã lưu"],["liked","Bài đã tim"]].map(([key,label])=><button key={key} onClick={()=>setActivity(key)} aria-pressed={activity===key} className={`rounded-full px-5 py-3 font-bold ${activity===key?"bg-regal-navy text-white":"bg-white text-regal-navy"}`}>{label}</button>)}
            </nav>
            {activity !== "restaurants" ? <ActivityFeed key={activity} kind={activity}/> : <>

			{loading ? (
				<div className="flex flex-col items-center justify-center py-20 text-regal-navy/60">
					<Loader2 className="size-8 animate-spin text-tomato mb-2" />
					<p className="text-sm font-bold">Đang tải danh sách yêu thích của bạn...</p>
				</div>
			) : (
				<div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-stretch gap-5">
					<div className="min-w-0">
						<_Favourite_CardList
							filter={filter}
							onFilterChange={(nextFilter) => {
								setFilter(nextFilter)
								setSelectedKey(null)
							}}
							counts={counts}
							restaurants={favoriteRestaurants}
							posts={favoritePosts}
							selectedKey={selectedKey}
							onSelect={(item) => setSelectedKey(`${item.kind}:${item.id}`)}
							onToggleSave={handleToggleFavorite}
						/>
					</div>
					{selectedItem ? (
						<_Favourite_CardDetail
							key={selectedKey}
							item={selectedItem}
							onToggleSave={handleToggleFavorite}
							onClose={() => setSelectedKey(null)}
						/>
					) : (
						<div aria-hidden="true" className="min-w-0" />
					)}
				</div>
			)}
            </>}
		</main>
	)
}
