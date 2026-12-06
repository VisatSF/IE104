import { searchIntent } from "@/utils/searchIntent"
import "./mapTypography.css"
import { Search, Pizza, GlassWater, IceCream, SlidersHorizontal } from "lucide-react"
import { MAP_RADIUS_MAX_KM, MAP_RADIUS_MIN_KM } from "@/constants/mapOptions"

const icons = {"Đồ ăn": Pizza, "Nước uống": GlassWater, "Đồ ngọt": IceCream}

function PlaceImage({place}) {
  const defaultImage = "/images/default-restaurant.png"
  return <div className="relative flex items-center justify-center h-24 w-24 shrink-0 text-regal-navy/30
    bg-beige rounded-xl overflow-hidden">
    <img
      key={place.image || defaultImage}
      src={place.image || defaultImage}
      alt=""
      loading="lazy"
      className="relative size-full object-cover"
      onError={event => {
        event.currentTarget.onerror = null
        event.currentTarget.src = defaultImage
      }}
    />
  </div>
}

export default function MapFilter({
  searchNotice,
  query,
  onQueryChange,
  categories,
  selectedCategory,
  onCategoryChange,
  minimumRating,
  onMinimumRatingChange,
  radiusKm,
  radiusEnabled,
  onRadiusEnabledChange,
  resultCount,
  location,
  locationError,
  onRequestLocation,
  onClear,
  onRadiusChange,
  onApply,
  canApply,
  isDirty,
  results = [],
  showResults,
  selectedId,
  loading,
  dataError,
  onRetry,
}) {
  // So sánh ý định tìm kiếm với bộ lọc và tính phần trăm tiến trình bán kính.
  const intentType = searchIntent(query).foodType
  const categoryConflict = intentType && selectedCategory && intentType !== selectedCategory
  const radiusProgress = ((Number(radiusKm) - MAP_RADIUS_MIN_KM) / (MAP_RADIUS_MAX_KM - MAP_RADIUS_MIN_KM)) * 100

  return (
    <aside className="flex w-full h-[calc(100vh-200px)] min-h-112 max-h-192 flex-col
    p-8 text-white bg-regal-navy rounded-bl-xl rounded-tl-xl shadow-xl"
    >

      <h1 className="mb-8 uppercase font-bold tracking-wider text-xl text-royal-gold">
        Yum Maps
      </h1>

      <form
          onSubmit={event => {
            event.preventDefault()
            if (canApply) onApply()
          }}
          className="flex items-center gap-2 px-4 mb-10 h-12 rounded-2xl text-sm bg-white/20 border border-white/20 opacity-70"
        >
          <Search className="size-4 shrink-0 text-white/80" />
          <input
            aria-label="Tìm quán, món ăn hoặc khu vực"
            type="search"
            maxLength={200}
            value={query}
            onChange={event => onQueryChange(event.target.value)}
            placeholder="Tên quán, món ăn, khu vực…"
            className="h-full flex-1 font-normal bg-transparent outline-none placeholder:text-white/80"
          />
      </form>


      <section
        aria-label="Bộ lọc bản đồ"
        className="pt-4 text-white shadow-sm border-t border-white/20"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="tracking-wider font-bold text-white/80">Phạm vi</h2>
          <button
            type="button"
            aria-pressed={Boolean(radiusEnabled)}
            onClick={() => onRadiusEnabledChange?.(!radiusEnabled)}
            className={`flex items-center justify-center px-3 py-1
            text-xs font-bold rounded-full transition-colors cursor-pointer ${
              radiusEnabled
                ? "bg-royal-gold text-regal-navy"
                : "border border-white/10 bg-white/20 text-white/80 hover:bg-white/30"
            }`}
          >
            {radiusKm} km
          </button>
        </div>

        <div className="mt-3">
          <input
            aria-label="Bán kính kilomet"
            className="map-radius-range w-full cursor-pointer"
            type="range"
            min={MAP_RADIUS_MIN_KM}
            max={MAP_RADIUS_MAX_KM}
            value={radiusKm}
            style={{ "--radius-progress": `${radiusProgress}%` }}
            onChange={event=>onRadiusChange(event.target.value)}
          />
          <div className="mt-2 flex justify-between text-[13px] font-medium text-white/55">
            <span>{MAP_RADIUS_MIN_KM} km</span>
            <span>{MAP_RADIUS_MAX_KM} km</span>
          </div>
        </div>

        <fieldset className="mt-6">
          <legend className="tracking-wider font-bold text-white/80">Phân loại</legend>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {categories.map(category => {
              const Icon = icons[category]
              const isSelected = selectedCategory === category
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onCategoryChange(isSelected ? "" : category)}
                  className={`flex h-20 flex-col items-center justify-center gap-2 rounded-md px-1
                  text-[10px] font-bold transition-colors cursor-pointer
                  ${isSelected
                    ? "bg-royal-gold text-regal-navy"
                    : "border border-white/10 bg-white/20 text-white/80 hover:bg-white/30"}`
                  }
                >
                  {Icon && <Icon className="size-5" />}
                  {category}
                </button>
              )
            })}
          </div>
        </fieldset>


        <div className="mt-8 flex items-center justify-between gap-3 font-bold text-white/80">
          <span className="">{Number(resultCount).toLocaleString("vi-VN")} địa điểm</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClear}
            className="h-10 text-sm font-bold text-white/80 rounded-lg bg-transparent border
            border-white/30 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onApply}
            disabled={!isDirty}
            className="h-10 text-sm font-bold text-regal-navy bg-royal-gold rounded-lg
            cursor-pointer hover:bg-white disabled:cursor-not-allowed disabled:bg-white/20
            disabled:text-white/35 "
          >
            Apply
          </button>
        </div>
      </section>


      {searchNotice && (
        <p
          role="status"
          className="mt-3 p-3 text-xs leading-5 text-white/85 bg-white/10 rounded-xl"
        >
          {searchNotice}
        </p>
      )}
      {/* Gợi ý đồng bộ từ khóa tìm kiếm với phân loại đang chọn. */}
      {categoryConflict && (
        <div
          role="status"
          className="mt-3 p-3 text-xs leading-5 text-white/90 bg-white/10 rounded-xl"
        >
          Từ khóa đang tìm {intentType.toLowerCase()}, nhưng bộ lọc đang chọn {selectedCategory.toLowerCase()}.{" "}
          <button
            type="button"
            onClick={() => onCategoryChange(intentType)}
            className="font-semibold text-royal-gold underline"
          >
            Chọn {intentType.toLowerCase()}
          </button>
          <span className="block text-white/60">Sau đó nhấn Áp dụng bộ lọc.</span>
        </div>
      )}
      {/* Yêu cầu quyền vị trí khi người dùng muốn lọc theo khoảng cách. */}
      {!location && (
        <p className="mt-3 text-xs leading-5 text-white/65">
          {locationError || (radiusEnabled ? "Cần vị trí để lọc bán kính." : "Bật vị trí để ưu tiên quán gần bạn.")} {" "}
          <button
            type="button"
            onClick={onRequestLocation}
            className="text-royal-gold underline"
          >
            Bật vị trí
          </button>
        </p>
      )}
      {/* Cho phép tải lại dữ liệu nếu yêu cầu tìm kiếm gặp lỗi. */}
      {dataError && (
        <div className="px-5 pb-4">
          <p
            role="alert"
            className="text-sm"
          >
            {dataError}{" "}
            <button
              type="button"
              onClick={onRetry}
              className="underline text-royal-gold"
            >
              Thử lại
            </button>
          </p>
        </div>
      )}
    </aside>
  )
}
