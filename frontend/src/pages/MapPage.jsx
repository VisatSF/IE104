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
import { formatMapPlaces } from "@/utils/mapHelper"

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
  const [places, setPlaces] = useState([])
  const [dataError, setDataError] = useState("")
  const [dataLoading, setDataLoading] = useState(true)
  const [retry, setRetry] = useState(0)
  const { location, locationError, requestLocation } = useUserLocation()
  const [mapReady, setMapReady] = useState(false)
  const handleMapLoad = useCallback(() => setMapReady(true), [])
  const openedTarget = useRef(false)
  const mapState = usePlacesSearch(places, location, initialQuery, mapReady, Boolean(targetCoords || targetPlaceId))
  const { mapRef, setHoveredPlace } = mapState
  const recenterRequested = useRef(false)
  const locateMe = () => { recenterRequested.current = true; requestLocation() }
  useEffect(() => {
    if (recenterRequested.current && location && mapReady && mapRef.current) {
      recenterRequested.current = false
      mapRef.current.flyTo({center: [location.longitude, location.latitude], zoom: 15, duration: 500})
    }
  }, [location, mapReady, mapRef])
  useEffect(() => {
    if (mapState.hoveredPlace?.id) rememberRestaurant(mapState.hoveredPlace.id)
  }, [mapState.hoveredPlace?.id])

  useEffect(() => {
    let isMounted = true
    let listReady = false
    setDataLoading(true)
    setDataError("")
    // Open the selected restaurant independently of the full map download.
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

  // Data and the Mapbox renderer may finish in either order.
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
      {/* CỘT BÊN TRÁI: Khi tìm đường (route) thì hiển thị Bảng lộ trình Google Maps Style, còn bình thường hiển thị Bộ lọc Filter */}
      {mapState.route ? (
        <_Map_RoutePanel
          route={mapState.route}
          onStopDirections={mapState.stopDirections}
        />
      ) : (
        <_Map_Filter
          searchNotice={mapState.searchNotice}
          loading={dataLoading || mapState.reviewLoading}
          dataError={dataError || mapState.reviewError}
          onRetry={() => { if (mapState.reviewError) mapState.retryReviewSearch(); else setRetry(value => value + 1) }}
          onRadiusEnabledChange={mapState.setRadiusEnabled}
          results={mapState.filteredPlaces}
          showResults={mapState.hasApplied}
          selectedId={mapState.hoveredPlace?.id}
          onSelectPlace={place => {
            mapState.setHoveredPlace(place)
            mapRef.current?.easeTo({center: place.location.coordinates, zoom: 16, duration: 500})
          }}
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
          resultCount={mapState.hasApplied ? mapState.filteredPlaces.length : places.length}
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
      )}

      {/* CỘT BÊN PHẢI: Toàn bộ không gian bản đồ thoáng đãng, không bị thẻ nào che khuất */}
      <_Map_MapArea
        dataLoading={dataLoading}
        dataError={dataError || mapState.reviewError}
        onRetry={() => { if (mapState.reviewError) mapState.retryReviewSearch(); else setRetry(value => value + 1) }}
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
