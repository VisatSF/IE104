import { Link } from "react-router-dom"
import { ArrowUpRight, Star } from "lucide-react"

const fallbackFoodImage = "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=240&q=80"

export default function _Feed_PopularRestaurant({ restaurants }) {
	// Ưu tiên quán có nhiều review; dùng điểm đánh giá để phân định khi bằng nhau.
	const popularRestaurants = [...restaurants]
		.sort((first, second) => (second.total_reviews || 0) - (first.total_reviews || 0) || (second.rating || 0) - (first.rating || 0))
		.slice(0, 3)


	return (
		<section className="py-6 px-8 bg-white border-regal-navy/10 border 
		rounded-3xl shadow-lg shadow-regal-navy/5"
		>
			
			
			<div className="flex items-center justify-between gap-3 mb-6 px-2 ">
				<h2 className="font-heading font-extrabold text-lg text-regal-navy">
					Quán ăn đề xuất
				</h2>
				<span className="flex size-9 items-center justify-center 
				text-regal-navy bg-royal-gold/40 rounded-xl"
				>
					<Star className="size-4 fill-current" />
				</span>
			</div>
			
			<div className="flex flex-col gap-3">
				{popularRestaurants.map((restaurant) => {
					
					const id = restaurant._id?.$oid ?? restaurant._id
					return (
						<Link
							key={id}
							to={`/restaurant/${id}`}
							className="flex items-center gap-3 min-w-0 p-2 rounded-2xl hover:bg-beige/50"
						>
							<img
								src={
									restaurant.image_url || restaurant.reviews?.find((review) => 
									review.images?.length)?.images[0]
								}
								alt={restaurant.name}
								loading="lazy"
								onError={(event) => {
									event.currentTarget.onerror = null
									event.currentTarget.src = fallbackFoodImage
								}}
								className="size-14 shrink-0 rounded-xl bg-beige object-cover"
							/>

							<span className="min-w-0 flex-1">
								<span className="block truncate font-extrabold text-sm text-regal-navy">
									{restaurant.name}
								</span>
								<span className="flex items-center gap-1.5 
								mt-1 font-bold text-xs text-regal-navy/55"
								>
									<Star className="size-3.5 fill-royal-gold text-royal-gold" />
										{Number(restaurant.rating || 0).toFixed(1)}
									<span className="font-medium">
										· {(restaurant.total_reviews || 0).toLocaleString("vi-VN")} review
									</span>
								</span>
							</span>

							<ArrowUpRight className="shrink-0 size-4 mr-2 text-regal-navy/50" />
						</Link>
					)
				})}

				{!popularRestaurants.length && 
					<p className="text-sm text-regal-navy/50">
						Chưa có dữ liệu quán ăn.
					</p>
				}
			</div>
		
		
		</section>
	)
}
