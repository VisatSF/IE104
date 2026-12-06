import { useEffect, useRef } from "react"
import { LocateFixed, Route } from "lucide-react"
import _Map_Control from "@/components/map/_Map_Control"
import _Map_VectorMap from "@/components/map/_Map_VectorMap"

export default function _Map_MapArea({
	dataLoading,
	dataError,
	onRetry,
	targetCoords,
	onMapLoad,
	places,
	location,
	nearbyMode,
	radiusActive,
	radiusMeters,
	hasApplied,
	hoveredPlace,
	route,
	routeLoading,
	routeError,
	mapRef,
	onHoverPlace,
	onStartDirections,
	onStopDirections,
	onRequestLocation,
}) {
	const containerRef = useRef(null)

	// Tắt các lớp hover khi đang hiển thị tuyến đường.
	const isRouting = Boolean(route)

	// Đồng bộ kích thước canvas Mapbox khi panel bên trái co giãn (lọc / chỉ đường).
	useEffect(() => {
		const el = containerRef.current
		if (!el || typeof ResizeObserver === "undefined") return

		let frameId = 0
		const observer = new ResizeObserver(() => {
			cancelAnimationFrame(frameId)
			frameId = requestAnimationFrame(() => {
				mapRef.current?.resize()
			})
		})

		observer.observe(el)
		return () => {
			cancelAnimationFrame(frameId)
			observer.disconnect()
		}
	}, [mapRef])

	return (
		<section
			ref={containerRef}
			className="relative flex-3 min-w-0 h-[calc(100vh-200px)] min-h-112 max-h-192
			bg-white border border-regal-navy/10 rounded-tr-xl rounded-br-xl shadow-xl overflow-hidden"
		>
			<_Map_VectorMap
                showResults={hasApplied}
                targetCoords={targetCoords}
                onMapLoad={onMapLoad}
				places={places}
				location={location}
				nearbyMode={nearbyMode}
				radiusActive={radiusActive}
				radiusMeters={radiusMeters}
				routeActive={isRouting}
				hoveredPlace={isRouting ? null : hoveredPlace}
				route={route}
				mapRef={mapRef}
				onHoverPlace={onHoverPlace}
				onStartDirections={onStartDirections}
			/>

            {(dataLoading || dataError) && (
							<div
								role="status"
								className="absolute top-4 left-4 z-30 px-4 py-2 text-sm bg-white/95 rounded-xl shadow"
							>
                {dataError || "Đang tải danh sách quán…"}
								{dataError && (
									<button
										className="ml-3 underline"
										onClick={onRetry}
									>
										Thử lại
									</button>
								)}
              </div>
            )}
			{/* Bán kính radar hiển thị (khi không trong chế độ tìm đường) */}
			<div className="absolute top-4 left-4 right-4 flex items-center gap-3 pointer-events-none">
				{radiusActive && !isRouting && (
					<span className="whitespace-nowrap px-4 py-2 font-extrabold text-xs text-beige
						bg-regal-navy border border-white/70 rounded-full shadow-md shadow-regal-navy/10">
						Bán kính {radiusMeters / 1_000} km
					</span>
				)}
			</div>

			{/* Bộ điều khiển Phóng to/Thu nhỏ/Vị trí luôn hiển thị rõ ràng */}
			<_Map_Control mapRef={mapRef} onRequestLocation={onRequestLocation} />

			{/* Trạng thái đang tính toán tuyến đường */}
			{routeLoading && (
				<div className="absolute bottom-5 left-1/2 z-30 flex items-center gap-2 -translate-x-1/2 px-5 py-2.5
					font-bold text-sm text-regal-navy bg-white/95 border border-regal-navy/10 rounded-full shadow-xl">
					<div className="size-3.5 border-2 border-tomato border-t-transparent rounded-full animate-spin" />
					Đang tính toán tuyến đường tối ưu...
				</div>
			)}

			{/* Lỗi không tìm được tuyến đường */}
			{routeError && (
				<div
					role="status"
					className="absolute bottom-5 left-1/2 z-30 max-w-[80%] -translate-x-1/2 px-4 py-3 text-center font-semibold text-sm text-tomato bg-white border border-tomato/20 rounded-xl shadow-lg"
				>
					<Route className="mr-2 inline size-4" />
					{routeError}
				</div>
			)}

			{nearbyMode && !location && !isRouting && (
				<button
					type="button"
					onClick={onRequestLocation}
					className="absolute bottom-5 left-1/2 z-30 inline-flex items-center gap-2 -translate-x-1/2 px-4 py-3
						font-bold text-sm text-white bg-regal-navy rounded-full shadow-lg cursor-pointer
						hover:text-regal-navy hover:bg-royal-gold"
				>
					<LocateFixed className="size-4" />
					Bật định vị của bạn
				</button>
			)}
		</section>
	)
}
