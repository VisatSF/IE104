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

	// Tính số lượng mục và mục đang chọn trực tiếp từ danh sách hiện tại.
	const counts = {
		restaurant: favoriteRestaurants.length,
		post: favoritePosts.length,
	}

	const selectedItem = [...favoriteRestaurants, ...favoritePosts].find(
		(item) => `${item.kind}:${item.id}` === selectedKey
	)

	// Bỏ mục khỏi danh sách sau khi người dùng bỏ lưu quán hoặc bài viết.
	const handleToggleFavorite = async (item) => {
		if (item.kind === "restaurant") {
			const res = await toggleRestaurantFavorite(item.id)
			if (!res?.success) return
			setFavoriteRestaurants((prev) => prev.filter((r) => r.id !== item.id))
		} else {
			const res = await togglePostFavorite(item.id)
			if (!res?.success) return
			setFavoritePosts((prev) => prev.filter((p) => p.id !== item.id))
		}
		setSelectedKey((currentKey) =>
			currentKey === `${item.kind}:${item.id}` ? null : currentKey
		)
	}

	// Tải danh sách yêu thích khi đăng nhập hoặc chuyển về tab Quán đã lưu.
	useEffect(() => {
		if (!isAuthenticated || !user?._id || activity !== "restaurants") return

		let active = true
		const fetchFavorites = async () => {
			try {
				setLoading(true)
				const res = await userAPI.getFavorites()
				if (active && res.data?.success) {
					// Chuẩn hóa quán ăn và lấy ảnh review làm ảnh dự phòng.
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

					// Chuẩn hóa bài viết đã lưu thành cùng cấu trúc hiển thị.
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

					if (active) {
						setFavoriteRestaurants(formattedRestaurants)
						setFavoritePosts(formattedPosts)
					}
				}
			} catch (err) {
				console.warn("Lỗi tải danh sách yêu thích:", err.message)
			} finally {
				if (active) setLoading(false)
			}
		}

		fetchFavorites()
		return () => {
			active = false
		}
	}, [isAuthenticated, user?._id, activity])

	// Yêu cầu đăng nhập trước khi hiển thị trang yêu thích.
	if (!isAuthenticated) {
		return (
			<main className="text-center max-w-3xl mx-auto px-4 py-24">
				<div className="py-12 px-16 bg-white border border-regal-navy/10 rounded-3xl shadow-xl">
					<div className="inline-flex items-center justify-center size-18 mb-8 text-regal-navy bg-royal-gold/30
   rounded-2xl"
					>
						<Lock className="size-10 text-tomato" />
					</div>
					<h1 className="font-extrabold text-3xl text-regal-navy">
						Danh sách Yêu thích
					</h1>
					<p className="max-w-xl mx-auto mt-2 tracking-wider text-sm text-regal-navy/70">
						Chức năng lưu quán ăn và bài viết yêu thích chỉ dành cho thành viên. Đăng nhập ngay để đồng bộ và không bỏ lỡ những địa điểm ẩm thực tuyệt vời!
					</p>
					<button
						type="button"
						onClick={openLoginModal}
						className="mt-8 px-6 py-3 font-bold text-sm text-white bg-regal-navy rounded-2xl shadow-lg duration-200
						  cursor-pointer hover:bg-tomato hover:scale-115"
					>
						Đăng nhập hoặc Đăng ký ngay
					</button>
				</div>
			</main>
		)
	}

	return (
			<main className="max-w-7xl mx-auto px-8 pt-8 pb-12">
			<_Favourite_Header counts={counts} />
			<nav
				aria-label="Bài viết yêu thích"
				className="flex flex-wrap gap-3 mb-6"
			>
				{[
					["restaurants", "Quán đã lưu"],
					["saved", "Bài đã lưu"],
					["liked", "Bài đã tim"],
				].map(([key, label]) => (
					<button
						key={key}
						onClick={() => setActivity(key)}
						aria-pressed={activity === key}
						className={`px-4 py-2 font-semibold tracking-wide text-sm rounded-lg cursor-pointer ${
							activity === key
								? "text-white bg-regal-navy"
								: "text-regal-navy bg-white hover:bg-royal-gold/50"
						}`}
					>
						{label}
					</button>
				))}
			</nav>
			{activity !== "restaurants" ? (
				<ActivityFeed key={activity} kind={activity} />
			) : (
				<>

			{loading ? (
				<div className="flex flex-col items-center justify-center py-20 text-regal-navy/60">
					<Loader2 className="size-8 mb-2 text-tomato animate-spin" />
					<p className="font-bold text-sm">Đang tải danh sách yêu thích của bạn...</p>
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
						<div
							aria-hidden="true"
							className="min-w-0"
						/>
					)}
				</div>
			)}
				</>
			)}
		</main>
	)
}
