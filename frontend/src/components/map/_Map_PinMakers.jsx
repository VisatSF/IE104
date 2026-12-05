import { useLayoutEffect, useRef, useState } from "react"
import { Marker } from "react-map-gl/mapbox"
import _Map_Card from "@/components/map/_Map_Card"
import { getDistanceKm } from "@/utils/mapHelper"

function MapPin({ place, location, mapRef, hoveredPlace, compact, onHoverPlace, onStartDirections }) {
	const hoverTimeoutRef = useRef(null)
	const cardRef = useRef(null)
	const [cardPlacement, setCardPlacement] = useState("above")

	// Suy ra trạng thái hover, vị trí địa lý và khoảng cách tới quán.
	const [longitude, latitude] = place.location.coordinates
	const isHovered = hoveredPlace?.id === place.id
	const distanceKm = location ? getDistanceKm(location, place.location) : null

	// Hủy hoặc trì hoãn việc bỏ hover để con trỏ có thể đi vào thẻ thông tin.
	const cancelHoverClear = () => window.clearTimeout(hoverTimeoutRef.current)
	const scheduleHoverClear = () => {
		cancelHoverClear()
		hoverTimeoutRef.current = window.setTimeout(() => onHoverPlace(null), 500)
	}

	// Chọn phía đặt thẻ để thẻ không bị cắt khỏi vùng bản đồ.
	useLayoutEffect(() => {
		if (!isHovered || !cardRef.current || !mapRef.current) return

		const map = mapRef.current
		const pointY = map.project([longitude, latitude]).y
		const cardHeight = cardRef.current.getBoundingClientRect().height
		const markerHeight = 24
		const cardGap = 12
		const showAbove = pointY >= cardHeight + markerHeight + cardGap
		const showBelow = map.getCanvas().clientHeight - pointY >= cardHeight + cardGap

		setCardPlacement(!showAbove && showBelow ? "below" : "above")
	}, [isHovered, latitude, longitude, mapRef])

	return (
		<Marker
			longitude={longitude}
			latitude={latitude}
			anchor="bottom"
			style={{ zIndex: isHovered ? 1000 : 1 }}
		>
			<div
				className="relative z-10 flex flex-col items-center"
				onMouseEnter={() => {
					cancelHoverClear()
					onHoverPlace(place)
				}}
				onMouseLeave={scheduleHoverClear}
			>
				{isHovered && (
					<div
						ref={cardRef}
						className={`absolute left-1/2 z-1000 -translate-x-1/2 pointer-events-auto 
							${cardPlacement === "below" 
								? "top-full mt-3" 
								: "bottom-full mb-3"
						}`}
						onMouseEnter={cancelHoverClear}
						onMouseLeave={scheduleHoverClear}
					>
						<_Map_Card
							place={place}
							distanceKm={distanceKm}
							onDirections={(destination) => {
								cancelHoverClear()
								onStartDirections(destination)
							}}
						/>
					</div>
				)}
				<button
					type="button"
					aria-label={`Xem ${place.name}`}
					onClick={() => onHoverPlace(place)}
					onFocus={() => onHoverPlace(place)}
					className={`flex items-center justify-center border-2 border-white 
					rounded-full shadow-md duration-100 hover:scale-110 cursor-pointer
						${isHovered 
							? "size-6 bg-royal-gold ring-2 ring-tomato" 
							: compact 
								? "size-4 bg-tomato" 
								: "size-5 bg-regal-navy"
					}`}
				/>
				{/* Tên quán hiện lên rõ ràng bên dưới pin khi zoom gần */}
				<span className="max-w-[130px] mt-1 px-2 py-0.5 font-extrabold text-[10px] text-regal-navy
					bg-white/95 border border-regal-navy/15 rounded-full shadow-md truncate pointer-events-none select-none">
					{place.name}
				</span>
			</div>
		</Marker>
	)
}

export default function MapPinMakers({ places, ...props }) {
	return places.map((place) => <MapPin key={place.id} place={place} {...props} />)
}
