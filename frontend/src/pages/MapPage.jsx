import { rememberRestaurant } from "@/utils/feedPreferences"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import _Map_Filter from "@/components/map/_Map_Filter"
import _Map_MapArea from "@/components/map/_Map_MapArea"
import _Map_RoutePanel from "@/components/map/_Map_RoutePanel"
import { MAP_FOOD_CATEGORIES } from "@/constants/mapOptions"
import { usePlacesSearch } from "@/hooks/usePlacesSearch"
import { useUserLocation } from "@/hooks/useUserLocation"
import { restaurantAPI } from "@/services/api"
import { formatMapPlaces, getDistanceKm } from "@/utils/mapHelper"
import { MapPin, Star } from "lucide-react"

export default function MapPage() {
  const [searchParams] = useSearchParams()
  const initialQuery = searchParams.get("query") || ""
  const targetLng = searchParams.get("lng")
  const targetLat = searchParams.get("lat")
  const targetPlaceId = searchParams.get("placeId")

  const targetCoords = useMemo(() => {
    if (!targetLng || !targetLat) return null
    const lng = Number(targetLng), lat = Number(targetLat)
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) return null
    return { lng, lat, placeId: targetPlaceId }
  }, [targetLng, targetLat, targetPlaceId])

  return (
    <MapPageContent
      key={`${initialQuery}-${targetLng}-${targetLat}-${targetPlaceId}`}
      targetPlaceId={targetPlaceId}
      initialQuery={initialQuery}
      targetCoords={targetCoords}
    />
  )
}

