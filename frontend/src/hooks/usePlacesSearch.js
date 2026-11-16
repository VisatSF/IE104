import { parseMapNeeds } from "@/utils/reviewSearch"
import { rankReviewMatches } from "@/utils/hybridMapSearch"
import { restaurantAPI } from "@/services/api"
import { placesInRadius } from "@/utils/spatialSearch"
import { rankMapPlaces, mapSearchTerm, isNearbySearch } from "@/utils/mapRanking"
import { useEffect, useMemo, useRef, useState } from "react"
import { MAP_DEFAULT_RADIUS_KM } from "@/constants/mapOptions"
import { radiusBounds } from "@/utils/mapHelper"

const isNearbyQuery = isNearbySearch

export const usePlacesSearch = (places = [], location, initialQuery = "", mapReady = false, hasTarget = false) => {
	const initialSearchQuery = initialQuery.trim()
	const mapRef = useRef(null)
	const previousViewRef = useRef(null)
    const routeRequest = useRef(null)
    useEffect(() => () => routeRequest.current?.abort(), [])
	const previousHoveredPlaceRef = useRef(null)
	const [draftQuery, setDraftQuery] = useState(initialSearchQuery)
	const [draftCategory, setDraftCategory] = useState("")
	const [draftMinimumRating, setDraftMinimumRating] = useState(0)
	const [draftRadiusKm, setDraftRadiusKm] = useState(MAP_DEFAULT_RADIUS_KM)
	const [draftRadiusEnabled, setDraftRadiusEnabled] = useState(false)
	const [appliedFilters, setAppliedFilters] = useState(() => initialSearchQuery ? {
		query: initialSearchQuery,
		category: "",
		minimumRating: 0,
		radiusKm: MAP_DEFAULT_RADIUS_KM,
		radiusEnabled: false,
	} : null)
	const [applyRevision, setApplyRevision] = useState(() => initialSearchQuery ? 1 : 0)
	const [hoveredPlace, setHoveredPlace] = useState(null)
	const [route, setRoute] = useState(null)
	const [routeLoading, setRouteLoading] = useState(false)
	const [routeError, setRouteError] = useState("")
	const nearbyDraftMode = isNearbyQuery(draftQuery)
	const nearbyMode = Boolean(appliedFilters && isNearbyQuery(appliedFilters.query))
	const canApply = Boolean(draftQuery.trim() || draftRadiusEnabled || draftCategory || draftMinimumRating)
	const isDirty = !appliedFilters
		|| draftQuery !== appliedFilters.query
		|| draftCategory !== appliedFilters.category
		|| draftMinimumRating !== appliedFilters.minimumRating
		|| draftRadiusKm !== appliedFilters.radiusKm
		|| draftRadiusEnabled !== appliedFilters.radiusEnabled

    const needs = useMemo(() => parseMapNeeds(appliedFilters?.query || ""), [appliedFilters?.query])
    const queryRadius = needs.proximity.radiusKm
    const effectiveRadiusEnabled = Boolean(appliedFilters?.radiusEnabled || queryRadius !== null)
    const effectiveRadiusKm = appliedFilters?.radiusEnabled
        ? Math.min(appliedFilters.radiusKm, queryRadius ?? Infinity)
        : queryRadius ?? MAP_DEFAULT_RADIUS_KM
    const [profiles, setProfiles] = useState(null)
    const profilesExpire = useRef(0)
    const [reviewLoading, setReviewLoading] = useState(false)
    const [reviewError, setReviewError] = useState("")
    const [reviewRetry, setReviewRetry] = useState(0)
    const needsReviews = needs.attributes.length > 0
    useEffect(() => {
        if (!needsReviews || (profiles && profilesExpire.current > Date.now())) return
        let active = true
        setReviewLoading(true)
        setReviewError("")
        restaurantAPI.getMapReviewSignals().then(response => {
            if (!response.data?.success || !Array.isArray(response.data.profiles)) throw new Error("Invalid review signals")
            if (active) { profilesExpire.current = Date.now() + 60000; setProfiles(response.data.profiles) }
        }).catch(() => { if (active) setReviewError("Chưa tải được thông tin từ review. Vui lòng thử lại.") })
          .finally(() => { if (active) setReviewLoading(false) })
        return () => { active = false }
    }, [needsReviews, profiles, reviewRetry, appliedFilters?.query])

	const filteredPlaces = useMemo(() => {
		if (!appliedFilters) return []

		const nearby = isNearbyQuery(appliedFilters.query)
		const searchText = mapSearchTerm(needs.core)
		const radiusEnabled = effectiveRadiusEnabled
        if (needs.proximity.invalidRadius || (nearby && !needs.anchor && !location)) return []
		if (!nearby && !searchText && !needsReviews && !needs.unsupported.length && !needs.anchor && !radiusEnabled && !appliedFilters.category && !appliedFilters.minimumRating) return []

		const effectiveLocation = needs.anchor
			? { latitude: needs.anchor.coordinates[1], longitude: needs.anchor.coordinates[0] }
			: location
		const radiusKm = effectiveRadiusKm
		const spatialCandidates = radiusEnabled ? placesInRadius(places, effectiveLocation, radiusKm) : places
		const candidates = spatialCandidates.filter((place) => {
			if (appliedFilters.category && place.foodType !== appliedFilters.category) return false
			if (place.rating < appliedFilters.minimumRating) return false
            return true
		})
        const ranked = rankMapPlaces(candidates, searchText, needsReviews || radiusEnabled ? Infinity : 30, effectiveLocation)
        if (!needsReviews) return ranked
        return profiles ? rankReviewMatches(ranked, profiles, needs.attributes, effectiveLocation, radiusEnabled ? Infinity : 30) : []
	}, [places, appliedFilters, location, needs, needsReviews, profiles, effectiveRadiusEnabled, effectiveRadiusKm])

    useEffect(() => {
      if (draftQuery.trim() === (appliedFilters?.query || "")) return
      const timer = setTimeout(() => {
        routeRequest.current?.abort()
        setRouteLoading(false)
        setRoute(null)
        setRouteError("")
        setAppliedFilters(draftQuery.trim() || draftCategory || draftMinimumRating || draftRadiusEnabled ? {query: draftQuery.trim(), category: draftCategory, minimumRating: draftMinimumRating, radiusKm: draftRadiusKm, radiusEnabled: draftRadiusEnabled} : null)
        setHoveredPlace(null)
        setApplyRevision(value => value + 1)
      }, 250)
      return () => clearTimeout(timer)
    }, [draftQuery, appliedFilters?.query, draftCategory, draftMinimumRating, draftRadiusKm, draftRadiusEnabled, nearbyDraftMode])

    const handleQueryChange = nextQuery => setDraftQuery(nextQuery)

	const handleRadiusChange = (value) => {
		setDraftRadiusKm(Number(value))
		setDraftRadiusEnabled(true)
	}

    const handleCategoryChange = nextCategory => setDraftCategory(nextCategory)

	const applyFilters = () => {
        routeRequest.current?.abort()
        setRouteLoading(false)
		setAppliedFilters(canApply ? {
			query: draftQuery.trim(),
			category: draftCategory,
			minimumRating: draftMinimumRating,
			radiusKm: draftRadiusKm,
			radiusEnabled: draftRadiusEnabled,
		} : null)
		setHoveredPlace(null)
		setRoute(null)
		setRouteError("")
		setApplyRevision((revision) => revision + 1)
	}

	useEffect(() => {
		if (!mapReady || (hasTarget && applyRevision === 1) || !applyRevision || !mapRef.current) return

        const effectiveLoc = needs.anchor
            ? { latitude: needs.anchor.coordinates[1], longitude: needs.anchor.coordinates[0] }
            : location

        if (effectiveRadiusEnabled && effectiveLoc) {
          mapRef.current.fitBounds(radiusBounds(effectiveLoc, effectiveRadiusKm * 1000), {padding: 48, duration: 700})
          return
        }

        if (!filteredPlaces.length) {
            if (needs.anchor) {
                mapRef.current.flyTo({ center: [needs.anchor.coordinates[0], needs.anchor.coordinates[1]], zoom: 15, duration: 900 })
            }
            return
        }

		if (filteredPlaces.length === 1) {
			const [longitude, latitude] = filteredPlaces[0].location.coordinates
			mapRef.current.flyTo({ center: [longitude, latitude], zoom: 15, duration: 900 })
			return
		}

		let west = Infinity
		let south = Infinity
		let east = -Infinity
		let north = -Infinity
		for (const place of filteredPlaces) {
			const [longitude, latitude] = place.location.coordinates
			west = Math.min(west, longitude)
			south = Math.min(south, latitude)
			east = Math.max(east, longitude)
			north = Math.max(north, latitude)
		}

		mapRef.current.fitBounds(
			[[west, south], [east, north]],
			{ padding: 80, maxZoom: 16, duration: 900 },
		)
	}, [applyRevision, appliedFilters, filteredPlaces, nearbyMode, mapReady, hasTarget, location, needs.anchor, effectiveRadiusEnabled, effectiveRadiusKm])

	const startDirections = async (place) => {
        routeRequest.current?.abort()
        const controller = new AbortController()
        routeRequest.current = controller
		if (!location) {
			setRouteError("Hãy bật vị trí để tìm đường đến địa điểm.")
			return
		}

		const token = import.meta.env.VITE_MAPBOX_TOKEN || ""
		if (!token) {
			setRouteError("Cần cấu hình VITE_MAPBOX_TOKEN để tìm đường.")
			return
		}

		if (mapRef.current) {
			const center = mapRef.current.getCenter()
			previousViewRef.current = {
				longitude: center.lng,
				latitude: center.lat,
				zoom: mapRef.current.getZoom(),
			}
		}

		previousHoveredPlaceRef.current = hoveredPlace
		setRouteError("")
		setRouteLoading(true)
		setRoute({
			destinationId: place.id,
			destinationName: place.name,
			destinationAddress: place.district || place.location?.address || "TP. Hồ Chí Minh",
			destinationCoordinates: place.location.coordinates,
			geometry: null,
			distanceMeters: 0,
			durationSeconds: 0,
			place,
		})

		try {
			const origin = `${location.longitude},${location.latitude}`
			const destination = place.location.coordinates.join(",")
			const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin};${destination}?geometries=geojson&overview=full&access_token=${encodeURIComponent(token)}`
			const response = await fetch(url, {signal: controller.signal})
			if (!response.ok) throw new Error("Không tìm thấy tuyến đường. Vui lòng thử lại.")

			const data = await response.json()
            if (controller.signal.aborted) return
			const routeObj = data.routes?.[0]
			const geometry = routeObj?.geometry
			if (!geometry) throw new Error("Không tìm thấy tuyến đường cho địa điểm này.")

			setRoute({
				destinationId: place.id,
				destinationName: place.name,
				destinationAddress: place.district || place.location?.address || "TP. Hồ Chí Minh",
				destinationCoordinates: place.location.coordinates,
				geometry,
				distanceMeters: routeObj.distance || 0,
				durationSeconds: routeObj.duration || 0,
				place,
			})
			const coordinates = geometry.coordinates
			mapRef.current?.fitBounds(
				[
					[Math.min(...coordinates.map(([longitude]) => longitude)), Math.min(...coordinates.map(([, latitude]) => latitude))],
					[Math.max(...coordinates.map(([longitude]) => longitude)), Math.max(...coordinates.map(([, latitude]) => latitude))],
				],
				{ padding: 100, duration: 800 },
			)
		} catch (error) {
            if (controller.signal.aborted) return
			setRoute(null)
			previousViewRef.current = null
			setHoveredPlace(previousHoveredPlaceRef.current)
			previousHoveredPlaceRef.current = null
			setRouteError(error.message || "Không thể tìm tuyến đường.")
		} finally {
			if (routeRequest.current === controller) setRouteLoading(false)
		}
	}

	const stopDirections = () => {
        routeRequest.current?.abort()
        setRouteLoading(false)
		setRoute(null)
		setRouteError("")
		const previousView = previousViewRef.current
		if (previousView) {
			mapRef.current?.flyTo({
				center: [previousView.longitude, previousView.latitude],
				zoom: previousView.zoom,
				duration: 800,
			})
			previousViewRef.current = null
		}
		setHoveredPlace(previousHoveredPlaceRef.current)
		previousHoveredPlaceRef.current = null
	}

	const clearFilters = () => {
        routeRequest.current?.abort()
        setRouteLoading(false)
		setDraftQuery("")
		setDraftCategory("")
		setDraftMinimumRating(0)
		setDraftRadiusKm(MAP_DEFAULT_RADIUS_KM)
		setDraftRadiusEnabled(false)
		setAppliedFilters(null)
		setHoveredPlace(null)
		setRoute(null)
		setRouteError("")
	}

    const anchorNotice = needs.anchor ? [`Đang tìm kiếm quanh mốc: ${needs.anchor.name} (${needs.anchor.district})`] : []

	return {
        reviewLoading: needsReviews && (!profiles && !reviewError || reviewLoading),
        reviewError: needsReviews ? reviewError : "",
        retryReviewSearch: () => setReviewRetry(value => value + 1),
        searchNotice: [...anchorNotice,
          ...(needs.proximity.invalidRadius ? ["Khoảng cách cần lớn hơn 0 và không quá 100 km."] : []),
          ...(nearbyMode && !needs.anchor && !location ? ["Hãy bật vị trí để tìm quán gần bạn."] : []),
          ...needs.unsupported, ...(needsReviews ? ["Kết quả dựa trên nội dung review; thông tin có thể thay đổi theo thời gian."] : [])].join(" "),
		query: draftQuery,
		setQuery: handleQueryChange,
		category: draftCategory,
		setCategory: handleCategoryChange,
		minimumRating: draftMinimumRating,
		setMinimumRating: setDraftMinimumRating,
		radiusKm: draftRadiusKm,
		setRadiusKm: handleRadiusChange,
		radiusEnabled: draftRadiusEnabled,
        setRadiusEnabled: setDraftRadiusEnabled,
		canApply,
		isDirty,
		applyFilters,
		nearbyMode,
		nearbyDraftMode,
		radiusActive: effectiveRadiusEnabled,
        appliedRadiusKm: effectiveRadiusKm,
		hasApplied: Boolean(appliedFilters),
		filteredPlaces,
		hoveredPlace,
		setHoveredPlace,
		route,
		routeLoading,
		routeError,
		mapRef,
		startDirections,
		stopDirections,
		clearFilters,
	}
}
