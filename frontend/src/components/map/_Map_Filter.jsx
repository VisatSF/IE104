import { searchIntent } from "@/utils/searchIntent"
import { getMapAutocompleteSuggestions } from "@/utils/mapAutocomplete"
import "./mapTypography.css"
import { Search, Pizza, GlassWater, IceCream, SlidersHorizontal, MapPin, Star, Sparkles } from "lucide-react"
import { MAP_RADIUS_MAX_KM, MAP_RADIUS_MIN_KM } from "@/constants/mapOptions"
import { useState, useRef, useEffect, useMemo } from "react"

const icons = {"Đồ ăn": Pizza, "Nước uống": GlassWater, "Đồ ngọt": IceCream}

function PlaceImage({place}) {
  return <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-beige text-regal-navy/30">
    <Pizza className="absolute size-6" />
    {place.image && <img key={place.image} src={place.image} alt="" loading="lazy" className="relative size-full object-cover" onError={event => {event.currentTarget.style.visibility = "hidden"}} />}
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
  onSelectPlace,
  loading,
  dataError,
  onRetry,
  places = []
}) {
  const intentType = searchIntent(query).foodType
  const categoryConflict = intentType && selectedCategory && intentType !== selectedCategory

  const [isFocused, setIsFocused] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const dropdownRef = useRef(null)

  const suggestions = useMemo(() => {
    if (!isFocused || !query.trim()) return []
    return getMapAutocompleteSuggestions(query, places, location, 6)
  }, [isFocused, query, places, location])

  useEffect(() => {
    const handleOutsideClick = event => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsFocused(false)
      }
    }
    document.addEventListener("mousedown", handleOutsideClick)
    return () => document.removeEventListener("mousedown", handleOutsideClick)
  }, [])

  const handleSelectSuggestion = item => {
    setIsFocused(false)
    if (item.type === "place") {
      onSelectPlace(item.place)
      onQueryChange(item.title)
    } else {
      onQueryChange(item.value)
    }
  }

  return <aside className="map-search-panel flex w-full flex-col rounded-3xl bg-regal-navy text-white shadow-xl md:w-80 md:shrink-0 md:h-[calc(100vh-200px)] md:min-h-112 md:max-h-192">
    <div className="p-5 pb-3">
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/55">Yum Maps</p>
      <h1 className="mb-5 text-[21px] leading-7 font-semibold tracking-[-0.025em] text-royal-gold">Khám phá quán ngon</h1>
      <div ref={dropdownRef} className="relative">
        <form onSubmit={event => {event.preventDefault(); setIsFocused(false); if (canApply) onApply()}} className="map-search-bar flex items-center gap-2 rounded-xl border border-white/20 bg-white/15 px-3">
          <Search className="size-4 shrink-0 text-white/60" />
          <input
            aria-label="Tìm quán, món ăn hoặc khu vực"
            type="search"
            maxLength={200}
            value={query}
            onFocus={() => setIsFocused(true)}
            onChange={event => { onQueryChange(event.target.value); setIsFocused(true); setSelectedIndex(-1); }}
            onKeyDown={event => {
              if (!suggestions.length) return
              if (event.key === "ArrowDown") {
                event.preventDefault()
                setSelectedIndex(prev => (prev + 1) % suggestions.length)
              } else if (event.key === "ArrowUp") {
                event.preventDefault()
                setSelectedIndex(prev => (prev - 1 + suggestions.length) % suggestions.length)
              } else if (event.key === "Enter" && selectedIndex >= 0) {
                event.preventDefault()
                const chosen = suggestions[selectedIndex]
                if (chosen) handleSelectSuggestion(chosen)
              } else if (event.key === "Escape") {
                setIsFocused(false)
              }
            }}
            placeholder="Tên quán, món ăn, khu vực…"
            className="h-12 min-w-0 flex-1 bg-transparent text-[14px] font-normal outline-none placeholder:text-white/55"
          />
          <button type="submit" aria-label="Tìm kiếm" className="text-royal-gold disabled:opacity-40" disabled={!canApply}><Search className="size-4" /></button>
        </form>

        {isFocused && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1.5 z-50 rounded-2xl bg-regal-navy border border-white/20 shadow-2xl p-1.5 text-white max-h-72 overflow-y-auto backdrop-blur-md">
            {suggestions.map((item, idx) => {
              const isSelected = selectedIndex === idx
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleSelectSuggestion(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors ${
                    isSelected ? "bg-white/20 text-royal-gold" : "hover:bg-white/10 text-white"
                  }`}
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10">
                    {item.type === "anchor" && <MapPin className="size-4 text-royal-gold" />}
                    {item.type === "vibe" && <Sparkles className="size-4 text-amber-300" />}
                    {item.type === "place" && <Star className="size-4 text-amber-400 fill-amber-400" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[13px] font-semibold">{item.title}</p>
                    <p className="line-clamp-1 text-[11px] text-white/60">{item.subtitle}</p>
                  </div>
                  {item.type === "anchor" && (
                    <span className="shrink-0 rounded bg-royal-gold/20 px-1.5 py-0.5 text-[10px] font-medium text-royal-gold">Mốc</span>
                  )}
                  {item.type === "vibe" && (
                    <span className="shrink-0 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">Review</span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <details className="mt-4 rounded-2xl border border-white/10 bg-white p-4 text-regal-navy shadow-sm">
        <summary className="cursor-pointer text-[14px] font-medium"><SlidersHorizontal className="mr-2 inline size-3.5" />Bộ lọc {selectedCategory || minimumRating || radiusEnabled ? "• Đang chọn" : ""}</summary>
        <div className="mt-3 flex gap-2">{categories.map(category => {const Icon=icons[category]; return <button key={category} type="button" aria-pressed={selectedCategory===category} onClick={() => onCategoryChange(selectedCategory===category ? "" : category)} className={`flex flex-1 flex-col items-center gap-2 rounded-lg px-1 py-3 text-[12px] font-medium ${selectedCategory===category ? "bg-royal-gold text-regal-navy" : "bg-beige/50 text-regal-navy/70 hover:bg-beige"}`}><Icon className="size-4" />{category}</button>})}</div>
        <fieldset className="mt-5">
          <legend className="text-xs font-semibold text-regal-navy/65">Đánh giá tối thiểu</legend>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {[0,3,4,4.5].map(value => <label key={value} className="min-w-0 cursor-pointer">
              <input type="radio" className="peer sr-only" name="map-minimum-rating" checked={minimumRating === value} onChange={()=>onMinimumRatingChange(value)} aria-label={value ? `Từ ${value} sao` : "Tất cả đánh giá"} />
              <span className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-regal-navy/10 bg-beige/40 text-xs font-semibold text-regal-navy/70 transition-colors peer-checked:border-regal-navy peer-checked:bg-regal-navy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-tomato">
                {value || "Tất cả"}{value > 0 && <Star aria-hidden="true" className="size-3 fill-royal-gold text-royal-gold" />}
              </span>
            </label>)}
          </div>
        </fieldset>
        <div className="mt-5 border-t border-regal-navy/10 pt-4">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium">
            <span>Giới hạn bán kính <span className="ml-1 text-regal-navy/55">{radiusKm} km</span></span>
            <span className="relative inline-flex shrink-0">
              <input type="checkbox" role="switch" className="peer sr-only" checked={radiusEnabled} onChange={event=>onRadiusEnabledChange(event.target.checked)} />
              <span className="h-6 w-10 rounded-full bg-regal-navy/20 transition-colors peer-checked:bg-regal-navy peer-focus-visible:outline-2 peer-focus-visible:outline-tomato" />
              <span className="pointer-events-none absolute left-1 top-1 size-4 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4" />
            </span>
          </label>
          {radiusEnabled && <div className="mt-3"><input aria-label="Bán kính kilomet" className="w-full cursor-pointer accent-regal-navy" type="range" min={MAP_RADIUS_MIN_KM} max={MAP_RADIUS_MAX_KM} value={radiusKm} onChange={event=>onRadiusChange(event.target.value)} /><div className="mt-1 flex justify-between text-[11px] text-regal-navy/50"><span>{MAP_RADIUS_MIN_KM} km</span><span>{MAP_RADIUS_MAX_KM} km</span></div></div>}
        </div>
        <button type="button" onClick={onApply} disabled={!isDirty} className="mt-4 w-full rounded-xl bg-regal-navy py-3 text-[13px] font-semibold text-white transition-colors hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-40">Áp dụng bộ lọc</button>
      </details>
      {searchNotice && <p role="status" className="mt-3 rounded-xl bg-white/10 p-3 text-xs leading-5 text-white/85">{searchNotice}</p>}
      {categoryConflict && <div role="status" className="mt-3 rounded-xl bg-white/10 p-3 text-xs leading-5 text-white/90">Từ khóa đang tìm {intentType.toLowerCase()}, nhưng bộ lọc đang chọn {selectedCategory.toLowerCase()}. <button type="button" onClick={() => onCategoryChange(intentType)} className="font-semibold text-royal-gold underline">Chọn {intentType.toLowerCase()}</button><span className="block text-white/60">Sau đó nhấn Áp dụng bộ lọc.</span></div>}
      {!location && <p className="mt-3 text-xs leading-5 text-white/65">{locationError || (radiusEnabled ? "Cần vị trí để lọc bán kính." : "Bật vị trí để ưu tiên quán gần bạn.")} <button type="button" onClick={onRequestLocation} className="text-royal-gold underline">Bật vị trí</button></p>}
      <div className="mt-4 flex items-center justify-between gap-2 text-[12px] leading-5 text-white/75"><span role="status" aria-live="polite">{loading ? "Đang tải quán…" : showResults ? `${results.length} quán · ${location ? "Phù hợp & gần bạn" : "Phù hợp nhất"}` : `${Number(resultCount).toLocaleString("vi-VN")} địa điểm trên bản đồ`}</span>{(showResults || query) && <button type="button" onClick={onClear} className="shrink-0 text-royal-gold">Xóa bộ lọc</button>}</div>
    </div>
    <div className="max-h-80 overflow-y-auto px-3 pb-3 md:max-h-none md:flex-1">
      {dataError && <p role="alert" className="p-3 text-sm">{dataError} <button type="button" onClick={onRetry} className="underline text-royal-gold">Thử lại</button></p>}
      {showResults && !loading && !dataError && !results.length && <p role="status" className="p-4 text-sm text-white/70">{radiusEnabled && !location ? "Hãy bật vị trí hoặc bỏ giới hạn bán kính." : "Không có quán phù hợp. Thử bỏ bộ lọc hoặc đổi từ khóa."}</p>}
      <div className="space-y-2">{showResults && results.map(place => <button type="button" key={place.id} onClick={()=>onSelectPlace(place)} aria-pressed={selectedId===place.id} className={`flex w-full gap-3 rounded-2xl border-2 bg-white p-3 text-left ${selectedId===place.id ? "border-royal-gold" : "border-transparent hover:border-royal-gold/60"}`}>
        <div className="min-w-0 flex-1"><h2 className="line-clamp-2 text-[15px] leading-[1.4] font-semibold tracking-[-0.015em] text-regal-navy">{place.name}</h2><p className="mt-1 text-xs text-regal-navy"><Star className="mr-1 inline size-3 fill-amber-400 text-amber-400" />{place.rating} <span className="text-regal-navy/50">({Number(place.reviewCount||0).toLocaleString("vi-VN")})</span></p><p className="mt-1 line-clamp-1 text-[12px] leading-5 text-regal-navy/60">{place.category}</p>{place.reviewEvidence?.length > 0 && <p className="mt-2 line-clamp-3 text-xs leading-5 text-regal-navy/70" title={place.reviewEvidence.map(item=>`${item.author}: ${item.text}`).join("\n")}><span className="font-semibold">Review nhắc tới: </span>{place.reviewEvidence[0].text}</p>}<p className="mt-1 text-[12px] leading-5 text-regal-navy/65"><MapPin className="mr-1 inline size-3" />{place.district}</p>{Number.isFinite(place.distanceKm) && <p className="mt-1 text-xs font-semibold text-regal-navy">{place.distanceKm<1 ? `${Math.round(place.distanceKm*1000)} m` : `${place.distanceKm.toFixed(1)} km`} <span className="font-normal text-regal-navy/40">đường chim bay</span></p>}</div>
        <PlaceImage place={place} />
      </button>)}</div>
    </div>
  </aside>
}
