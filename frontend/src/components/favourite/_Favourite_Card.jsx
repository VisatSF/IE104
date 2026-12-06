import { Bookmark } from "lucide-react"
import noImagePost from "@/assets/images/NoImagePost.jpg"

const DEFAULT_RESTAURANT_IMAGE = "/images/default-restaurant.png"

export default function _Favourite_Card({ item, selected, onSelect, onToggleSave }) {
	const fallbackImage = item.kind === "restaurant" ? DEFAULT_RESTAURANT_IMAGE : noImagePost
	// Dùng ảnh dự phòng nếu URL của item không tải được.
	return (
		<article className={`relative min-w-0 rounded-2xl transition-all overflow-hidden
		${selected
			? "border-tomato ring-2 ring-tomato/20"
			: "border-regal-navy/10 hover:border-regal-navy/30 hover:shadow-md"
		}`}>
			<button
				type="button"
				aria-pressed={selected}
				onClick={() => onSelect(item)}
				className="block w-full text-left cursor-pointer"
			>
				<div className="relative aspect-[16/9] overflow-hidden">
					<img
						src={item.image || fallbackImage}
						alt={item.name}
						loading="lazy"
						onError={(event) => {
							event.currentTarget.onerror = null
							event.currentTarget.src = fallbackImage
						}}
						className="size-full object-cover"
					/>
				</div>
				<div className="p-3">
					<h3 
						className="truncate text-xs font-extrabold text-regal-navy" 
						title={item.name}
					>
						{item.name}
					</h3>
				</div>
			</button>
			<button
				type="button"
				aria-label={`Bỏ lưu ${item.name}`}
				title="Bỏ lưu"
				onClick={() => onToggleSave(item)}
				className="absolute top-2 right-2 flex items-center justify-center size-9 text-regal-navy
					bg-white/90 rounded-full shadow-md transition-colors hover:text-white hover:bg-tomato"
			>
				<Bookmark
					className="size-4"
					fill="currentColor"
				/>
			</button>
		</article>
	)
}
