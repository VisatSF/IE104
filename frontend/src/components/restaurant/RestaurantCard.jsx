import CreatePost from "@/components/feed/_Feed_CreatePost"
import { rememberRestaurant } from "@/utils/feedPreferences"
import { useState, useEffect, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Compass, MapPin, Star, Bookmark, Loader2, Pencil } from "lucide-react"
import Pagination from "@/components/restaurant/Pagination"
import { restaurantAPI, postAPI } from "@/services/api"
import { useAuth } from "@/context/AuthContext"

const REVIEWS_PER_PAGE = 6
const FALLBACK_FOOD_IMAGE = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1000&q=80"

const RestaurantCard = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { isRestaurantFavorited, toggleRestaurantFavorite, isAuthenticated, openLoginModal } = useAuth()

    const [composerRestaurant, setComposerRestaurant] = useState(null)
    const [composerMounted, setComposerMounted] = useState(null)
    const [posted, setPosted] = useState(false)
    const [expandSignal, setExpandSignal] = useState(0)
    const composer = useRef(null)
    useEffect(() => {
        if (composerRestaurant === id && isAuthenticated) composer.current?.scrollIntoView({behavior: "smooth", block: "center"})
    }, [composerRestaurant, id, isAuthenticated])
    const openReview = () => {
        if (composerRestaurant === id) { setComposerRestaurant(null); return }
        setComposerMounted(id)
        setPosted(false)
        setExpandSignal(value => value + 1)
        setComposerRestaurant(id)
        if (!isAuthenticated) openLoginModal()
        else composer.current?.scrollIntoView({behavior: "smooth", block: "center"})
    }
    const createRestaurantReview = async ({content, files, rating}) => {
        const data = new FormData()
        data.append("content", content)
        data.append("restaurantId", id)
        data.append("rating", String(rating))
        files.forEach(file => data.append("images", file))
        const response = await postAPI.createPost(data)
        const post = response.data?.post
        if (!response.data?.success || !post) throw new Error("Không đăng được review")
        setRestaurant(current => current?._id === id ? {...current, reviews: [{
            postId: post._id, userId: post.author?._id,
            reviewer_name: post.author?.fullName || post.author?.username || "Bạn",
            rating: `${post.rating} sao`, content: post.content, images: post.images || [], relative_time: "Vừa xong",
        }, ...(current.reviews || [])]} : current)
        setPagination({restaurantId: id, page: 1})
        setPosted(true)
        return post
    }

    const [restaurant, setRestaurant] = useState(null)
    const [loading, setLoading] = useState(true)
    const [pagination, setPagination] = useState({ restaurantId: id, page: 1 })

    useEffect(() => {
        const fetchRestaurant = async () => {
            try {
                setLoading(true)
                const res = await restaurantAPI.getById(id)
                if (res.data?.success && res.data.restaurant) {
                    setRestaurant(res.data.restaurant)
                    rememberRestaurant(id)
                }
            } catch (err) {
                console.warn("Lỗi tải chi tiết quán ăn:", err.message)
            } finally {
                setLoading(false)
            }
        }

        if (id) {
            fetchRestaurant()
        }
    }, [id])

    const isFavorite = isRestaurantFavorited(id)

    if (loading) {
        return (
            <section className="px-4 py-24 text-center">
                <div className="max-w-md mx-auto p-8 bg-white rounded-2xl shadow-lg flex flex-col items-center justify-center">
                    <Loader2 className="size-8 animate-spin text-tomato mb-3" />
                    <p className="text-sm font-bold text-regal-navy">Đang tải thông tin quán ăn...</p>
                </div>
            </section>
        )
    }

    if (!restaurant) {
        return (
            <section className="px-4 py-16">
                <div className="max-w-7xl mx-auto p-8 text-center bg-white rounded-2xl shadow-lg">
                    <h1 className="font-heading text-2xl font-extrabold text-regal-navy">
                        Không tìm thấy quán ăn
                    </h1>
                    <p className="mt-2 text-sm text-regal-navy/60">
                        Quán ăn này không tồn tại hoặc dữ liệu chưa được nạp lên hệ thống.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="inline-flex items-center gap-2 mt-6 px-6 py-3 text-sm font-bold text-white 
                        rounded-full bg-regal-navy cursor-pointer transition-colors hover:bg-tomato"
                    >
                        <ArrowLeft className="size-5" />
                        Về trang chủ
                    </button>
                </div>
            </section>
        )
    }

    const currentPage = pagination.restaurantId === id ? pagination.page : 1
    const reviews = restaurant.reviews || []
    const pageCount = Math.max(1, Math.ceil(reviews.length / REVIEWS_PER_PAGE))
    const visibleReviews = reviews.slice((currentPage - 1) * REVIEWS_PER_PAGE, currentPage * REVIEWS_PER_PAGE)

    const coordinates = restaurant.location?.coordinates

    const handleOpenYumMaps = () => {
        if (coordinates && coordinates.length === 2) {
            navigate(
                `/nearby?query=${encodeURIComponent(restaurant.name)}&lng=${coordinates[0]}&lat=${coordinates[1]}&placeId=${restaurant._id}`
            )
        } else {
            navigate(`/nearby?query=${encodeURIComponent(restaurant.name)}`)
        }
    }

    return (
        <section className="px-8 py-12">
            <div className="mx-auto max-w-7xl">
                    
            {/* ------- BACK BUTTON ------- */}
                <div className="flex items-center justify-between mb-6">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-regal-navy bg-white/70
                        rounded-full shadow-md cursor-pointer transition-colors hover:bg-regal-navy hover:text-white"
                    >
                        <ArrowLeft className="size-4" strokeWidth={2} />
                        Quay lại
                    </button>
                </div>

                <div className="grid grid-cols-[1.05fr_0.95fr] items-center gap-12 my-6 p-6 bg-white/90 rounded-3xl shadow-sm border border-regal-navy/10">
            {/* ------- LEFT BLOCK (HÌNH ẢNH) ------- */}
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lg bg-beige">
                        <img
                            src={restaurant.image_url || reviews.find((r) => r.images?.length)?.images[0] || FALLBACK_FOOD_IMAGE}
                            alt={restaurant.name}
                            onError={(event) => {
                                event.currentTarget.onerror = null
                                event.currentTarget.src = FALLBACK_FOOD_IMAGE
                            }}
                            className="size-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/20 pointer-events-none" />
                        <span className="absolute bottom-4 left-4 px-5 py-2 text-sm font-black uppercase tracking-wider text-regal-navy 
                        rounded-full bg-white/90 backdrop-blur-3xl shadow-sm"
                        >
                            {restaurant.category || "Quán ăn"}
                        </span>
                    </div>

            {/* ------- RIGHT BLOCK (THÔNG TIN & HÀNH ĐỘNG) ------- */}
                    <div className="py-2">
                        <p className="inline-flex items-center gap-3 mb-6 px-5 py-2 text-sm font-black 
                        tracking-widest uppercase text-regal-navy rounded-full bg-royal-gold/40"
                        >
                            <span className="size-3 rounded-full bg-tomato" />
                            Điểm hẹn đáng thử
                        </p>

                        <h1 className="break-words font-heading text-4xl sm:text-5xl font-extrabold uppercase leading-tight text-regal-navy">
                            {restaurant.name}
                        </h1>

                        <div className="mt-6 flex flex-wrap items-center gap-6">
                            <span className="inline-flex items-center gap-2 font-semibold text-regal-navy/70">
                                <MapPin className="size-6 text-sandy-brown" />
                                {restaurant.district || "TP. HCM"}
                            </span>
                        
                            <span className="inline-flex items-center gap-2 font-bold text-regal-navy">
                                <Star className="size-6 fill-current text-royal-gold" />
                                {Number(restaurant.rating || 0).toFixed(1)}
                                <span className="font-medium text-regal-navy/50">
                                    ({Number(restaurant.total_reviews || 0).toLocaleString("vi-VN")} đánh giá)
                                </span>
                            </span>
                        </div>

                        <p className="mt-6 max-w-xl text-base leading-7 text-regal-navy/70">
                            Một địa điểm ẩm thực được cộng đồng ghé thăm và chia sẻ trải nghiệm. Xem
                            đánh giá thực tế bên dưới để chọn món hợp gu cho lần đi ăn tiếp theo của bạn.
                        </p>

                        {/* HÀNG NÚT BẢN ĐỒ YUM MAPS & LƯU YÊU THÍCH */}
                        <div className="mt-8 flex flex-wrap items-center gap-4">
                            <button
                                type="button"
                                onClick={handleOpenYumMaps}
                                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-bold text-white shadow-lg 
                                shadow-regal-navy/20 rounded-full bg-regal-navy transition-all hover:-translate-y-1 hover:bg-tomato cursor-pointer"
                            >
                                <Compass className="size-5 text-royal-gold" />
                                Mở bản đồ Yum Maps
                            </button>

                            <button
                                type="button"
                                onClick={() => toggleRestaurantFavorite(id)}
                                className={`inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-bold rounded-full shadow-md transition-all cursor-pointer ${
                                    isFavorite
                                        ? "bg-royal-gold text-regal-navy shadow-royal-gold/30 hover:bg-tomato hover:text-white"
                                        : "bg-white text-regal-navy border border-regal-navy/25 hover:bg-royal-gold/30"
                                }`}
                            >
                                <Bookmark className="size-5" fill={isFavorite ? "currentColor" : "none"} />
                                {isFavorite ? "Đã lưu vào Yêu thích" : "Lưu quán yêu thích"}
                            </button>
                            <button type="button" onClick={openReview} aria-label={composerRestaurant === id ? "Ẩn phần viết review" : "Viết review về quán này"} title={composerRestaurant === id ? "Ẩn phần viết review" : "Viết review về quán này"} aria-expanded={composerRestaurant === id && isAuthenticated} aria-controls="restaurant-review-composer" className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-regal-navy/20 bg-white text-regal-navy shadow-sm transition-colors hover:bg-royal-gold focus-visible:outline-2 focus-visible:outline-tomato cursor-pointer">
                                <Pencil className="size-5" />
                            </button>
                        </div>
                    </div>
                
                </div>
        
                {composerMounted === id && isAuthenticated && <div hidden={composerRestaurant !== id} ref={composer} id="restaurant-review-composer" className="mx-auto my-8 max-w-3xl scroll-mt-28">
                    <h2 className="mb-4 text-xl font-bold text-regal-navy">Viết review về {restaurant.name}</h2>
                    <CreatePost key={id} onCreate={createRestaurantReview} fixedRestaurant={restaurant} initiallyExpanded expandSignal={expandSignal} onCollapse={() => setComposerRestaurant(null)} />
                    {posted && <p role="status" className="mt-3 text-sm font-semibold text-regal-navy">Đã đăng review! Bài viết xuất hiện ở quán này và trang Khám phá.</p>}
                </div>}
            {/* ------- COMMENT + RATING REVIEW THỰC KHÁCH ------- */}    
                <div className="mt-16 pt-8 border-t border-regal-navy/30">
                    <div className="flex items-end justify-between gap-3 mb-6">
                        <div>
                            <p className="mb-1 text-sm font-bold uppercase tracking-wider text-tomato">Real talk</p>
                            <h2 className="font-heading text-3xl font-extrabold text-regal-navy">
                                Review từ thực khách
                            </h2>
                        </div>
                        <span className="text-sm font-semibold text-regal-navy/50">
                            {reviews.length} chia sẻ
                        </span>
                    </div>

                    {reviews.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {visibleReviews.map((review, index) => {
                                const reviewer = review.reviewer_name || "Thực khách"
                                const reviewRating = Number.parseInt(review.rating, 10) || 5
                                return (
                                    <article
                                        key={`${reviewer}-${index}`}
                                        className="flex flex-col px-8 py-6 rounded-2xl bg-white/75 shadow-sm border border-regal-navy/10"
                                    >
                                        <div className="flex flex-1 items-center justify-between gap-4 mb-3">
                                            <div className="flex items-center gap-3">
                                                <span className="flex size-10 items-center justify-center text-sm font-extrabold 
                                                text-regal-navy rounded-full bg-royal-gold/40 ">
                                                    {reviewer.charAt(0).toUpperCase()}
                                                </span>
                                                <div className="inline-flex items-center gap-3">
                                                    <h3 className="font-bold text-regal-navy">
                                                        {reviewer}
                                                    </h3>
                                                    <p className="inline-flex items-center gap-2 text-xs text-regal-navy/50">
                                                        <span className="rounded-full size-1 bg-regal-navy/50" />
                                                        {review.relative_time || "Gần đây"}
                                                    </p>
                                                </div>
                                            </div>

                                            <span className="inline-flex items-center gap-2 font-bold text-regal-navy">
                                                <Star className="size-5 fill-current text-royal-gold" />
                                                {reviewRating}/5
                                            </span>
                                        </div>

                                        <p className="flex-1 mb-6 text-sm font-medium text-regal-navy/65">
                                            {review.content || "Thực khách chưa để lại nội dung đánh giá."}
                                        </p>

                                        {review.images?.length > 0 && (
                                            <div className="flex gap-2 overflow-x-auto pb-1">
                                                {review.images.map((image, imageIndex) => (
                                                    <img
                                                        key={`${image}-${imageIndex}`}
                                                        src={image}
                                                        alt={`Ảnh review của ${reviewer}`}
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null
                                                            e.currentTarget.src = FALLBACK_FOOD_IMAGE
                                                        }}
                                                        className="size-20 rounded-xl object-cover shadow-sm shrink-0"
                                                        loading="lazy"
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </article>
                                )
                            })}
                        </div>
                    ) : (
                        <p className="p-6 text-center font-semibold tracking-wider text-regal-navy rounded-xl bg-white/65">
                            Quán chưa có review nào.
                        </p>
                    )}

                {/* ------- PHÂN TRANG ------- */}
                    <Pagination
                        totalItems={reviews.length}
                        itemsPerPage={REVIEWS_PER_PAGE}
                        currentPage={currentPage}
                        onPageChange={(page) => {
                            if (page >= 1 && page <= pageCount) {
                                setPagination({ restaurantId: id, page })
                            }
                        }}
                    />
                </div>

            </div>
        </section>
    )
}

export default RestaurantCard
