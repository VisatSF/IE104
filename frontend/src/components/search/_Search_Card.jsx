import { ArrowUpRight, Bookmark, MapPin, Compass } from "lucide-react"
import { Link } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"

const FALLBACK_FOOD_IMAGE = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80"

const SearchCard = ({ restaurant }) => {
    const { isRestaurantFavorited, toggleRestaurantFavorite } = useAuth()
    // Chuẩn hóa ID từ cả dữ liệu API và dữ liệu MongoDB dạng lồng.
    const restaurantId = String(restaurant.id || restaurant._id?.$oid || restaurant._id)
    const isFavorite = isRestaurantFavorited(restaurantId)

    // Ngăn thao tác lưu khỏi kích hoạt hành động của thẻ cha.
    const toggleFavorite = (e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleRestaurantFavorite(restaurantId)
    }

    // Tạo URL bản đồ có tọa độ khi chúng có sẵn.
    const coordinates = restaurant.location?.coordinates || restaurant.coordinates
    const mapUrl = coordinates && coordinates.length === 2
        ? `/nearby?query=${encodeURIComponent(restaurant.name)}&lng=${coordinates[0]}&lat=${coordinates[1]}&placeId=${restaurantId}`
        : `/nearby?query=${encodeURIComponent(restaurant.name)}`

    return (
        <article className="flex h-[200px] gap-4 p-[6px] mb-6 bg-white border border-regal-navy/10 rounded-2xl shadow-md
        transition-all duration-300 hover:ring-2 hover:ring-regal-navy hover:shadow-2xl hover:scale-102"
        >

            {/*--- ẢNH NHÀ HÀNG - KHỐI BÊN TRÁI ---*/}
            <div className="relative h-full w-64 shrink-0 overflow-hidden bg-beige rounded-xl">
                <img
                    src={restaurant.image || FALLBACK_FOOD_IMAGE}
                    alt={restaurant.name}
                    loading="lazy"
                    onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = FALLBACK_FOOD_IMAGE
                    }}
                    className="h-full w-full aspect-[16/10] object-cover rounded-xl"
                />

                {/*--- LỚP PHỦ -> GIẢM CHÓI ---*/}
                <div className="absolute inset-0 bg-black/20 pointer-events-none rounded-xl" />

                <button
                    type="button"
                    onClick={toggleFavorite}
                    aria-label={isFavorite ? `Bỏ lưu ${restaurant.name}` : `Lưu ${restaurant.name}`}
                    aria-pressed={isFavorite}
                    className={`absolute top-3 right-3 flex items-center justify-center size-9
                        rounded-full shadow-md transition-all cursor-pointer ${
                        isFavorite
                            ? "bg-royal-gold text-regal-navy shadow-royal-gold/30 hover:bg-tomato hover:text-white"
                            : "bg-white/90 text-regal-navy hover:bg-royal-gold"
                    }`}
                >
                    <Bookmark
                        className="size-4"
                        fill={isFavorite ? "currentColor" : "none"}
                    />
                </button>

                {/*--- THẺ LOẠI HÌNH NỔI LÊN TRÊN HÌNH ---*/}
                <span className="absolute top-3 left-3 px-3 py-1 text-xs font-bold text-regal-navy 
                tracking-wide bg-white/90 rounded-md backdrop-blur-3xl shadow-xs">
                    {restaurant.category || "Quán ăn"}
                </span>
                
            </div>


            {/*--- MÔ TẢ NGẮN NHÀ HÀNG/QUÁN ĂN - KHỐI CHÍNH GIỮA ---*/}
            <div className="flex flex-1 flex-col justify-center p-5">

                <h2 className="break-word font-heading text-xl font-extrabold text-regal-navy line-clamp-2">
                    {restaurant.name}
                </h2>
                <p className="mt-4 flex items-center gap-2 text-xs font-medium tracking-wide text-regal-navy/60">
                    <MapPin className="size-5 shrink-0 text-sandy-brown" />
                    <span className="truncate">
                        {restaurant.district || "TP. Hồ Chí Minh"}
                    </span>
                </p>
                
            </div>

            {/*--- ĐƯỜNG LINK DẪN ĐẾN URL KHÁC - KHỐI BÊN PHẢI ---*/}
            <div className="relative flex-1 shrink-0 p-4 m-auto border-l border-regal-navy/20">
                
                {/*--- THẺ RATING NỔI TRÀN RA NGOÀI THẺ ---*/}
                <div className="absolute -top-16 -right-6 flex items-center gap-2 py-2 px-4 font-bold
                tracking-wider text-xs text-regal-navy bg-royal-gold/90 rounded-xl shadow-md
                backdrop-blur-2xl"
                >
                    Rating: {Number(restaurant.rating || 0).toFixed(1)} / 5
                </div>

                <div className="flex items-center justify-center gap-8">
                    <span className="flex flex-col items-center gap-2">
                        <Link
                            to={mapUrl}
                            title="Mở bản đồ Yum Maps"
                            className="inline-flex size-12 items-center justify-center
                            text-regal-navy bg-beige rounded-full transition-all shadow-xs
                            hover:bg-regal-navy hover:text-white hover:scale-110"
                        >
                            <Compass
                                className="size-5"
                                aria-hidden="true"
                            />
                        </Link>

                        <p className="text-[11px] font-bold text-regal-navy/60">Yum Map</p>
                    </span>

                    <span className="flex flex-col items-center gap-2">
                        <Link
                            to={`/restaurant/${restaurantId}`}
                            title="Xem chi tiết quán"
                            className="inline-flex size-12 items-center justify-center
                            text-white  rounded-full transition-all shadow-md
                            bg-tomato hover:bg-regal-navy hover:scale-110"
                        >
                            <ArrowUpRight
                                className="size-5"
                                aria-hidden="true"
                            />
                        </Link>

                        <p className="text-[11px] font-bold text-regal-navy/60">Chi tiết</p>
                    </span>

                </div>
            </div>


        </article>
    )
}

export default SearchCard
