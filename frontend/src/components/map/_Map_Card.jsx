import { ArrowUpRight, MapPin, Navigation } from "lucide-react"
import { Link } from "react-router-dom"
import RestaurantImage from "@/components/restaurant/RestaurantImage"

export default function _Map_Card({ place, distanceKm, onDirections }) {
	// Thử các ảnh review nếu ảnh chính bị lỗi hoặc chưa có URL trong dữ liệu bản đồ.
	return (
		<article className="w-52 font-sans text-left bg-white border border-regal-navy/10 rounded-xl
			shadow-lg shadow-regal-navy/15 overflow-hidden">
			<div className="relative h-28 bg-background overflow-hidden">
				<RestaurantImage
					restaurantId={place.id}
					src={place.image || ""}
					alt={place.name}
					className="size-full object-cover"
				/>
				<button
					type="button"
					title={`Chỉ đường đến ${place.name}`}
					aria-label={`Chỉ đường đến ${place.name}`}
					onClick={() => onDirections(place)}
					className="absolute top-2 left-2 flex items-center justify-center size-9 text-white bg-regal-navy
						rounded-full shadow-md transition-colors hover:text-regal-navy hover:bg-royal-gold"
				>
					<Navigation className="size-4" />
				</button>
			</div>
			<div className="p-3">
				<h3 className="truncate text-sm font-bold text-regal-navy">{place.name}</h3>
				<div className="flex items-center justify-between gap-2 mt-2 text-xs">
					<span className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-regal-navy/60">
						<MapPin className="size-3 shrink-0 text-tomato" />
						{distanceKm === null ? "Bật vị trí để đo khoảng cách" : `${distanceKm.toFixed(1)} km từ bạn`}
					</span>
					<Link
						to={`/restaurant/${place.id}`}
						title={`Xem chi tiết ${place.name}`}
						className="inline-flex items-center gap-1 shrink-0 px-2 py-1 font-bold text-white bg-regal-navy rounded-md
							transition-colors hover:text-regal-navy hover:bg-royal-gold"
					>
						Chi tiết
						<ArrowUpRight className="size-3.5" />
					</Link>
				</div>
			</div>
		</article>
	)
}
