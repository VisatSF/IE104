import { useEffect, useState } from "react"
import { Bookmark, ChevronLeft, ChevronRight, MapPinned, Star, X } from "lucide-react"
import { Link } from "react-router-dom"
import noImagePost from "@/assets/images/NoImagePost.jpg"

const DEFAULT_RESTAURANT_IMAGE = "/images/default-restaurant.png"

export default function FavouriteCardDetail({ item, onToggleSave, onClose }) {
	const fallbackImage = item.kind === "restaurant" ? DEFAULT_RESTAURANT_IMAGE : noImagePost
	const [activeImage, setActiveImage] = useState(0)
	// Giới hạn ảnh hiển thị và chuẩn hóa điểm đánh giá trong khoảng 0-5.
	const images = (item.images?.length ? item.images : [fallbackImage]).slice(0, 4)
	const imageIndex = activeImage % images.length
	const rating = Math.min(5, Math.max(0, item.rating || 0))

	// Tự chuyển ảnh khi có nhiều ảnh và dừng bộ đếm khi nội dung thay đổi.
	useEffect(() => {
		if (images.length < 2) return undefined
		const timer = window.setInterval(() => {
			setActiveImage((current) => (current + 1) % images.length)
		}, 3500)
		return () => window.clearInterval(timer)
	}, [images.length, item.id])

	return (
		<aside className="relative h-full max-h-[calc(100vh-15rem)] min-h-0 min-w-0 bg-white
			border border-regal-navy/10 rounded-2xl shadow-md overflow-hidden">
			<div className="relative h-64 overflow-hidden bg-beige/50">
				<img
					src={images[imageIndex]}
					alt={item.name}
					onError={(event) => {
						event.currentTarget.onerror = null
						event.currentTarget.src = fallbackImage
					}}
					className="size-full object-cover transition-opacity duration-300"
				/>
				<div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3
					bg-linear-to-t from-regal-navy/70 to-transparent">
					<span className="text-[10px] font-bold text-white">{imageIndex + 1} / {images.length}</span>
					{images.length > 1 && (
						<div className="flex gap-1.5">
							<button
								type="button"
								aria-label="Ảnh trước"
								onClick={() => setActiveImage((imageIndex + images.length - 1) % images.length)}
								className="flex items-center justify-center size-7 text-white bg-regal-navy/60
									rounded-full transition-colors hover:bg-regal-navy"
							>
								<ChevronLeft className="size-4" />
							</button>
							<button
								type="button"
								aria-label="Ảnh tiếp theo"
								onClick={() => setActiveImage((imageIndex + 1) % images.length)}
								className="flex items-center justify-center size-7 text-white bg-regal-navy/60
									rounded-full transition-colors hover:bg-regal-navy"
							>
								<ChevronRight className="size-4" />
							</button>
						</div>
					)}
				</div>
			</div>

			<div className="p-6">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0">
						<h2 className="wrap-break-word font-heading text-xl font-extrabold text-regal-navy">{item.name}</h2>
						<div className="flex min-w-0 gap-2 mt-3">
							<span
								title={item.address}
								className="min-w-0 px-3 py-1 font-bold text-[10px] text-regal-navy/65 bg-beige/65 rounded-full truncate"
							>
								{item.address}
							</span>
							<span
								title={item.category}
								className="min-w-0 px-3 py-1 font-bold text-[10px] text-regal-navy bg-royal-gold/45 rounded-full truncate"
							>
								{item.category}
							</span>
						</div>
					</div>
					<button
						type="button"
						aria-label="Đóng chi tiết"
						onClick={onClose}
						className="flex items-center justify-center size-8 shrink-0 text-regal-navy/55 rounded-full
							transition-colors hover:text-regal-navy hover:bg-beige/70"
					>
						<X className="size-4" />
					</button>
				</div>

				<div
					className="flex items-center gap-1 mt-4"
					aria-label={`Đánh giá ${rating.toFixed(1)} trên 5`}
				>
					{Array.from({ length: 5 }, (_, index) => (
						<Star key={index} className={`size-4 ${index < Math.round(rating) ? "text-royal-gold" : "text-regal-navy/15"}`} fill="currentColor" />
					))}
					<span className="ml-2 text-sm font-extrabold text-regal-navy">{rating.toFixed(1)}</span>
					<span className="text-xs text-regal-navy/45">/ 5</span>
				</div>

				{item.kind === "post" && <p className="mt-3 text-[10px] font-extrabold uppercase tracking-wider text-tomato">Chia sẻ bởi {item.author}</p>}
				<div className="grid grid-cols-2 gap-2 mt-5">
					<Link
						to={`/nearby?query=${encodeURIComponent(item.name)}`}
						className="flex items-center justify-center min-w-0 gap-2 px-2 py-3 font-extrabold text-xs text-white
							bg-tomato rounded-xl shadow-sm transition-colors hover:bg-regal-navy"
					>
						<MapPinned className="size-4 shrink-0" />
						<span className="truncate">Go to map</span>
					</Link>

					<button
						type="button"
						onClick={() => onToggleSave(item)}
						aria-label="Bỏ khỏi thư mục đã lưu"
						className="flex items-center justify-center min-w-0 gap-2 px-2 py-3 font-bold text-xs text-regal-navy/65
							bg-beige/60 rounded-xl transition-colors hover:text-white hover:bg-tomato"
					>
						<Bookmark
							className="size-3.5 shrink-0"
							fill="currentColor"
						/>
						<span className="truncate">Bỏ khỏi mục đã lưu</span>
					</button>
				</div>
			</div>
		</aside>
	)
}
