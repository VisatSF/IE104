import { useEffect, useMemo } from "react"
import Map, { Layer, Marker, Source } from "react-map-gl/mapbox"
import _Map_Card from "@/components/map/_Map_Card"
import _Map_RadarOverlay from "@/components/map/_Map_RadarOverlay"
import { getDistanceKm } from "@/utils/mapHelper"

const mapToken = import.meta.env.VITE_MAPBOX_TOKEN || ""

// Tọa độ trung tâm mặc định (Quận 1, TP.HCM)
const DEFAULT_CENTER = { longitude: 106.6983, latitude: 10.7769 }
const DEFAULT_ZOOM = 14.5

export default function MapVectorMap({
    showResults,
	targetCoords,
	onMapLoad,
	places,
	location,
	nearbyMode,
	radiusActive,
	routeActive,
	radiusMeters,
	hoveredPlace,
	route,
	mapRef,
	onHoverPlace,
	onStartDirections,
}) {

	// Chuẩn hóa dữ liệu GeoJSON cho Mapbox Layer
	const placeFeatures = useMemo(() => ({
		type: "FeatureCollection",
		features: places.map((place) => ({
			type: "Feature",
			id: place.id,
			properties: {
				placeId: place.id,
				name: place.name || "",
			},
			geometry: { type: "Point", coordinates: place.location.coordinates },
		})),
	}), [places])

	// Xác định điểm bắt đầu từ tọa độ đích, vị trí người dùng hoặc tâm mặc định.
	const initialCenter = targetCoords
		? { longitude: targetCoords.lng, latitude: targetCoords.lat }
		: location
			? { longitude: location.longitude, latitude: location.latitude }
			: DEFAULT_CENTER

	// Xử lý bấm vào một quán ăn bất kỳ trên bản đồ
	const handleMapClick = (event) => {
		const features = event.features || []
		const singleFeature = features.find(
			(f) => f.layer.id === "restaurant-single-points" || f.layer.id === "restaurant-single-labels"
		)

		if (singleFeature) {
			const placeId = singleFeature.properties?.placeId
			const target = places.find((p) => String(p.id) === String(placeId))
			if (target) {
				onHoverPlace(target)
				mapRef.current?.easeTo({
					center: target.location.coordinates,
					zoom: Math.max(mapRef.current?.getZoom() || DEFAULT_ZOOM, 15.5),
					duration: 500,
				})
			}
		}
	}

	// Bay tới vị trí người dùng khi bản đồ chưa có kết quả hoặc tuyến đường đích.
	useEffect(() => {
		if (location && mapRef.current && !routeActive && !targetCoords && !showResults) {
			mapRef.current.flyTo({
				center: [location.longitude, location.latitude],
				zoom: 14.8,
				duration: 900,
			})
		}
	}, [location, mapRef, routeActive, targetCoords, showResults])

	if (!mapToken) {
		return (
			<div className="flex items-center justify-center size-full p-8 text-center bg-background">
				<div className="max-w-sm p-6 bg-white rounded-2xl shadow-md">
					<h2 className="font-heading text-xl font-extrabold text-regal-navy">Chưa kết nối bản đồ</h2>
					<p className="mt-2 text-sm leading-6 text-regal-navy/65">
						Thêm VITE_MAPBOX_TOKEN vào file .env để hiển thị bản đồ và chỉ đường.
					</p>
				</div>
			</div>
		)
	}

	return (
		<Map
			reuseMaps
            ref={mapRef}
            onLoad={onMapLoad}
			initialViewState={{ ...initialCenter, zoom: targetCoords ? 16 : DEFAULT_ZOOM }}
			mapStyle="mapbox://styles/mapbox/light-v11"
			mapboxAccessToken={mapToken}
			style={{ width: "100%", height: "100%" }}
			onClick={handleMapClick}
			interactiveLayerIds={["restaurant-single-points", "restaurant-single-labels"]}
			attributionControl={false}
		>
			{/* Vòng quét radar bán kính xung quanh người dùng */}
			{radiusActive && !routeActive && (
				<_Map_RadarOverlay location={location} radiusMeters={radiusMeters} />
			)}

			{/* LỘ TRÌNH CHỈ ĐƯỜNG */}
			{routeActive && route ? (
				<>
					{/* Điểm xuất phát của Người dùng */}
					{location && (
						<Marker
							longitude={location.longitude}
							latitude={location.latitude}
							anchor="center"
							style={{ zIndex: 1000 }}
						>
							<div className="size-5 bg-[#4285F4] border-3 border-white rounded-full shadow-lg ring-4 ring-[#4285F4]/30" />
						</Marker>
					)}

					{/* Điểm đến Quán ăn */}
					{route.destinationCoordinates && (
						<Marker
							longitude={route.destinationCoordinates[0]}
							latitude={route.destinationCoordinates[1]}
							anchor="bottom"
							style={{ zIndex: 1000 }}
						>
							<div className="flex flex-col items-center">
								<div className="flex items-center justify-center size-6 font-black text-xs text-white
									bg-tomato border-2 border-white rounded-full shadow-xl ring-4 ring-tomato/30">
									★
								</div>
								<span className="max-w-[140px] mt-1 px-2.5 py-0.5 font-extrabold text-[11px] text-white
									bg-regal-navy border border-white/50 rounded-full shadow-md truncate">
									{route.destinationName}
								</span>
							</div>
						</Marker>
					)}
				</>
			) : (
				/* HOÀN TOÀN BỎ GOM CỤM (NO CLUSTERING):
				   - Zoom xa (< 13.5): Ẩn hoàn toàn quán để bản đồ thoáng đãng.
				   - Zoom gần (>= 13.5): Điểm quán ăn xuất hiện.
				   - Zoom cận cảnh (>= 14.0): Tên quán ăn hiện rõ ràng có viền trắng.
				*/
				<Source
					id="restaurants-places"
					type="geojson"
					data={placeFeatures}
				>
					{/* Điểm chấm quán ăn (Chỉ hiện khi zoom >= 13.5) */}
					<Layer
						id="restaurant-single-points"
						type="circle"
						minzoom={showResults ? 0 : 13.5}
						paint={{
							"circle-color": "#F95738",
							"circle-radius": [
								"interpolate",
								["linear"],
								["zoom"],
								13.5, 4.5,
								15.5, 6.5,
								17.5, 8.5
							],
							"circle-stroke-color": "#FFFFFF",
							"circle-stroke-width": 2,
						}}
					/>

					{/* TÊN QUÁN ĂN (Tự động hiện khi zoom >= 14) */}
					<Layer
						id="restaurant-single-labels"
						type="symbol"
						minzoom={showResults ? 0 : 14}
						layout={{
							"text-field": ["get", "name"],
							"text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Regular"],
							"text-size": [
								"interpolate",
								["linear"],
								["zoom"],
								14, 12,
								16, 13,
								18, 14
							],
							"text-anchor": "top",
							"text-offset": [0, 0.75],
							"text-max-width": 10,
                            "text-line-height": 1.25,
                            "text-padding": 3,
							"text-allow-overlap": false,
							"text-ignore-placement": false,
						}}
						paint={{
							"text-color": "#083D77",
							"text-halo-color": "#FFFFFF",
							"text-halo-width": 1.4,
						}}
					/>
				</Source>
			)}



			{/* VỊ TRÍ CỦA BẠN (CHẤM XANH NẰM Ở GIỮA BẢN ĐỒ) */}
			{location && !routeActive && (
				<Marker longitude={location.longitude} latitude={location.latitude} anchor="center">
					<div
						aria-label="Vị trí của bạn"
						className="relative flex items-center justify-center size-5 bg-[#4285F4] border-2 border-white rounded-full shadow-lg"
					>
						<span className="absolute size-7 rounded-full bg-[#4285F4]/30 animate-ping pointer-events-none" />
					</div>
				</Marker>
			)}

			{/* THẺ POPUP THÔNG TIN QUÁN KHI ĐƯỢC CHỌN HOẶC HOVER */}
			{hoveredPlace && !routeActive && (
				<Marker
					longitude={hoveredPlace.location.coordinates[0]}
					latitude={hoveredPlace.location.coordinates[1]}
					anchor="bottom"
					style={{ zIndex: 1100 }}
				>
					<div className="relative mb-3 pointer-events-auto">
						<button
							type="button"
							aria-label="Đóng thông tin quán"
							onClick={() => onHoverPlace(null)}
							className="absolute top-2 right-2 z-10 flex items-center justify-center size-9 text-lg text-regal-navy
								bg-white border border-regal-navy/10 rounded-full shadow-md hover:bg-beige"
						>
							×
						</button>
						<_Map_Card
							place={hoveredPlace}
							distanceKm={location ? getDistanceKm(location, hoveredPlace.location) : null}
							onDirections={(dest) => onStartDirections(dest)}
						/>
					</div>
				</Marker>
			)}

			{/* ĐƯỜNG VẼ ROUTE NỐI TỪ NGƯỜI DÙNG TỚI QUÁN ĂN */}
			{route?.geometry && (
				<Source
					id="route-path"
					type="geojson"
					data={{ type: "Feature", properties: {}, geometry: route.geometry }}
				>
					<Layer
						id="route-outline"
						type="line"
						layout={{ "line-join": "round", "line-cap": "round" }}
						paint={{ "line-color": "#FFFFFF", "line-width": 8, "line-opacity": 0.95 }}
					/>
					<Layer
						id="route-line"
						type="line"
						layout={{ "line-join": "round", "line-cap": "round" }}
						paint={{ "line-color": "#083D77", "line-width": 5 }}
					/>
				</Source>
			)}
		</Map>
	)
}
