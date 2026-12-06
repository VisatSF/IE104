import CreatePost from "@/components/feed/_Feed_CreatePost"
import { rememberRestaurant } from "@/utils/feedPreferences"
import { useState, useEffect, useRef } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { ArrowLeft, Compass, MapPin, Star, Bookmark, Loader2, Pencil } from "lucide-react"
import Pagination from "@/components/restaurant/Pagination"
import { restaurantAPI, postAPI } from "@/services/api"
import { useAuth } from "@/context/AuthContext"

const REVIEWS_PER_PAGE = 6
const DEFAULT_RESTAURANT_IMAGE = "/images/default-restaurant.png"
const FALLBACK_REVIEW_IMAGE = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1000&q=80"

const RestaurantCard = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const { isRestaurantFavorited, toggleRestaurantFavorite, isAuthenticated, openLoginModal } = useAuth()

    const composer = useRef(null)

    const [restaurant, setRestaurant] = useState(null)
    const [loading, setLoading] = useState(true)

    const [composerRestaurant, setComposerRestaurant] = useState(null)
    const [composerMounted, setComposerMounted] = useState(null)
    const [posted, setPosted] = useState(false)
    const [expandSignal, setExpandSignal] = useState(0)

    // Chọn trang hiện tại và dữ liệu review dựa trên nhà hàng đang mở (lưu trên URL để nhớ khi Back).
    const reviews = restaurant?.reviews || []
    const pageCount = Math.max(1, Math.ceil(reviews.length / REVIEWS_PER_PAGE))
    const rawPage = Number.parseInt(searchParams.get("page") || "1", 10)
    const currentPage = Math.min(pageCount, Math.max(1, Number.isFinite(rawPage) ? rawPage : 1))
    const visibleReviews = reviews.slice((currentPage - 1) * REVIEWS_PER_PAGE, currentPage * REVIEWS_PER_PAGE)
    const coordinates = restaurant?.location?.coordinates
    const isFavorite = isRestaurantFavorited(id)

    const setPage = (nextPage) => {
        const safePage = Math.max(1, Number(nextPage) || 1)
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev)
            if (safePage <= 1) next.delete("page")
            else next.set("page", String(safePage))
            return next
        }, { replace: true })
    }

    // Mở hoặc đóng composer, đồng thời yêu cầu đăng nhập nếu cần.
    const openReview = () => {
        if (composerRestaurant === id) { setComposerRestaurant(null); return }
        setComposerMounted(id)
        setPosted(false)
        setExpandSignal(value => value + 1)
        setComposerRestaurant(id)
        if (!isAuthenticated) openLoginModal()
        else composer.current?.scrollIntoView({behavior: "smooth", block: "center"})
    }

    // Tạo payload review, lưu bài viết và cập nhật ngay danh sách review trên trang.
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
        setPage(1)
        setPosted(true)
        return post
    }

    // Mở bản đồ ở tọa độ quán nếu có, nếu không thì tìm theo tên quán.
    const handleOpenYumMaps = () => {
        if (coordinates && coordinates.length === 2) {
            navigate(
                `/nearby?query=${encodeURIComponent(restaurant.name)}&lng=${coordinates[0]}&lat=${coordinates[1]}&placeId=${restaurant._id}`
            )
        } else {
            navigate(`/nearby?query=${encodeURIComponent(restaurant.name)}`)
        }
    }

    // Tải thông tin quán theo route ID và ghi nhớ quán vừa xem.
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

    // Cuộn tới composer sau khi nó được mở cho người dùng đã đăng nhập.
    useEffect(() => {
        if (composerRestaurant === id && isAuthenticated) {
            composer.current?.scrollIntoView({ behavior: "smooth", block: "center" })
        }
    }, [composerRestaurant, id, isAuthenticated])

    // Hiển thị trạng thái tải hoặc không tìm thấy trước nội dung chi tiết.
    if (loading) {
        return (
            <section className="px-4 py-24 text-center">
                <div className="flex flex-col items-center justify-center max-w-md mx-auto p-8 text-regal-navy
                    bg-white rounded-2xl shadow-lg">
                    <Loader2 className="size-8 mb-3 text-tomato animate-spin" />
                    <p className="font-bold text-sm text-regal-navy">Đang tải thông tin quán ăn...</p>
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
                        className="inline-flex items-center gap-2 mt-6 px-6 py-3 font-bold text-sm text-white
                            bg-regal-navy rounded-full transition-colors cursor-pointer hover:bg-tomato"
                    >
                        <ArrowLeft className="size-5" />
                        Về trang chủ
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="px-8 py-12">
            <div className="max-w-7xl mx-auto">
                    
            {/* ------- BACK BUTTON ------- */}
                <div className="flex items-center justify-between mb-6">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-regal-navy bg-white/70
                        rounded-full shadow-md cursor-pointer transition-colors hover:bg-regal-navy hover:text-white"
                    >
                        <ArrowLeft
                            className="size-4"
                            strokeWidth={2}
                        />
                        Quay lại
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] items-center gap-6 lg:gap-10 p-5 lg:p-6 my-6 bg-white/90
                    border border-regal-navy/10 rounded-3xl shadow-sm">
            {/* ------- LEFT BLOCK (HÌNH ẢNH) ------- */}
                    <div className="relative aspect-[4/3] rounded-2xl shadow-lg overflow-hidden bg-beige">
                        <img
                            src={restaurant.image_url || reviews.find((r) => r.images?.length)?.images[0] || DEFAULT_RESTAURANT_IMAGE}
                            alt={restaurant.name}
                            onError={(event) => {
                                event.currentTarget.onerror = null
                                event.currentTarget.src = DEFAULT_RESTAURANT_IMAGE
                            }}
                            className="size-full object-cover"
                        />
                        <div className="absolute inset-0 pointer-events-none bg-black/20" />
                        <span className="absolute bottom-4 left-4 px-5 py-2 font-black tracking-wider uppercase text-sm text-regal-navy
                            bg-white/90 rounded-full shadow-sm backdrop-blur-3xl"
                        >
                            {restaurant.category || "Quán ăn"}
                        </span>
                    </div>

            {/* ------- RIGHT BLOCK (THÔNG TIN & HÀNH ĐỘNG) ------- */}
                    <div className="min-w-0 py-2 mr-6">
                        <p className="inline-flex items-center gap-3 mb-3 px-6 py-2 font-black tracking-widest uppercase 
                        text-xs text-regal-navy bg-royal-gold/40 rounded-3xl"
                        >
                            <span className="size-2 rounded-full bg-tomato" />
                            Điểm hẹn đáng thử
                        </p>

                        <h1 className="font-heading font-extrabold leading-[1.08] uppercase text-4xl text-regal-navy 
                        break-words"
                        >
                            {restaurant.name}
                        </h1>

                        <div className="mt-10 flex flex-wrap items-center gap-10">
                            <span className="inline-flex items-center gap-1 font-semibold text-sm text-regal-navy/70">
                                <MapPin className="size-5 text-sandy-brown" />
                                {restaurant.district || "TP. HCM"}
                            </span>
                        
                            <span className="inline-flex items-center gap-1 font-bold text-sm text-regal-navy">
                                <Star className="size-5 fill-current text-royal-gold" />
                                {Number(restaurant.rating || 0).toFixed(1)}
                                <span className="font-medium text-regal-navy/50">
                                    ({Number(restaurant.total_reviews || 0).toLocaleString("vi-VN")} đánh giá)
                                </span>
                            </span>
                        </div>

                        <p className="mt-6 max-w-xl text-regal-navy/70">
                            Một địa điểm ẩm thực được cộng đồng ghé thăm và chia sẻ trải nghiệm. Xem
                            đánh giá thực tế bên dưới để chọn món hợp gu cho lần đi ăn tiếp theo của bạn.
                        </p>

                        {/* HÀNG NÚT BẢN ĐỒ YUM MAPS & LƯU YÊU THÍCH */}
                        <div className="mt-12 w-full flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={handleOpenYumMaps}
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white shadow-lg 
                                shadow-regal-navy/20 rounded-2xl bg-regal-navy hover:-translate-y-1 hover:bg-tomato cursor-pointer"
                            >
                                <Compass className="size-5 text-royal-gold" />
                                Mở bản đồ Yum Maps
                            </button>

                            <button
                                type="button"
                                onClick={() => toggleRestaurantFavorite(id)}
                                className={`inline-flex items-center gap-2 px-6 py-3 font-bold text-sm rounded-2xl
                                    shadow-md transition-all cursor-pointer hover:-translate-y-1 ${
                                    isFavorite
                                        ? "bg-royal-gold text-regal-navy shadow-royal-gold/30 hover:bg-tomato hover:text-white"
                                        : "bg-white text-regal-navy border border-regal-navy/25 hover:bg-royal-gold/30"
                                }`}
                            >
                                <Bookmark
                                    className="size-5"
                                    fill={isFavorite ? "currentColor" : "none"}
                                />
                                {isFavorite ? "Đã lưu vào Yêu thích" : "Lưu quán yêu thích"}
                            </button>
                            <button
                                type="button"
                                onClick={openReview}
                                aria-label={composerRestaurant === id ? "Ẩn phần viết review" : "Viết review về quán này"}
                                title={composerRestaurant === id ? "Ẩn phần viết review" : "Viết review về quán này"}
                                aria-expanded={composerRestaurant === id && isAuthenticated}
                                aria-controls="restaurant-review-composer"
                                className="inline-flex items-center justify-center size-11 shrink-0 text-regal-navy bg-white
                                    border border-regal-navy/20 rounded-full shadow-sm transition-colors cursor-pointer
                                    hover:bg-royal-gold focus-visible:outline-2 focus-visible:outline-tomato"
                            >
                                <Pencil className="size-4" />
                            </button>
                        </div>
                    </div>
                
                </div>
        
                {composerMounted === id && isAuthenticated && <div hidden={composerRestaurant !== id} ref={composer} id="restaurant-review-composer" className="mx-auto my-10 max-w-3xl scroll-mt-28">
                    <h2 className="mb-4 text-xl text-center font-bold text-regal-navy">
                        Viết review về {restaurant.name}
                    </h2>
                    <CreatePost 
                        key={id} 
                        onCreate={createRestaurantReview} 
                        fixedRestaurant={restaurant} 
                        initiallyExpanded expandSignal={expandSignal} 
                        onCollapse={() => setComposerRestaurant(null)}
                     />
                    {posted && (
                        <p
                            role="status"
                            className="mt-3 font-semibold text-sm text-regal-navy"
                        >
                            Đã đăng review! Bài viết xuất hiện ở quán này và trang Khám phá.
                        </p>
                    )}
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
                                        className="flex min-w-0 flex-col overflow-hidden px-8 py-6 rounded-2xl bg-white/75 shadow-sm border border-regal-navy/10"
                                    >
                                        <div className="flex flex-1 min-w-0 items-center justify-between gap-4 mb-3">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span className="flex size-10 shrink-0 items-center justify-center text-sm font-extrabold 
                                                text-regal-navy rounded-full bg-royal-gold/40 ">
                                                    {reviewer.charAt(0).toUpperCase()}
                                                </span>
                                                <div className="inline-flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
                                                    <h3 className="font-bold text-regal-navy [overflow-wrap:anywhere]">
                                                        {reviewer}
                                                    </h3>
                                                    <p className="inline-flex items-center gap-2 text-xs text-regal-navy/50">
                                                        <span className="rounded-full size-1 bg-regal-navy/50" />
                                                        {review.relative_time || "Gần đây"}
                                                    </p>
                                                </div>
                                            </div>

                                            <span className="inline-flex shrink-0 items-center gap-2 font-bold text-regal-navy">
                                                <Star className="size-5 fill-current text-royal-gold" />
                                                {reviewRating}/5
                                            </span>
                                        </div>

                                        <p className="flex-1 mb-6 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm font-medium text-regal-navy/65">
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
                                                            e.currentTarget.src = FALLBACK_REVIEW_IMAGE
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
                                setPage(page)
                            }
                        }}
                    />
                </div>

            </div>
        </section>
    )
}

export default RestaurantCard
