import { useState, useEffect, useCallback } from "react"
import { ArrowRight, Heart, MapPin, Star, Loader2 } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"
import { restaurantAPI } from "@/services/api"
import { useAuth } from "@/context/AuthContext"
import RestaurantImage from "@/components/restaurant/RestaurantImage"

export default function HomeFeatureRestaurant() {
  const { isRestaurantFavorited, toggleRestaurantFavorite } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1

  const setPage = useCallback((nextValue) => {
    setSearchParams((prev) => {
      const prevPageRaw = Number.parseInt(prev.get("page") || "1", 10)
      const prevPage = Number.isFinite(prevPageRaw) && prevPageRaw >= 1 ? prevPageRaw : 1
      const target = typeof nextValue === "function" ? nextValue(prevPage) : nextValue
      const safePage = Math.max(1, Number(target) || 1)
      const next = new URLSearchParams(prev)
      if (safePage <= 1) next.delete("page")
      else next.set("page", String(safePage))
      return next
    }, { replace: true })
  }, [setSearchParams])

  const [restaurants, setRestaurants] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)
  const [loading, setLoading] = useState(true)

  // Tính các trang hợp lệ để hiển thị và dùng chung class cho nút phân trang.
  const visiblePages = Array.from(new Set([1, 2, 3, page - 1, page, page + 1, pages]))
    .filter(value => value >= 1 && value <= pages).sort((a, b) => a - b)

  const navClass = "min-w-10 h-10 px-4 text-regal-navy font-bold text-sm bg-white rounded-md cursor-pointer duration-300 hover:-translate-y-1 hover:bg-regal-navy/10 disabled:opacity-40 disabled:cursor-not-allowed "

  // Tải trang quán nổi bật, hủy cập nhật khi component bị tháo hoặc trang đổi.
  useEffect(() => {
    let active = true
    const fetchFeatured = async () => {
      try {
        setLoading(true)
        setError("")
        const res = await restaurantAPI.getFeatured(page)
        if (!active) return
        if (res.data?.success) {
          setTotal(res.data.total)
          setPages(res.data.pages)
          if (res.data.pages > 0 && page > res.data.pages) {
            setPage(res.data.pages)
            return
          }
          const items = res.data.restaurants.map((item) => ({
            id: String(item._id),
            name: item.name,
            district: item.district || "TP. HCM",
            rating: Number(item.rating || 0),
            reviewCount: Number(item.total_reviews || 0),
            image: item.image_url || item.reviews?.find((r) => r.images?.length)?.images[0] || "",
          }))
          setRestaurants(items)
        }
      } catch (err) {
        if (active) setError("Không thể tải quán ăn nổi bật. Vui lòng thử lại.")
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchFeatured()
    return () => { active = false }
  }, [page, retry, setPage])


  return (
    <section className="relative py-12 mt-6 mb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        

        <div className="flex gap-4 mb-12 justify-between">
          {/*------------------------------------ INTRO TEXT --------------------------------------*/}
          <div>
            <p className="inline-flex items-center gap-3 mb-6 px-5 py-2 font-bold uppercase
            tracking-[2px] text-xs text-regal-navy bg-white/70 border-white/50 border
            rounded-full shadow-sm"
            >
              <span className="size-2.5 rounded-full bg-tomato" />
              Gợi ý cho bạn
            </p>
            <h2 className="font-heading font-extrabold tracking-wide text-5xl text-regal-navy">
              Quán ăn nổi bật
            </h2>
          </div>

          {/*-------------------------------- BUTTON XEM THÊM -------------------------------------*/}
          {!loading && !error && restaurants.length > 0 && (
            <Link
              to={'/search'}
              className="inline-flex items-center gap-2 self-end px-5 py-2 font-bold tracking-wider
              text-sm text-regal-navy bg-white/80 border-regal-navy/15 border
              rounded-full shadow-sm cursor-pointer transition-all duration-300
              hover:scale-110 hover:shadow-md hover:bg-regal-navy hover:text-white"
            >
              Xem thêm
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>


        {/*-------------------------------------- GALLERY --------------------------------------*/}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-regal-navy/60">
            <Loader2 className="size-8 animate-spin text-tomato mb-2" />
            <p className="text-sm font-semibold">
              Đang tải những quán ăn hấp dẫn...
            </p>
          </div>

        ) : error ? (
          <div
            role="alert"
            className="p-8 text-center text-regal-navsy"
          >
            <p>{error}</p>
            <button
              type="button"
              className="min-w-24 h-8 mt-2 px-4 rounded-2xl bg-white text-regal-navy font-bold text-md
              hover:bg-regal-navy/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              onClick={() => setRetry(value => value + 1)}
            >
              Thử lại
            </button>
          </div>

        ) : restaurants.length === 0 ? (
          <div className="p-8 text-center text-sm text-regal-navy/60
          bg-white/60 rounded-2xl border border-regal-navy/10 "
          >
            Chưa có quán ăn nổi bật phù hợp.
          </div>

        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-stretch gap-6">
            {restaurants.map((item) => {
              const isFavorite = isRestaurantFavorited(item.id)
              return (
                <article
                  key={item.id}
                  className="flex flex-col h-full bg-white border-white/90 border-2
                  rounded-2xl shadow-lg transition-all duration-300 overflow-hidden
                  hover:-translate-y-2 hover:border-tomato hover:shadow-2xl"
                >
                  <div className="relative h-48 overflow-hidden bg-beige">
                    {item.image ? (
                      <RestaurantImage
                        restaurantId={item.id}
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-regal-navy/40">
                        Chưa có ảnh
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/10 pointer-events-none" />

                    <button
                      type="button"
                      onClick={() => toggleRestaurantFavorite(item.id)}
                      title={isFavorite ? "Bỏ yêu thích" : "Yêu thích"}
                      className={`absolute right-3 top-3 inline-flex items-center justify-center size-10
                      rounded-full cursor-pointer shadow-md transition-colors ${
                        isFavorite
                          ? "bg-tomato text-white"
                          : "bg-white/90 text-regal-navy hover:text-tomato"
                      }`}
                    >
                      <Heart
                        className="size-5"
                        fill={isFavorite ? "currentColor" : "none"}
                        strokeWidth={2.2}
                      />
                    </button>

                    <span className="absolute bottom-3 right-3 px-3 py-1.5 font-bold
                    text-xs text-regal-navy bg-white/90 rounded-full shadow-sm"
                    >
                      {item.reviewCount.toLocaleString("vi-VN")} đánh giá
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between h-full pt-3 p-4">
                    <div className="flex-2 flex flex-col gap-2.5 mb-6">
                      <h3 className="font-heading font-extrabold uppercase text-lg text-regal-navy line-clamp-1">
                        {item.name}
                      </h3>

                      <div className="flex items-start gap-2 font-semibold text-xs text-regal-navy/70">
                        <MapPin className="size-5 shrink-0 text-sandy-brown" />
                        <p className="truncate">{item.district}</p>
                      </div>
                    </div>
                  
                    <div className="flex justify-between items-center">
                      <div className="inline-flex items-center gap-1.5 font-extrabold text-regal-navy">
                        <Star className="size-5 fill-current text-royal-gold" />
                        {item.rating.toFixed(1)}
                      </div>

                      <Link
                        to={`/restaurant/${item.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 font-bold tracking-wider
                        text-[10px] text-white bg-tomato/85 rounded-xl cursor-pointer hover:bg-tomato"
                      >
                        Xem chi tiết
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>

                </article>
              )
            })}
          </div>
        )}

        {!error && total > 0 && (
          <nav
            aria-label="Phân trang quán ăn nổi bật"
            aria-busy={loading}
            className="mt-10 flex flex-wrap items-center justify-between gap-4"
          >
            <p
              className="text-sm text-regal-navy/70"
              aria-live="polite"
            >
              Trang {page} / {pages} · {total.toLocaleString("vi-VN")} quán
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={navClass}
                disabled={loading || page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Trước
              </button>

              {visiblePages.map((value, index) => (
                <span key={value} className="inline-flex items-center gap-2">
                  {index > 0 && value - visiblePages[index - 1] > 1 && <span aria-hidden="true">…</span>}
                  <button
                    type="button"
                    aria-label={`Trang ${value}`}
                    aria-current={page === value ? "page" : undefined}
                    disabled={loading} onClick={() => setPage(value)}
                    className={`${navClass} ${page === value ? "!bg-regal-navy !text-white" : ""}`}
                  >
                    {value}
                  </button>
                </span>
              ))}

              <button
                type="button"
                className={navClass}
                disabled={loading || page >= pages}
                onClick={() => setPage(page + 1)}>
                  Sau
              </button>
            </div>
          </nav>
        )}


      </div>
    </section>
  )
}