function MapPageContent({ initialQuery, targetCoords, targetPlaceId }) {
  // Lấy vị trí người dùng từ hook định vị.
  const { location, locationError, requestLocation } = useUserLocation()

  // Theo dõi yêu cầu mở địa điểm và đưa bản đồ về vị trí hiện tại.
  const openedTarget = useRef(false)
  const recenterRequested = useRef(false)

  // Lưu danh sách địa điểm, lỗi tải dữ liệu và trạng thái thử tải lại.
  const [places, setPlaces] = useState([])
  const [dataError, setDataError] = useState("")
  const [dataLoading, setDataLoading] = useState(true)
  const [retry, setRetry] = useState(0)
  const [mapReady, setMapReady] = useState(false)

  // Kết nối bộ lọc, tìm kiếm địa điểm và trạng thái bản đồ.
  const mapState = usePlacesSearch(places, location, initialQuery, mapReady, Boolean(targetCoords || targetPlaceId))
  const { mapRef, setHoveredPlace } = mapState
  const hasApplied = mapState.hasApplied

  // Đánh dấu bản đồ sẵn sàng sau khi thư viện bản đồ tải xong.
  const handleMapLoad = useCallback(() => setMapReady(true), [])

  // Ghi nhận yêu cầu định vị trước khi xin quyền truy cập vị trí.
  const locateMe = () => {
    recenterRequested.current = true
    requestLocation()
  }

  // Thử lại truy vấn review hoặc tải lại danh sách quán tùy theo lỗi hiện tại.
  const handleRetry = () => {
    if (mapState.reviewError) mapState.retryReviewSearch()
    else setRetry((value) => value + 1)
  }

  // Chọn quán và đưa tâm bản đồ tới vị trí của quán đó.
  const handleSelectPlace = (place) => {
    mapState.setHoveredPlace(place)
    mapRef.current?.easeTo({
      center: place.location.coordinates,
      zoom: 16,
      duration: 500,
    })
  }

  // Đưa bản đồ tới vị trí người dùng khi vị trí và bản đồ đã sẵn sàng.
  useEffect(() => {
    if (recenterRequested.current && location && mapReady && mapRef.current) {
      recenterRequested.current = false
      mapRef.current.flyTo({center: [location.longitude, location.latitude], zoom: 15, duration: 500})
    }
  }, [location, mapReady, mapRef])

  // Ghi nhớ quán đang được rê chuột hoặc chọn trên bản đồ.
  useEffect(() => {
    if (mapState.hoveredPlace?.id) rememberRestaurant(mapState.hoveredPlace.id)
  }, [mapState.hoveredPlace?.id])

  // Tải danh sách quán và ưu tiên lấy riêng quán đích để hiển thị sớm.
  useEffect(() => {
    let isMounted = true
    let listReady = false
    setDataLoading(true)
    setDataError("")
    const targetRequest = targetPlaceId
      ? restaurantAPI.getById(targetPlaceId).then(res => {
          const target = res.data?.restaurant ? formatMapPlaces([res.data.restaurant]) : []
          if (isMounted && !listReady && target.length) setPlaces(target)
          return target
        }).catch(() => [])
      : Promise.resolve([])
    restaurantAPI.getMap().then(async res => {
      if (!res.data?.success || !Array.isArray(res.data.restaurants)) throw new Error("Invalid map response")
      const formatted = formatMapPlaces(res.data.restaurants)
      if (targetPlaceId && !formatted.some(p => String(p.id) === String(targetPlaceId))) {
        formatted.unshift(...await targetRequest)
      }
      listReady = true
      if (isMounted) setPlaces(formatted)
    }).catch(() => {
      if (isMounted) setDataError("Chưa tải được danh sách quán. Vui lòng thử lại.")
    }).finally(() => {
      if (isMounted) setDataLoading(false)
    })
    return () => { isMounted = false }
  }, [targetPlaceId, retry])

  // Mở quán đích sau khi dữ liệu địa điểm và bản đồ đều sẵn sàng.
  useEffect(() => {
    if (mapState.query !== initialQuery) return
    if ((!targetCoords && !targetPlaceId) || !mapReady || !mapRef.current || openedTarget.current) return
    const target = places.find((p) => String(p.id) === String(targetPlaceId))
    if (targetPlaceId && !target) return
    openedTarget.current = true
    mapRef.current.flyTo({ center: target ? target.location.coordinates : [targetCoords.lng, targetCoords.lat], zoom: 16, duration: 0 })
    if (target) setHoveredPlace(target)
  }, [targetCoords, targetPlaceId, mapReady, mapRef, setHoveredPlace, places, mapState.query, initialQuery])

  return (
    <section className="flex flex-col md:flex-row items-stretch gap-2 max-w-7xl mx-auto pt-8">
      <div className={hasApplied && !mapState.route
        ? "flex flex-col w-full md:w-1/2 md:h-[calc(100vh-200px)] md:min-h-112 md:max-h-192 md:shrink-0"
        : "flex w-full md:w-80 md:shrink-0"}>
        {mapState.route ? (
          <_Map_RoutePanel
            route={mapState.route}
            onStopDirections={mapState.stopDirections}
          />
        ) : (
          <div className={hasApplied ? "grid gap-2 min-h-0 w-full md:grid-cols-2" : "w-full"}>
            <_Map_Filter
              searchNotice={mapState.searchNotice}
              loading={dataLoading || mapState.reviewLoading}
              dataError={dataError || mapState.reviewError}
              onRetry={handleRetry}
              onRadiusEnabledChange={mapState.setRadiusEnabled}
              results={mapState.filteredPlaces}
              showResults={hasApplied}
              selectedId={mapState.hoveredPlace?.id}
              onSelectPlace={handleSelectPlace}
              query={mapState.query}
              onQueryChange={mapState.setQuery}
              categories={MAP_FOOD_CATEGORIES}
              selectedCategory={mapState.category}
              onCategoryChange={mapState.setCategory}
              minimumRating={mapState.minimumRating}
              onMinimumRatingChange={mapState.setMinimumRating}
              nearbyMode={mapState.nearbyDraftMode}
              radiusKm={mapState.radiusKm}
              radiusEnabled={mapState.radiusEnabled}
              resultCount={hasApplied ? mapState.filteredPlaces.length : places.length}
              location={location}
              locationError={locationError}
              onRequestLocation={locateMe}
              onClear={mapState.clearFilters}
              onRadiusChange={mapState.setRadiusKm}
              onApply={mapState.applyFilters}
              canApply={mapState.canApply}
              isDirty={mapState.isDirty}
              places={places}
            />

            {hasApplied && (
              <aside className="flex flex-col min-h-112 max-h-192 h-[calc(100vh-200px)] bg-white/90 border
              border-regal-navy/10 shadow-xl overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-5 border-b border-regal-navy/10">
                  <div>
                    <p className="font-semibold uppercase tracking-widest text-[10px] text-regal-navy/50">Kết quả lọc</p>
                    <h2 className="font-bold tracking-wide text-lg text-regal-navy">Quán phù hợp</h2>
                  </div>
                  <span className="px-4 py-1 font-bold text-xs text-white bg-regal-navy rounded-md">{mapState.filteredPlaces.length}</span>
                </div>

                <div className="flex-1 min-h-0 p-2 overflow-y-auto">
                  {dataLoading || mapState.reviewLoading ? (
                    <p
                      role="status"
                      className="p-4 text-sm text-regal-navy/60"
                    >
                      Đang tải danh sách quán…
                    </p>
                  ) : mapState.filteredPlaces.length === 0 ? (
                    <p
                      role="status"
                      className="p-4 text-sm text-regal-navy/60"
                    >
                      Không có quán phù hợp. Thử đổi bộ lọc.
                    </p>
                  ) : mapState.filteredPlaces.map(place => {
                    const distanceKm = location ? getDistanceKm(location, place.location) : null

                    return (
                      <button
                        type="button"
                        key={place.id}
                        onClick={() => handleSelectPlace(place)}
                        aria-pressed={mapState.hoveredPlace?.id === place.id}
                        className={`mb-2 flex w-full items-stretch gap-3 rounded-lg border p-3 text-left cursor-pointer
                          ${mapState.hoveredPlace?.id === place.id
                            ? "border-royal-gold bg-royal-gold/30"
                            : "border-regal-navy/10 bg-beige/25 hover:border-royal-gold"}`}
                      >
                        <div className="shrink-0 self-stretch w-24 bg-beige rounded-md overflow-hidden">
                          {place.image ? (
                            <img
                              src={place.image}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full w-full text-regal-navy/35">
                              <MapPin className="size-5" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold leading-5 text-[14px] text-regal-navy wrap-break-word">{place.name}</h3>
                          <p className="flex items-center gap-1 mt-1 text-xs text-regal-navy/65"><Star className="shrink-0 size-3 text-amber-400 fill-amber-400" />{place.rating} <span>({Number(place.reviewCount || 0).toLocaleString("vi-VN")})</span></p>
                          <p className="flex items-start gap-1 mt-1 text-xs text-regal-navy/65"><MapPin className="shrink-0 size-3 mt-0.5 text-tomato" /><span className="wrap-break-word">{place.district}</span></p>
                          <p className="mt-1 font-bold text-xs text-regal-navy/80">{distanceKm === null ? "Bật vị trí để xem khoảng cách" : `${distanceKm.toFixed(1)} km`}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </aside>
            )}
          </div>
        )}
      </div>

      {/* Hiển thị bản đồ ở cột bên phải của trang. */}
      <_Map_MapArea
        dataLoading={dataLoading}
        dataError={dataError || mapState.reviewError}
        onRetry={handleRetry}
        targetCoords={targetCoords}
        onMapLoad={handleMapLoad}
        places={mapState.hasApplied ? mapState.filteredPlaces : places}
        location={location}
        nearbyMode={mapState.nearbyMode}
        radiusActive={mapState.radiusActive}
        radiusMeters={mapState.appliedRadiusKm * 1_000}
        hasApplied={mapState.hasApplied}
        hoveredPlace={mapState.hoveredPlace}
        route={mapState.route}
        routeLoading={mapState.routeLoading}
        routeError={mapState.routeError}
        mapRef={mapState.mapRef}
        onHoverPlace={mapState.setHoveredPlace}
        onStartDirections={mapState.startDirections}
        onStopDirections={mapState.stopDirections}
        onRequestLocation={locateMe}
      />
    </section>
  )
}
