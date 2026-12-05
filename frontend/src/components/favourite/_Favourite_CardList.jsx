import { Bookmark, ChevronRight, MessageCircle, Utensils } from "lucide-react"
import { Link } from "react-router-dom"
import _Favourite_Card from "@/components/favourite/_Favourite_Card"

const columnStyle = { gridAutoColumns: "calc((100% - 2.5rem) / 3)" }
const filters = [
	{ id: "restaurant", label: "Quán ăn", Icon: Utensils },
	{ id: "post", label: "Bài viết", Icon: MessageCircle },
]

function renderEmptyRow(label) {
	return (
		<div className="flex items-center justify-between min-h-28 gap-4 px-5 py-4 bg-beige/35
			border border-dashed border-regal-navy/15 rounded-xl">
			<div className="flex items-center gap-3">
				<span className="flex size-9 items-center justify-center text-tomato bg-white rounded-full">
					<Bookmark className="size-4" />
				</span>
				<p className="text-sm font-semibold text-regal-navy/60">Chưa có {label} nào được lưu.</p>
			</div>
			<Link
				to="/search"
				className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-tomato hover:text-regal-navy"
			>
				Khám phá <ChevronRight className="size-4" />
			</Link>
		</div>
	)
}

function renderCardGrid(items, selectedKey, onSelect, onToggleSave, twoRows = false) {
	// Tạo tối đa hai hàng và đặt từng card đúng cột để cuộn ngang ổn định.
	return (
		<div
			className={`grid grid-flow-col gap-x-5 gap-y-4 overflow-x-auto px-1 pb-4
			${twoRows 
				? "grid-rows-2" 
				: "grid-rows-1"
			}`}
			style={columnStyle}
		>
			{items.map((item, index) => {
				const key = `${item.kind}:${item.id}`
				// Phân bổ vị trí theo từng cột khi bật chế độ hai hàng.
				const gridPosition = twoRows
					? index < 3
						? { gridColumnStart: index + 1, gridRowStart: 1 }
						: index < 6
							? { gridColumnStart: index - 2, gridRowStart: 2 }
							: { gridColumnStart: 4 + Math.floor((index - 6) / 2), gridRowStart: (index - 6) % 2 + 1 }
					: { gridColumnStart: index + 1, gridRowStart: 1 }
				
					return (
					<div 
						key={key} 
						className="min-w-0" 
						style={gridPosition}
					>
						<_Favourite_Card
							item={item}
							selected={key === selectedKey}
							onSelect={onSelect}
							onToggleSave={onToggleSave}
						/>
					</div>
				)
			})}
		</div>
	)
}

export default function _Favourite_CardList({ filter, onFilterChange, counts, restaurants, posts, selectedKey, onSelect, onToggleSave }) {
	// Chọn nguồn dữ liệu theo bộ lọc và xác định trạng thái danh sách trống.
	const items = filter === "restaurant" ? restaurants : posts
	const isEmpty = !items.length

	return (
		<section className="h-full min-w-0 p-8 bg-white/80 border border-regal-navy/10 rounded-2xl shadow-2xl">
			
			
			<div className="flex items-center justify-between mb-8">
				<nav className="flex min-w-0 items-center gap-2 p-2
				bg-beige/50 border border-regal-navy/10 rounded-lg"
				>
					{filters.map(({ id, label, Icon }) => (
						<button
							key={id}
							type="button"
							onClick={() => onFilterChange(id)}
							className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap 
							px-6 py-2 text-xs font-bold rounded-lg cursor-pointer duration-300 
							${filter === id
								? "text-white bg-regal-navy shadow-md"
								: "text-regal-navy/65 hover:text-regal-navy hover:bg-white"
							}`}
						>
							<Icon className="size-4" />
							{label}
								<span className={filter === id ? "text-royal-gold" : "text-regal-navy/50"}>
									{counts[id]}
								</span>
							</button>
						))}
					</nav>
					<p className="shrink-0 font-semibold tracking-wider text-xs text-regal-navy/60">
						Chọn card để xem
					</p>
				</div>

				{isEmpty
					? renderEmptyRow(filter === "restaurant" ? "quán ăn" : "bài viết")
					: renderCardGrid(items, selectedKey, onSelect, onToggleSave, true)}
		
		
		</section>
	)
}
